import { getStorageMode, readStoreKey, writeStoreKey } from "./_lib/storage.js";

export const DEFAULT_KNOWLEDGE_BASE = [
  {
    id: "kb_minimo",
    category: "Condições",
    keywords: ["minimo", "mínimo", "quantidade", "pecas", "peças", "unidade", "10", "20"],
    question: "Qual é o pedido mínimo?",
    answer:
      "Nosso pedido mínimo comercial é de 20 peças. Você pode combinar tamanhos variados (P, M, G, GG, G1 ou infantil 2 a 16) dentro do mesmo lote.",
  },
  {
    id: "kb_produtos",
    category: "Produtos",
    keywords: ["produto", "produtos", "modelo", "modelos", "camiseta", "polo", "dry fit", "moletom", "baby look", "manga longa", "infantil"],
    question: "Quais produtos vocês fabricam?",
    answer:
      "Trabalhamos com 8 modelos: Camisetas, Camisetas Infantis (2 ao 16), Baby Look, Manga Longa, Moletom com Gorro, Moletom sem Gorro, Camiseta Polo e Camiseta Dry Fit.",
  },
  {
    id: "kb_tecnicas",
    category: "Personalização",
    keywords: ["tecnica", "técnica", "silk", "screen", "dtf", "estampa", "estamparia", "frente", "costas", "manga"],
    question: "Silk Screen ou DTF: qual a diferença?",
    answer:
      "Silk Screen é ideal para tiragens maiores com alta durabilidade e ótimo rendimento. Já o DTF é perfeito para artes com muitas cores, gradientes e detalhes finos. Podemos estampar frente, costas e mangas.",
  },
  {
    id: "kb_tamanhos",
    category: "Tamanhos",
    keywords: ["tamanho", "tamanhos", "medida", "medidas", "grade", "p", "m", "g", "gg", "g1"],
    question: "Quais tamanhos estão disponíveis?",
    answer:
      "Modelos adultos vão do P ao G1 (algumas modelagens com medidas específicas no Guia de Medidas do catálogo). Os modelos infantis vão do tamanho 2 ao 16.",
  },
  {
    id: "kb_preco",
    category: "Orçamento",
    keywords: ["preco", "preço", "valor", "valores", "quanto custa", "orcamento", "orçamento", "desconto", "prazo", "entrega", "pagamento"],
    question: "Qual o preço, prazo e pagamento?",
    answer:
      "Os valores e prazos dependem do modelo, quantidade (mínimo 20 peças), técnica (Silk Screen ou DTF) e posições da estampa. Não informamos valores fixos sem avaliar sua arte — posso coletar seus dados agora para nossa equipe enviar seu orçamento exato no WhatsApp!",
  },
  {
    id: "kb_arte",
    category: "Arte",
    keywords: ["arte", "logo", "logotipo", "arquivo", "enviar", "desenho"],
    question: "Como funciona a arte?",
    answer:
      "Você pode enviar sua logo ou ideia pelo WhatsApp. Nossa equipe alinha tudo e envia a arte para sua aprovação antes de iniciar qualquer produção.",
  },
];

function matchKnowledge(message, kb) {
  const norm = String(message || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  let best = null;
  let bestScore = 0;

  for (const item of kb) {
    let score = 0;
    for (const kw of item.keywords || []) {
      const kNorm = String(kw)
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
      if (norm.includes(kNorm)) score += kNorm.length > 4 ? 2 : 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  return bestScore > 0 ? best : null;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "GET") {
    const kb = (await readStoreKey("assistant_kb", null)) || DEFAULT_KNOWLEDGE_BASE;
    return res.status(200).json({
      ok: true,
      storageMode: getStorageMode(),
      knowledgeBase: kb,
      aiEnabled: Boolean(process.env.GEMINI_API_KEY),
    });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  const action = body.action || "ask";

  const stats = (await readStoreKey("assistant_stats", null)) || {
    totalSessions: 0,
    totalMessages: 0,
    opportunitiesGenerated: 0,
    lastInteractionAt: null,
  };

  if (action === "track_session") {
    stats.totalSessions += 1;
    stats.lastInteractionAt = new Date().toISOString();
    await writeStoreKey("assistant_stats", stats);
    return res.status(200).json({ ok: true });
  }

  if (action === "track_opportunity") {
    stats.opportunitiesGenerated += 1;
    stats.lastInteractionAt = new Date().toISOString();
    await writeStoreKey("assistant_stats", stats);
    return res.status(200).json({ ok: true });
  }

  const question = String(body.message || "").trim().slice(0, 500);
  if (!question) {
    return res.status(400).json({ error: "Mensagem vazia." });
  }

  stats.totalMessages += 1;
  stats.lastInteractionAt = new Date().toISOString();
  await writeStoreKey("assistant_stats", stats);

  const kb = (await readStoreKey("assistant_kb", null)) || DEFAULT_KNOWLEDGE_BASE;
  const matched = matchKnowledge(question, kb);

  // Integracao opcional futura com Gemini (somente se GEMINI_API_KEY configurada)
  if (!matched && process.env.GEMINI_API_KEY) {
    try {
      const kbContext = kb.map((i) => `- ${i.question}: ${i.answer}`).join("\n");
      const gRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
          process.env.GEMINI_API_KEY
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `Você é o Assistente Virtual da Estamify. Identifique-se brevemente se necessário. NUNCA invente preços, descontos ou prazos exatos. Pedido mínimo é 20 peças. Base de conhecimento:\n${kbContext}\n\nPergunta do cliente: ${question}`,
                  },
                ],
              },
            ],
          }),
        }
      );
      if (gRes.ok) {
        const gJson = await gRes.json();
        const aiReply = gJson?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (aiReply) {
          return res.status(200).json({
            ok: true,
            reply: aiReply,
            intent: "ai_fallback",
            suggestQuoteFlow: true,
          });
        }
      }
    } catch {
      // segue para resposta padrao segura
    }
  }

  if (matched) {
    return res.status(200).json({
      ok: true,
      reply: matched.answer,
      intent: matched.id,
      suggestQuoteFlow: matched.id === "kb_preco" || matched.id === "kb_minimo",
    });
  }

  return res.status(200).json({
    ok: true,
    reply:
      "Sou o Assistente Virtual da Estamify! Posso tirar dúvidas sobre nossos 8 modelos de peças, tamanhos, Silk Screen ou DTF e pedido mínimo (20 peças), ou iniciar seu pré-orçamento para atendimento no WhatsApp.",
    intent: "fallback",
    suggestQuoteFlow: true,
  });
}

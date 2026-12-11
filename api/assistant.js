import { getStorageMode, readStoreKey, writeStoreKey } from "./_lib/storage.js";

export const DEFAULT_KNOWLEDGE_BASE = [
  {
    id: "kb_minimo",
    category: "Condições",
    keywords: ["minimo", "mínimo", "quantidade", "pecas", "peças", "unidade", "lote"],
    question: "Qual é o pedido mínimo?",
    answer:
      "Trabalhamos com pedido mínimo de 20 peças. A boa notícia é que você pode mesclar tamanhos diferentes (como P, M, G, GG, G1 ou infantil) dentro do mesmo lote para atingir a quantidade.",
  },
  {
    id: "kb_produtos",
    category: "Produtos",
    keywords: ["produto", "produtos", "modelo", "modelos", "catalogo", "catálogo", "opcoes", "opções"],
    question: "Quais produtos vocês fabricam?",
    answer:
      "Temos 8 modelagens: Camisetas tradicionais, Camisetas Infantis (2 ao 16), Baby Look feminina, Manga Longa, Moletom com Gorro, Moletom sem Gorro, Camiseta Polo e Camiseta Dry Fit.",
  },
  {
    id: "kb_tecnicas",
    category: "Personalização",
    keywords: ["tecnica", "técnica", "silk", "screen", "dtf", "estampa", "estamparia", "frente", "costas", "manga"],
    question: "Silk Screen ou DTF: qual a diferença?",
    answer:
      "O Silk Screen é excelente para tiragens maiores e estampas com cores chapadas, entregando altíssima durabilidade. Já o DTF é perfeito para artes com muitas cores, degradês ou detalhes finos. Fazemos frente, costas e mangas.",
  },
  {
    id: "kb_tamanhos",
    category: "Tamanhos",
    keywords: ["tamanho", "tamanhos", "medida", "medidas", "grade", "largura", "comprimento"],
    question: "Quais tamanhos estão disponíveis?",
    answer:
      "Nossa grade adulta vai do P ao G1 e a infantil do 2 ao 16. Você também pode conferir largura e comprimento exatos clicando em 'Medidas' nos cards do catálogo.",
  },
  {
    id: "kb_preco",
    category: "Orçamento",
    keywords: ["preco", "preço", "valor", "valores", "quanto custa", "orcamento", "orçamento", "desconto", "prazo", "entrega", "pagamento", "frete"],
    question: "Qual o preço, prazo e pagamento?",
    answer:
      "Como cada projeto tem uma combinação diferente de modelo, quantidade (mínimo 20 peças), técnica (Silk ou DTF) e posições de estampa, passamos o valor e prazo exatos no orçamento personalizado — sem inventar estimativas erradas. Se quiser, posso organizar seus dados agora para nossa equipe te responder rapidinho no WhatsApp!",
  },
  {
    id: "kb_arte",
    category: "Arte",
    keywords: ["arte", "logo", "logotipo", "arquivo", "enviar", "desenho", "vetor", "pdf", "png"],
    question: "Como funciona a arte?",
    answer:
      "Você pode enviar sua logo ou ideia diretamente pelo WhatsApp. Antes de produzir qualquer peça, nossa equipe prepara o alinhamento visual para sua aprovação.",
  },
];

function normalizeText(text = "") {
  return String(text)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function detectConversationalIntent(message, kb) {
  const norm = normalizeText(message).trim();

  // 1. Saudacoes naturais
  if (/^(oi|ola|olá|bom dia|boa tarde|boa noite|e ai|opa|tudo bem|td bem)[!?. ]*$/i.test(norm)) {
    return {
      intent: "greeting",
      suggestQuoteFlow: false,
      reply:
        "Olá! Tudo ótimo por aqui. Sou o Assistente Virtual da Estamify e estou à disposição para te ajudar com modelos, tamanhos, Silk Screen ou DTF. Me conta: que tipo de peça você está pensando em personalizar?",
    };
  }

  // 2. Agradecimentos / despedida
  if (/^(obrigado|obrigada|valeu|show|perfeito|maravilha|ok|blz|beleza)[!?. ]*$/i.test(norm)) {
    return {
      intent: "ack",
      suggestQuoteFlow: false,
      reply:
        "Por nada! Se quiser simular um pré-orçamento agora (a partir de 20 peças) ou tirar mais alguma dúvida sobre estampas e tamanhos, é só me escrever por aqui.",
    };
  }

  // 3. Quantidade explicitamente abaixo do minimo (< 20)
  const qtyMatch = norm.match(/\b(\d{1,3})\s*(peca|pecas|camiseta|camisetas|unidade|unidades|polo|moletons|moletom)\b/);
  if (qtyMatch && Number(qtyMatch[1]) > 0 && Number(qtyMatch[1]) < 20) {
    return {
      intent: "below_minimum",
      suggestQuoteFlow: false,
      reply: `Entendi que você pensou em ${qtyMatch[1]} peças! Aqui na Estamify trabalhamos com pedido mínimo comercial de 20 peças para garantir qualidade industrial e um bom custo por unidade. Uma dica que muitos clientes usam é completar as 20 peças combinando tamanhos variados (P, M, G, GG) ou incluindo peças extras para a equipe. Faria sentido para o seu projeto?`,
    };
  }

  // 4. Contextos especificos (segmentos / produtos especificos)
  if (/(empresa|uniforme|firma|loja|restaurante|equipe de trabalho|corporativo)/.test(norm)) {
    return {
      intent: "segment_empresa",
      suggestQuoteFlow: true,
      reply:
        "Para empresas e uniformes, os modelos mais procurados são a Camiseta tradicional, a Camiseta Polo (mais elegante para atendimento) e a Baby Look. Trabalhamos com lotes a partir de 20 peças em Silk Screen ou DTF. Quer que eu já organize seu pré-orçamento para nossa equipe enviar os valores no WhatsApp?",
    };
  }

  if (/(esporte|academia|time|campeonato|corrida|futebol|treino|dry fit|dryfit)/.test(norm)) {
    return {
      intent: "segment_esporte",
      suggestQuoteFlow: true,
      reply:
        "Para equipes esportivas e academias, a melhor escolha é a nossa Camiseta Dry Fit — tecido leve, respirável e com estampa resistente para treinos e jogos (pedido mínimo de 20 peças). Posso coletar a quantidade aproximada e enviar seu pedido direto para o WhatsApp?",
    };
  }

  if (/(escola|terceirao|formatura|turma|infantil|crianca|aluno)/.test(norm)) {
    return {
      intent: "segment_escola",
      suggestQuoteFlow: true,
      reply:
        "Para escolas e turmas, temos Camisetas Infantis (tamanhos 2 ao 16), Camisetas adultas (P ao G1) e Moletons com ou sem gorro. Você pode mesclar tamanhos no mesmo pedido (mínimo de 20 peças). Quer iniciar um pré-orçamento?",
    };
  }

  if (/(igreja|congresso|retiro|ministerio|jovens|evento|feira)/.test(norm)) {
    return {
      intent: "segment_evento",
      suggestQuoteFlow: true,
      reply:
        "Atendemos muitos eventos, igrejas e retiros! Conseguimos padronizar cores e estampar frente, costas ou mangas com aprovação digital da arte antes de produzir (mínimo de 20 peças). Quer que eu já registre os detalhes para orçamento?",
    };
  }

  if (/(mogi|suzano|poa|itaqua|alto tiete|regiao|sp|entrega|retirada|envio|correios)/.test(norm)) {
    return {
      intent: "location_delivery",
      suggestQuoteFlow: false,
      reply:
        "Atendemos Mogi das Cruzes, Alto Tietê, São Paulo e enviamos para todo o Brasil. As condições de entrega ou retirada e o prazo exato são combinados junto com o seu orçamento no WhatsApp.",
    };
  }

  // 5. Busca ponderada na Base de Conhecimento editavel no /admin
  let best = null;
  let bestScore = 0;

  for (const item of kb) {
    let score = 0;
    for (const kw of item.keywords || []) {
      const kNorm = normalizeText(kw);
      if (kNorm && norm.includes(kNorm)) {
        score += kNorm.length > 4 ? 2 : 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  if (bestScore > 0 && best) {
    return {
      intent: best.id,
      suggestQuoteFlow: best.id === "kb_preco" || best.id === "kb_minimo",
      reply: best.answer,
    };
  }

  return null;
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

  const question = String(body.message || "").trim().slice(0, 600);
  if (!question) {
    return res.status(400).json({ error: "Mensagem vazia." });
  }

  stats.totalMessages += 1;
  stats.lastInteractionAt = new Date().toISOString();
  await writeStoreKey("assistant_stats", stats);

  const kb = (await readStoreKey("assistant_kb", null)) || DEFAULT_KNOWLEDGE_BASE;
  const matched = detectConversationalIntent(question, kb);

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
                    text: `Você é o Assistente Virtual da Estamify. Seja natural, cordial e objetivo como um atendente humano. NUNCA invente preços, descontos ou prazos exatos. Pedido mínimo é 20 peças. Base de conhecimento:\n${kbContext}\n\nMensagem do cliente: ${question}`,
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
            suggestQuoteFlow: false,
          });
        }
      }
    } catch {
      // segue para resposta natural padrao
    }
  }

  if (matched) {
    return res.status(200).json({
      ok: true,
      reply: matched.reply,
      intent: matched.intent,
      suggestQuoteFlow: matched.suggestQuoteFlow,
    });
  }

  return res.status(200).json({
    ok: true,
    reply:
      "Entendi! Para te orientar melhor, me conte qual modelo você procura (Camiseta, Polo, Dry Fit, Moletom...) e quantas peças precisa — lembrando que nosso mínimo é de 20 peças. Se preferir, clique em 'Iniciar Orçamento' para encaminharmos direto ao nosso WhatsApp.",
    intent: "conversational_fallback",
    suggestQuoteFlow: false,
  });
}

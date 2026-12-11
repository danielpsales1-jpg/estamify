import { useState } from "react";

const SCENARIOS = [
  { id: "resposta_lead", label: "Sugerir resposta ao cliente" },
  { id: "proposta", label: "Elaborar proposta comercial" },
  { id: "objecao_preco", label: "Contornar objeção de preço" },
  { id: "objecao_minimo", label: "Explicar pedido mínimo (20 peças)" },
  { id: "followup", label: "Follow-up de orçamento pendente" },
  { id: "complementar", label: "Recomendar produto complementar" },
  { id: "pos_venda", label: "Mensagem de pós-venda" },
  { id: "reativacao", label: "Reativação de cliente autorizado" },
];

function buildLocalCommercialSuggestion({ scenario, leadName, product, quantity, customNote }) {
  const nome = leadName || "cliente";
  const prod = product || "Camisetas personalizadas";
  const qty = quantity || 20;

  switch (scenario) {
    case "resposta_lead":
      return `Olá ${nome}! Aqui é da Estamify. Recebemos seu interesse em ${prod} (${qty} peças). Para te passar o valor exato e o prazo de produção, você já tem a arte pronta e prefere Silk Screen ou DTF?`;
    case "proposta":
      return `Olá ${nome}! Preparamos sua proposta para ${qty} peças de ${prod} com personalização profissional Estamify. Trabalhamos com Silk Screen (ideal para tiragens e alta durabilidade) ou DTF (cores vivas e detalhes finos). Assim que aprovar, alinhamos a grade de tamanhos e enviamos o layout digital antes de produzir.`;
    case "objecao_preco":
      return `Entendo perfeitamente, ${nome}! Na Estamify priorizamos malha de ótima gramatura e estampa com acabamento que não desbota nas primeiras lavagens — o que reduz custo de reposição para sua marca/equipe. Se quiser, podemos ajustar a quantidade ou otimizar a posição da estampa para encaixar no seu orçamento.`;
    case "objecao_minimo":
      return `Oi ${nome}! Para garantir qualidade profissional e custo competitivo por peça, nosso pedido mínimo comercial é de 20 peças. Você pode combinar tamanhos variados (P, M, G, GG) dentro do mesmo lote para atingir as 20 unidades facilmente.`;
    case "followup":
      return `Olá ${nome}, tudo bem? Passando para saber se conseguiu avaliar o orçamento de ${prod} (${qty} peças). Se tiver alguma dúvida sobre tamanhos, técnica ou prazo de entrega, estou por aqui para ajustar com você!`;
    case "complementar":
      return `Oi ${nome}! Clientes que fecham ${prod} conosco costumam incluir também Camisetas Polo para diretoria/atendimento ou Moletom para o time nos dias frios, aproveitando o mesmo alinhamento de arte. Quer que eu simule um combo?`;
    case "pos_venda":
      return `Olá ${nome}! Aqui é da Estamify. Como ficaram as peças de ${prod} após a entrega? Seu feedback é muito importante para nós. Quando precisar de reposição ou novo lote, conte com a nossa equipe!`;
    case "reativacao":
      return `Olá ${nome}! Faz um tempo desde seu último pedido na Estamify. Estamos com agenda aberta para produção de uniformes e lotes personalizados (a partir de 20 peças). Posso preparar uma atualização rápida para sua equipe este mês?`;
    default:
      return `Olá ${nome}! Como podemos ajudar com seu projeto de ${prod}? ${customNote || ""}`;
  }
}

export default function AiMarketingModule({
  leads = [],
  quotes = [],
  reviews = [],
  onSaveReviews,
}) {
  const [scenario, setScenario] = useState("followup");
  const [selectedLeadId, setSelectedLeadId] = useState("");
  const [customContext, setCustomContext] = useState("");
  const [generatedText, setGeneratedText] = useState("");
  const [humanApproved, setHumanApproved] = useState(false);
  const [loadingAi, setLoadingAi] = useState(false);

  // Central de Conteudo e Criativos
  const [campaignSegment, setCampaignSegment] = useState("Empresas & Uniformes");
  const [creativeIdea, setCreativeIdea] = useState("");

  // Avaliacoes reais
  const [newReview, setNewReview] = useState({ author: "", company: "", rating: 5, text: "" });

  const pendingQuotes = quotes.filter((q) => q.status === "Pendente" || q.status === "Enviado");

  const handleGenerate = async () => {
    const lead = leads.find((l) => l.id === selectedLeadId);
    setHumanApproved(false);
    setLoadingAi(true);

    const prompt = `Cenário: ${SCENARIOS.find((s) => s.id === scenario)?.label}. Cliente: ${
      lead?.name || "Não especificado"
    }. Produto: ${lead?.productInterest || "Camisetas"}. Quantidade: ${
      lead?.quantity || 20
    }. Contexto extra: ${customContext || "Nenhum"}.`;

    try {
      const res = await fetch("/api/integrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ action: "ai_generate", prompt }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.text) {
          setGeneratedText(data.text);
          setLoadingAi(false);
          return;
        }
      }
    } catch {
      // fallback local
    }

    setGeneratedText(
      buildLocalCommercialSuggestion({
        scenario,
        leadName: lead?.name,
        product: lead?.productInterest,
        quantity: lead?.quantity,
        customNote: customContext,
      })
    );
    setLoadingAi(false);
  };

  const generateCreativeIdea = () => {
    const ideas = {
      "Empresas & Uniformes":
        "🎯 Campanha: Uniforme que vende autoridade\n📸 Criativo: Vídeo curto mostrando Silk Screen de alta definição + equipe uniformizada.\n✍️ Legenda: Sua equipe representa sua marca no primeiro olhar. Camisetas e Polos personalizadas a partir de 20 peças em Mogi das Cruzes e região. Peça seu orçamento no WhatsApp!",
      "Escolas & Formaturas":
        "🎓 Campanha: Terceirão & Eventos Escolares 2026\n📸 Criativo: Carrossel com Frente/Costas de Camisetas + Moletom com gorro.\n✍️ Legenda: O lote da sua turma com qualidade que dura o ano inteiro. Silk Screen ou DTF sem limite de cores. Pedido mínimo 20 peças!",
      "Igrejas & Retiros":
        "⛪ Campanha: Camisetas para Congressos & Ministérios\n📸 Criativo: Foto de grupo com cores padronizadas + detalhe da estampa nas costas.\n✍️ Legenda: Vista sua igreja com unidade e conforto no próximo encontro. Orçamento rápido pelo WhatsApp!",
      "Equipes Esportivas":
        "⚽ Campanha: Dry Fit Performance para Times & Academias\n📸 Criativo: Teste de leveza e respirabilidade da Camiseta Dry Fit.\n✍️ Legenda: Leveza no treino, identidade forte no campeonato. Personalize o uniforme da sua equipe a partir de 20 peças!",
    };
    setCreativeIdea(ideas[campaignSegment] || ideas["Empresas & Uniformes"]);
  };

  return (
    <div>
      <div className="admin-grid-2">
        <div className="admin-card">
          <h2>Assistente Comercial Inteligente</h2>
          <p style={{ color: "#a6a097", fontSize: "0.84rem" }}>
            Sugestões de resposta, propostas, objeções e reativação. <strong>Envio somente com aprovação humana.</strong>
          </p>

          <div className="admin-form-grid">
            <div className="admin-field">
              <label>Objetivo</label>
              <select className="admin-select" value={scenario} onChange={(e) => setScenario(e.target.value)}>
                {SCENARIOS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </div>
            <div className="admin-field">
              <label>Cliente do CRM (opcional)</label>
              <select className="admin-select" value={selectedLeadId} onChange={(e) => setSelectedLeadId(e.target.value)}>
                <option value="">Genérico / Sem cliente</option>
                {leads.map((l) => <option key={l.id} value={l.id}>{l.name} ({l.productInterest})</option>)}
              </select>
            </div>
          </div>

          <div className="admin-field" style={{ marginBottom: 10 }}>
            <label>Contexto adicional (objeção, prazo, detalhe)</label>
            <input className="admin-input" value={customContext} onChange={(e) => setCustomContext(e.target.value)} placeholder="Ex: Cliente achou caro frente e costas em 30 peças" />
          </div>

          <button type="button" className="btn-gold" onClick={handleGenerate} disabled={loadingAi}>
            {loadingAi ? "Gerando..." : "Gerar Sugestão"}
          </button>

          {generatedText && (
            <div style={{ marginTop: 14 }}>
              <textarea rows={5} className="admin-textarea" value={generatedText} onChange={(e) => setGeneratedText(e.target.value)} />
              <label style={{ display: "flex", alignItems: "center", gap: 8, margin: "8px 0", fontSize: "0.84rem" }}>
                <input type="checkbox" checked={humanApproved} onChange={(e) => setHumanApproved(e.target.checked)} />
                Aprovei o texto revisado para envio manual no WhatsApp.
              </label>
              <button
                type="button"
                className="btn-outline"
                disabled={!humanApproved}
                onClick={() => {
                  const lead = leads.find((l) => l.id === selectedLeadId);
                  const clean = String(lead?.phone || "").replace(/\D/g, "");
                  const url = clean
                    ? `https://wa.me/${clean.startsWith("55") ? clean : `55${clean}`}?text=${encodeURIComponent(generatedText)}`
                    : `https://wa.me/?text=${encodeURIComponent(generatedText)}`;
                  window.open(url, "_blank", "noreferrer");
                }}
              >
                Abrir no WhatsApp para Enviar
              </button>
            </div>
          )}
        </div>

        <div className="admin-card">
          <h3>Oportunidades de Fechamento (Orçamentos Pendentes)</h3>
          {pendingQuotes.length === 0 ? (
            <p style={{ color: "#a6a097", fontSize: "0.85rem" }}>Nenhum orçamento pendente no momento.</p>
          ) : (
            <ul style={{ paddingLeft: 18, fontSize: "0.86rem" }}>
              {pendingQuotes.slice(0, 6).map((q) => (
                <li key={q.id} style={{ marginBottom: 8 }}>
                  <strong>{q.id}</strong> — {q.clientName} ({q.quantity}x {q.product}) •{" "}
                  <span style={{ color: "#d2b18d" }}>Sugestão: enviar follow-up de aprovação</span>
                </li>
              ))}
            </ul>
          )}

          <hr style={{ borderColor: "rgba(255,255,255,0.08)", margin: "16px 0" }} />
          <h3>Central de Campanhas, Legendas & Criativos</h3>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
            <select className="admin-select" style={{ flex: 1 }} value={campaignSegment} onChange={(e) => setCampaignSegment(e.target.value)}>
              <option>Empresas & Uniformes</option>
              <option>Escolas & Formaturas</option>
              <option>Igrejas & Retiros</option>
              <option>Equipes Esportivas</option>
            </select>
            <button type="button" className="btn-gold" onClick={generateCreativeIdea}>Gerar Ideia</button>
          </div>
          {creativeIdea && <pre style={{ whiteSpace: "pre-wrap", background: "#141414", padding: 12, borderRadius: 8, fontSize: "0.83rem" }}>{creativeIdea}</pre>}
        </div>
      </div>

      <div className="admin-card">
        <h3>Avaliações Reais de Clientes (Exibidas no Site Público)</h3>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newReview.author.trim() || !newReview.text.trim()) return;
            onSaveReviews([{ id: `rev_${Date.now()}`, ...newReview, createdAt: new Date().toISOString() }, ...reviews]);
            setNewReview({ author: "", company: "", rating: 5, text: "" });
          }}
        >
          <div className="admin-form-grid">
            <div className="admin-field"><label>Nome do Cliente *</label><input className="admin-input" value={newReview.author} onChange={(e) => setNewReview({ ...newReview, author: e.target.value })} required /></div>
            <div className="admin-field"><label>Empresa / Evento</label><input className="admin-input" value={newReview.company} onChange={(e) => setNewReview({ ...newReview, company: e.target.value })} /></div>
            <div className="admin-field"><label>Nota (1 a 5)</label><input type="number" min="1" max="5" className="admin-input" value={newReview.rating} onChange={(e) => setNewReview({ ...newReview, rating: Number(e.target.value) })} /></div>
            <div className="admin-field"><label>Depoimento Real *</label><input className="admin-input" value={newReview.text} onChange={(e) => setNewReview({ ...newReview, text: e.target.value })} required /></div>
          </div>
          <button type="submit" className="btn-gold">Publicar Avaliação Real</button>
        </form>
      </div>
    </div>
  );
}

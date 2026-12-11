import { useState } from "react";

export default function AssistantAdminModule({
  knowledgeBase = [],
  stats = { totalSessions: 0, totalMessages: 0, opportunitiesGenerated: 0, lastInteractionAt: null },
  leads = [],
  onSaveKnowledgeBase,
}) {
  const [form, setForm] = useState({
    category: "Condições",
    question: "",
    keywords: "",
    answer: "",
  });

  const assistantLeads = leads.filter((l) =>
    String(l.origin || "").toLowerCase().includes("assistente virtual")
  );

  const conversionRate =
    stats.totalSessions > 0
      ? `${Math.round((stats.opportunitiesGenerated / stats.totalSessions) * 100)}%`
      : "Sem dados";

  const handleAdd = (e) => {
    e.preventDefault();
    if (!form.question.trim() || !form.answer.trim()) return;
    const item = {
      id: `kb_${Date.now()}`,
      category: form.category,
      question: form.question.trim(),
      keywords: form.keywords
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean),
      answer: form.answer.trim(),
    };
    onSaveKnowledgeBase([item, ...knowledgeBase]);
    setForm({ category: "Condições", question: "", keywords: "", answer: "" });
  };

  const handleEditAnswer = (id, newAnswer) => {
    onSaveKnowledgeBase(
      knowledgeBase.map((item) => (item.id === id ? { ...item, answer: newAnswer } : item))
    );
  };

  const handleDelete = (id) => {
    onSaveKnowledgeBase(knowledgeBase.filter((item) => item.id !== id));
  };

  return (
    <div>
      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Atendimentos Iniciados</span>
          <span className="kpi-value">{stats.totalSessions || 0}</span>
          <span className="kpi-sub">Aberturas do Assistente 24h</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Perguntas Respondidas</span>
          <span className="kpi-value">{stats.totalMessages || 0}</span>
          <span className="kpi-sub">Base de conhecimento local (R$ 0)</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Oportunidades Geradas</span>
          <span className="kpi-value">{Math.max(stats.opportunitiesGenerated || 0, assistantLeads.length)}</span>
          <span className="kpi-sub">Registradas no CRM</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Taxa de Conversão</span>
          <span className="kpi-value">{conversionRate}</span>
          <span className="kpi-sub">Sessões → Pré-Orçamento</span>
        </div>
      </div>

      <div className="admin-card">
        <h2>Adicionar Pergunta &amp; Resposta (Base Exclusiva Estamify)</h2>
        <p style={{ color: "#a6a097", fontSize: "0.84rem" }}>
          O Assistente Virtual 24h utiliza esta base para responder no site sem depender de APIs pagas e nunca inventa preços, descontos ou prazos.
        </p>
        <form onSubmit={handleAdd}>
          <div className="admin-form-grid">
            <div className="admin-field">
              <label>Categoria</label>
              <select className="admin-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="Condições">Condições</option>
                <option value="Produtos">Produtos</option>
                <option value="Personalização">Personalização</option>
                <option value="Tamanhos">Tamanhos</option>
                <option value="Orçamento">Orçamento</option>
                <option value="Arte">Arte</option>
              </select>
            </div>
            <div className="admin-field">
              <label>Pergunta *</label>
              <input className="admin-input" value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} placeholder="Ex: Vocês entregam em Mogi das Cruzes?" required />
            </div>
            <div className="admin-field">
              <label>Palavras-chave (separadas por vírgula)</label>
              <input className="admin-input" value={form.keywords} onChange={(e) => setForm({ ...form, keywords: e.target.value })} placeholder="mogi, entrega, frete, retirada" />
            </div>
          </div>
          <div className="admin-field" style={{ marginBottom: 12 }}>
            <label>Resposta Oficial *</label>
            <textarea rows={3} className="admin-textarea" value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })} required />
          </div>
          <button type="submit" className="btn-gold">Salvar na Base do Assistente</button>
        </form>
      </div>

      <div className="admin-card">
        <h3>Base de Conhecimento Ativa ({knowledgeBase.length} itens)</h3>
        {knowledgeBase.map((item) => (
          <div key={item.id} style={{ padding: "12px 0", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 6 }}>
              <div>
                <span className="pill" style={{ marginRight: 8 }}>{item.category}</span>
                <strong>{item.question}</strong>
              </div>
              <button type="button" className="btn-danger" onClick={() => handleDelete(item.id)}>Excluir</button>
            </div>
            <textarea
              rows={2}
              className="admin-textarea"
              defaultValue={item.answer}
              onBlur={(e) => {
                if (e.target.value !== item.answer) {
                  handleEditAnswer(item.id, e.target.value);
                }
              }}
            />
            <small style={{ color: "#a6a097" }}>Palavras-chave: {(item.keywords || []).join(", ")}</small>
          </div>
        ))}
      </div>
    </div>
  );
}

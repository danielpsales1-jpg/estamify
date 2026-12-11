import { useMemo, useState } from "react";

export const CRM_STAGES = [
  "Novo contato",
  "Atendimento",
  "Orçamento",
  "Negociação",
  "Pedido fechado",
  "Produção",
  "Entrega",
  "Pós-venda",
];

export default function CrmModule({
  leads = [],
  orders = [],
  integrations = {},
  onSaveLeads,
  onOpenQuoteForLead,
}) {
  const [viewMode, setViewMode] = useState("kanban"); // kanban | lista | recompra
  const [search, setSearch] = useState("");
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState("");
  const [waDraft, setWaDraft] = useState(null); // { lead, message, approved }
  const [waStatus, setWaStatus] = useState("");
  const [form, setForm] = useState({
    name: "",
    phone: "",
    company: "",
    productInterest: "Camisetas",
    quantity: 20,
    origin: "WhatsApp / Direto",
    tier: "Quente",
    nextFollowUp: "",
    notes: "",
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return leads;
    return leads.filter(
      (l) =>
        (l.name || "").toLowerCase().includes(q) ||
        (l.company || "").toLowerCase().includes(q) ||
        (l.phone || "").includes(q) ||
        (l.productInterest || "").toLowerCase().includes(q)
    );
  }, [leads, search]);

  // Clientes antigos com potencial de recompra (>45 dias do ultimo pedido ou estagio Pos-venda)
  const repurchaseCandidates = useMemo(() => {
    const cutoff = Date.now() - 45 * 24 * 60 * 60 * 1000;
    return leads.filter((l) => {
      const last = l.lastContactAt ? new Date(l.lastContactAt).getTime() : 0;
      return l.stage === "Pós-venda" || l.stage === "Entrega" || (last > 0 && last < cutoff);
    });
  }, [leads]);

  const handleAddLead = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) return;
    const now = new Date().toISOString();
    const newLead = {
      id: `lead_${Date.now()}`,
      ...form,
      quantity: Number(form.quantity || 20),
      stage: "Novo contato",
      createdAt: now,
      lastContactAt: now,
      history: [{ date: now, text: "Contato cadastrado no CRM." }],
    };
    onSaveLeads([newLead, ...leads]);
    setForm({
      name: "",
      phone: "",
      company: "",
      productInterest: "Camisetas",
      quantity: 20,
      origin: "WhatsApp / Direto",
      tier: "Quente",
      nextFollowUp: "",
      notes: "",
    });
  };

  const handleStageChange = (leadId, newStage) => {
    const now = new Date().toISOString();
    onSaveLeads(
      leads.map((l) =>
        l.id === leadId
          ? {
              ...l,
              stage: newStage,
              lastContactAt: now,
              history: [{ date: now, text: `Movido para ${newStage}` }, ...(l.history || [])],
            }
          : l
      )
    );
  };

  const handleAuthorizedImport = () => {
    const lines = importText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;
    const now = new Date().toISOString();
    const imported = lines.map((line, idx) => {
      const parts = line.split(/[;,|\t]/).map((p) => p.trim());
      return {
        id: `lead_imp_${Date.now()}_${idx}`,
        name: parts[0] || `Cliente ${idx + 1}`,
        phone: parts[1] || "",
        company: parts[2] || "",
        productInterest: parts[3] || "Camisetas",
        quantity: Number(parts[4] || 20) || 20,
        origin: "Importação Autorizada",
        tier: "Morno",
        stage: "Novo contato",
        nextFollowUp: "",
        notes: "Contato importado pelo administrador.",
        createdAt: now,
        lastContactAt: now,
        history: [{ date: now, text: "Importado via lista autorizada." }],
      };
    });
    onSaveLeads([...imported, ...leads]);
    setImportText("");
    setShowImport(false);
  };

  const sendSingleWhatsApp = async () => {
    if (!waDraft || !waDraft.approved) return;
    const cleanPhone = String(waDraft.lead.phone || "").replace(/\D/g, "");
    const fullPhone = cleanPhone.startsWith("55") ? cleanPhone : `55${cleanPhone}`;

    if (integrations.whatsappBusiness?.configured) {
      setWaStatus("Enviando via WhatsApp Business Cloud API...");
      try {
        const res = await fetch("/api/integrations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            action: "send_whatsapp_single",
            humanApproved: true,
            phone: fullPhone,
            message: waDraft.message,
          }),
        });
        const data = await res.json();
        if (res.ok) {
          setWaStatus("Mensagem enviada com sucesso via API Oficial!");
          setWaDraft(null);
          return;
        }
        setWaStatus(data.error || "Falha na API; abrindo wa.me oficial.");
      } catch {
        setWaStatus("Erro de rede; abrindo wa.me oficial.");
      }
    }

    window.open(`https://wa.me/${fullPhone}?text=${encodeURIComponent(waDraft.message)}`, "_blank", "noreferrer");
    setWaDraft(null);
  };

  return (
    <div>
      <div className="admin-card">
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
          <div>
            <h2>CRM & Central WhatsApp Estamify</h2>
            <p style={{ margin: 0, color: "#a6a097", fontSize: "0.85rem" }}>
              {integrations.whatsappBusiness?.status || "Modo link oficial wa.me"} • Envios individuais somente com aprovação humana (sem disparos em massa).
            </p>
          </div>
          <div className="admin-actions-row">
            <input
              className="admin-input"
              style={{ width: 220 }}
              placeholder="Buscar cliente, empresa, tel..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button type="button" className={viewMode === "kanban" ? "btn-gold" : "btn-outline"} onClick={() => setViewMode("kanban")}>Funil Kanban</button>
            <button type="button" className={viewMode === "lista" ? "btn-gold" : "btn-outline"} onClick={() => setViewMode("lista")}>Lista</button>
            <button type="button" className={viewMode === "recompra" ? "btn-gold" : "btn-outline"} onClick={() => setViewMode("recompra")}>
              Recompra ({repurchaseCandidates.length})
            </button>
            <button type="button" className="btn-outline" onClick={() => setShowImport((v) => !v)}>
              Importar Contatos
            </button>
          </div>
        </div>
      </div>

      {showImport && (
        <div className="admin-card">
          <h3>Importação Autorizada de Contatos</h3>
          <p style={{ fontSize: "0.84rem", color: "#a6a097" }}>
            Cole 1 contato por linha no formato: <code>Nome; Telefone; Empresa; Produto; Quantidade</code>
          </p>
          <textarea
            rows={4}
            className="admin-textarea"
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="João Silva; 11999990000; Loja Alpha; Camisetas; 50"
          />
          <div style={{ marginTop: 10, display: "flex", gap: 10 }}>
            <button type="button" className="btn-gold" onClick={handleAuthorizedImport}>Confirmar Importação</button>
            <button type="button" className="btn-outline" onClick={() => setShowImport(false)}>Cancelar</button>
          </div>
        </div>
      )}

      <div className="admin-card">
        <h3>Novo Contato / Oportunidade</h3>
        <form onSubmit={handleAddLead}>
          <div className="admin-form-grid">
            <div className="admin-field"><label>Nome *</label><input className="admin-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
            <div className="admin-field"><label>WhatsApp / Telefone *</label><input className="admin-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="11999999999" required /></div>
            <div className="admin-field"><label>Empresa / Marca</label><input className="admin-input" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></div>
            <div className="admin-field"><label>Produto de Interesse</label><input className="admin-input" value={form.productInterest} onChange={(e) => setForm({ ...form, productInterest: e.target.value })} /></div>
            <div className="admin-field"><label>Qtd. Solicitada</label><input type="number" min="1" className="admin-input" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></div>
            <div className="admin-field"><label>Origem (UTM/Canal)</label><input className="admin-input" value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value })} /></div>
            <div className="admin-field">
              <label>Classificação</label>
              <select className="admin-select" value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })}>
                <option value="Quente">Quente</option>
                <option value="Morno">Morno</option>
                <option value="Frio">Frio</option>
                <option value="VIP">VIP / Recorrente</option>
              </select>
            </div>
            <div className="admin-field"><label>Próximo Acompanhamento</label><input type="date" className="admin-input" value={form.nextFollowUp} onChange={(e) => setForm({ ...form, nextFollowUp: e.target.value })} /></div>
          </div>
          <button type="submit" className="btn-gold">Adicionar ao Funil</button>
        </form>
      </div>

      {waDraft && (
        <div className="admin-card" style={{ borderColor: "#d2b18d" }}>
          <h3>Revisão Humana Obrigatória — Envio WhatsApp ({waDraft.lead.name})</h3>
          <textarea
            rows={4}
            className="admin-textarea"
            value={waDraft.message}
            onChange={(e) => setWaDraft({ ...waDraft, message: e.target.value })}
          />
          <label style={{ display: "flex", alignItems: "center", gap: 8, margin: "10px 0", fontSize: "0.86rem" }}>
            <input
              type="checkbox"
              checked={waDraft.approved}
              onChange={(e) => setWaDraft({ ...waDraft, approved: e.target.checked })}
            />
            Confirmo revisão humana e autorizo o envio individual para este contato.
          </label>
          <div style={{ display: "flex", gap: 10 }}>
            <button type="button" className="btn-gold" disabled={!waDraft.approved} onClick={sendSingleWhatsApp}>
              Enviar WhatsApp
            </button>
            <button type="button" className="btn-outline" onClick={() => setWaDraft(null)}>Cancelar</button>
          </div>
          {waStatus && <p style={{ fontSize: "0.84rem", color: "#d2b18d" }}>{waStatus}</p>}
        </div>
      )}

      {viewMode === "kanban" && (
        <div className="kanban-board">
          {CRM_STAGES.map((stage) => {
            const colLeads = filtered.filter((l) => (l.stage || "Novo contato") === stage);
            return (
              <div key={stage} className="kanban-col">
                <div className="kanban-col-header">
                  <span>{stage}</span>
                  <span className="pill">{colLeads.length}</span>
                </div>
                {colLeads.map((lead) => (
                  <div key={lead.id} className="kanban-card">
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
                      <strong>{lead.name}</strong>
                      <span className="pill">{lead.tier || "Morno"}</span>
                    </div>
                    {lead.company && <div style={{ color: "#a6a097", fontSize: "0.78rem" }}>{lead.company}</div>}
                    <div style={{ marginTop: 4, fontSize: "0.78rem" }}>
                      {lead.productInterest} • {lead.quantity || 20} pçs
                    </div>
                    <div style={{ color: "#a6a097", fontSize: "0.75rem", marginTop: 2 }}>
                      Origem: {lead.origin || "-"}
                    </div>
                    <select
                      className="admin-select"
                      style={{ marginTop: 8, padding: "5px 8px", fontSize: "0.78rem" }}
                      value={lead.stage || "Novo contato"}
                      onChange={(e) => handleStageChange(lead.id, e.target.value)}
                    >
                      {CRM_STAGES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="btn-outline"
                        style={{ padding: "4px 8px", fontSize: "0.75rem" }}
                        onClick={() =>
                          setWaDraft({
                            lead,
                            approved: false,
                            message: `Olá ${lead.name}! Aqui é da Estamify. Tudo bem? Sobre seu interesse em ${lead.productInterest} (${lead.quantity || 20} peças), podemos alinhar os detalhes do seu orçamento?`,
                          })
                        }
                      >
                        WhatsApp
                      </button>
                      <button
                        type="button"
                        className="btn-gold"
                        style={{ padding: "4px 8px", fontSize: "0.75rem" }}
                        onClick={() => onOpenQuoteForLead(lead)}
                      >
                        Orçar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {viewMode !== "kanban" && (
        <div className="admin-card">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Cliente / Empresa</th>
                  <th>Telefone</th>
                  <th>Interesse</th>
                  <th>Estágio</th>
                  <th>Pedidos</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {(viewMode === "recompra" ? repurchaseCandidates : filtered).map((lead) => {
                  const leadOrders = orders.filter((o) => o.clientName === lead.name).length;
                  return (
                    <tr key={lead.id}>
                      <td><strong>{lead.name}</strong><br /><small style={{ color: "#a6a097" }}>{lead.company || "-"}</small></td>
                      <td>{lead.phone}</td>
                      <td>{lead.productInterest} ({lead.quantity} pçs)</td>
                      <td><span className="pill">{lead.stage}</span></td>
                      <td>{leadOrders}</td>
                      <td style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          className="btn-outline"
                          onClick={() =>
                            setWaDraft({
                              lead,
                              approved: false,
                              message: `Olá ${lead.name}! Aqui é da Estamify. Passando para saber como estão as peças do seu último atendimento e se já podemos programar um novo lote para sua equipe/marca.`,
                            })
                          }
                        >
                          WhatsApp
                        </button>
                        <button type="button" className="btn-gold" onClick={() => onOpenQuoteForLead(lead)}>
                          Orçar
                        </button>
                        <button
                          type="button"
                          className="btn-danger"
                          onClick={() => {
                            if (window.confirm(`Excluir contato ${lead.name}?`)) {
                              onSaveLeads(leads.filter((x) => x.id !== lead.id));
                            }
                          }}
                        >
                          Excluir
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

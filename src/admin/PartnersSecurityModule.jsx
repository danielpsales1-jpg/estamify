import { useState } from "react";
import { exportFullLocalBackup, restoreFullBackup } from "../lib/storageClient.js";

const brl = (v) =>
  Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function PartnersSecurityModule({
  partners = [],
  partnerPayouts = [],
  orders = [],
  leads = [],
  auditLogs = [],
  storageMode = "local-browser",
  onSavePartners,
  onSavePayouts,
  onReloadAll,
}) {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    code: "",
    commissionPct: 10,
    recurring: true,
  });
  const [payoutForm, setPayoutForm] = useState({ partnerId: "", amount: "", note: "" });
  const [backupMsg, setBackupMsg] = useState("");

  const handleAddPartner = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const cleanCode = (form.code || form.name)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .slice(0, 16) || `p${Date.now().toString().slice(-4)}`;
    const partner = {
      id: `par_${Date.now()}`,
      name: form.name.trim(),
      phone: form.phone.trim(),
      code: cleanCode,
      commissionPct: Number(form.commissionPct || 10),
      recurring: Boolean(form.recurring),
      createdAt: new Date().toISOString(),
    };
    onSavePartners([partner, ...partners]);
    setForm({ name: "", phone: "", code: "", commissionPct: 10, recurring: true });
  };

  const handleDownloadBackup = () => {
    const bundle = exportFullLocalBackup();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `estamify-pro-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMsg("Backup JSON exportado com sucesso.");
  };

  const handleRestoreFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const json = JSON.parse(await file.text());
      await restoreFullBackup(json);
      setBackupMsg("Backup restaurado com sucesso! Recarregando dados...");
      onReloadAll?.();
    } catch (err) {
      setBackupMsg(`Erro ao restaurar: ${err.message}`);
    }
    e.target.value = "";
  };

  const originBase = typeof window !== "undefined" ? window.location.origin : "https://estamify.vercel.app";

  return (
    <div>
      <div className="admin-card">
        <h2>Programa de Parceiros (Comissão inicial 10% • Recorrente)</h2>
        <form onSubmit={handleAddPartner}>
          <div className="admin-form-grid">
            <div className="admin-field"><label>Nome do Parceiro *</label><input className="admin-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
            <div className="admin-field"><label>WhatsApp / Pix</label><input className="admin-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div className="admin-field"><label>Código do Link</label><input className="admin-input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="ex: joao10" /></div>
            <div className="admin-field"><label>Comissão (%)</label><input type="number" step="0.5" className="admin-input" value={form.commissionPct} onChange={(e) => setForm({ ...form, commissionPct: e.target.value })} /></div>
            <div className="admin-field">
              <label>Recorrência</label>
              <select className="admin-select" value={form.recurring ? "sim" : "nao"} onChange={(e) => setForm({ ...form, recurring: e.target.value === "sim" })}>
                <option value="sim">Comissão recorrente</option>
                <option value="nao">Apenas 1º pedido</option>
              </select>
            </div>
          </div>
          <button type="submit" className="btn-gold">Cadastrar Parceiro</button>
        </form>

        {partners.length > 0 && (
          <div className="admin-table-wrap" style={{ marginTop: 16 }}>
            <table className="admin-table">
              <thead>
                <tr><th>Parceiro</th><th>Link Individual</th><th>Indicações</th><th>Pedidos</th><th>Comissão Gerada</th><th>Pago</th></tr>
              </thead>
              <tbody>
                {partners.map((p) => {
                  const pLeads = leads.filter((l) => (l.origin || "").includes(p.code));
                  const pOrders = orders.filter((o) => o.partnerCode === p.code);
                  const totalEarned = pOrders.reduce(
                    (s, o) => s + Number(o.total || 0) * (Number(p.commissionPct || 10) / 100),
                    0
                  );
                  const totalPaid = partnerPayouts
                    .filter((pay) => pay.partnerId === p.id)
                    .reduce((s, pay) => s + Number(pay.amount || 0), 0);
                  const link = `${originBase}/p/${p.code}`;
                  return (
                    <tr key={p.id}>
                      <td><strong>{p.name}</strong><br /><small style={{ color: "#a6a097" }}>{p.commissionPct}% {p.recurring ? "recorrente" : "única"}</small></td>
                      <td>
                        <code style={{ fontSize: "0.78rem" }}>{link}</code><br />
                        <button type="button" className="btn-outline" style={{ padding: "3px 7px", fontSize: "0.72rem", marginTop: 4 }} onClick={() => navigator.clipboard?.writeText(link)}>
                          Copiar link
                        </button>
                      </td>
                      <td>{pLeads.length}</td>
                      <td>{pOrders.length}</td>
                      <td><strong>{brl(totalEarned)}</strong></td>
                      <td>{brl(totalPaid)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {partners.length > 0 && (
          <form
            style={{ marginTop: 16, paddingTop: 14, borderTop: "1px solid rgba(255,255,255,0.08)" }}
            onSubmit={(e) => {
              e.preventDefault();
              if (!payoutForm.partnerId || !payoutForm.amount) return;
              onSavePayouts([
                { id: `pay_${Date.now()}`, ...payoutForm, amount: Number(payoutForm.amount), date: new Date().toISOString() },
                ...partnerPayouts,
              ]);
              setPayoutForm({ partnerId: "", amount: "", note: "" });
            }}
          >
            <h4>Registrar Pagamento de Comissão</h4>
            <div className="admin-form-grid">
              <div className="admin-field">
                <label>Parceiro</label>
                <select className="admin-select" value={payoutForm.partnerId} onChange={(e) => setPayoutForm({ ...payoutForm, partnerId: e.target.value })} required>
                  <option value="">Selecione...</option>
                  {partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="admin-field"><label>Valor Pago (R$)</label><input type="number" step="0.01" className="admin-input" value={payoutForm.amount} onChange={(e) => setPayoutForm({ ...payoutForm, amount: e.target.value })} required /></div>
              <div className="admin-field"><label>Comprovante / Obs.</label><input className="admin-input" value={payoutForm.note} onChange={(e) => setPayoutForm({ ...payoutForm, note: e.target.value })} /></div>
            </div>
            <button type="submit" className="btn-outline">Registrar Pagamento</button>
          </form>
        )}
      </div>

      <div className="admin-grid-2">
        <div className="admin-card">
          <h3>Segurança, Persistência & Backup LGPD</h3>
          <p style={{ fontSize: "0.86rem", color: "#d8d2c9" }}>
            Modo de armazenamento ativo: <span className="pill">{storageMode}</span>
          </p>
          <p style={{ fontSize: "0.82rem", color: "#a6a097" }}>
            Para persistência em nuvem 100% gratuita multi-dispositivo na Vercel, conecte o <strong>Supabase</strong> (<code>SUPABASE_URL</code> e <code>SUPABASE_SERVICE_ROLE_KEY</code>) ou <strong>Vercel KV / Upstash</strong> nas variáveis de ambiente do projeto.
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button type="button" className="btn-gold" onClick={handleDownloadBackup}>Exportar Backup Completo (.json)</button>
            <label className="btn-outline" style={{ cursor: "pointer" }}>
              Restaurar Backup
              <input type="file" accept=".json" onChange={handleRestoreFile} style={{ display: "none" }} />
            </label>
          </div>
          {backupMsg && <p style={{ color: "#6ee787", fontSize: "0.84rem", marginTop: 10 }}>{backupMsg}</p>}
        </div>

        <div className="admin-card">
          <h3>Logs de Auditoria ({auditLogs.length})</h3>
          {auditLogs.length === 0 ? (
            <p style={{ color: "#a6a097", fontSize: "0.85rem" }}>Nenhuma ação auditada ainda.</p>
          ) : (
            <div style={{ maxHeight: 240, overflowY: "auto", fontSize: "0.8rem" }}>
              {auditLogs.slice(0, 30).map((log) => (
                <div key={log.id} style={{ padding: "6px 0", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                  <span style={{ color: "#d2b18d" }}>{new Date(log.timestamp).toLocaleString("pt-BR")}</span> •{" "}
                  <strong>{log.entity}</strong>: {log.summary}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

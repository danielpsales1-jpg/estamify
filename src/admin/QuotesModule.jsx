import { useEffect, useMemo, useState } from "react";

const brl = (v) =>
  Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const PRODUTOS_LISTA = [
  "Camisetas",
  "Camisetas infantis",
  "Baby Look",
  "Manga longa",
  "Moletom com gorro",
  "Moletom sem gorro",
  "Camiseta Polo",
  "Camiseta Dry Fit",
];

const CORES_LISTA = [
  "Branco", "Preto", "Vermelho", "Azul-marinho", "Azul",
  "Verde", "Amarelo", "Cinza", "Bege", "Rosa", "Laranja",
];

export default function QuotesModule({
  quotes = [],
  leads = [],
  prefillLead = null,
  onClearPrefill,
  onSaveQuotes,
  onApproveQuote,
}) {
  const [form, setForm] = useState({
    clientName: "",
    clientPhone: "",
    clientCompany: "",
    product: "Camisetas",
    quantity: 20,
    sizesBreakdown: "P:4, M:6, G:6, GG:4",
    colors: "Preto",
    technique: "Silk Screen",
    printAreas: "Frente e Costas",
    unitPrice: "",
    discount: 0,
    shipping: 0,
    productionDays: 12,
    depositPercent: 50,
    paymentTerms: "50% sinal na aprovação + 50% na entrega",
    validDays: 7,
    notes: "",
    isTestRecord: false,
  });

  const [error, setError] = useState("");
  const [printQuote, setPrintQuote] = useState(null);

  useEffect(() => {
    if (prefillLead) {
      setForm((f) => ({
        ...f,
        clientName: prefillLead.name || "",
        clientPhone: prefillLead.phone || "",
        clientCompany: prefillLead.company || "",
        product: prefillLead.productInterest || "Camisetas",
        quantity: Math.max(20, Number(prefillLead.quantity || 20)),
      }));
      onClearPrefill?.();
    }
  }, [prefillLead, onClearPrefill]);

  const totals = useMemo(() => {
    const qty = Number(form.quantity || 0);
    const unit = Number(form.unitPrice || 0);
    const subtotal = qty * unit;
    const discount = Number(form.discount || 0);
    const shipping = Number(form.shipping || 0);
    const total = Math.max(0, subtotal - discount + shipping);
    return { qty, unit, subtotal, discount, shipping, total };
  }, [form]);

  const handleCreate = (e) => {
    e.preventDefault();
    setError("");

    if (Number(form.quantity) < 20) {
      setError("Pedido mínimo obrigatório: 20 peças.");
      return;
    }
    if (!form.clientName.trim()) {
      setError("Informe o nome do cliente.");
      return;
    }
    if (!form.unitPrice || Number(form.unitPrice) <= 0) {
      setError("Informe o valor unitário real (não inventamos preços automaticamente).");
      return;
    }

    const quote = {
      id: `ORC-${Date.now().toString().slice(-6)}`,
      ...form,
      quantity: totals.qty,
      unitPrice: totals.unit,
      discount: totals.discount,
      shipping: totals.shipping,
      subtotal: totals.subtotal,
      total: totals.total,
      status: "Pendente",
      createdAt: new Date().toISOString(),
    };

    onSaveQuotes([quote, ...quotes]);
    setForm((f) => ({ ...f, notes: "" }));
  };

  const handlePrintPdf = (q) => {
    setPrintQuote(q);
    setTimeout(() => {
      window.print();
    }, 120);
  };

  const shareWhatsApp = (q) => {
    const cleanPhone = String(q.clientPhone || "").replace(/\D/g, "");
    const fullPhone = cleanPhone ? (cleanPhone.startsWith("55") ? cleanPhone : `55${cleanPhone}`) : "";
    const msg = [
      `*PROPOSTA COMERCIAL ESTAMIFY — ${q.id}*`,
      `Cliente: ${q.clientName}${q.clientCompany ? ` (${q.clientCompany})` : ""}`,
      `Produto: ${q.product} • ${q.quantity} peças`,
      `Técnica: ${q.technique} | Estampa: ${q.printAreas}`,
      `Cores: ${q.colors} | Grade: ${q.sizesBreakdown}`,
      `Valor unitário: ${brl(q.unitPrice)}`,
      q.discount > 0 ? `Desconto: -${brl(q.discount)}` : null,
      q.shipping > 0 ? `Frete: ${brl(q.shipping)}` : null,
      `*Total: ${brl(q.total)}*`,
      `Prazo de produção: ${q.productionDays} dias úteis`,
      `Pagamento: ${q.paymentTerms}`,
      `Validade: ${q.validDays} dias`,
    ]
      .filter(Boolean)
      .join("\n");

    const url = fullPhone
      ? `https://wa.me/${fullPhone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank", "noreferrer");
  };

  return (
    <div>
      <div className="admin-card">
        <h2>Gerador Profissional de Orçamentos (Mínimo 20 peças)</h2>
        <form onSubmit={handleCreate}>
          <div className="admin-form-grid">
            <div className="admin-field">
              <label>Puxar do CRM (opcional)</label>
              <select
                className="admin-select"
                value=""
                onChange={(e) => {
                  const found = leads.find((l) => l.id === e.target.value);
                  if (found) {
                    setForm((f) => ({
                      ...f,
                      clientName: found.name,
                      clientPhone: found.phone,
                      clientCompany: found.company || "",
                      product: found.productInterest || f.product,
                      quantity: Math.max(20, Number(found.quantity || 20)),
                    }));
                  }
                }}
              >
                <option value="">Selecionar cliente do CRM...</option>
                {leads.map((l) => (
                  <option key={l.id} value={l.id}>{l.name} ({l.company || l.phone})</option>
                ))}
              </select>
            </div>
            <div className="admin-field"><label>Nome do Cliente *</label><input className="admin-input" value={form.clientName} onChange={(e) => setForm({ ...form, clientName: e.target.value })} required /></div>
            <div className="admin-field"><label>WhatsApp</label><input className="admin-input" value={form.clientPhone} onChange={(e) => setForm({ ...form, clientPhone: e.target.value })} placeholder="11999999999" /></div>
            <div className="admin-field"><label>Empresa</label><input className="admin-input" value={form.clientCompany} onChange={(e) => setForm({ ...form, clientCompany: e.target.value })} /></div>
            <div className="admin-field">
              <label>Produto</label>
              <select className="admin-select" value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })}>
                {PRODUTOS_LISTA.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="admin-field"><label>Quantidade (mín. 20) *</label><input type="number" min="20" className="admin-input" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} required /></div>
            <div className="admin-field"><label>Grade de Tamanhos</label><input className="admin-input" value={form.sizesBreakdown} onChange={(e) => setForm({ ...form, sizesBreakdown: e.target.value })} /></div>
            <div className="admin-field">
              <label>Cores das Peças</label>
              <select className="admin-select" value={form.colors} onChange={(e) => setForm({ ...form, colors: e.target.value })}>
                {CORES_LISTA.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="admin-field">
              <label>Técnica</label>
              <select className="admin-select" value={form.technique} onChange={(e) => setForm({ ...form, technique: e.target.value })}>
                <option value="Silk Screen">Silk Screen</option>
                <option value="DTF">DTF</option>
              </select>
            </div>
            <div className="admin-field">
              <label>Posição da Estampa</label>
              <select className="admin-select" value={form.printAreas} onChange={(e) => setForm({ ...form, printAreas: e.target.value })}>
                <option value="Frente">Somente Frente</option>
                <option value="Costas">Somente Costas</option>
                <option value="Frente e Costas">Frente e Costas</option>
                <option value="Frente, Costas e Mangas">Frente, Costas e Mangas</option>
              </select>
            </div>
            <div className="admin-field"><label>Valor Unitário (R$) *</label><input type="number" step="0.01" min="0" className="admin-input" value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: e.target.value })} placeholder="Ex: 38.90" required /></div>
            <div className="admin-field"><label>Desconto (R$)</label><input type="number" step="0.01" min="0" className="admin-input" value={form.discount} onChange={(e) => setForm({ ...form, discount: e.target.value })} /></div>
            <div className="admin-field"><label>Frete (R$)</label><input type="number" step="0.01" min="0" className="admin-input" value={form.shipping} onChange={(e) => setForm({ ...form, shipping: e.target.value })} /></div>
            <div className="admin-field"><label>Prazo Produção (dias úteis)</label><input type="number" min="1" className="admin-input" value={form.productionDays} onChange={(e) => setForm({ ...form, productionDays: e.target.value })} /></div>
            <div className="admin-field"><label>Sinal / Entrada (%)</label><input type="number" min="0" max="100" className="admin-input" value={form.depositPercent} onChange={(e) => setForm({ ...form, depositPercent: e.target.value })} /></div>
            <div className="admin-field"><label>Condições de Pagamento</label><input className="admin-input" value={form.paymentTerms} onChange={(e) => setForm({ ...form, paymentTerms: e.target.value })} placeholder="Ex: 30% sinal + 70% em 2x" /></div>
            <div className="admin-field"><label>Validade (dias)</label><input type="number" min="1" className="admin-input" value={form.validDays} onChange={(e) => setForm({ ...form, validDays: e.target.value })} /></div>
            <div className="admin-field" style={{ justifyContent: "flex-end" }}>
              <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                <input type="checkbox" checked={Boolean(form.isTestRecord)} onChange={(e) => setForm({ ...form, isTestRecord: e.target.checked })} />
                Marcar como registro de teste
              </label>
            </div>
          </div>

          {error && <p style={{ color: "#ff8e8e", fontSize: "0.86rem" }}>{error}</p>}

          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12, marginTop: 10 }}>
            <div style={{ fontSize: "1.05rem" }}>
              Total da Proposta: <strong style={{ color: "#d2b18d" }}>{brl(totals.total)}</strong>
            </div>
            <button type="submit" className="btn-gold">Gerar Orçamento</button>
          </div>
        </form>
      </div>

      <div className="admin-card">
        <h3>Orçamentos Registrados ({quotes.length})</h3>
        {quotes.length === 0 ? (
          <p style={{ color: "#a6a097", fontSize: "0.86rem" }}>Nenhum orçamento criado ainda.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Cliente</th>
                  <th>Produto / Técnica</th>
                  <th>Qtd</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {quotes.map((q) => (
                  <tr key={q.id}>
                    <td><strong>{q.id}</strong></td>
                    <td>{q.clientName}<br /><small style={{ color: "#a6a097" }}>{q.clientCompany || q.clientPhone}</small></td>
                    <td>{q.product} • {q.technique}<br /><small style={{ color: "#a6a097" }}>{q.printAreas} • {q.colors}</small></td>
                    <td>{q.quantity}</td>
                    <td><strong>{brl(q.total)}</strong></td>
                    <td>
                      <span className={`pill ${q.status === "Aprovado" ? "pill-green" : "pill-yellow"}`}>
                        {q.status}
                      </span>
                    </td>
                    <td style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <button type="button" className="btn-outline" onClick={() => handlePrintPdf(q)}>PDF</button>
                      <button type="button" className="btn-outline" onClick={() => shareWhatsApp(q)}>WhatsApp</button>
                      {q.status !== "Aprovado" && (
                        <button type="button" className="btn-gold" onClick={() => onApproveQuote(q)}>
                          Aprovar Pedido
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => {
                          if (window.confirm(`Excluir orçamento ${q.id}?`)) {
                            onSaveQuotes(quotes.filter((x) => x.id !== q.id));
                          }
                        }}
                      >
                        Excluir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {printQuote && (
        <div className="print-only-quote">
          <div style={{ borderBottom: "2px solid #171717", paddingBottom: 12, marginBottom: 18, display: "flex", justifyContent: "space-between" }}>
            <div>
              <h1 style={{ margin: 0, fontSize: "1.6rem" }}>ESTAMIFY.</h1>
              <p style={{ margin: "4px 0 0", fontSize: "0.85rem" }}>SUA ARTE. SEU ESTILO. • Personalização Têxtil Profissional</p>
            </div>
            <div style={{ textAlign: "right", fontSize: "0.85rem" }}>
              <strong>Proposta {printQuote.id}</strong><br />
              Emissão: {new Date(printQuote.createdAt).toLocaleDateString("pt-BR")}<br />
              Validade: {printQuote.validDays} dias
            </div>
          </div>
          <p><strong>Cliente:</strong> {printQuote.clientName} {printQuote.clientCompany ? `— ${printQuote.clientCompany}` : ""}</p>
          <p><strong>Contato:</strong> {printQuote.clientPhone || "-"}</p>
          <table style={{ width: "100%", borderCollapse: "collapse", margin: "16px 0" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid #ccc", textAlign: "left" }}>
                <th style={{ padding: 8 }}>Produto</th>
                <th style={{ padding: 8 }}>Técnica / Estampa</th>
                <th style={{ padding: 8 }}>Qtd</th>
                <th style={{ padding: 8 }}>Unitário</th>
                <th style={{ padding: 8 }}>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: "1px solid #eee" }}>
                <td style={{ padding: 8 }}>{printQuote.product} ({printQuote.colors})<br /><small>Grade: {printQuote.sizesBreakdown}</small></td>
                <td style={{ padding: 8 }}>{printQuote.technique}<br /><small>{printQuote.printAreas}</small></td>
                <td style={{ padding: 8 }}>{printQuote.quantity}</td>
                <td style={{ padding: 8 }}>{brl(printQuote.unitPrice)}</td>
                <td style={{ padding: 8 }}>{brl(printQuote.subtotal)}</td>
              </tr>
            </tbody>
          </table>
          <p>Desconto: {brl(printQuote.discount)} | Frete: {brl(printQuote.shipping)}</p>
          <h2>Valor Total: {brl(printQuote.total)}</h2>
          <p><strong>Prazo de produção:</strong> {printQuote.productionDays} dias úteis após aprovação da arte e sinal.</p>
          <p><strong>Condições de pagamento:</strong> {printQuote.paymentTerms}</p>
        </div>
      )}
    </div>
  );
}

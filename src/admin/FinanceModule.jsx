import { useMemo, useState } from "react";

const brl = (v) =>
  Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const CATEGORIES = [
  "Camisetas / Malha",
  "Estampa / Tinta / DTF",
  "Fornecedores",
  "Frete / Logística",
  "Comissões",
  "Despesas Operacionais",
  "Anúncios",
  "Receita de Pedido",
  "Sinal de Pedido",
  "Saldo de Pedido",
];

export default function FinanceModule({
  financeEntries = [],
  orders = [],
  onSaveFinance,
}) {
  const [form, setForm] = useState({
    type: "despesa",
    category: "Camisetas / Malha",
    description: "",
    amount: "",
    date: new Date().toISOString().slice(0, 10),
    status: "Pago",
    installment: "1/1",
  });

  // Calculadora de preco de venda (cadastro manual do usuario)
  const [calc, setCalc] = useState({
    shirtCost: "",
    printCost: "",
    shippingPerUnit: "",
    commissionPct: 0,
    taxPct: 0,
    desiredMarginPct: 35,
  });

  const cashflow = useMemo(() => {
    const recebido = financeEntries
      .filter((f) => f.type === "receita" && f.status === "Pago")
      .reduce((s, f) => s + Number(f.amount || 0), 0);
    const aReceber = financeEntries
      .filter((f) => f.type === "receita" && f.status !== "Pago")
      .reduce((s, f) => s + Number(f.amount || 0), 0);
    const pago = financeEntries
      .filter((f) => f.type === "despesa" && f.status === "Pago")
      .reduce((s, f) => s + Number(f.amount || 0), 0);
    const aPagar = financeEntries
      .filter((f) => f.type === "despesa" && f.status !== "Pago")
      .reduce((s, f) => s + Number(f.amount || 0), 0);
    return {
      recebido,
      aReceber,
      pago,
      aPagar,
      saldoAtual: recebido - pago,
      saldoProjetado: recebido + aReceber - (pago + aPagar),
    };
  }, [financeEntries]);

  const calcResult = useMemo(() => {
    const baseCost =
      Number(calc.shirtCost || 0) +
      Number(calc.printCost || 0) +
      Number(calc.shippingPerUnit || 0);
    const totalPct =
      (Number(calc.commissionPct || 0) +
        Number(calc.taxPct || 0) +
        Number(calc.desiredMarginPct || 0)) /
      100;
    if (baseCost <= 0 || totalPct >= 0.95) return null;
    const suggestedPrice = baseCost / (1 - totalPct);
    const unitProfit = suggestedPrice * (Number(calc.desiredMarginPct || 0) / 100);
    return { baseCost, suggestedPrice, unitProfit };
  }, [calc]);

  const handleAddEntry = (e) => {
    e.preventDefault();
    if (!form.description.trim() || !form.amount) return;
    const entry = {
      id: `fin_${Date.now()}`,
      ...form,
      amount: Number(form.amount),
    };
    onSaveFinance([entry, ...financeEntries]);
    setForm({ ...form, description: "", amount: "" });
  };

  const toggleStatus = (id) => {
    onSaveFinance(
      financeEntries.map((f) =>
        f.id === id ? { ...f, status: f.status === "Pago" ? "Pendente" : "Pago" } : f
      )
    );
  };

  return (
    <div>
      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Fluxo de Caixa Realizado</span>
          <span className="kpi-value">{brl(cashflow.saldoAtual)}</span>
          <span className="kpi-sub">Recebido - Pago</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Contas a Receber</span>
          <span className="kpi-value">{brl(cashflow.aReceber)}</span>
          <span className="kpi-sub">Sinais e saldos pendentes</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Contas a Pagar</span>
          <span className="kpi-value">{brl(cashflow.aPagar)}</span>
          <span className="kpi-sub">Fornecedores / despesas em aberto</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Saldo Projetado</span>
          <span className="kpi-value">{brl(cashflow.saldoProjetado)}</span>
          <span className="kpi-sub">Considerando pendentes</span>
        </div>
      </div>

      <div className="admin-grid-2">
        <div className="admin-card">
          <h3>Lançamento Financeiro (Pagar / Receber)</h3>
          <form onSubmit={handleAddEntry}>
            <div className="admin-form-grid">
              <div className="admin-field">
                <label>Tipo</label>
                <select className="admin-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option value="despesa">Despesa / Custo</option>
                  <option value="receita">Receita / Entrada</option>
                </select>
              </div>
              <div className="admin-field">
                <label>Categoria</label>
                <select className="admin-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="admin-field"><label>Descrição *</label><input className="admin-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required /></div>
              <div className="admin-field"><label>Valor (R$) *</label><input type="number" step="0.01" className="admin-input" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required /></div>
              <div className="admin-field"><label>Data / Vencimento</label><input type="date" className="admin-input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
              <div className="admin-field"><label>Parcela</label><input className="admin-input" value={form.installment} onChange={(e) => setForm({ ...form, installment: e.target.value })} placeholder="1/1 ou 1/3" /></div>
              <div className="admin-field">
                <label>Status</label>
                <select className="admin-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="Pago">Pago / Recebido</option>
                  <option value="Pendente">Pendente</option>
                </select>
              </div>
            </div>
            <button type="submit" className="btn-gold">Registrar Lançamento</button>
          </form>
        </div>

        <div className="admin-card">
          <h3>Calculadora de Preço de Venda (Com Custos Reais)</h3>
          <div className="admin-form-grid">
            <div className="admin-field"><label>Custo Camiseta (R$)</label><input type="number" step="0.01" className="admin-input" value={calc.shirtCost} onChange={(e) => setCalc({ ...calc, shirtCost: e.target.value })} /></div>
            <div className="admin-field"><label>Custo Estampa (R$)</label><input type="number" step="0.01" className="admin-input" value={calc.printCost} onChange={(e) => setCalc({ ...calc, printCost: e.target.value })} /></div>
            <div className="admin-field"><label>Frete/Emb. Unitário (R$)</label><input type="number" step="0.01" className="admin-input" value={calc.shippingPerUnit} onChange={(e) => setCalc({ ...calc, shippingPerUnit: e.target.value })} /></div>
            <div className="admin-field"><label>Comissão (%)</label><input type="number" step="0.1" className="admin-input" value={calc.commissionPct} onChange={(e) => setCalc({ ...calc, commissionPct: e.target.value })} /></div>
            <div className="admin-field"><label>Impostos (%)</label><input type="number" step="0.1" className="admin-input" value={calc.taxPct} onChange={(e) => setCalc({ ...calc, taxPct: e.target.value })} /></div>
            <div className="admin-field"><label>Margem Desejada (%)</label><input type="number" step="0.5" className="admin-input" value={calc.desiredMarginPct} onChange={(e) => setCalc({ ...calc, desiredMarginPct: e.target.value })} /></div>
          </div>
          {calcResult ? (
            <div style={{ background: "#141414", padding: 12, borderRadius: 10, border: "1px solid rgba(210,177,141,0.25)" }}>
              <div>Custo Direto Unitário: <strong>{brl(calcResult.baseCost)}</strong></div>
              <div style={{ fontSize: "1.1rem", marginTop: 4 }}>
                Preço de Venda Sugerido: <strong style={{ color: "#d2b18d" }}>{brl(calcResult.suggestedPrice)}</strong>
              </div>
              <div style={{ fontSize: "0.85rem", color: "#6ee787" }}>
                Lucro Líquido Estimado por Peça: {brl(calcResult.unitProfit)}
              </div>
            </div>
          ) : (
            <p style={{ color: "#a6a097", fontSize: "0.85rem" }}>Preencha seus custos reais acima para calcular o preço ideal.</p>
          )}
        </div>
      </div>

      {orders.length > 0 && (
        <div className="admin-card">
          <h3>Margem de Lucro por Pedido</h3>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Pedido</th><th>Cliente</th><th>Valor Total</th><th>Custos Informados</th><th>Lucro</th><th>Margem</th></tr>
              </thead>
              <tbody>
                {orders.map((o) => {
                  const costs = Number(o.shirtCost || 0) + Number(o.printCost || 0) + Number(o.shippingCost || 0) + Number(o.commissionCost || 0);
                  const profit = Number(o.total || 0) - costs;
                  const margin = Number(o.total || 0) > 0 ? (profit / Number(o.total)) * 100 : 0;
                  return (
                    <tr key={o.id}>
                      <td><strong>{o.id}</strong></td>
                      <td>{o.clientName}</td>
                      <td>{brl(o.total)}</td>
                      <td>{brl(costs)}</td>
                      <td><strong>{brl(profit)}</strong></td>
                      <td><span className={`pill ${margin >= 30 ? "pill-green" : "pill-yellow"}`}>{margin.toFixed(1)}%</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="admin-card">
        <h3>Movimentações Financeiras ({financeEntries.length})</h3>
        {financeEntries.length === 0 ? (
          <p style={{ color: "#a6a097", fontSize: "0.85rem" }}>Nenhum lançamento cadastrado ainda.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Data</th><th>Tipo</th><th>Categoria</th><th>Descrição</th><th>Parcela</th><th>Valor</th><th>Status</th></tr>
              </thead>
              <tbody>
                {financeEntries.map((f) => (
                  <tr key={f.id}>
                    <td>{f.date}</td>
                    <td><span className={`pill ${f.type === "receita" ? "pill-green" : "pill-red"}`}>{f.type}</span></td>
                    <td>{f.category}</td>
                    <td>{f.description}</td>
                    <td>{f.installment || "1/1"}</td>
                    <td><strong>{brl(f.amount)}</strong></td>
                    <td>
                      <button type="button" className="btn-outline" style={{ padding: "4px 8px", fontSize: "0.76rem", marginRight: 6 }} onClick={() => toggleStatus(f.id)}>
                        {f.status}
                      </button>
                      <button
                        type="button"
                        className="btn-danger"
                        style={{ padding: "4px 8px", fontSize: "0.74rem" }}
                        onClick={() => {
                          if (window.confirm(`Excluir lançamento "${f.description}"?`)) {
                            onSaveFinance(financeEntries.filter((x) => x.id !== f.id));
                          }
                        }}
                      >
                        ×
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

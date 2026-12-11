import { useMemo, useState } from "react";

const brl = (v) =>
  Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function DashboardOverview({
  orders = [],
  quotes = [],
  leads = [],
  financeEntries = [],
  adCampaigns = [],
  trafficEvents = [],
  goals = { monthlyRevenue: 15000, monthlyProfit: 6000, monthlyOrders: 20, maxCac: 80 },
  onSaveGoals,
}) {
  const [editingGoals, setEditingGoals] = useState(false);
  const [draftGoals, setDraftGoals] = useState(goals);

  const metrics = useMemo(() => {
    const now = new Date();
    const todayKey = now.toISOString().slice(0, 10);
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const yesterdayKey = yesterday.toISOString().slice(0, 10);

    const monthKey = now.toISOString().slice(0, 7);
    const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevMonthKey = prevMonthDate.toISOString().slice(0, 7);

    const validOrders = orders.filter((o) => o.status !== "Cancelado" && !o.isTestRecord);
    const validQuotes = quotes.filter((q) => !q.isTestRecord);
    const validFinance = financeEntries.filter((f) => !f.isTestRecord);
    const validLeads = leads.filter((l) => !l.isTestRecord);
    const closedToday = validOrders.filter((o) => (o.createdAt || "").slice(0, 10) === todayKey);
    const closedYesterday = validOrders.filter((o) => (o.createdAt || "").slice(0, 10) === yesterdayKey);
    const closedMonth = validOrders.filter((o) => (o.createdAt || "").slice(0, 7) === monthKey);
    const closedPrevMonth = validOrders.filter((o) => (o.createdAt || "").slice(0, 7) === prevMonthKey);

    const dailyRevenue = closedToday.reduce((s, o) => s + Number(o.total || 0), 0);
    const yesterdayRevenue = closedYesterday.reduce((s, o) => s + Number(o.total || 0), 0);
    const monthlyRevenue = closedMonth.reduce((s, o) => s + Number(o.total || 0), 0);
    const prevMonthRevenue = closedPrevMonth.reduce((s, o) => s + Number(o.total || 0), 0);

    // Custos diretos dos pedidos (camisetas + estampa + frete + comissao)
    const directCostsMonth = closedMonth.reduce(
      (s, o) =>
        s +
        Number(o.shirtCost || 0) +
        Number(o.printCost || 0) +
        Number(o.shippingCost || 0) +
        Number(o.commissionCost || 0),
      0
    );

    const adSpendMonth =
      adCampaigns
        .filter((c) => !c.month || c.month === monthKey)
        .reduce((s, c) => s + Number(c.spend || 0), 0) +
      validFinance
        .filter(
          (f) =>
            f.type === "despesa" &&
            f.category === "Anúncios" &&
            (f.date || "").slice(0, 7) === monthKey
        )
        .reduce((s, f) => s + Number(f.amount || 0), 0);

    const operationalExpensesMonth = validFinance
      .filter(
        (f) =>
          f.type === "despesa" &&
          f.category !== "Anúncios" &&
          (f.date || "").slice(0, 7) === monthKey
      )
      .reduce((s, f) => s + Number(f.amount || 0), 0);

    const grossProfitMonth = monthlyRevenue - directCostsMonth;
    const netProfitMonth = grossProfitMonth - adSpendMonth - operationalExpensesMonth;

    // Visitantes reais estimados (sem bots e sem acessos de teste)
    const realEventsMonth = trafficEvents.filter(
      (ev) => !ev.isBot && !ev.isTestAccess && (ev.timestamp || "").slice(0, 7) === monthKey
    );
    const uniqueRealVisitors = new Set(
      realEventsMonth.map((ev) => ev.visitorId || ev.visitorHash || ev.id)
    ).size;

    const newClientsMonth = validLeads.filter((l) => (l.createdAt || "").slice(0, 7) === monthKey).length;
    const pendingQuotes = validQuotes.filter((q) => q.status === "Pendente" || q.status === "Enviado");

    const avgTicket = closedMonth.length > 0 ? monthlyRevenue / closedMonth.length : null;
    const cac = closedMonth.length > 0 && adSpendMonth > 0 ? adSpendMonth / closedMonth.length : null;
    const roas = adSpendMonth > 0 ? monthlyRevenue / adSpendMonth : null;

    // Produtos mais procurados (orcamentos + cliques/views no site)
    const productCounts = {};
    for (const q of quotes) {
      if (q.product) productCounts[q.product] = (productCounts[q.product] || 0) + 1;
    }
    for (const ev of trafficEvents) {
      if (!ev.isBot && !ev.isTestAccess && ev.product) {
        productCounts[ev.product] = (productCounts[ev.product] || 0) + 1;
      }
    }
    const topProducts = Object.entries(productCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    return {
      dailyRevenue,
      yesterdayRevenue,
      monthlyRevenue,
      prevMonthRevenue,
      directCostsMonth,
      operationalExpensesMonth,
      grossProfitMonth,
      netProfitMonth,
      adSpendMonth,
      uniqueRealVisitors,
      newClientsMonth,
      pendingQuotesCount: pendingQuotes.length,
      closedOrdersMonth: closedMonth.length,
      avgTicket,
      cac,
      roas,
      topProducts,
    };
  }, [orders, quotes, leads, financeEntries, adCampaigns, trafficEvents]);

  const pct = (val, target) => {
    if (!target || target <= 0) return 0;
    return Math.min(100, Math.round((val / target) * 100));
  };

  return (
    <div>
      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Faturamento Diário</span>
          <span className="kpi-value">{brl(metrics.dailyRevenue)}</span>
          <span className="kpi-sub">Ontem: {brl(metrics.yesterdayRevenue)}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Faturamento Mensal</span>
          <span className="kpi-value">{brl(metrics.monthlyRevenue)}</span>
          <span className="kpi-sub">Mês anterior: {brl(metrics.prevMonthRevenue)}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Lucro Bruto (Mês)</span>
          <span className="kpi-value">{brl(metrics.grossProfitMonth)}</span>
          <span className="kpi-sub">Receita - custos diretos</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Lucro Líquido (Mês)</span>
          <span className="kpi-value">{brl(metrics.netProfitMonth)}</span>
          <span className="kpi-sub">Após anúncios e despesas</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Investimento em Anúncios</span>
          <span className="kpi-value">{brl(metrics.adSpendMonth)}</span>
          <span className="kpi-sub">Google Ads / campanhas</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Visitantes Reais Estimados</span>
          <span className="kpi-value">{metrics.uniqueRealVisitors}</span>
          <span className="kpi-sub">Exclui robôs e testes</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Novos Clientes (Mês)</span>
          <span className="kpi-value">{metrics.newClientsMonth}</span>
          <span className="kpi-sub">Cadastrados no CRM</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Orçamentos Pendentes</span>
          <span className="kpi-value">{metrics.pendingQuotesCount}</span>
          <span className="kpi-sub">Aguardando aprovação</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Pedidos Fechados (Mês)</span>
          <span className="kpi-value">{metrics.closedOrdersMonth}</span>
          <span className="kpi-sub">Meta: {goals.monthlyOrders} pedidos</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Ticket Médio</span>
          <span className="kpi-value">
            {metrics.avgTicket !== null ? brl(metrics.avgTicket) : "Sem dados"}
          </span>
          <span className="kpi-sub">Baseado em pedidos reais</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">CAC (Custo por Cliente)</span>
          <span className="kpi-value">
            {metrics.cac !== null ? brl(metrics.cac) : "Indisponível"}
          </span>
          <span className="kpi-sub">Meta máx.: {brl(goals.maxCac)}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">ROAS (Retorno Ads)</span>
          <span className="kpi-value">
            {metrics.roas !== null ? `${metrics.roas.toFixed(2)}x` : "Indisponível"}
          </span>
          <span className="kpi-sub">Receita / investimento</span>
        </div>
      </div>

      <div className="admin-card">
        <h2>Raio-X Financeiro do Mês (Dados Reais)</h2>
        {(() => {
          const maxBar = Math.max(
            1,
            metrics.monthlyRevenue,
            metrics.directCostsMonth + metrics.adSpendMonth + metrics.operationalExpensesMonth,
            Math.abs(metrics.netProfitMonth)
          );
          const bars = [
            { label: "Faturamento", value: metrics.monthlyRevenue, color: "#d2b18d" },
            { label: "Custos Diretos", value: metrics.directCostsMonth, color: "#e87528" },
            { label: "Anúncios", value: metrics.adSpendMonth, color: "#f2cc45" },
            { label: "Despesas Op.", value: metrics.operationalExpensesMonth, color: "#ff8e8e" },
            { label: "Lucro Líquido", value: Math.max(0, metrics.netProfitMonth), color: "#6ee787" },
          ];
          return (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {bars.map((b) => (
                <div key={b.label}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.84rem", marginBottom: 4 }}>
                    <span>{b.label}</span>
                    <strong>{brl(b.value)}</strong>
                  </div>
                  <div className="progress-bar">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${Math.min(100, Math.round((b.value / maxBar) * 100))}%`,
                        background: b.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          );
        })()}
      </div>

      <div className="admin-grid-2">
        <div className="admin-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2>Metas Comerciais do Mês</h2>
            <button
              type="button"
              className="btn-outline"
              onClick={() => {
                setDraftGoals(goals);
                setEditingGoals((v) => !v);
              }}
            >
              {editingGoals ? "Cancelar" : "Editar metas"}
            </button>
          </div>

          {editingGoals ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSaveGoals({
                  monthlyRevenue: Number(draftGoals.monthlyRevenue) || 0,
                  monthlyProfit: Number(draftGoals.monthlyProfit) || 0,
                  monthlyOrders: Number(draftGoals.monthlyOrders) || 0,
                  maxCac: Number(draftGoals.maxCac) || 0,
                });
                setEditingGoals(false);
              }}
            >
              <div className="admin-form-grid">
                <div className="admin-field">
                  <label>Meta de Faturamento (R$)</label>
                  <input
                    type="number"
                    className="admin-input"
                    value={draftGoals.monthlyRevenue}
                    onChange={(e) => setDraftGoals({ ...draftGoals, monthlyRevenue: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>Meta de Lucro Líquido (R$)</label>
                  <input
                    type="number"
                    className="admin-input"
                    value={draftGoals.monthlyProfit}
                    onChange={(e) => setDraftGoals({ ...draftGoals, monthlyProfit: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>Meta de Pedidos</label>
                  <input
                    type="number"
                    className="admin-input"
                    value={draftGoals.monthlyOrders}
                    onChange={(e) => setDraftGoals({ ...draftGoals, monthlyOrders: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>CAC Máximo (R$)</label>
                  <input
                    type="number"
                    className="admin-input"
                    value={draftGoals.maxCac}
                    onChange={(e) => setDraftGoals({ ...draftGoals, maxCac: e.target.value })}
                  />
                </div>
              </div>
              <button type="submit" className="btn-gold">Salvar Metas</button>
            </form>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.86rem" }}>
                  <span>Faturamento: {brl(metrics.monthlyRevenue)} / {brl(goals.monthlyRevenue)}</span>
                  <strong>{pct(metrics.monthlyRevenue, goals.monthlyRevenue)}%</strong>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${pct(metrics.monthlyRevenue, goals.monthlyRevenue)}%` }} />
                </div>
              </div>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.86rem" }}>
                  <span>Lucro Líquido: {brl(metrics.netProfitMonth)} / {brl(goals.monthlyProfit)}</span>
                  <strong>{pct(metrics.netProfitMonth, goals.monthlyProfit)}%</strong>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${pct(metrics.netProfitMonth, goals.monthlyProfit)}%` }} />
                </div>
              </div>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.86rem" }}>
                  <span>Pedidos Fechados: {metrics.closedOrdersMonth} / {goals.monthlyOrders}</span>
                  <strong>{pct(metrics.closedOrdersMonth, goals.monthlyOrders)}%</strong>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${pct(metrics.closedOrdersMonth, goals.monthlyOrders)}%` }} />
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="admin-card">
          <h2>Produtos Mais Procurados</h2>
          {metrics.topProducts.length === 0 ? (
            <p style={{ color: "#a6a097", fontSize: "0.88rem" }}>
              Ainda sem interações registradas no catálogo ou orçamentos. Os dados aparecerão automaticamente conforme visitantes e cotações forem registrados.
            </p>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Produto</th>
                    <th>Interesses / Orçamentos</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.topProducts.map(([name, count]) => (
                    <tr key={name}>
                      <td><strong>{name}</strong></td>
                      <td><span className="pill">{count}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

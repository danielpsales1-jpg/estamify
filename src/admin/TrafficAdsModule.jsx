import { useMemo, useState } from "react";
import { isTestAccessEnabled, setTestAccessEnabled } from "../lib/tracking.js";

const brl = (v) =>
  Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function TrafficAdsModule({
  trafficEvents = [],
  adCampaigns = [],
  onSaveAdCampaigns,
  integrations = {},
  quotes = [],
  orders = [],
}) {
  const [isTestDevice, setIsTestDevice] = useState(isTestAccessEnabled());
  const [filterMode, setFilterMode] = useState("real"); // real | all | bots | test
  const [newCamp, setNewCamp] = useState({
    name: "",
    keyword: "",
    location: "Mogi das Cruzes e Alto Tietê",
    schedule: "08h-20h",
    spend: "",
    clicks: "",
    impressions: "",
    quotesCount: "",
    salesCount: "",
    revenue: "",
  });

  const stats = useMemo(() => {
    const bots = trafficEvents.filter((e) => e.isBot);
    const tests = trafficEvents.filter((e) => e.isTestAccess && !e.isBot);
    const real = trafficEvents.filter((e) => !e.isBot && !e.isTestAccess);

    const active =
      filterMode === "real"
        ? real
        : filterMode === "bots"
          ? bots
          : filterMode === "test"
            ? tests
            : trafficEvents;

    const visitors = new Set(active.map((e) => e.visitorId || e.visitorHash || e.id)).size;
    const returningVisitors = new Set(
      active.filter((e) => e.isReturning).map((e) => e.visitorId || e.visitorHash || e.id)
    ).size;
    const whatsappClicks = active.filter((e) => e.type === "whatsapp_click").length;
    const productViews = active.filter((e) => e.type === "product_view").length;
    const pageViews = active.filter((e) => e.type === "page_view").length;

    const durations = active.map((e) => Number(e.durationSec || 0)).filter((d) => d > 0);
    const avgDuration =
      durations.length > 0
        ? Math.round(durations.reduce((s, d) => s + d, 0) / durations.length)
        : null;

    // Taxa de abandono: sessoes com apenas 1 evento e sem clique no WhatsApp
    const sessionsMap = new Map();
    for (const ev of active) {
      const sid = ev.sessionId || ev.id;
      if (!sessionsMap.has(sid)) sessionsMap.set(sid, []);
      sessionsMap.get(sid).push(ev);
    }
    let bounced = 0;
    for (const evs of sessionsMap.values()) {
      const hasConversion = evs.some((x) => x.type === "whatsapp_click" || x.type === "quote_created");
      if (evs.length <= 1 && !hasConversion) bounced++;
    }
    const bounceRate =
      sessionsMap.size > 0 ? Math.round((bounced / sessionsMap.size) * 100) : null;

    const countBy = (fn) => {
      const m = {};
      for (const ev of active) {
        const k = fn(ev) || "Indisponível";
        m[k] = (m[k] || 0) + 1;
      }
      return Object.entries(m).sort((a, b) => b[1] - a[1]);
    };

    return {
      totalAll: trafficEvents.length,
      botsCount: bots.length,
      testsCount: tests.length,
      realCount: real.length,
      visitors,
      returningVisitors,
      uniqueNew: Math.max(0, visitors - returningVisitors),
      pageViews,
      productViews,
      whatsappClicks,
      avgDuration,
      bounceRate,
      origins: countBy((e) => e.origin),
      cities: countBy((e) => (e.city ? `${e.city}${e.region ? `/${e.region}` : ""}` : "Indisponível (local/sem geo)")),
      devices: countBy((e) => `${e.device || "?"} • ${e.browser || "?"}`),
      pages: countBy((e) => e.path),
    };
  }, [trafficEvents, filterMode]);

  const adsAnalysis = useMemo(() => {
    return adCampaigns.map((c) => {
      const spend = Number(c.spend || 0);
      const qCount = Number(c.quotesCount || 0);
      const sCount = Number(c.salesCount || 0);
      const rev = Number(c.revenue || 0);
      const costPerQuote = qCount > 0 ? spend / qCount : null;
      const costPerSale = sCount > 0 ? spend / sCount : null;
      const roas = spend > 0 ? rev / spend : null;
      const isWaste = spend >= 50 && qCount === 0 && sCount === 0;
      const highSpendAlert = spend >= 300 && (roas === null || roas < 2);
      return { ...c, costPerQuote, costPerSale, roas, isWaste, highSpendAlert };
    });
  }, [adCampaigns]);

  const handleCsvImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) return;
    const sep = lines[0].includes(";") ? ";" : ",";
    const headers = lines[0].split(sep).map((h) => h.trim().toLowerCase());
    const imported = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(sep).map((c) => c.trim().replace(/^"|"$/g, ""));
      const get = (keys) => {
        const idx = headers.findIndex((h) => keys.some((k) => h.includes(k)));
        return idx >= 0 ? cols[idx] : "";
      };
      const name = get(["campanha", "campaign"]) || `Campanha ${i}`;
      const keyword = get(["palavra", "keyword", "termo"]) || "";
      const spend = Number(String(get(["custo", "cost", "spend"]) || "0").replace(",", ".")) || 0;
      const clicks = Number(get(["cliques", "clicks"]) || 0) || 0;
      const impressions = Number(get(["impressoes", "impressões", "impressions"]) || 0) || 0;
      const conv = Number(String(get(["convers", "conversions"]) || "0").replace(",", ".")) || 0;
      imported.push({
        id: `camp_${Date.now()}_${i}`,
        name,
        keyword,
        location: get(["local", "location"]) || "Brasil",
        schedule: "Importado CSV",
        spend,
        clicks,
        impressions,
        quotesCount: Math.round(conv),
        salesCount: 0,
        revenue: 0,
      });
    }
    if (imported.length > 0) {
      onSaveAdCampaigns([...imported, ...adCampaigns]);
    }
    e.target.value = "";
  };

  const toggleTestDevice = () => {
    const next = !isTestDevice;
    setTestAccessEnabled(next);
    setIsTestDevice(next);
  };

  const negativeKeywordSuggestions = [
    "grátis / gratuito",
    "como fazer em casa",
    "curso de silk",
    "molde gratis",
    "1 unidade / varejo unitário",
    "camiseta usada / brechó",
    "vaga de emprego estamparia",
  ];

  return (
    <div>
      <div className="admin-card">
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
          <div>
            <h2>Inteligência de Tráfego Real</h2>
            <p style={{ margin: 0, color: "#a6a097", fontSize: "0.85rem" }}>
              Privacidade LGPD ativa (IPs anonimizados via SHA-256). Dados indisponíveis em localhost são identificados transparentemente.
            </p>
          </div>
          <div className="admin-actions-row">
            <button type="button" className={isTestDevice ? "btn-gold" : "btn-outline"} onClick={toggleTestDevice}>
              {isTestDevice ? "Dispositivo marcado como TESTE" : "Marcar este dispositivo como teste"}
            </button>
            <select
              className="admin-select"
              style={{ width: "auto" }}
              value={filterMode}
              onChange={(e) => setFilterMode(e.target.value)}
            >
              <option value="real">Somente Visitantes Reais ({stats.realCount})</option>
              <option value="all">Todos os Eventos ({stats.totalAll})</option>
              <option value="bots">Prováveis Robôs ({stats.botsCount})</option>
              <option value="test">Acessos de Teste ({stats.testsCount})</option>
            </select>
          </div>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Visitantes Únicos / Recorrentes</span>
          <span className="kpi-value">{stats.visitors}</span>
          <span className="kpi-sub">Novos: {stats.uniqueNew} • Recorrentes: {stats.returningVisitors}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Cliques no WhatsApp</span>
          <span className="kpi-value">{stats.whatsappClicks}</span>
          <span className="kpi-sub">Visualizações de produto: {stats.productViews}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Tempo Médio de Permanência</span>
          <span className="kpi-value">{stats.avgDuration !== null ? `${stats.avgDuration}s` : "Sem dados"}</span>
          <span className="kpi-sub">Medido ao sair/navegar</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Taxa de Abandono</span>
          <span className="kpi-value">{stats.bounceRate !== null ? `${stats.bounceRate}%` : "Sem dados"}</span>
          <span className="kpi-sub">Sessões sem interação/conversão</span>
        </div>
      </div>

      <div className="admin-card">
        <h3>Funil Completo de Conversão</h3>
        <div className="kpi-grid" style={{ marginBottom: 0 }}>
          <div className="kpi-card">
            <span className="kpi-label">1. Page Views</span>
            <span className="kpi-value">{stats.pageViews}</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">2. Interesse em Produto</span>
            <span className="kpi-value">{stats.productViews}</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">3. Cliques WhatsApp</span>
            <span className="kpi-value">{stats.whatsappClicks}</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">4. Orçamentos Gerados</span>
            <span className="kpi-value">{quotes.length}</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">5. Pedidos Fechados</span>
            <span className="kpi-value">{orders.length}</span>
          </div>
        </div>
      </div>

      <div className="admin-grid-2">
        <div className="admin-card">
          <h3>Origem dos Visitantes (UTM / GCLID / Parceiros)</h3>
          {stats.origins.length === 0 ? (
            <p style={{ color: "#a6a097", fontSize: "0.85rem" }}>Nenhum acesso registrado neste filtro ainda.</p>
          ) : (
            <table className="admin-table">
              <thead><tr><th>Origem</th><th>Eventos</th></tr></thead>
              <tbody>
                {stats.origins.slice(0, 8).map(([k, v]) => (
                  <tr key={k}><td>{k}</td><td><strong>{v}</strong></td></tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="admin-card">
          <h3>Cidade / Região & Dispositivos</h3>
          <table className="admin-table">
            <thead><tr><th>Localização (Vercel Geo)</th><th>Eventos</th></tr></thead>
            <tbody>
              {stats.cities.slice(0, 5).map(([k, v]) => (
                <tr key={k}><td>{k}</td><td><strong>{v}</strong></td></tr>
              ))}
            </tbody>
          </table>
          <h4 style={{ marginTop: 14, marginBottom: 6, fontSize: "0.9rem" }}>Dispositivo & Navegador</h4>
          <table className="admin-table">
            <tbody>
              {stats.devices.slice(0, 5).map(([k, v]) => (
                <tr key={k}><td>{k}</td><td><strong>{v}</strong></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="admin-card">
        <h2>Auditoria: Google Tag Manager, GA4, Search Console & Google Ads</h2>
        <div className="kpi-grid">
          <div className="kpi-card">
            <span className="kpi-label">GTM (GTM-W3KCMQHZ)</span>
            <span className="kpi-sub">{integrations.gtm?.status || "Ativo no HTML"}</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Vercel Analytics</span>
            <span className="kpi-sub">{integrations.vercelAnalytics?.status || "Ativo"}</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">GA4 Measurement Protocol</span>
            <span className="kpi-sub">{integrations.ga4MeasurementProtocol?.status || "Verificando..."}</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Google Ads / Data Manager</span>
            <span className="kpi-sub">{integrations.googleAds?.status || "Somente leitura"}</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Google Search Console</span>
            <span className="kpi-sub">{integrations.searchConsole?.status || "Verificando..."}</span>
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 10, alignItems: "center", marginBottom: 12 }}>
          <h3 style={{ margin: 0 }}>Campanhas, Custo por Orçamento/Venda & Desperdício</h3>
          <label className="btn-outline" style={{ cursor: "pointer" }}>
            Importar CSV do Google Ads
            <input type="file" accept=".csv" onChange={handleCsvImport} style={{ display: "none" }} />
          </label>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newCamp.name) return;
            onSaveAdCampaigns([
              { id: `camp_${Date.now()}`, ...newCamp, spend: Number(newCamp.spend || 0), clicks: Number(newCamp.clicks || 0), quotesCount: Number(newCamp.quotesCount || 0), salesCount: Number(newCamp.salesCount || 0), revenue: Number(newCamp.revenue || 0) },
              ...adCampaigns,
            ]);
            setNewCamp({ ...newCamp, name: "", keyword: "", spend: "", clicks: "", quotesCount: "", salesCount: "", revenue: "" });
          }}
        >
          <div className="admin-form-grid">
            <div className="admin-field"><label>Campanha</label><input className="admin-input" value={newCamp.name} onChange={(e) => setNewCamp({ ...newCamp, name: e.target.value })} placeholder="Ex: Search Camisetas Mogi" required /></div>
            <div className="admin-field"><label>Palavra-chave</label><input className="admin-input" value={newCamp.keyword} onChange={(e) => setNewCamp({ ...newCamp, keyword: e.target.value })} placeholder="camisetas personalizadas" /></div>
            <div className="admin-field"><label>Gasto (R$)</label><input type="number" step="0.01" className="admin-input" value={newCamp.spend} onChange={(e) => setNewCamp({ ...newCamp, spend: e.target.value })} /></div>
            <div className="admin-field"><label>Orçamentos</label><input type="number" className="admin-input" value={newCamp.quotesCount} onChange={(e) => setNewCamp({ ...newCamp, quotesCount: e.target.value })} /></div>
            <div className="admin-field"><label>Vendas</label><input type="number" className="admin-input" value={newCamp.salesCount} onChange={(e) => setNewCamp({ ...newCamp, salesCount: e.target.value })} /></div>
            <div className="admin-field"><label>Receita Gerada (R$)</label><input type="number" step="0.01" className="admin-input" value={newCamp.revenue} onChange={(e) => setNewCamp({ ...newCamp, revenue: e.target.value })} /></div>
          </div>
          <button type="submit" className="btn-gold">Registrar Campanha (Somente Análise)</button>
        </form>

        {adsAnalysis.length > 0 && (
          <div className="admin-table-wrap" style={{ marginTop: 14 }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Campanha / Palavra</th>
                  <th>Gasto</th>
                  <th>Custo/Orç.</th>
                  <th>Custo/Venda</th>
                  <th>ROAS</th>
                  <th>Status / Alerta</th>
                </tr>
              </thead>
              <tbody>
                {adsAnalysis.map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.name}</strong><br /><small style={{ color: "#a6a097" }}>{c.keyword || "-"} • {c.location}</small></td>
                    <td>{brl(c.spend)}</td>
                    <td>{c.costPerQuote !== null ? brl(c.costPerQuote) : "Sem orç."}</td>
                    <td>{c.costPerSale !== null ? brl(c.costPerSale) : "Sem venda"}</td>
                    <td>{c.roas !== null ? `${c.roas.toFixed(2)}x` : "-"}</td>
                    <td>
                      {c.isWaste && <span className="pill pill-red">Desperdício (0 conv.)</span>}
                      {c.highSpendAlert && <span className="pill pill-yellow">Alerta gasto alto</span>}
                      {!c.isWaste && !c.highSpendAlert && <span className="pill pill-green">Saudável</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div style={{ marginTop: 16 }}>
          <h4 style={{ marginBottom: 6 }}>Sugestões de Palavras-Chave Negativas para Estamparia B2B/Eventos</h4>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {negativeKeywordSuggestions.map((kw) => (
              <span key={kw} className="pill">{kw}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

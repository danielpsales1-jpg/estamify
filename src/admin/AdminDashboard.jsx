import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  Bot,
  DollarSign,
  Factory,
  FileText,
  Handshake,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Users,
  X,
} from "lucide-react";
import "./adminStyles.css";
import AdminAuthGate from "./AdminAuthGate.jsx";
import DashboardOverview from "./DashboardOverview.jsx";
import TrafficAdsModule from "./TrafficAdsModule.jsx";
import CrmModule from "./CrmModule.jsx";
import QuotesModule from "./QuotesModule.jsx";
import FinanceModule from "./FinanceModule.jsx";
import ProductionModule from "./ProductionModule.jsx";
import AiMarketingModule from "./AiMarketingModule.jsx";
import PartnersSecurityModule from "./PartnersSecurityModule.jsx";
import AssistantAdminModule from "./AssistantAdminModule.jsx";
import {
  appendAuditLog,
  fetchCollection,
  saveCollection,
} from "../lib/storageClient.js";
import { getLocalTrafficEvents, trackEvent } from "../lib/tracking.js";

const TABS = [
  { id: "overview", label: "Visão Geral", icon: LayoutDashboard },
  { id: "traffic", label: "Tráfego & Ads", icon: BarChart3 },
  { id: "crm", label: "CRM & WhatsApp", icon: Users },
  { id: "quotes", label: "Orçamentos", icon: FileText },
  { id: "finance", label: "Financeiro", icon: DollarSign },
  { id: "production", label: "Produção", icon: Factory },
  { id: "ai", label: "IA & Marketing", icon: Bot },
  { id: "assistant", label: "Assistente 24h", icon: MessageSquareText },
  { id: "partners", label: "Parceiros & LGPD", icon: Handshake },
];

export default function AdminDashboard({ onNavigatePublic }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [storageMode, setStorageMode] = useState("local-browser");
  const [integrations, setIntegrations] = useState({});

  const [leads, setLeads] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [orders, setOrders] = useState([]);
  const [financeEntries, setFinanceEntries] = useState([]);
  const [adCampaigns, setAdCampaigns] = useState([]);
  const [partners, setPartners] = useState([]);
  const [partnerPayouts, setPartnerPayouts] = useState([]);
  const [goals, setGoals] = useState({
    monthlyRevenue: 15000,
    monthlyProfit: 6000,
    monthlyOrders: 20,
    maxCac: 80,
  });
  const [reviews, setReviews] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [assistantKb, setAssistantKb] = useState([]);
  const [assistantStats, setAssistantStats] = useState({ totalSessions: 0, totalMessages: 0, opportunitiesGenerated: 0 });
  const [trafficEvents, setTrafficEvents] = useState([]);
  const [prefillLead, setPrefillLead] = useState(null);

  const loadAll = useCallback(async () => {
    const [l, q, o, f, a, p, pp, g, r, al, akb, ast] = await Promise.all([
      fetchCollection("crm_leads", []),
      fetchCollection("quotes", []),
      fetchCollection("orders", []),
      fetchCollection("finance_entries", []),
      fetchCollection("ad_campaigns", []),
      fetchCollection("partners", []),
      fetchCollection("partner_payouts", []),
      fetchCollection("goals", { monthlyRevenue: 15000, monthlyProfit: 6000, monthlyOrders: 20, maxCac: 80 }),
      fetchCollection("reviews", []),
      fetchCollection("audit_logs", []),
      fetchCollection("assistant_kb", []),
      fetchCollection("assistant_stats", { totalSessions: 0, totalMessages: 0, opportunitiesGenerated: 0 }),
    ]);

    setLeads(l.data);
    setQuotes(q.data);
    setOrders(o.data);
    setFinanceEntries(f.data);
    setAdCampaigns(a.data);
    setPartners(p.data);
    setPartnerPayouts(pp.data);
    setGoals(g.data);
    setReviews(r.data);
    setAuditLogs(al.data);
    if (Array.isArray(akb.data) && akb.data.length > 0) {
      setAssistantKb(akb.data);
    } else {
      fetch("/api/assistant").then((res) => (res.ok ? res.json() : null)).then((d) => {
        if (d?.knowledgeBase) setAssistantKb(d.knowledgeBase);
      }).catch(() => {});
    }
    setAssistantStats(ast.data);
    setStorageMode(l.storageMode);

    // Trafego (combina servidor /api/track + espelho local)
    const localEvs = getLocalTrafficEvents();
    try {
      const trRes = await fetch("/api/track", { cache: "no-store", credentials: "include" });
      if (trRes.ok) {
        const trJson = await trRes.json();
        const serverEvs = Array.isArray(trJson.events) ? trJson.events : [];
        setTrafficEvents(serverEvs.length >= localEvs.length ? serverEvs : localEvs);
      } else {
        setTrafficEvents(localEvs);
      }
    } catch {
      setTrafficEvents(localEvs);
    }

    try {
      const intRes = await fetch("/api/integrations", {
        credentials: "include",
        cache: "no-store",
      });
      if (intRes.ok) {
        const intJson = await intRes.json();
        setIntegrations(intJson.integrations || {});
      }
    } catch {
      // ignore offline
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const updateAndLog = (key, setter, entityName, summary) => async (next) => {
    setter(next);
    const res = await saveCollection(key, next);
    if (res?.storageMode) setStorageMode(res.storageMode);
    const nextLogs = appendAuditLog("update", entityName, summary);
    setAuditLogs(nextLogs);
  };

  const handleApproveQuote = async (quote) => {
    const nextQuotes = quotes.map((q) => (q.id === quote.id ? { ...q, status: "Aprovado" } : q));
    await updateAndLog("quotes", setQuotes, "Orçamentos", `Orçamento ${quote.id} aprovado (${quote.clientName})`)({ ...nextQuotes });
    setQuotes(nextQuotes);
    saveCollection("quotes", nextQuotes);

    const now = new Date().toISOString();
    const totalVal = Number(quote.total || 0);
    const depositPct = Math.min(100, Math.max(0, Number(quote.depositPercent ?? 50)));
    const depositVal = Number(((totalVal * depositPct) / 100).toFixed(2));
    const balanceVal = Number((totalVal - depositVal).toFixed(2));

    const newOrder = {
      id: `PED-${Date.now().toString().slice(-6)}`,
      quoteId: quote.id,
      clientName: quote.clientName,
      product: quote.product,
      quantity: quote.quantity,
      sizesBreakdown: quote.sizesBreakdown,
      technique: quote.technique,
      total: totalVal,
      depositPercent: depositPct,
      shirtCost: 0,
      printCost: 0,
      shippingCost: Number(quote.shipping || 0),
      commissionCost: 0,
      artApproved: false,
      isTestRecord: Boolean(quote.isTestRecord),
      stage: "Aprovação da arte",
      paymentStatus: depositPct === 100 ? "Quitado" : depositPct > 0 ? "Sinal Pago" : "Pendente",
      deliveryType: "A definir",
      createdAt: now,
      history: [{ date: now, text: `Pedido gerado a partir do orçamento ${quote.id} (Sinal ${depositPct}%).` }],
    };
    const nextOrders = [newOrder, ...orders];
    setOrders(nextOrders);
    saveCollection("orders", nextOrders);

    const newFinEntries = [];
    if (depositVal > 0) {
      newFinEntries.push({
        id: `fin_sinal_${Date.now()}`,
        type: "receita",
        category: depositPct === 100 ? "Receita de Pedido" : "Sinal de Pedido",
        description: `${depositPct === 100 ? "Pagamento 100%" : `Sinal ${depositPct}%`} - ${quote.clientName} (${newOrder.id})`,
        amount: depositVal,
        date: now.slice(0, 10),
        installment: balanceVal > 0 ? "1/2" : "1/1",
        status: "Pago",
        isTestRecord: Boolean(quote.isTestRecord),
      });
    }
    if (balanceVal > 0) {
      newFinEntries.push({
        id: `fin_saldo_${Date.now() + 1}`,
        type: "receita",
        category: "Saldo de Pedido",
        description: `Saldo ${100 - depositPct}% - ${quote.clientName} (${newOrder.id})`,
        amount: balanceVal,
        date: now.slice(0, 10),
        installment: depositVal > 0 ? "2/2" : "1/1",
        status: "Pendente",
        isTestRecord: Boolean(quote.isTestRecord),
      });
    }
    const nextFin = [...newFinEntries, ...financeEntries];
    setFinanceEntries(nextFin);
    saveCollection("finance_entries", nextFin);

    trackEvent("order_closed", { product: quote.product, value: quote.total, label: newOrder.id });
    setAuditLogs(appendAuditLog("approve", "Pedido", `Orçamento ${quote.id} convertido em ${newOrder.id}`));
    setActiveTab("production");
  };

  return (
    <AdminAuthGate onNavigatePublic={onNavigatePublic}>
      {({ handleLogout }) => (
        <div>
          <div className="mobile-admin-bar">
            <span className="admin-brand-title">
              Estamify<span>.</span> Pro
            </span>
            <button type="button" className="btn-outline" onClick={() => setMobileMenuOpen((v) => !v)}>
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>

          <div className="admin-shell">
            <aside className={`admin-sidebar ${mobileMenuOpen ? "open-mobile" : ""}`}>
              <div className="admin-brand">
                <span className="admin-brand-title">
                  Estamify<span>.</span> Pro
                </span>
                <span className="admin-badge">360°</span>
              </div>

              <nav className="admin-nav">
                {TABS.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      className={`admin-nav-btn ${activeTab === tab.id ? "active" : ""}`}
                      onClick={() => {
                        setActiveTab(tab.id);
                        setMobileMenuOpen(false);
                      }}
                    >
                      <Icon size={17} />
                      {tab.label}
                    </button>
                  );
                })}
              </nav>

              <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
                <button type="button" className="btn-outline" onClick={onNavigatePublic}>
                  Ver Site Público
                </button>
                <button type="button" className="btn-danger" onClick={handleLogout} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                  <LogOut size={15} /> Sair
                </button>
              </div>
            </aside>

            <main className="admin-main">
              <div className="admin-topbar">
                <div>
                  <h1>{TABS.find((t) => t.id === activeTab)?.label}</h1>
                  <p className="admin-topbar-sub">
                    Central de Inteligência Comercial 360° • Banco de Dados:{" "}
                    <strong>
                      {storageMode === "supabase"
                        ? "Supabase (Nuvem Conectada)"
                        : storageMode === "vercel-kv"
                          ? "Vercel KV (Nuvem Conectada)"
                          : "Nuvem não conectada (configure SUPABASE_URL na Vercel)"}
                    </strong>
                  </p>
                </div>
                <div className="admin-actions-row">
                  <button type="button" className="btn-outline" onClick={loadAll}>
                    Atualizar Dados
                  </button>
                  <button type="button" className="btn-gold" onClick={() => setActiveTab("quotes")}>
                    + Novo Orçamento
                  </button>
                </div>
              </div>

              {activeTab === "overview" && (
                <DashboardOverview
                  orders={orders}
                  quotes={quotes}
                  leads={leads}
                  financeEntries={financeEntries}
                  adCampaigns={adCampaigns}
                  trafficEvents={trafficEvents}
                  goals={goals}
                  onSaveGoals={(g) => updateAndLog("goals", setGoals, "Metas", "Metas comerciais atualizadas")(g)}
                />
              )}

              {activeTab === "traffic" && (
                <TrafficAdsModule
                  trafficEvents={trafficEvents}
                  adCampaigns={adCampaigns}
                  onSaveAdCampaigns={(c) => updateAndLog("ad_campaigns", setAdCampaigns, "Google Ads", "Campanhas atualizadas")(c)}
                  integrations={integrations}
                  quotes={quotes}
                  orders={orders}
                />
              )}

              {activeTab === "crm" && (
                <CrmModule
                  leads={leads}
                  orders={orders}
                  integrations={integrations}
                  onSaveLeads={(l) => updateAndLog("crm_leads", setLeads, "CRM", "Lista de clientes atualizada")(l)}
                  onOpenQuoteForLead={(lead) => {
                    setPrefillLead(lead);
                    setActiveTab("quotes");
                  }}
                />
              )}

              {activeTab === "quotes" && (
                <QuotesModule
                  quotes={quotes}
                  leads={leads}
                  prefillLead={prefillLead}
                  onClearPrefill={() => setPrefillLead(null)}
                  onSaveQuotes={(q) => updateAndLog("quotes", setQuotes, "Orçamentos", "Orçamento salvo/atualizado")(q)}
                  onApproveQuote={handleApproveQuote}
                />
              )}

              {activeTab === "finance" && (
                <FinanceModule
                  financeEntries={financeEntries}
                  orders={orders}
                  onSaveFinance={(f) => updateAndLog("finance_entries", setFinanceEntries, "Financeiro", "Lançamento financeiro atualizado")(f)}
                />
              )}

              {activeTab === "production" && (
                <ProductionModule
                  orders={orders}
                  onSaveOrders={(o) => updateAndLog("orders", setOrders, "Produção", "Pedido de produção atualizado")(o)}
                />
              )}

              {activeTab === "ai" && (
                <AiMarketingModule
                  leads={leads}
                  quotes={quotes}
                  reviews={reviews}
                  onSaveReviews={(r) => updateAndLog("reviews", setReviews, "Avaliações", "Avaliação real publicada")(r)}
                />
              )}

              {activeTab === "assistant" && (
                <AssistantAdminModule
                  knowledgeBase={assistantKb}
                  stats={assistantStats}
                  leads={leads}
                  onSaveKnowledgeBase={(kb) =>
                    updateAndLog("assistant_kb", setAssistantKb, "Assistente 24h", "Base de conhecimento atualizada")(kb)
                  }
                />
              )}

              {activeTab === "partners" && (
                <PartnersSecurityModule
                  partners={partners}
                  partnerPayouts={partnerPayouts}
                  orders={orders}
                  leads={leads}
                  auditLogs={auditLogs}
                  storageMode={storageMode}
                  onSavePartners={(p) => updateAndLog("partners", setPartners, "Parceiros", "Parceiro atualizado")(p)}
                  onSavePayouts={(pp) => updateAndLog("partner_payouts", setPartnerPayouts, "Pagamentos Parceiros", "Pagamento de comissão registrado")(pp)}
                  onReloadAll={loadAll}
                />
              )}
            </main>
          </div>
        </div>
      )}
    </AdminAuthGate>
  );
}

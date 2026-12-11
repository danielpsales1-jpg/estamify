// Rastreamento real Estamify Pro: GTM dataLayer + /api/track + espelho local + LGPD

const VISITOR_KEY = "estamify_visitor_id";
const RETURNING_KEY = "estamify_returning_visitor";
const ATTRIBUTION_KEY = "estamify_attribution";
const TEST_ACCESS_KEY = "estamify_test_access";
const LGPD_CONSENT_KEY = "estamify_lgpd_consent";
const LOCAL_EVENTS_KEY = "estamify_pro_traffic_events";

function getOrCreateVisitorId() {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem(VISITOR_KEY, id);
      return { id, isReturning: false };
    }
    const wasReturning = localStorage.getItem(RETURNING_KEY) === "1";
    if (!wasReturning) {
      localStorage.setItem(RETURNING_KEY, "1");
    }
    return { id, isReturning: wasReturning };
  } catch {
    return { id: "anon", isReturning: false };
  }
}

function getSessionId() {
  try {
    let sid = sessionStorage.getItem("estamify_session_id");
    if (!sid) {
      sid = `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      sessionStorage.setItem("estamify_session_id", sid);
    }
    return sid;
  } catch {
    return "sess";
  }
}

export function captureAttribution() {
  try {
    const params = new URLSearchParams(window.location.search);
    const pathname = window.location.pathname;
    let refFromPath = "";
    const partnerMatch = pathname.match(/^\/p\/([a-zA-Z0-9_-]+)/);
    if (partnerMatch) {
      refFromPath = partnerMatch[1];
    }

    const incoming = {
      utmSource: params.get("utm_source") || "",
      utmMedium: params.get("utm_medium") || "",
      utmCampaign: params.get("utm_campaign") || "",
      utmTerm: params.get("utm_term") || "",
      utmContent: params.get("utm_content") || "",
      gclid: params.get("gclid") || "",
      fbclid: params.get("fbclid") || "",
      ref: params.get("ref") || refFromPath || "",
      referrer: document.referrer || "",
      landingPath: pathname,
      capturedAt: new Date().toISOString(),
    };

    const hasCampaignData = Boolean(
      incoming.utmSource ||
        incoming.utmMedium ||
        incoming.utmCampaign ||
        incoming.gclid ||
        incoming.fbclid ||
        incoming.ref
    );

    const existingRaw = localStorage.getItem(ATTRIBUTION_KEY);
    if (hasCampaignData || !existingRaw) {
      localStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(incoming));
      return incoming;
    }

    return JSON.parse(existingRaw);
  } catch {
    return {};
  }
}

export function getAttribution() {
  try {
    const raw = localStorage.getItem(ATTRIBUTION_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function isTestAccessEnabled() {
  try {
    return localStorage.getItem(TEST_ACCESS_KEY) === "1";
  } catch {
    return false;
  }
}

export function setTestAccessEnabled(enabled) {
  try {
    localStorage.setItem(TEST_ACCESS_KEY, enabled ? "1" : "0");
  } catch {
    // ignore
  }
}

export function getLgpdConsent() {
  try {
    return localStorage.getItem(LGPD_CONSENT_KEY);
  } catch {
    return null;
  }
}

export function setLgpdConsent(status) {
  try {
    localStorage.setItem(LGPD_CONSENT_KEY, status);
  } catch {
    // ignore
  }
}

function detectClientDevice() {
  const ua = navigator.userAgent || "";
  let device = "Desktop";
  if (/mobile|iphone|android.*mobile|windows phone/i.test(ua)) device = "Mobile";
  else if (/ipad|tablet|android(?!.*mobile)/i.test(ua)) device = "Tablet";

  let browser = "Outro";
  if (/edg\//i.test(ua)) browser = "Edge";
  else if (/chrome|crios/i.test(ua)) browser = "Chrome";
  else if (/safari/i.test(ua) && !/chrome|crios/i.test(ua)) browser = "Safari";
  else if (/firefox|fxios/i.test(ua)) browser = "Firefox";

  return { device, browser };
}

function classifyClientOrigin(attr) {
  if (attr.ref) return `Parceiro (${attr.ref})`;
  if (attr.gclid || (/google/i.test(attr.utmSource || "") && /cpc|ppc|paid/i.test(attr.utmMedium || ""))) {
    return "Google Ads";
  }
  if (attr.utmSource) return `${attr.utmSource}${attr.utmMedium ? ` / ${attr.utmMedium}` : ""}`;
  if (attr.fbclid || /instagram|facebook|fb\./i.test(attr.referrer || "")) return "Meta / Instagram";
  if (/google\./i.test(attr.referrer || "")) return "Google Orgânico";
  if (attr.referrer) {
    try {
      return new URL(attr.referrer).hostname.replace(/^www\./, "");
    } catch {
      return "Referência Externa";
    }
  }
  return "Direto";
}

function pushDataLayer(eventName, payload) {
  try {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: eventName,
      ...payload,
    });
  } catch {
    // ignore
  }
}

function saveLocalMirror(eventPayload) {
  try {
    const raw = localStorage.getItem(LOCAL_EVENTS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const { device, browser } = detectClientDevice();
    const mirrored = {
      id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      ...eventPayload,
      device,
      browser,
      origin: classifyClientOrigin(eventPayload),
      city: null,
      region: null,
      country: null,
      isBot: false,
    };
    localStorage.setItem(LOCAL_EVENTS_KEY, JSON.stringify([...list.slice(-999), mirrored]));
  } catch {
    // ignore
  }
}

export function getLocalTrafficEvents() {
  try {
    const raw = localStorage.getItem(LOCAL_EVENTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function trackEvent(type, details = {}, { useBeacon = false } = {}) {
  if (typeof window === "undefined") return;
  // Nao rastrear paginas internas do admin como trafego de cliente, exceto marcando isTestAccess
  const path = details.path || window.location.pathname;
  const isAdminPath = path.startsWith("/admin");
  const { id: visitorId, isReturning } = getOrCreateVisitorId();
  const sessionId = getSessionId();
  const attr = captureAttribution();
  const isTestAccess = isTestAccessEnabled() || isAdminPath;

  const payload = {
    type,
    path,
    product: details.product || null,
    label: details.label || null,
    value: details.value ?? null,
    durationSec: details.durationSec ?? 0,
    visitorId,
    sessionId,
    isReturning,
    isTestAccess,
    referrer: attr.referrer || document.referrer || "",
    utmSource: attr.utmSource || "",
    utmMedium: attr.utmMedium || "",
    utmCampaign: attr.utmCampaign || "",
    utmTerm: attr.utmTerm || "",
    gclid: attr.gclid || "",
    fbclid: attr.fbclid || "",
    ref: attr.ref || "",
  };

  if (!isTestAccess) {
    const gtmMap = {
      page_view: "estamify_page_view",
      product_view: "view_item",
      whatsapp_click: "generate_lead",
      quote_created: "begin_checkout",
      order_closed: "purchase",
    };
    pushDataLayer(gtmMap[type] || `estamify_${type}`, {
      page_path: path,
      product_name: payload.product,
      utm_source: payload.utmSource || undefined,
      utm_medium: payload.utmMedium || undefined,
      utm_campaign: payload.utmCampaign || undefined,
      gclid: payload.gclid || undefined,
      partner_ref: payload.ref || undefined,
      value: payload.value ?? undefined,
      currency: payload.value ? "BRL" : undefined,
    });
  }

  saveLocalMirror(payload);

  try {
    const body = JSON.stringify(payload);
    if (useBeacon && navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon("/api/track", blob);
    } else {
      fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // ignore network errors in offline/dev
  }
}

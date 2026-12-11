import crypto from "node:crypto";
import { getSessionFromRequest } from "./_lib/auth.js";
import { getStorageMode, readStoreKey, writeStoreKey } from "./_lib/storage.js";

const BOT_REGEX =
  /bot|crawl|spider|slurp|mediapartners|facebookexternalhit|whatsapp|telegrambot|bingpreview|headless|lighthouse|gtmetrix|pingdom|uptimerobot|curl|wget|python-requests/i;

function parseUserAgent(ua = "") {
  const isBot = BOT_REGEX.test(ua);
  let device = "Desktop";
  if (/mobile|iphone|android.*mobile|windows phone/i.test(ua)) device = "Mobile";
  else if (/ipad|tablet|android(?!.*mobile)/i.test(ua)) device = "Tablet";

  let browser = "Outro";
  if (/edg\//i.test(ua)) browser = "Edge";
  else if (/opr\/|opera/i.test(ua)) browser = "Opera";
  else if (/chrome|crios/i.test(ua)) browser = "Chrome";
  else if (/safari/i.test(ua) && !/chrome|crios/i.test(ua)) browser = "Safari";
  else if (/firefox|fxios/i.test(ua)) browser = "Firefox";

  return { isBot, device, browser };
}

function classifyOrigin({ referrer = "", utmSource = "", utmMedium = "", gclid = "", fbclid = "", ref = "" }) {
  if (ref) return `Parceiro (${ref})`;
  if (gclid || (/google/i.test(utmSource) && /cpc|ppc|paid/i.test(utmMedium))) return "Google Ads";
  if (utmSource) return `${utmSource}${utmMedium ? ` / ${utmMedium}` : ""}`;
  if (fbclid || /instagram|facebook|fb\.|l\.instagram/i.test(referrer)) return "Meta / Instagram";
  if (/google\./i.test(referrer)) return "Google Orgânico";
  if (/bing\.|yahoo\.|duckduckgo\./i.test(referrer)) return "Busca Orgânica";
  if (referrer) {
    try {
      return new URL(referrer).hostname.replace(/^www\./, "");
    } catch {
      return "Referência Externa";
    }
  }
  return "Direto";
}

function anonymizeIp(req) {
  const raw =
    req.headers?.["x-forwarded-for"]?.split(",")[0]?.trim() ||
    req.headers?.["x-real-ip"] ||
    "unknown";
  const salt = process.env.ADMIN_SESSION_SECRET || "estamify-lgpd-salt";
  return crypto.createHash("sha256").update(`${salt}:${raw}`).digest("hex").slice(0, 16);
}

async function forwardToGA4(event) {
  const measurementId = process.env.GA4_MEASUREMENT_ID;
  const apiSecret = process.env.GA4_API_SECRET;
  if (!measurementId || !apiSecret) return false;

  const ga4NameMap = {
    page_view: "page_view",
    whatsapp_click: "generate_lead",
    product_view: "view_item",
    quote_created: "begin_checkout",
    order_closed: "purchase",
  };

  const name = ga4NameMap[event.type];
  if (!name) return false;

  try {
    await fetch(
      `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(
        measurementId
      )}&api_secret=${encodeURIComponent(apiSecret)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_id: event.visitorId || "anonymous.visitor",
          events: [
            {
              name,
              params: {
                page_location: event.path || "/",
                source: event.origin || "Direto",
                campaign: event.utmCampaign || undefined,
                gclid: event.gclid || undefined,
                product_name: event.product || undefined,
                value: event.value || undefined,
                currency: event.value ? "BRL" : undefined,
              },
            },
          ],
        }),
      }
    );
    return true;
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "POST") {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const ua = req.headers?.["user-agent"] || "";
    const { isBot, device, browser } = parseUserAgent(ua);

    const cityHeader = req.headers?.["x-vercel-ip-city"];
    const regionHeader = req.headers?.["x-vercel-ip-country-region"];
    const countryHeader = req.headers?.["x-vercel-ip-country"];

    const city = cityHeader ? decodeURIComponent(cityHeader) : null;
    const region = regionHeader ? decodeURIComponent(regionHeader) : null;
    const country = countryHeader ? decodeURIComponent(countryHeader) : null;

    const origin = classifyOrigin({
      referrer: body.referrer || "",
      utmSource: body.utmSource || "",
      utmMedium: body.utmMedium || "",
      gclid: body.gclid || "",
      fbclid: body.fbclid || "",
      ref: body.ref || "",
    });

    const event = {
      id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      type: String(body.type || "page_view").slice(0, 40),
      path: String(body.path || "/").slice(0, 200),
      product: body.product ? String(body.product).slice(0, 80) : null,
      visitorId: body.visitorId ? String(body.visitorId).slice(0, 64) : null,
      sessionId: body.sessionId ? String(body.sessionId).slice(0, 64) : null,
      visitorHash: anonymizeIp(req),
      isReturning: Boolean(body.isReturning),
      isBot,
      isTestAccess: Boolean(body.isTestAccess),
      durationSec: Number.isFinite(Number(body.durationSec)) ? Math.max(0, Math.round(Number(body.durationSec))) : 0,
      device,
      browser,
      city,
      region,
      country,
      origin,
      utmSource: body.utmSource || null,
      utmMedium: body.utmMedium || null,
      utmCampaign: body.utmCampaign || null,
      utmTerm: body.utmTerm || null,
      gclid: body.gclid || null,
      ref: body.ref || null,
      label: body.label ? String(body.label).slice(0, 120) : null,
      value: Number.isFinite(Number(body.value)) ? Number(body.value) : null,
    };

    const existing = (await readStoreKey("traffic_events", [])) || [];
    const updated = [...existing.slice(-2499), event];
    await writeStoreKey("traffic_events", updated);

    const ga4Forwarded = !isBot && !event.isTestAccess ? await forwardToGA4(event) : false;

    return res.status(200).json({
      ok: true,
      storageMode: getStorageMode(),
      ga4Forwarded,
      geoDetected: Boolean(city || region),
    });
  }

  if (req.method === "GET") {
    const session = getSessionFromRequest(req);
    const hasEnvPassword = Boolean(process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD_HASH);
    if (hasEnvPassword && !session) {
      return res.status(401).json({ error: "Não autenticado" });
    }

    const events = (await readStoreKey("traffic_events", [])) || [];
    return res.status(200).json({
      ok: true,
      storageMode: getStorageMode(),
      events,
    });
  }

  return res.status(405).json({ error: "Method not allowed" });
}

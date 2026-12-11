import { getStorageMode, readStoreKey, writeStoreKey } from "./_lib/storage.js";

// Rate limit simples por IP para captura publica de leads (max 10 por hora)
const leadHits = globalThis.__estamifyLeadHits || new Map();
globalThis.__estamifyLeadHits = leadHits;

function isRateLimited(ip) {
  const now = Date.now();
  const windowMs = 60 * 60 * 1000;
  const entry = leadHits.get(ip);
  if (!entry || now - entry.start > windowMs) {
    leadHits.set(ip, { count: 1, start: now });
    return false;
  }
  if (entry.count >= 10) return true;
  entry.count += 1;
  return false;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const ip =
    req.headers?.["x-forwarded-for"]?.split(",")[0]?.trim() ||
    req.headers?.["x-real-ip"] ||
    "unknown";

  if (isRateLimited(ip)) {
    return res.status(429).json({ error: "Muitas solicitações. Tente novamente em instantes." });
  }

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  const name = String(body.name || "").trim().slice(0, 100);
  const phone = String(body.phone || "").replace(/[^\d+\-()\s]/g, "").slice(0, 30);
  const company = String(body.company || "").trim().slice(0, 100);
  const productInterest = String(body.productInterest || "Camisetas").trim().slice(0, 80);
  const quantity = Math.max(1, Math.min(100000, Number(body.quantity || 20) || 20));
  const technique = String(body.technique || "Preciso de orientação").trim().slice(0, 60);
  const origin = String(body.origin || "Site Público").trim().slice(0, 120);
  const notes = String(body.notes || "").trim().slice(0, 400);

  if (!name || !phone) {
    return res.status(400).json({ error: "Nome e WhatsApp são obrigatórios." });
  }

  const now = new Date().toISOString();
  const lead = {
    id: `lead_site_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    phone,
    company,
    productInterest,
    quantity,
    origin,
    tier: quantity >= 50 ? "Quente" : "Morno",
    stage: "Novo contato",
    nextFollowUp: "",
    notes: `Técnica: ${technique}${notes ? ` | ${notes}` : ""}`,
    createdAt: now,
    lastContactAt: now,
    history: [{ date: now, text: `Solicitação enviada pelo site público (${productInterest}, ${quantity} pçs).` }],
  };

  const existing = (await readStoreKey("crm_leads", [])) || [];
  const result = await writeStoreKey("crm_leads", [lead, ...existing]);

  return res.status(200).json({
    ok: result.ok,
    storageMode: getStorageMode(),
    leadId: lead.id,
  });
}

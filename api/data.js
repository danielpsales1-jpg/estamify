import { getSessionFromRequest } from "./_lib/auth.js";
import { getStorageMode, readStoreKey, writeStoreKey } from "./_lib/storage.js";

const ALLOWED_KEYS = new Set([
  "crm_leads",
  "quotes",
  "orders",
  "finance_entries",
  "ad_campaigns",
  "partners",
  "partner_payouts",
  "goals",
  "reviews",
  "audit_logs",
  "cost_catalog",
]);

function checkAuth(req) {
  const hasEnvPassword = Boolean(process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD_HASH);
  if (!hasEnvPassword) {
    // Em ambiente local/preview sem ADMIN_PASSWORD configurado na Vercel, exige header explícito do painel
    return req.headers?.["x-estamify-local-admin"] === "1";
  }
  return Boolean(getSessionFromRequest(req));
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (!checkAuth(req)) {
    return res.status(401).json({ error: "Acesso não autorizado ao painel administrativo." });
  }

  if (req.method === "GET") {
    const key = req.query?.key;
    if (key === "all_backup") {
      const bundle = {};
      for (const k of ALLOWED_KEYS) {
        bundle[k] = await readStoreKey(k, null);
      }
      bundle.traffic_events = await readStoreKey("traffic_events", []);
      return res.status(200).json({
        ok: true,
        exportedAt: new Date().toISOString(),
        storageMode: getStorageMode(),
        data: bundle,
      });
    }

    if (!key || !ALLOWED_KEYS.has(key)) {
      return res.status(400).json({ error: "Chave de dados inválida." });
    }

    const value = await readStoreKey(key, null);
    return res.status(200).json({
      ok: true,
      storageMode: getStorageMode(),
      key,
      value,
    });
  }

  if (req.method === "POST") {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};

    if (body.action === "restore_backup" && body.data && typeof body.data === "object") {
      const restored = [];
      for (const [k, v] of Object.entries(body.data)) {
        if (ALLOWED_KEYS.has(k) || k === "traffic_events") {
          await writeStoreKey(k, v);
          restored.push(k);
        }
      }
      return res.status(200).json({ ok: true, restored, storageMode: getStorageMode() });
    }

    const { key, value } = body;
    if (!key || !ALLOWED_KEYS.has(key)) {
      return res.status(400).json({ error: "Chave de dados inválida." });
    }

    const result = await writeStoreKey(key, value);
    return res.status(200).json({ ...result, key });
  }

  return res.status(405).json({ error: "Method not allowed" });
}

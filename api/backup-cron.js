import { getStorageMode, readStoreKey, writeStoreKey } from "./_lib/storage.js";

const KEYS = [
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
  "traffic_events",
];

export default async function handler(req, res) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers?.authorization || "";
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return res.status(401).json({ error: "Unauthorized cron" });
  }

  const snapshot = {};
  for (const k of KEYS) {
    snapshot[k] = await readStoreKey(k, []);
  }

  const today = new Date().toISOString().slice(0, 10);
  const result = await writeStoreKey(`backup_daily_${today}`, {
    createdAt: new Date().toISOString(),
    storageMode: getStorageMode(),
    snapshot,
  });

  return res.status(200).json({
    ok: result.ok,
    date: today,
    storageMode: getStorageMode(),
  });
}

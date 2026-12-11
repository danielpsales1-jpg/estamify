// Camada de persistencia cliente sincronizada com /api/data (Supabase / Vercel KV) + Audit Log

const PREFIX = "estamify_pro_";

export function readLocalCollection(key, defaultValue) {
  try {
    const raw = localStorage.getItem(`${PREFIX}${key}`);
    return raw ? JSON.parse(raw) : defaultValue;
  } catch {
    return defaultValue;
  }
}

export function writeLocalCollection(key, value) {
  try {
    localStorage.setItem(`${PREFIX}${key}`, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export async function fetchCollection(key, defaultValue) {
  try {
    const res = await fetch(`/api/data?key=${encodeURIComponent(key)}`, {
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) {
      return { data: defaultValue, storageMode: "unauthenticated", cloudConnected: false };
    }
    const json = await res.json();
    const mode = json.storageMode || "local-fallback";
    const cloudConnected = mode === "supabase" || mode === "vercel-kv";
    if (json.value !== null && json.value !== undefined) {
      writeLocalCollection(key, json.value);
      return { data: json.value, storageMode: mode, cloudConnected };
    }
    return { data: defaultValue, storageMode: mode, cloudConnected };
  } catch {
    return { data: defaultValue, storageMode: "offline", cloudConnected: false };
  }
}

export async function saveCollection(key, value) {
  writeLocalCollection(key, value);
  try {
    const res = await fetch("/api/data", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ key, value }),
    });
    if (!res.ok) return { ok: false, storageMode: "error", cloudConnected: false };
    const json = await res.json();
    const mode = json.storageMode || "local-fallback";
    return { ...json, cloudConnected: mode === "supabase" || mode === "vercel-kv" };
  } catch {
    return { ok: false, storageMode: "offline", cloudConnected: false };
  }
}

export function appendAuditLog(action, entity, summary) {
  const logs = readLocalCollection("audit_logs", []);
  const entry = {
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    action,
    entity,
    summary,
  };
  const next = [entry, ...logs].slice(0, 500);
  saveCollection("audit_logs", next);
  return next;
}

export const ALL_COLLECTION_KEYS = [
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
  "assistant_kb",
  "assistant_stats",
];

export function exportFullLocalBackup() {
  const data = {};
  for (const k of ALL_COLLECTION_KEYS) {
    data[k] = readLocalCollection(k, []);
  }
  data.traffic_events = readLocalCollection("traffic_events", []);
  return {
    app: "Estamify Pro",
    version: "1.0.0",
    exportedAt: new Date().toISOString(),
    data,
  };
}

export async function restoreFullBackup(bundle) {
  const data = bundle?.data || bundle;
  if (!data || typeof data !== "object") throw new Error("Arquivo de backup inválido.");
  for (const k of ALL_COLLECTION_KEYS) {
    if (data[k] !== undefined) {
      writeLocalCollection(k, data[k]);
    }
  }
  if (Array.isArray(data.traffic_events)) {
    localStorage.setItem("estamify_pro_traffic_events", JSON.stringify(data.traffic_events));
  }
  const res = await fetch("/api/data", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ action: "restore_backup", data }),
  });
  if (!res.ok) {
    throw new Error("Falha ao restaurar backup no banco de dados da nuvem.");
  }
}

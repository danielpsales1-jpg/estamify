// Camada de persistencia cliente com sincronizacao /api/data + fallback localStorage + Audit Log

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
  const local = readLocalCollection(key, defaultValue);
  try {
    const res = await fetch(`/api/data?key=${encodeURIComponent(key)}`, {
      headers: { "x-estamify-local-admin": "1" },
    });
    if (!res.ok) return { data: local, storageMode: "local-browser" };
    const json = await res.json();
    if (json.value !== null && json.value !== undefined) {
      writeLocalCollection(key, json.value);
      return { data: json.value, storageMode: json.storageMode || "local-fallback" };
    }
    return { data: local, storageMode: json.storageMode || "local-fallback" };
  } catch {
    return { data: local, storageMode: "local-browser" };
  }
}

export async function saveCollection(key, value) {
  writeLocalCollection(key, value);
  try {
    const res = await fetch("/api/data", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-estamify-local-admin": "1",
      },
      body: JSON.stringify({ key, value }),
    });
    if (!res.ok) return { ok: true, storageMode: "local-browser" };
    return await res.json();
  } catch {
    return { ok: true, storageMode: "local-browser" };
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
  try {
    await fetch("/api/data", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-estamify-local-admin": "1",
      },
      body: JSON.stringify({ action: "restore_backup", data }),
    });
  } catch {
    // ignore offline
  }
}

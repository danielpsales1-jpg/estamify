// Camada de persistencia gratuita e agnostica para Estamify Pro
// Suporta: 1) Supabase REST API (gratuito) 2) Vercel KV / Upstash REST 3) Fallback em memoria

const memoryStore = globalThis.__estamifyMemoryStore || new Map();
globalThis.__estamifyMemoryStore = memoryStore;

export function getStorageMode() {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return "supabase";
  }
  if (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
    return "vercel-kv";
  }
  return "local-fallback";
}

export async function readStoreKey(key, fallbackValue = null) {
  const mode = getStorageMode();

  if (mode === "supabase") {
    try {
      const base = process.env.SUPABASE_URL.replace(/\/$/, "");
      const res = await fetch(
        `${base}/rest/v1/estamify_store?key=eq.${encodeURIComponent(key)}&select=value`,
        {
          headers: {
            apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
            Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
          },
        }
      );
      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows) && rows.length > 0) {
          return rows[0].value ?? fallbackValue;
        }
        return fallbackValue;
      }
    } catch {
      // Fallback para memoria caso Supabase esteja temporariamente inacessivel
    }
  }

  if (mode === "vercel-kv") {
    try {
      const base = process.env.KV_REST_API_URL.replace(/\/$/, "");
      const res = await fetch(`${base}/get/${encodeURIComponent(`estamify:${key}`)}`, {
        headers: {
          Authorization: `Bearer ${process.env.KV_REST_API_TOKEN}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.result !== null && data.result !== undefined) {
          return typeof data.result === "string" ? JSON.parse(data.result) : data.result;
        }
        return fallbackValue;
      }
    } catch {
      // Fallback para memoria
    }
  }

  return memoryStore.has(key) ? memoryStore.get(key) : fallbackValue;
}

export async function writeStoreKey(key, value) {
  const mode = getStorageMode();
  memoryStore.set(key, value);

  if (mode === "supabase") {
    try {
      const base = process.env.SUPABASE_URL.replace(/\/$/, "");
      const res = await fetch(`${base}/rest/v1/estamify_store`, {
        method: "POST",
        headers: {
          apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates",
        },
        body: JSON.stringify({
          key,
          value,
          updated_at: new Date().toISOString(),
        }),
      });
      return { ok: res.ok, mode };
    } catch (err) {
      return { ok: false, mode, error: err.message };
    }
  }

  if (mode === "vercel-kv") {
    try {
      const base = process.env.KV_REST_API_URL.replace(/\/$/, "");
      const res = await fetch(`${base}/set/${encodeURIComponent(`estamify:${key}`)}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.KV_REST_API_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(value),
      });
      return { ok: res.ok, mode };
    } catch (err) {
      return { ok: false, mode, error: err.message };
    }
  }

  return { ok: true, mode };
}

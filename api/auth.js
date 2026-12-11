import {
  buildSessionCookie,
  getSessionFromRequest,
  signSessionToken,
  verifyPassword,
} from "./_lib/auth.js";

// Rate limiting em memoria por IP (janela de 15 minutos, maximo 5 falhas)
const loginAttempts = globalThis.__estamifyLoginAttempts || new Map();
globalThis.__estamifyLoginAttempts = loginAttempts;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

function getClientIp(req) {
  return (
    req.headers?.["x-forwarded-for"]?.split(",")[0]?.trim() ||
    req.headers?.["x-real-ip"] ||
    "unknown"
  );
}

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry) return { blocked: false, remaining: MAX_ATTEMPTS };
  if (now - entry.firstAttemptAt > WINDOW_MS) {
    loginAttempts.delete(ip);
    return { blocked: false, remaining: MAX_ATTEMPTS };
  }
  if (entry.count >= MAX_ATTEMPTS) {
    const retryAfterSec = Math.ceil((WINDOW_MS - (now - entry.firstAttemptAt)) / 1000);
    return { blocked: true, retryAfterSec };
  }
  return { blocked: false, remaining: MAX_ATTEMPTS - entry.count };
}

function recordFailure(ip) {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now - entry.firstAttemptAt > WINDOW_MS) {
    loginAttempts.set(ip, { count: 1, firstAttemptAt: now });
  } else {
    entry.count += 1;
  }
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "GET") {
    const session = getSessionFromRequest(req);
    const hasEnvPassword = Boolean(process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD_HASH);
    return res.status(200).json({
      authenticated: Boolean(session),
      user: session?.sub || null,
      serverConfigured: hasEnvPassword,
    });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  const action = body.action || "login";

  if (action === "logout") {
    res.setHeader("Set-Cookie", buildSessionCookie("", 0));
    return res.status(200).json({ ok: true, authenticated: false });
  }

  if (action === "login") {
    const ip = getClientIp(req);
    const rl = checkRateLimit(ip);
    if (rl.blocked) {
      res.setHeader("Retry-After", String(rl.retryAfterSec));
      return res.status(429).json({
        ok: false,
        error: `Muitas tentativas de login. Aguarde ${Math.ceil(rl.retryAfterSec / 60)} min.`,
      });
    }

    const password = String(body.password || "");
    const check = verifyPassword(password);

    if (!check.configured) {
      return res.status(503).json({
        ok: false,
        serverConfigured: false,
        error:
          "Autenticação do servidor não configurada. Defina ADMIN_PASSWORD e ADMIN_SESSION_SECRET nas Environment Variables da Vercel.",
      });
    }

    if (!check.valid) {
      recordFailure(ip);
      return res.status(401).json({ ok: false, error: "Senha incorreta." });
    }

    loginAttempts.delete(ip);
    const token = signSessionToken("daniel-admin");
    res.setHeader("Set-Cookie", buildSessionCookie(token));
    return res.status(200).json({ ok: true, authenticated: true, user: "daniel-admin" });
  }

  return res.status(400).json({ error: "Ação inválida" });
}

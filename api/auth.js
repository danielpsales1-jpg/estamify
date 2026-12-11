import {
  buildSessionCookie,
  getSessionFromRequest,
  signSessionToken,
  verifyPassword,
} from "./_lib/auth.js";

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
    const password = String(body.password || "");
    const check = verifyPassword(password);

    if (!check.configured) {
      return res.status(400).json({
        ok: false,
        serverConfigured: false,
        error:
          "Variável ADMIN_PASSWORD não configurada no servidor Vercel. Configure ADMIN_PASSWORD nas Environment Variables ou use o modo de acesso local protegido no navegador.",
      });
    }

    if (!check.valid) {
      return res.status(401).json({ ok: false, error: "Senha incorreta." });
    }

    const token = signSessionToken("daniel-admin");
    res.setHeader("Set-Cookie", buildSessionCookie(token));
    return res.status(200).json({ ok: true, authenticated: true, user: "daniel-admin" });
  }

  return res.status(400).json({ error: "Ação inválida" });
}

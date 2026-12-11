import { getSessionFromRequest } from "./_lib/auth.js";
import { getStorageMode } from "./_lib/storage.js";

function checkAuth(req) {
  const hasEnvPassword = Boolean(process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD_HASH);
  if (!hasEnvPassword) {
    return req.headers?.["x-estamify-local-admin"] === "1";
  }
  return Boolean(getSessionFromRequest(req));
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (!checkAuth(req)) {
    return res.status(401).json({ error: "Acesso não autorizado." });
  }

  if (req.method === "GET") {
    return res.status(200).json({
      ok: true,
      storageMode: getStorageMode(),
      integrations: {
        gtm: {
          configured: true,
          containerId: "GTM-W3KCMQHZ",
          status: "Ativo no HTML público",
        },
        vercelAnalytics: {
          configured: true,
          status: "Ativo via @vercel/analytics/react",
        },
        ga4MeasurementProtocol: {
          configured: Boolean(process.env.GA4_MEASUREMENT_ID && process.env.GA4_API_SECRET),
          measurementId: process.env.GA4_MEASUREMENT_ID || null,
          status:
            process.env.GA4_MEASUREMENT_ID && process.env.GA4_API_SECRET
              ? "Conectado (server-side)"
              : "Aguardando GA4_MEASUREMENT_ID e GA4_API_SECRET",
        },
        googleAds: {
          configured: Boolean(
            process.env.GOOGLE_ADS_CUSTOMER_ID && process.env.GOOGLE_ADS_DEVELOPER_TOKEN
          ),
          dataManagerReady: Boolean(process.env.GOOGLE_ADS_DATA_MANAGER_KEY),
          status:
            process.env.GOOGLE_ADS_CUSTOMER_ID && process.env.GOOGLE_ADS_DEVELOPER_TOKEN
              ? "Credenciais configuradas (somente leitura)"
              : "Aguardando credenciais oficiais (suporta importação de CSV oficial)",
        },
        searchConsole: {
          configured: Boolean(process.env.GSC_SITE_URL && process.env.GOOGLE_SERVICE_ACCOUNT_JSON),
          siteUrl: process.env.GSC_SITE_URL || null,
          status:
            process.env.GSC_SITE_URL && process.env.GOOGLE_SERVICE_ACCOUNT_JSON
              ? "Conectado"
              : "Aguardando Service Account e GSC_SITE_URL",
        },
        whatsappBusiness: {
          configured: Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID),
          status:
            process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
              ? "Cloud API oficial pronta (envio somente com aprovação humana)"
              : "Modo link oficial wa.me (configure WHATSAPP_TOKEN para API Cloud)",
        },
        aiAssistant: {
          configured: Boolean(process.env.GEMINI_API_KEY),
          provider: process.env.GEMINI_API_KEY ? "Gemini API" : "Motor Comercial Local",
        },
      },
    });
  }

  if (req.method === "POST") {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};

    if (body.action === "send_whatsapp_single") {
      if (!body.humanApproved) {
        return res.status(400).json({
          error: "Envio bloqueado: aprovação humana explícita é obrigatória.",
        });
      }

      const token = process.env.WHATSAPP_TOKEN;
      const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
      if (!token || !phoneId) {
        return res.status(400).json({
          error: "WhatsApp Business Cloud API não configurada. Use o envio manual via WhatsApp Web/App.",
        });
      }

      const to = String(body.phone || "").replace(/\D/g, "");
      const text = String(body.message || "").trim();
      if (!to || !text) {
        return res.status(400).json({ error: "Telefone e mensagem são obrigatórios." });
      }

      const waRes = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to,
          type: "text",
          text: { body: text },
        }),
      });

      const waJson = await waRes.json();
      if (!waRes.ok) {
        return res.status(waRes.status).json({ error: waJson.error?.message || "Erro na API do WhatsApp" });
      }

      return res.status(200).json({ ok: true, messageId: waJson.messages?.[0]?.id || null });
    }

    if (body.action === "ai_generate") {
      const apiKey = process.env.GEMINI_API_KEY;
      const prompt = String(body.prompt || "").trim();
      if (!prompt) {
        return res.status(400).json({ error: "Prompt vazio." });
      }

      if (!apiKey) {
        return res.status(200).json({
          ok: true,
          provider: "local",
          text: null,
        });
      }

      try {
        const gRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
            apiKey
          )}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `Você é o Assistente Comercial da ESTAMIFY (estamparia personalizada Silk Screen e DTF em Mogi das Cruzes/SP, pedido mínimo 20 peças para orçamentos comerciais). Responda em português do Brasil, de forma profissional, direta e persuasiva, sem inventar preços não informados.\n\nSolicitação:\n${prompt}`,
                    },
                  ],
                },
              ],
            }),
          }
        );

        const gJson = await gRes.json();
        const text = gJson?.candidates?.[0]?.content?.parts?.[0]?.text || null;
        return res.status(200).json({ ok: true, provider: "gemini", text });
      } catch {
        return res.status(200).json({ ok: true, provider: "local", text: null });
      }
    }

    return res.status(400).json({ error: "Ação inválida." });
  }

  return res.status(405).json({ error: "Method not allowed" });
}

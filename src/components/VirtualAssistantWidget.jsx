import { useState } from "react";
import { Bot, MessageCircle, Send, Sparkles, X } from "lucide-react";
import { getAttribution, trackEvent } from "../lib/tracking.js";

const WHATSAPP = "5511927351844";

const PRODUTOS_OPCOES = [
  "Camisetas",
  "Camiseta Polo",
  "Camiseta Dry Fit",
  "Baby Look",
  "Manga longa",
  "Camisetas infantis",
  "Moletom com gorro",
  "Moletom sem gorro",
];

const QUICK_PROMPTS = [
  "Qual é o pedido mínimo?",
  "Silk Screen ou DTF: qual a diferença?",
  "Quais produtos e tamanhos vocês têm?",
  "Quero fazer um orçamento",
];

export default function VirtualAssistantWidget() {
  const [open, setOpen] = useState(false);
  const [sessionTracked, setSessionTracked] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [quoteMode, setQuoteMode] = useState(false);
  const [quoteSaved, setQuoteSaved] = useState(false);
  const [quoteError, setQuoteError] = useState("");
  const [quoteData, setQuoteData] = useState({
    name: "",
    phone: "",
    productInterest: "Camisetas",
    quantity: 20,
    technique: "Preciso de orientação",
    notes: "",
    authorized: false,
  });

  const [messages, setMessages] = useState([
    {
      from: "bot",
      text: "Olá! Sou o Assistente Virtual da Estamify (atendimento 24h). Posso responder dúvidas sobre nossos produtos, tamanhos, Silk Screen, DTF e pedido mínimo (20 peças), ou preparar seu pré-orçamento para nossa equipe no WhatsApp.",
    },
  ]);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next && !sessionTracked) {
      setSessionTracked(true);
      fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "track_session" }),
      }).catch(() => {});
    }
  };

  const askAssistant = async (text) => {
    const clean = String(text || "").trim();
    if (!clean) return;

    setMessages((prev) => [...prev, { from: "user", text: clean }]);
    setInput("");

    if (/orcamento|orçamento|cotacao|cotação|fazer um pedido|quero orçar/i.test(clean)) {
      setQuoteMode(true);
      setMessages((prev) => [
        ...prev,
        {
          from: "bot",
          text: "Perfeito! Não informo preços fechados sem avaliar sua arte, mas posso coletar os detalhes agora (mínimo 20 peças) para registrar no nosso atendimento e encaminhar organizado ao WhatsApp.",
        },
      ]);
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ask", message: clean }),
      });
      if (res.ok) {
        const data = await res.json();
        setMessages((prev) => [...prev, { from: "bot", text: data.reply }]);
        if (data.suggestQuoteFlow) setQuoteMode(true);
        setSending(false);
        return;
      }
    } catch {
      // fallback silencioso
    }

    setMessages((prev) => [
      ...prev,
      {
        from: "bot",
        text: "Nosso pedido mínimo é de 20 peças (Silk Screen ou DTF). Clique em 'Quero fazer um orçamento' abaixo para enviar seus dados diretamente para nossa equipe no WhatsApp.",
      },
    ]);
    setSending(false);
  };

  const handleQuoteSubmit = async (e) => {
    e.preventDefault();
    setQuoteError("");

    if (Number(quoteData.quantity) < 20) {
      setQuoteError("O pedido mínimo comercial da Estamify é de 20 peças.");
      return;
    }
    if (!quoteData.authorized) {
      setQuoteError("Confirme a autorização para registrarmos seu contato e abrir o WhatsApp.");
      return;
    }

    const attr = getAttribution();
    const originSuffix = attr.ref
      ? ` • Parceiro (${attr.ref})`
      : attr.gclid
        ? " • Google Ads"
        : "";

    try {
      await fetch("/api/lead-capture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: quoteData.name,
          phone: quoteData.phone,
          productInterest: quoteData.productInterest,
          quantity: Number(quoteData.quantity),
          technique: quoteData.technique,
          origin: `Assistente Virtual 24h${originSuffix}`,
          notes: quoteData.notes,
        }),
      });
      await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "track_opportunity" }),
      });
    } catch {
      // segue para WhatsApp mesmo offline
    }

    trackEvent("whatsapp_click", {
      path: window.location.pathname,
      product: quoteData.productInterest,
      label: "assistente_virtual_24h",
    });

    const msg = [
      `Olá! Vim pelo *Assistente Virtual da Estamify*.`,
      `Nome: *${quoteData.name}*`,
      `Produto: *${quoteData.productInterest}*`,
      `Quantidade: *${quoteData.quantity} peças*`,
      `Técnica: ${quoteData.technique}`,
      quoteData.notes ? `Personalização: ${quoteData.notes}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    setQuoteSaved(true);
    setQuoteMode(false);
    setMessages((prev) => [
      ...prev,
      {
        from: "bot",
        text: `Obrigado, ${quoteData.name}! Registrei sua oportunidade no nosso atendimento e abri o WhatsApp com seu resumo pronto.`,
      },
    ]);

    window.open(
      `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`,
      "_blank",
      "noreferrer"
    );
  };

  return (
    <div className="va-container">
      {open && (
        <section className="va-window" aria-label="Assistente Virtual Estamify 24h">
          <header className="va-header">
            <div className="va-header-info">
              <span className="va-avatar" aria-hidden="true">
                <Bot size={18} />
              </span>
              <div>
                <strong>Assistente Virtual Estamify</strong>
                <span>Atendimento 24h • Mínimo 20 peças</span>
              </div>
            </div>
            <button
              type="button"
              className="va-close"
              onClick={() => setOpen(false)}
              aria-label="Fechar assistente virtual"
            >
              <X size={18} />
            </button>
          </header>

          <div className="va-messages">
            {messages.map((m, idx) => (
              <div key={idx} className={`va-msg ${m.from === "user" ? "va-msg-user" : "va-msg-bot"}`}>
                {m.text}
              </div>
            ))}
            {sending && <div className="va-msg va-msg-bot">Consultando base da Estamify...</div>}
          </div>

          {quoteMode && !quoteSaved && (
            <form className="va-quote-box" onSubmit={handleQuoteSubmit}>
              <div className="va-quote-title">
                <Sparkles size={14} /> Pré-Orçamento Organizado
              </div>
              <input
                required
                placeholder="Seu nome *"
                value={quoteData.name}
                onChange={(e) => setQuoteData({ ...quoteData, name: e.target.value })}
              />
              <input
                required
                placeholder="WhatsApp (ex: 11999990000) *"
                value={quoteData.phone}
                onChange={(e) => setQuoteData({ ...quoteData, phone: e.target.value })}
              />
              <div className="va-quote-row">
                <select
                  value={quoteData.productInterest}
                  onChange={(e) => setQuoteData({ ...quoteData, productInterest: e.target.value })}
                >
                  {PRODUTOS_OPCOES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                <input
                  type="number"
                  min="20"
                  required
                  value={quoteData.quantity}
                  onChange={(e) => setQuoteData({ ...quoteData, quantity: e.target.value })}
                  title="Pedido mínimo: 20 peças"
                />
              </div>
              <select
                value={quoteData.technique}
                onChange={(e) => setQuoteData({ ...quoteData, technique: e.target.value })}
              >
                <option value="Preciso de orientação">Técnica: Preciso de orientação</option>
                <option value="Silk Screen">Silk Screen</option>
                <option value="DTF">DTF</option>
              </select>
              <input
                placeholder="Detalhes da estampa (frente/costas, cores...)"
                value={quoteData.notes}
                onChange={(e) => setQuoteData({ ...quoteData, notes: e.target.value })}
              />
              <label className="va-consent">
                <input
                  type="checkbox"
                  checked={quoteData.authorized}
                  onChange={(e) => setQuoteData({ ...quoteData, authorized: e.target.checked })}
                />
                Autorizo o registro destes dados para atendimento comercial (LGPD).
              </label>
              {quoteError && <div className="va-error">{quoteError}</div>}
              <div style={{ display: "flex", gap: 6 }}>
                <button type="submit" className="va-submit-btn">
                  <MessageCircle size={15} /> Enviar e Abrir WhatsApp
                </button>
                <button type="button" className="va-cancel-btn" onClick={() => setQuoteMode(false)}>
                  Voltar
                </button>
              </div>
            </form>
          )}

          {!quoteMode && (
            <div className="va-quick-list">
              {QUICK_PROMPTS.map((q) => (
                <button key={q} type="button" className="va-quick-btn" onClick={() => askAssistant(q)}>
                  {q}
                </button>
              ))}
            </div>
          )}

          <form
            className="va-input-bar"
            onSubmit={(e) => {
              e.preventDefault();
              askAssistant(input);
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pergunte sobre modelos, Silk, DTF..."
              aria-label="Digite sua pergunta para o assistente virtual"
            />
            <button type="submit" aria-label="Enviar mensagem" disabled={sending}>
              <Send size={16} />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className="va-fab"
        onClick={handleToggle}
        aria-label="Abrir Assistente Virtual Estamify 24h"
      >
        <Bot size={20} />
        <span>Assistente 24h</span>
      </button>
    </div>
  );
}

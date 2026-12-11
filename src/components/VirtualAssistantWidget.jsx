import { useEffect, useRef, useState } from "react";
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
  "Silk Screen ou DTF?",
  "Modelos e tamanhos",
  "Quero fazer um orçamento",
];

function nowTime() {
  return new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

export default function VirtualAssistantWidget() {
  const [open, setOpen] = useState(false);
  const [sessionTracked, setSessionTracked] = useState(false);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [quoteMode, setQuoteMode] = useState(false);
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

  const [messages, setMessages] = useState(() => [
    {
      from: "bot",
      time: nowTime(),
      text: "Olá! Sou o Assistente Virtual da Estamify (atendimento 24h). Pode escrever livremente o que você precisa — modelos, tamanhos, Silk Screen, DTF ou orçamento a partir de 20 peças.",
    },
  ]);

  const endRef = useRef(null);
  const inputRef = useRef(null);

  // Rolagem automatica suave sempre que houver nova mensagem, digitacao ou abertura do formulario
  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => {
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }, 60);
    return () => clearTimeout(id);
  }, [messages, typing, quoteMode, open]);

  // Trava scroll do fundo no mobile quando chat estiver aberto em tela cheia
  useEffect(() => {
    if (!open) return;
    const isMobile = window.innerWidth <= 768;
    if (isMobile) {
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "";
      };
    }
    return undefined;
  }, [open]);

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
    if (!clean || typing) return;

    setMessages((prev) => [...prev, { from: "user", time: nowTime(), text: clean }]);
    setInput("");

    if (/^(quero fazer um orcamento|quero fazer um orçamento|iniciar orcamento|iniciar orçamento|abrir orcamento|abrir orçamento)$/i.test(clean)) {
      setTyping(true);
      setTimeout(() => {
        setTyping(false);
        setQuoteMode(true);
        setMessages((prev) => [
          ...prev,
          {
            from: "bot",
            time: nowTime(),
            text: "Perfeito! Preencha os detalhes abaixo (mínimo 20 peças) para registrarmos seu atendimento e abrir o WhatsApp com tudo organizado.",
          },
        ]);
      }, 320);
      return;
    }

    setTyping(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ask", message: clean }),
      });
      if (res.ok) {
        const data = await res.json();
        await new Promise((r) => setTimeout(r, 280));
        setTyping(false);
        setMessages((prev) => [...prev, { from: "bot", time: nowTime(), text: data.reply }]);
        if (data.suggestQuoteFlow) setQuoteMode(true);
        return;
      }
    } catch {
      // fallback silencioso
    }

    setTyping(false);
    setMessages((prev) => [
      ...prev,
      {
        from: "bot",
        time: nowTime(),
        text: "Nosso pedido mínimo comercial é de 20 peças (Silk Screen ou DTF). Se quiser, clique em 'Iniciar Orçamento' para encaminharmos seu pedido ao WhatsApp.",
      },
    ]);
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

    setQuoteMode(false);
    setMessages((prev) => [
      ...prev,
      {
        from: "bot",
        time: nowTime(),
        text: `Tudo certo, ${quoteData.name}! Registrei sua solicitação no nosso atendimento e abri o WhatsApp com os dados organizados.`,
      },
    ]);

    window.open(
      `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`,
      "_blank",
      "noreferrer"
    );
  };

  return (
    <div className={`va-container ${open ? "va-is-open" : ""}`}>
      {open && (
        <section className="va-window" aria-label="Assistente Virtual Estamify 24h">
          <header className="va-header">
            <div className="va-header-info">
              <span className="va-avatar" aria-hidden="true">
                <Bot size={20} />
              </span>
              <div>
                <strong>Assistente Virtual Estamify</strong>
                <span className="va-status-line">
                  <span className="va-online-dot" aria-hidden="true" /> Online 24h • Pedido mín. 20 peças
                </span>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              {!quoteMode && (
                <button
                  type="button"
                  className="va-header-cta"
                  onClick={() => setQuoteMode(true)}
                >
                  Iniciar Orçamento
                </button>
              )}
              <button
                type="button"
                className="va-close"
                onClick={() => setOpen(false)}
                aria-label="Fechar assistente virtual"
              >
                <X size={20} />
              </button>
            </div>
          </header>

          <div className="va-messages">
            {messages.map((m, idx) => (
              <div key={idx} className={`va-msg ${m.from === "user" ? "va-msg-user" : "va-msg-bot"}`}>
                <div className="va-msg-text">{m.text}</div>
                <span className="va-msg-time">{m.time}</span>
              </div>
            ))}

            {typing && (
              <div className="va-msg va-msg-bot va-typing-bubble" aria-label="Assistente digitando">
                <span className="va-dot" />
                <span className="va-dot" />
                <span className="va-dot" />
              </div>
            )}

            {quoteMode && (
              <form className="va-quote-box" onSubmit={handleQuoteSubmit}>
                <div className="va-quote-title">
                  <Sparkles size={15} /> Dados para Orçamento no WhatsApp
                </div>
                <input
                  required
                  placeholder="Seu nome completo *"
                  value={quoteData.name}
                  onChange={(e) => setQuoteData({ ...quoteData, name: e.target.value })}
                />
                <input
                  required
                  type="tel"
                  placeholder="WhatsApp com DDD (ex: 11999990000) *"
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
                  <span>Autorizo o registro destes dados para atendimento comercial (LGPD).</span>
                </label>
                {quoteError && <div className="va-error">{quoteError}</div>}
                <div style={{ display: "flex", gap: 8 }}>
                  <button type="submit" className="va-submit-btn">
                    <MessageCircle size={16} /> Enviar e Abrir WhatsApp
                  </button>
                  <button type="button" className="va-cancel-btn" onClick={() => setQuoteMode(false)}>
                    Voltar
                  </button>
                </div>
              </form>
            )}

            <div ref={endRef} />
          </div>

          <div className="va-quick-strip" role="group" aria-label="Sugestões rápidas">
            {QUICK_PROMPTS.map((q) => (
              <button key={q} type="button" className="va-quick-btn" onClick={() => askAssistant(q)}>
                {q}
              </button>
            ))}
          </div>

          <form
            className="va-input-bar"
            onSubmit={(e) => {
              e.preventDefault();
              askAssistant(input);
            }}
          >
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  askAssistant(input);
                }
              }}
              placeholder="Escreva sua mensagem..."
              aria-label="Digite sua mensagem para o assistente virtual"
            />
            <button type="submit" className="va-send-btn" aria-label="Enviar mensagem" disabled={typing || !input.trim()}>
              <Send size={18} />
              <span>Enviar</span>
            </button>
          </form>
        </section>
      )}

      {!open && (
        <button
          type="button"
          className="va-fab"
          onClick={handleToggle}
          aria-label="Abrir Assistente Virtual Estamify 24h"
        >
          <Bot size={20} />
          <span>Assistente 24h</span>
        </button>
      )}
    </div>
  );
}

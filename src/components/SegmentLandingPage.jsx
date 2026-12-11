import { Shirt } from "lucide-react";
import { trackEvent } from "../lib/tracking.js";

const WHATSAPP = "5511927351844";

export const SEGMENT_PAGES = {
  "/empresas": {
    eyebrow: "EMPRESAS & UNIFORMES",
    title: "Uniformes Personalizados para Empresas em Mogi das Cruzes e Região",
    description:
      "Camisetas, Camisetas Polo e Manga Longa com Silk Screen ou DTF para fortalecer a imagem da sua equipe no atendimento, obra ou escritório.",
    highlights: [
      "Padronização visual para equipes comerciais, lojas e indústrias",
      "Opções em algodão, Baby Look feminina e Polo corporativa",
      "Pedido mínimo de 20 peças com entrega em Mogi, Alto Tietê e todo o Brasil",
    ],
    whatsappMsg:
      "Olá! Vim pela página de Empresas da ESTAMIFY e gostaria de um orçamento de uniformes personalizados (pedido mínimo 20 peças).",
  },
  "/escolas": {
    eyebrow: "ESCOLAS & FORMATURAS",
    title: "Camisetas para Escolas, Terceirão e Eventos Estudantis",
    description:
      "Modelos infantis (2 a 16) e adultos (P ao G1), além de moletons com e sem gorro para turmas, gincanas e formaturas.",
    highlights: [
      "Grade completa infantil e adulto para toda a escola",
      "DTF com cores vivas para artes criativas ou Silk Screen para grandes tiragens",
      "Acompanhamento transparente de arte e prazo de entrega (mínimo 20 peças)",
    ],
    whatsappMsg:
      "Olá! Vim pela página de Escolas da ESTAMIFY e quero orçar camisetas personalizadas para turma/evento escolar (mínimo 20 peças).",
  },
  "/eventos": {
    eyebrow: "EVENTOS & PROMOCIONAL",
    title: "Camisetas Personalizadas para Eventos, Feiras e Ativações",
    description:
      "Produção ágil e organizada para staffs, promotores, lançamentos e brindes corporativos com acabamento profissional.",
    highlights: [
      "Estampa frente, costas e mangas conforme o projeto do evento",
      "Alta definição de logotipos em Silk Screen ou DTF",
      "Atendimento ágil via WhatsApp para fechar grade e prazo (mínimo 20 peças)",
    ],
    whatsappMsg:
      "Olá! Vim pela página de Eventos da ESTAMIFY e preciso de orçamento de camisetas para um evento (mínimo 20 peças).",
  },
  "/igrejas": {
    eyebrow: "IGREJAS & MINISTÉRIOS",
    title: "Camisetas para Igrejas, Congressos, Retiros e Ministérios",
    description:
      "Vista sua congregação, jovens e equipes de recepção com peças confortáveis, duráveis e personalização fiel à identidade do encontro.",
    highlights: [
      "Conforto e excelente caimento para eventos de dia inteiro",
      "Cores variadas para diferenciar equipes e ministérios",
      "Orçamento claro e atendimento próximo pelo WhatsApp (mínimo 20 peças)",
    ],
    whatsappMsg:
      "Olá! Vim pela página de Igrejas da ESTAMIFY e gostaria de orçar camisetas para congresso/ministério (mínimo 20 peças).",
  },
  "/equipes-esportivas": {
    eyebrow: "EQUIPES ESPORTIVAS & ACADEMIAS",
    title: "Camisetas Dry Fit Personalizadas para Equipes e Academias",
    description:
      "Leveza, respirabilidade e estampa resistente para times, assessorias de corrida, academias e campeonatos.",
    highlights: [
      "Tecido Dry Fit leve e confortável para treinos e competições",
      "Personalização nítida de escudos, patrocinadores e nomes",
      "Atendimento para equipes de Mogi das Cruzes, região e todo o país (mínimo 20 peças)",
    ],
    whatsappMsg:
      "Olá! Vim pela página de Equipes Esportivas da ESTAMIFY e quero orçar camisetas Dry Fit personalizadas (mínimo 20 peças).",
  },
};

export default function SegmentLandingPage({ path, onGoHome }) {
  const data = SEGMENT_PAGES[path];
  if (!data) return null;

  const waUrl = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(data.whatsappMsg)}`;

  return (
    <div style={{ minHeight: "100svh", background: "var(--bg)", color: "var(--text)" }}>
      <div className="top-strip">
        Produção sob encomenda • Silk Screen &amp; DTF • Pedido mínimo 20 peças • Mogi das Cruzes &amp; envio nacional
      </div>

      <header className="navbar">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onGoHome();
          }}
          className="logo"
        >
          <Shirt size={30} color="#d96b1b" strokeWidth={2.2} />
          <span className="logo-text-wrap">
            <span className="logo-title">Estamify</span>
            <span className="logo-sub">Personalização Têxtil</span>
          </span>
        </a>
        <button type="button" className="button button-outline button-sm" onClick={onGoHome}>
          ← Catálogo Completo
        </button>
      </header>

      <main className="section-wrap" style={{ maxWidth: 960 }}>
        <div className="hero-pill">
          <span className="authority-dot" aria-hidden="true" />
          {data.eyebrow}
        </div>
        <h1 style={{ fontSize: "clamp(2rem, 4.2vw, 3.1rem)", lineHeight: 1.1, marginBottom: 18 }}>
          {data.title}
        </h1>
        <p style={{ color: "var(--text-soft)", fontSize: "1.08rem", lineHeight: 1.65, marginBottom: 28 }}>
          {data.description}
        </p>

        <div className="process-step-pro" style={{ marginBottom: 28 }}>
          <span className="eyebrow">DIFERENCIAIS DO SEGMENTO</span>
          <ul style={{ paddingLeft: 20, margin: "8px 0 0", lineHeight: 1.85, color: "var(--text-soft)" }}>
            {data.highlights.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
          <a
            href={waUrl}
            target="_blank"
            rel="noreferrer"
            className="button button-gold"
            onClick={() => trackEvent("whatsapp_click", { path, label: `segmento_${path}` })}
          >
            Solicitar orçamento pelo WhatsApp ↗
          </a>
          <button type="button" className="button button-outline" onClick={onGoHome}>
            Ver catálogo de peças
          </button>
        </div>
      </main>
    </div>
  );
}

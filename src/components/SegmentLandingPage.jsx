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
      "Atendimento direto em Mogi das Cruzes, Alto Tietê e envio para todo o Brasil",
    ],
    whatsappMsg:
      "Olá! Vim pela página de Empresas da ESTAMIFY e gostaria de um orçamento de uniformes personalizados.",
  },
  "/escolas": {
    eyebrow: "ESCOLAS & FORMATURAS",
    title: "Camisetas para Escolas, Terceirão e Eventos Estudantis",
    description:
      "Modelos infantis (2 a 16) e adultos (P ao G1), além de moletons com e sem gorro para turmas, gincanas e formaturas.",
    highlights: [
      "Grade completa infantil e adulto para toda a escola",
      "DTF com cores vivas para artes criativas ou Silk Screen para grandes tiragens",
      "Acompanhamento transparente de arte e prazo de entrega",
    ],
    whatsappMsg:
      "Olá! Vim pela página de Escolas da ESTAMIFY e quero orçar camisetas personalizadas para turma/evento escolar.",
  },
  "/eventos": {
    eyebrow: "EVENTOS & PROMOCIONAL",
    title: "Camisetas Personalizadas para Eventos, Feiras e Ativações",
    description:
      "Produção ágil e organizada para staffs, promotores, lançamentos e brindes corporativos com acabamento profissional.",
    highlights: [
      "Estampa frente, costas e mangas conforme o projeto do evento",
      "Alta definição de logotipos em Silk Screen ou DTF",
      "Atendimento ágil via WhatsApp para fechar grade e prazo",
    ],
    whatsappMsg:
      "Olá! Vim pela página de Eventos da ESTAMIFY e preciso de orçamento de camisetas para um evento.",
  },
  "/igrejas": {
    eyebrow: "IGREJAS & MINISTÉRIOS",
    title: "Camisetas para Igrejas, Congressos, Retiros e Ministérios",
    description:
      "Vista sua congregação, jovens e equipes de recepção com peças confortáveis, duráveis e personalização fiel à identidade do encontro.",
    highlights: [
      "Conforto e excelente caimento para eventos de dia inteiro",
      "Cores variadas para diferenciar equipes e ministérios",
      "Orçamento claro e atendimento próximo pelo WhatsApp",
    ],
    whatsappMsg:
      "Olá! Vim pela página de Igrejas da ESTAMIFY e gostaria de orçar camisetas para congresso/ministério.",
  },
  "/equipes-esportivas": {
    eyebrow: "EQUIPES ESPORTIVAS & ACADEMIAS",
    title: "Camisetas Dry Fit Personalizadas para Equipes e Academias",
    description:
      "Leveza, respirabilidade e estampa resistente para times, assessorias de corrida, academias e campeonatos.",
    highlights: [
      "Tecido Dry Fit leve e confortável para treinos e competições",
      "Personalização nítida de escudos, patrocinadores e nomes",
      "Atendimento para equipes de Mogi das Cruzes, região e todo o país",
    ],
    whatsappMsg:
      "Olá! Vim pela página de Equipes Esportivas da ESTAMIFY e quero orçar camisetas Dry Fit personalizadas.",
  },
};

export default function SegmentLandingPage({ path, onGoHome }) {
  const data = SEGMENT_PAGES[path];
  if (!data) return null;

  const waUrl = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(data.whatsappMsg)}`;

  return (
    <div style={{ minHeight: "100svh", background: "#171717", color: "#f5f3ef", padding: "32px 6%" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 40 }}>
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onGoHome();
          }}
          className="logo"
        >
          <span className="logo-name">
            Estamify<span>.</span>
          </span>
        </a>
        <button type="button" className="button button-outline" onClick={onGoHome}>
          ← Voltar ao catálogo completo
        </button>
      </header>

      <main style={{ maxWidth: 860, margin: "0 auto" }}>
        <span className="eyebrow">{data.eyebrow}</span>
        <h1 style={{ fontSize: "clamp(1.8rem, 4vw, 2.7rem)", lineHeight: 1.15, marginTop: 8 }}>
          {data.title}
        </h1>
        <p style={{ color: "#d8d2c9", fontSize: "1.08rem", lineHeight: 1.65 }}>{data.description}</p>

        <div
          style={{
            background: "#1e1e1e",
            border: "1px solid rgba(210,177,141,0.22)",
            borderRadius: 16,
            padding: 24,
            margin: "28px 0",
          }}
        >
          <h2 style={{ marginTop: 0, fontSize: "1.15rem", color: "#d2b18d" }}>
            Por que fazer com a Estamify?
          </h2>
          <ul style={{ paddingLeft: 20, lineHeight: 1.8 }}>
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
            Ver todos os produtos
          </button>
        </div>
      </main>
    </div>
  );
}

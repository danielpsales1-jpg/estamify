
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Analytics } from "@vercel/analytics/react";
import {
  Award,
  CheckCircle2,
  Handshake,
  Headphones,
  Layers,
  MessageCircle,
  Palette,
  ShieldCheck,
  Shirt,
  Truck,
} from "lucide-react";
import "./App.css";
import AdminDashboard from "./admin/AdminDashboard.jsx";
import SegmentLandingPage, { SEGMENT_PAGES } from "./components/SegmentLandingPage.jsx";
import VirtualAssistantWidget from "./components/VirtualAssistantWidget.jsx";
import {
  captureAttribution,
  getAttribution,
  getLgpdConsent,
  setLgpdConsent,
  trackEvent,
} from "./lib/tracking.js";
import { readLocalCollection } from "./lib/storageClient.js";

const WHATSAPP = "5511927351844";

const linkWhatsApp = (mensagem) =>
  `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensagem)}`;

const mensagemProduto = (produto) =>
  `Olá! Vim pelo site da ESTAMIFY e tenho interesse em *${produto}*. Gostaria de conhecer as opções de personalização e consultar os preços. Sei que o pedido mínimo é de 20 peças.`;

const CATEGORIAS = [
  "Todos",
  "Linha Básica",
  "Infantil & Feminino",
  "Corporativo & Uniformes",
  "Esportivo & Inverno",
];

const CORES = [
  { nome: "Branco", valor: "#ffffff" },
  { nome: "Preto", valor: "#171717" },
  { nome: "Vermelho", valor: "#c62828" },
  { nome: "Azul-marinho", valor: "#172b4d" },
  { nome: "Azul", valor: "#2876bd" },
  { nome: "Verde", valor: "#276749" },
  { nome: "Amarelo", valor: "#f2cc45" },
  { nome: "Cinza", valor: "#888888" },
  { nome: "Bege", valor: "#d8c3a5" },
  { nome: "Rosa", valor: "#e7a9bb" },
  { nome: "Laranja", valor: "#e87528" },
];

/* =====================================================
   COMPONENTE DE IMAGENS
   Tenta diferentes combinações de maiúsculas,
   minúsculas e extensões para encontrar os arquivos.
===================================================== */

function ImagemProduto({ basePath, alt, loading, cor = "#ffffff" }) {
  const [imagemIndex, setImagemIndex] = useState(0);
  const [esgotou, setEsgotou] = useState(false);

  const caminhos = useMemo(() => {
    const partes = basePath.split("/");
    const nome = partes.pop();
    const pasta = partes.join("/");

    const nomes = [...new Set([
      nome,
      nome.toUpperCase(),
      nome.toLowerCase(),
    ])];

    const extensoes = [".png", ".jpg", ".jpeg", ".webp"];

    return nomes.flatMap((nomeArquivo) =>
      extensoes.map((extensao) =>
        `${pasta}/${encodeURIComponent(nomeArquivo)}${extensao}`
      )
    );
  }, [basePath]);

  useEffect(() => {
    setImagemIndex(0);
    setEsgotou(false);
  }, [basePath]);

  const handleError = () => {
    if (imagemIndex + 1 < caminhos.length) {
      setImagemIndex((prev) => prev + 1);
    } else {
      setEsgotou(true);
    }
  };

  if (esgotou) {
    return (
      <span className="image-unavailable">
        Imagem indisponível no momento
      </span>
    );
  }

  const imagemAtual = caminhos[imagemIndex];

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <img
        key={imagemAtual}
        src={imagemAtual}
        alt={alt}
        loading={loading}
        onError={handleError}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "contain",
          objectPosition: "center",
          display: "block",
        }}
      />

      {cor !== "#ffffff" && (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: cor,
            mixBlendMode: "multiply",
            pointerEvents: "none",
            WebkitMaskImage: `url("${imagemAtual}")`,
            maskImage: `url("${imagemAtual}")`,
            WebkitMaskSize: "contain",
            maskSize: "contain",
            WebkitMaskPosition: "center",
            maskPosition: "center",
            WebkitMaskRepeat: "no-repeat",
            maskRepeat: "no-repeat",
          }}
        />
      )}
    </div>
  );
}

/* =====================================================
   VISTAS DOS PRODUTOS
===================================================== */

const VISTAS_PADRAO = (pasta) => [
  { rotulo: "Frente", src: `${pasta}/FRENTE` },
  { rotulo: "Costas", src: `${pasta}/COSTAS` },
  { rotulo: "Manga Dir.", src: `${pasta}/MANGA-DIREITA` },
  { rotulo: "Manga Esq.", src: `${pasta}/MANGA-ESQUERDA` },
];

/* =====================================================
   CATÁLOGO
===================================================== */

const PRODUTOS = [
  {
    id: "camisetas",
    nome: "Camisetas",
    numero: "01",
    categoria: "Linha Básica",
    descricao:
      "Camisetas personalizadas para marcas, comércios e empresas. Ótimo caimento e base ideal para Silk Screen ou DTF.",
    vistas: VISTAS_PADRAO("/camisetas"),
  },
  {
    id: "camisetas-infantis",
    nome: "Camisetas infantis",
    numero: "02",
    categoria: "Infantil & Feminino",
    descricao:
      "Modelos confortáveis e resistentes para eventos escolares, ações promocionais e personalização infantil.",
    vistas: VISTAS_PADRAO("/infantil"),
  },
  {
    id: "baby-look",
    nome: "Baby Look",
    numero: "03",
    categoria: "Infantil & Feminino",
    descricao:
      "Modelagem feminina acinturada para marcas autorais, equipes de atendimento e negócios.",
    vistas: VISTAS_PADRAO("/babylook"),
  },
  {
    id: "manga-longa",
    nome: "Manga longa",
    numero: "04",
    categoria: "Linha Básica",
    descricao:
      "Peças versáteis para composições de streetwear, marcas e equipes que buscam um visual mais encorpado.",
    vistas: VISTAS_PADRAO("/manga-longa"),
  },
  {
    id: "moletom-gorro",
    nome: "Moletom com gorro",
    numero: "05",
    categoria: "Esportivo & Inverno",
    descricao:
      "Conforto térmico com capuz para drops de marcas, coleções sazonais e uniformes de frio.",
    vistas: VISTAS_PADRAO("/moletom-gorro"),
  },
  {
    id: "moletom-sem-gorro",
    nome: "Moletom sem gorro",
    numero: "06",
    categoria: "Esportivo & Inverno",
    descricao:
      "Modelagem gola careca encorpada para marcas, eventos e dias mais frios.",
    vistas: VISTAS_PADRAO("/moletom-sem-gorro"),
  },
  {
    id: "polo",
    nome: "Camiseta Polo",
    numero: "07",
    categoria: "Corporativo & Uniformes",
    descricao:
      "Camisetas polo personalizadas para empresas, equipes e marcas. Uma opção elegante e profissional para uniformes e identificação da sua equipe.",
    vistas: VISTAS_PADRAO("/polo"),
  },
  {
    id: "dry-fit",
    nome: "Camiseta Dry Fit",
    numero: "08",
    categoria: "Esportivo & Inverno",
    descricao:
      "Camisetas Dry Fit para equipes esportivas, academias, eventos e grupos. Leveza, conforto e personalização para acompanhar sua equipe.",
    vistas: VISTAS_PADRAO("/dry fit"),
  },
];

/* =====================================================
   TABELAS DE MEDIDAS
===================================================== */

const MEDIDAS_POR_PRODUTO = {
  camisetas: [
    { tamanho: "P", largura: "51 cm", comprimento: "70 cm" },
    { tamanho: "M", largura: "53 cm", comprimento: "72,5 cm" },
    { tamanho: "G", largura: "55 cm", comprimento: "75 cm" },
    { tamanho: "GG", largura: "57 cm", comprimento: "77,5 cm" },
    { tamanho: "G1", largura: "59 cm", comprimento: "80 cm" },
  ],
  "camisetas-infantis": [
    { tamanho: "2", largura: "30 cm", comprimento: "40 cm" },
    { tamanho: "4", largura: "33 cm", comprimento: "44 cm" },
    { tamanho: "6", largura: "35 cm", comprimento: "48 cm" },
    { tamanho: "8", largura: "37 cm", comprimento: "52 cm" },
    { tamanho: "10", largura: "40 cm", comprimento: "56 cm" },
    { tamanho: "12", largura: "43 cm", comprimento: "60 cm" },
    { tamanho: "14", largura: "46 cm", comprimento: "64 cm" },
    { tamanho: "16", largura: "49 cm", comprimento: "68 cm" },
  ],
  "baby-look": [
    { tamanho: "P", largura: "42 cm", comprimento: "56 cm" },
    { tamanho: "M", largura: "48 cm", comprimento: "60 cm" },
    { tamanho: "G", largura: "51 cm", comprimento: "62 cm" },
    { tamanho: "GG", largura: "54 cm", comprimento: "64 cm" },
    { tamanho: "G1", largura: "57 cm", comprimento: "66 cm" },
  ],
  "manga-longa": [
    { tamanho: "P", largura: "51 cm", comprimento: "70 cm" },
    { tamanho: "M", largura: "53 cm", comprimento: "72,5 cm" },
    { tamanho: "G", largura: "55 cm", comprimento: "75 cm" },
    { tamanho: "GG", largura: "57 cm", comprimento: "77,5 cm" },
    { tamanho: "G1", largura: "59 cm", comprimento: "80 cm" },
  ],
  "moletom-gorro": [
    { tamanho: "P", largura: "58 cm", comprimento: "65 cm" },
    { tamanho: "M", largura: "60 cm", comprimento: "70 cm" },
    { tamanho: "G", largura: "62 cm", comprimento: "73 cm" },
    { tamanho: "GG", largura: "64 cm", comprimento: "75 cm" },
    { tamanho: "G1", largura: "66 cm", comprimento: "77 cm" },
  ],
  "moletom-sem-gorro": [
    { tamanho: "P", largura: "58 cm", comprimento: "68 cm" },
    { tamanho: "M", largura: "60 cm", comprimento: "73 cm" },
    { tamanho: "G", largura: "62 cm", comprimento: "75 cm" },
    { tamanho: "GG", largura: "64 cm", comprimento: "77 cm" },
    { tamanho: "G1", largura: "66 cm", comprimento: "79 cm" },
  ],
};

const TECNICAS = [
  {
    numero: "01",
    nome: "SILK SCREEN",
    titulo: "Silk Screen",
    descricao:
      "Técnica clássica de estamparia com excelente rendimento em tiragens, ótima durabilidade e padrão firme para marcas e uniformes.",
    pontos: [
      "Ideal para produções em quantidade",
      "Alta durabilidade nas lavagens",
      "Acabamento limpo e profissional",
    ],
  },
  {
    numero: "02",
    nome: "DTF",
    titulo: "Impressão DTF",
    descricao:
      "Solução versátil para artes com riqueza de detalhes, gradientes e múltiplas cores, mantendo boa definição de traço.",
    pontos: [
      "Cores vivas e sem limite de tons",
      "Detalhes finos e precisos",
      "Excelente versatilidade de aplicação",
    ],
  },
];

const BENEFICIOS = [
  {
    num: "01",
    titulo: "Personalização sob medida",
    texto:
      "Alinhamos estampa, aplicação e proposta visual ao posicionamento da sua marca.",
  },
  {
    num: "02",
    titulo: "Atendimento direto",
    texto:
      "Fale sem burocracia no WhatsApp para tirar dúvidas e validar seu pedido.",
  },
  {
    num: "03",
    titulo: "Prazo transparente",
    texto:
      "Produção organizada com estimativa clara informada já na etapa do orçamento.",
  },
  {
    num: "04",
    titulo: "Foco em marcas e empresas",
    texto:
      "Peças pensadas para negócios, comércios, eventos e equipes que querem se destacar.",
  },
];

const ETAPAS = [
  {
    num: "01",
    titulo: "Escolha sua peça",
    texto:
      "Conheça os modelos disponíveis e escolha o produto que combina com seu projeto.",
  },
  {
    num: "02",
    titulo: "Fale com a gente",
    texto:
      "Informe a quantidade, os tamanhos e envie sua ideia ou arquivo de estampa pelo WhatsApp.",
  },
  {
    num: "03",
    titulo: "Receba seu orçamento",
    texto:
      "Alinhamos arte, cores, técnica de estampa, valores e prazo de produção.",
  },
  {
    num: "04",
    titulo: "Produção",
    texto:
      "Após a aprovação do orçamento e da arte, seguimos com a produção do pedido.",
  },
];

/* =====================================================
   APLICAÇÃO
===================================================== */

function App() {
  const [currentPath, setCurrentPath] = useState(() =>
    typeof window !== "undefined" ? window.location.pathname : "/"
  );
  const [lgpdBannerVisible, setLgpdBannerVisible] = useState(() =>
    typeof window !== "undefined" ? !getLgpdConsent() : false
  );
  const realReviews = useMemo(() => readLocalCollection("reviews", []), []);

  const navigateTo = useCallback((path) => {
    if (typeof window === "undefined") return;
    window.history.pushState({}, "", path);
    setCurrentPath(path);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  useEffect(() => {
    const onPop = () => setCurrentPath(window.location.pathname);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    captureAttribution();
    const startTime = Date.now();
    trackEvent("page_view", { path: currentPath });

    const onWhatsAppClick = (e) => {
      const anchor = e.target?.closest?.("a");
      if (anchor && anchor.href && anchor.href.includes("wa.me/")) {
        trackEvent("whatsapp_click", {
          path: currentPath,
          label: anchor.textContent?.trim().slice(0, 80) || "WhatsApp CTA",
        });
      }
    };

    const onLeave = () => {
      const durationSec = Math.round((Date.now() - startTime) / 1000);
      if (durationSec > 1) {
        trackEvent("session_duration", { path: currentPath, durationSec }, { useBeacon: true });
      }
    };

    document.addEventListener("click", onWhatsAppClick);
    window.addEventListener("pagehide", onLeave);
    return () => {
      document.removeEventListener("click", onWhatsAppClick);
      window.removeEventListener("pagehide", onLeave);
    };
  }, [currentPath]);

  const [menuAberto, setMenuAberto] = useState(false);
  const [produtoMedidas, setProdutoMedidas] = useState(null);
  const [tamanhoSelecionado, setTamanhoSelecionado] = useState("M");
  const [vistasAtivas, setVistasAtivas] = useState({});
  const [coresAtivas, setCoresAtivas] = useState({});
  const [categoriaAtiva, setCategoriaAtiva] = useState("Todos");
  const [busca, setBusca] = useState("");
  const [progressoScroll, setProgressoScroll] = useState(0);

  const [produtoOrcamento, setProdutoOrcamento] = useState(PRODUTOS[0].nome);
  const [quantidadeOrcamento, setQuantidadeOrcamento] = useState("20");
  const [tecnicaOrcamento, setTecnicaOrcamento] = useState("Preciso de orientação");
  const [leadForm, setLeadForm] = useState({ name: "", phone: "", company: "", notes: "" });
  const [leadStatus, setLeadStatus] = useState("");
  const heroRef = useRef(null);

  const selecionarVista = useCallback((produtoId, indice) => {
    setVistasAtivas((anterior) => ({
      ...anterior,
      [produtoId]: indice,
    }));
    trackEvent("product_view", { product: produtoId, label: `vista_${indice}` });
  }, []);

  const abrirModalMedidas = useCallback((produto) => {
    const medidas = MEDIDAS_POR_PRODUTO[produto.id] || [];
    if (!medidas.length) return;

    setTamanhoSelecionado(
      medidas.some((item) => item.tamanho === "M")
        ? "M"
        : medidas[0].tamanho
    );

    setProdutoMedidas(produto);
  }, []);

  const produtosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();

    return PRODUTOS.filter((item) => {
      const bateCategoria =
        categoriaAtiva === "Todos" || item.categoria === categoriaAtiva;

      const bateBusca =
        !termo ||
        item.nome.toLowerCase().includes(termo) ||
        item.descricao.toLowerCase().includes(termo) ||
        item.categoria.toLowerCase().includes(termo);

      return bateCategoria && bateBusca;
    });
  }, [categoriaAtiva, busca]);

  useEffect(() => {
    const atualizarProgresso = () => {
      const alturaTotal =
        document.documentElement.scrollHeight - window.innerHeight;

      if (alturaTotal <= 0) {
        setProgressoScroll(0);
        return;
      }

      setProgressoScroll(
        Math.min(100, Math.max(0, (window.scrollY / alturaTotal) * 100))
      );
    };

    atualizarProgresso();

    window.addEventListener("scroll", atualizarProgresso, {
      passive: true,
    });

    window.addEventListener("resize", atualizarProgresso);

    return () => {
      window.removeEventListener("scroll", atualizarProgresso);
      window.removeEventListener("resize", atualizarProgresso);
    };
  }, []);

  useEffect(() => {
    const elementos = document.querySelectorAll(".reveal");

    if (!("IntersectionObserver" in window)) {
      elementos.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0,
        rootMargin: "0px 0px 100px 0px",
      }
    );

    elementos.forEach((el) => {
      if (!el.classList.contains("is-visible")) {
        observer.observe(el);
      }
    });

    return () => observer.disconnect();
  }, [produtosFiltrados]);

  useEffect(() => {
    if (!produtoMedidas) {
      document.body.classList.remove("modal-open");
      return;
    }

    document.body.classList.add("modal-open");

    const aoPressionarTecla = (evento) => {
      if (evento.key === "Escape") {
        setProdutoMedidas(null);
      }
    };

    window.addEventListener("keydown", aoPressionarTecla);

    return () => {
      document.body.classList.remove("modal-open");
      window.removeEventListener("keydown", aoPressionarTecla);
    };
  }, [produtoMedidas]);

  const handleHeroMouseMove = (e) => {
    if (!heroRef.current) return;

    const rect = heroRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    heroRef.current.style.setProperty("--spot-x", `${x.toFixed(1)}%`);
    heroRef.current.style.setProperty("--spot-y", `${y.toFixed(1)}%`);
  };

  const fecharMenu = () => setMenuAberto(false);

  if (currentPath.startsWith("/admin")) {
    return <AdminDashboard onNavigatePublic={() => navigateTo("/")} />;
  }

  if (SEGMENT_PAGES[currentPath]) {
    return (
      <>
        <SegmentLandingPage path={currentPath} onGoHome={() => navigateTo("/")} />
        <Analytics />
      </>
    );
  }

  return (
    <>
      <div
        className="scroll-progress"
        style={{ transform: `scaleX(${progressoScroll / 100})` }}
        aria-hidden="true"
      />

      <div className="top-strip">
        <div className="top-strip-items">
          <span className="top-strip-item"><Shirt size={14} color="#ea822f" /> Personalização Profissional de Camisetas</span>
          <span className="top-strip-item"><Layers size={14} color="#ea822f" /> Silk Screen e DTF</span>
          <span className="top-strip-item"><Award size={14} color="#ea822f" /> Qualidade Premium</span>
          <span className="top-strip-item"><Truck size={14} color="#ea822f" /> Entrega Ágil (SP e região)</span>
        </div>
        <a
          className="top-strip-wa"
          href={linkWhatsApp("Olá! Vim pelo site da ESTAMIFY e gostaria de falar com a equipe.")}
          target="_blank"
          rel="noreferrer"
        >
          <MessageCircle size={14} /> Fale no WhatsApp
        </a>
      </div>

      <header className="navbar">
        <a href="#inicio" className="logo" onClick={fecharMenu}>
          <Shirt size={32} color="#d96b1b" strokeWidth={2.2} />
          <span className="logo-text-wrap">
            <span className="logo-title">Estamify</span>
            <span className="logo-sub">Personalização Têxtil</span>
          </span>
        </a>

        <nav
          id="menu-principal"
          className={menuAberto ? "nav-links open-mobile" : "nav-links"}
          aria-label="Navegação principal"
        >
          <a href="#inicio" className="active-nav" onClick={fecharMenu}>Home</a>
          <a href="#produtos" onClick={fecharMenu}>Produtos</a>
          <a href="#segmentos" onClick={fecharMenu}>Soluções</a>
          <a href="#tecnicas" onClick={fecharMenu}>Portfólio</a>
          <a href="#como-funciona" onClick={fecharMenu}>Sobre</a>
          <a href="#orcamento-rapido" onClick={fecharMenu}>Contato</a>
          {menuAberto && (
            <a
              href="#orcamento-rapido"
              className="button button-gold"
              style={{ width: "100%", marginTop: 8 }}
              onClick={fecharMenu}
            >
              <MessageCircle size={17} /> Solicitar Orçamento
            </a>
          )}
        </nav>

        <div className="nav-actions">
          <a
            href="#orcamento-rapido"
            className="button button-gold button-sm"
          >
            <MessageCircle size={16} /> Solicitar Orçamento
          </a>
          <button
            type="button"
            className="menu-toggle"
            onClick={() => setMenuAberto((prev) => !prev)}
            aria-label={menuAberto ? "Fechar menu" : "Abrir menu"}
            aria-expanded={menuAberto}
            aria-controls="menu-principal"
          >
            {menuAberto ? "✕" : "☰ Menu"}
          </button>
        </div>
      </header>

      <main>
        <section
          className="hero-ref"
          id="inicio"
          ref={heroRef}
          onMouseMove={handleHeroMouseMove}
        >
          <div className="hero-ref-grid">
            <div>
              <h1>
                SUA CAMISETA.
                <span>SUA IDENTIDADE.</span>
              </h1>

              <p className="hero-lead">
                Personalização de camisetas, uniformes e peças exclusivas para sua
                empresa, evento, equipe ou grupo.
              </p>

              <div className="hero-mini-pillars">
                <div className="hero-mini-pillar">
                  <span className="hero-mini-icon"><Shirt size={20} /></span>
                  <span>Qualidade Premium</span>
                </div>
                <div className="hero-mini-pillar">
                  <span className="hero-mini-icon"><Layers size={20} /></span>
                  <span>Silk Screen e DTF</span>
                </div>
                <div className="hero-mini-pillar">
                  <span className="hero-mini-icon"><Truck size={20} /></span>
                  <span>Produção Ágil</span>
                </div>
                <div className="hero-mini-pillar">
                  <span className="hero-mini-icon"><Handshake size={20} /></span>
                  <span>Atendimento Personalizado</span>
                </div>
              </div>

              <div className="hero-cta-row">
                <a className="button button-gold" href="#orcamento-rapido">
                  <MessageCircle size={18} /> Solicitar meu Orçamento →
                </a>
                <a className="button button-outline" href="#produtos">
                  Ver Produtos
                </a>
              </div>

              <div className="hero-min-note">
                <CheckCircle2 size={17} color="#d96b1b" />
                <span>Pedido mínimo: <strong>20 peças</strong></span>
              </div>
            </div>

            <div className="hero-visual-ref">
              <img
                src="/estamify-premium/hero.webp"
                alt="Modelos vestindo peças personalizadas Estamify"
                loading="eager"
                fetchPriority="high"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </div>
          </div>
        </section>

        <div className="trust-bar-wrap">
          <div className="trust-bar-card">
            <div className="trust-bar-item">
              <span className="trust-bar-icon"><Award size={20} /></span>
              <span>Produção sob medida para marcas e empresas</span>
            </div>
            <div className="trust-bar-item">
              <span className="trust-bar-icon"><ShieldCheck size={20} /></span>
              <span>Materiais de alta durabilidade</span>
            </div>
            <div className="trust-bar-item">
              <span className="trust-bar-icon"><Palette size={20} /></span>
              <span>Personalização total (com sua arte)</span>
            </div>
            <div className="trust-bar-item">
              <span className="trust-bar-icon"><Headphones size={20} /></span>
              <span>Suporte e orçamento rápido via WhatsApp</span>
            </div>
          </div>
        </div>

        <section className="section-wrap" id="produtos">
          <div className="section-center-head">
            <h2>Nossos Produtos</h2>
            <p>Diversas opções para o seu projeto, do básico ao corporativo.</p>
          </div>

          <div className="quick-strip-grid">
            {PRODUTOS.map((p) => (
              <button
                key={p.id}
                type="button"
                className="quick-strip-card"
                onClick={() => {
                  setCategoriaAtiva("Todos");
                  setBusca(p.nome);
                }}
              >
                <div className="quick-strip-thumb">
                  <ImagemProduto basePath={p.vistas[0].src} alt={p.nome} loading="lazy" />
                </div>
                <strong>{p.nome}</strong>
              </button>
            ))}
          </div>

          <div className="catalog-toolbar">
            <div className="filter-pills" role="tablist" aria-label="Filtrar produtos por categoria">
              {CATEGORIAS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={categoriaAtiva === cat}
                  className={categoriaAtiva === cat ? "filter-pill active" : "filter-pill"}
                  onClick={() => setCategoriaAtiva(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            <input
              type="search"
              className="search-box"
              placeholder="Buscar modelo (polo, dry fit, moletom)..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              aria-label="Buscar produto no catálogo"
            />
          </div>

          {produtosFiltrados.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px 20px", background: "#181818", borderRadius: 18 }}>
              <p>Nenhuma peça encontrada para &ldquo;{busca}&rdquo;.</p>
              <button
                type="button"
                className="button button-outline"
                onClick={() => {
                  setCategoriaAtiva("Todos");
                  setBusca("");
                }}
              >
                Mostrar todos os modelos
              </button>
            </div>
          ) : (
            <div className="product-grid">
              {produtosFiltrados.map((produto, idx) => {
                const indiceVista = vistasAtivas[produto.id] ?? 0;
                const vistaAtual = produto.vistas[indiceVista];
                const corAtual = coresAtivas[produto.id] ?? "#ffffff";
                const nomeCor = CORES.find((item) => item.valor === corAtual)?.nome || "Branco";
                const temMedidas = Boolean(MEDIDAS_POR_PRODUTO[produto.id]?.length);

                return (
                  <article className="product-card-pro" key={produto.id}>
                    <div className="product-stage">
                      <span className="product-badge-cat">{produto.categoria}</span>
                      <span className="product-badge-num">{produto.numero}</span>
                      <ImagemProduto
                        basePath={vistaAtual.src}
                        alt={`${produto.nome} - ${vistaAtual.rotulo}`}
                        loading={idx < 3 ? "eager" : "lazy"}
                        cor={corAtual}
                      />
                    </div>

                    <div className="product-body">
                      <div className="view-tabs" role="group" aria-label={`Vistas de ${produto.nome}`}>
                        {produto.vistas.map((vista, indice) => (
                          <button
                            key={vista.rotulo}
                            type="button"
                            className={indiceVista === indice ? "view-tab active" : "view-tab"}
                            onClick={() => selecionarVista(produto.id, indice)}
                          >
                            {vista.rotulo}
                          </button>
                        ))}
                      </div>

                      <div>
                        <h3>{produto.nome}</h3>
                        <p>{produto.descricao}</p>
                      </div>

                      <div className="color-swatches">
                        {CORES.map((item) => (
                          <button
                            key={item.nome}
                            type="button"
                            title={item.nome}
                            aria-label={`Cor ${item.nome}`}
                            className={corAtual === item.valor ? "swatch-dot active" : "swatch-dot"}
                            style={{ backgroundColor: item.valor }}
                            onClick={() =>
                              setCoresAtivas((anterior) => ({
                                ...anterior,
                                [produto.id]: item.valor,
                              }))
                            }
                          />
                        ))}
                        <span style={{ fontSize: "0.75rem", color: "#9b9488", marginLeft: 4 }}>
                          {nomeCor}
                        </span>
                      </div>

                      <div className="product-actions">
                        {temMedidas && (
                          <button
                            type="button"
                            className="button button-outline"
                            onClick={() => abrirModalMedidas(produto)}
                          >
                            Medidas
                          </button>
                        )}
                        <a
                          href="#orcamento-rapido"
                          className="button button-gold"
                          onClick={() => setProdutoOrcamento(produto.nome)}
                        >
                          Orçar modelo ↗
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="cream-band" id="tecnicas">
          <div className="section-wrap">
            <div className="section-header-split">
              <div>
                <span className="eyebrow">TECNOLOGIA DE ESTAMPARIA</span>
                <h2>Silk Screen ou DTF: orientamos a melhor escolha.</h2>
              </div>
              <p>
                Cada técnica entrega um resultado específico para sua tiragem, tecido e nível
                de detalhes da arte.
              </p>
            </div>

            <div className="tech-grid-pro">
              {TECNICAS.map((tecnica) => (
                <article className="tech-card-pro" key={tecnica.nome}>
                  <img
                    src={`/estamify-premium/${tecnica.numero === "01" ? "silk" : "dtf"}.webp`}
                    alt={`Aplicação de ${tecnica.titulo}`}
                    loading="lazy"
                  />
                  <div className="tech-card-content">
                    <span className="eyebrow">{tecnica.numero} • {tecnica.nome}</span>
                    <h3>{tecnica.titulo}</h3>
                    <p style={{ color: "var(--text-soft)", marginTop: 8 }}>{tecnica.descricao}</p>
                    <ul>
                      {tecnica.pontos.map((ponto) => (
                        <li key={ponto}>{ponto}</li>
                      ))}
                    </ul>
                  </div>
                </article>
              ))}
            </div>

            <div className="video-frame-pro" id="video">
              <video src="/video.mp4" controls playsInline preload="none">
                Seu navegador não conseguiu reproduzir este vídeo.
              </video>
            </div>
          </div>
        </section>

        <section className="section-wrap" id="segmentos">
          <div className="section-header-split">
            <div>
              <span className="eyebrow">SOLUÇÕES B2B &amp; GRUPOS</span>
              <h2>Atendimento dedicado para cada tipo de projeto.</h2>
            </div>
            <p>
              Clique no seu segmento para ver recomendações de peças e solicitar um orçamento direcionado.
            </p>
          </div>

          <div className="segments-grid-pro">
            {[
              { path: "/empresas", tag: "B2B", titulo: "Empresas & Uniformes", texto: "Camisetas, Polos e Manga Longa para equipes e atendimento." },
              { path: "/escolas", tag: "EDU", titulo: "Escolas & Formaturas", texto: "Grade infantil e adulto, terceirão, eventos e moletons." },
              { path: "/eventos", tag: "LIVE", titulo: "Eventos & Feiras", texto: "Produção ágil para staffs, ativações e ações promocionais." },
              { path: "/igrejas", tag: "COM", titulo: "Igrejas & Ministérios", texto: "Conforto e unidade visual para congressos e retiros." },
              { path: "/equipes-esportivas", tag: "SPORT", titulo: "Equipes Esportivas", texto: "Dry Fit leve e resistente para times e academias." },
            ].map((seg) => (
              <a
                key={seg.path}
                href={seg.path}
                className="segment-card-pro"
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo(seg.path);
                }}
              >
                <span className="segment-icon-box" style={{ fontFamily: "var(--font-mono)", fontSize: "0.72rem", fontWeight: 700 }}>
                  {seg.tag}
                </span>
                <h3>{seg.titulo}</h3>
                <p style={{ margin: 0, color: "#9b9488", fontSize: "0.88rem" }}>{seg.texto}</p>
                <span style={{ color: "#d2b18d", fontSize: "0.82rem", fontWeight: 600, marginTop: "auto" }}>
                  Explorar solução ↗
                </span>
              </a>
            ))}
          </div>
        </section>

        <section className="cream-band" id="como-funciona">
          <div className="section-wrap">
            <div className="section-header-split">
              <div>
                <span className="eyebrow">PROCESSO TRANSPARENTE</span>
                <h2>Da ideia à entrega em 4 etapas claras.</h2>
              </div>
              <p>Sem burocracia: alinhamento rápido da arte, grade de tamanhos e prazo combinado.</p>
            </div>

            <div className="process-grid-pro">
              {ETAPAS.map((etapa) => (
                <div className="process-step-pro" key={etapa.num}>
                  <span className="process-step-num">ETAPA {etapa.num}</span>
                  <h3>{etapa.titulo}</h3>
                  <p style={{ color: "#9b9488", fontSize: "0.9rem", marginTop: 8 }}>{etapa.texto}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section-wrap" id="orcamento-rapido">
          <div className="quote-split">
            <div>
              <span className="eyebrow">ORÇAMENTO INTELIGENTE</span>
              <h2 style={{ fontSize: "clamp(1.7rem, 3vw, 2.4rem)", lineHeight: 1.14, marginBottom: 14 }}>
                Receba sua proposta comercial personalizada.
              </h2>
              <p style={{ color: "var(--text-soft)", marginBottom: 20 }}>
                Preencha os dados do seu lote ao lado. Registramos seu atendimento na hora
                e abrimos o WhatsApp com todas as informações organizadas para agilizar seu orçamento.
              </p>
              <div style={{ display: "grid", gap: 10, fontSize: "0.9rem", color: "var(--text)" }}>
                <div>✓ <strong>Pedido mínimo:</strong> 20 peças (pode mesclar tamanhos)</div>
                <div>✓ <strong>Técnicas:</strong> Silk Screen e DTF de alta definição</div>
                <div>✓ <strong>Segurança:</strong> Aprovação da arte antes da produção</div>
                <div>✓ <strong>Região:</strong> Mogi das Cruzes, Alto Tietê e todo Brasil</div>
              </div>
            </div>

            <form
              className="quote-form-pro"
              onSubmit={async (e) => {
                e.preventDefault();
                setLeadStatus("Registrando atendimento...");
                const attr = getAttribution();
                const originLabel = attr.ref
                  ? `Parceiro (${attr.ref})`
                  : attr.gclid
                    ? "Google Ads"
                    : attr.utmSource
                      ? `${attr.utmSource}${attr.utmMedium ? ` / ${attr.utmMedium}` : ""}`
                      : "Site Público";

                try {
                  await fetch("/api/lead-capture", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      ...leadForm,
                      productInterest: produtoOrcamento,
                      quantity: Number(quantidadeOrcamento || 20),
                      technique: tecnicaOrcamento,
                      origin: originLabel,
                    }),
                  });
                } catch {
                  // continua para WhatsApp
                }

                trackEvent("whatsapp_click", {
                  path: currentPath,
                  product: produtoOrcamento,
                  label: "formulario_orcamento_rapido",
                });

                const msg = `Olá! Sou *${leadForm.name}*${leadForm.company ? ` (${leadForm.company})` : ""}. Quero um orçamento de *${quantidadeOrcamento} peças* de *${produtoOrcamento}* (técnica: ${tecnicaOrcamento}).${leadForm.notes ? ` Detalhes: ${leadForm.notes}` : ""}`;
                setLeadStatus("Solicitação registrada! Abrindo WhatsApp...");
                window.open(linkWhatsApp(msg), "_blank", "noreferrer");
              }}
            >
              <div className="quote-field">
                <label>Seu nome *</label>
                <input
                  required
                  value={leadForm.name}
                  onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                  placeholder="Ex: Maria Souza"
                />
              </div>
              <div className="quote-field">
                <label>WhatsApp *</label>
                <input
                  required
                  value={leadForm.phone}
                  onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                  placeholder="(11) 99999-9999"
                />
              </div>
              <div className="quote-field">
                <label>Empresa / Evento</label>
                <input
                  value={leadForm.company}
                  onChange={(e) => setLeadForm({ ...leadForm, company: e.target.value })}
                  placeholder="Opcional"
                />
              </div>
              <div className="quote-field">
                <label>Produto</label>
                <select value={produtoOrcamento} onChange={(e) => setProdutoOrcamento(e.target.value)}>
                  {PRODUTOS.map((p) => (
                    <option key={p.id} value={p.nome}>{p.nome}</option>
                  ))}
                </select>
              </div>
              <div className="quote-field">
                <label>Quantidade (mín. 20 peças)</label>
                <input
                  type="number"
                  min="20"
                  required
                  value={quantidadeOrcamento}
                  onChange={(e) => setQuantidadeOrcamento(e.target.value)}
                />
              </div>
              <div className="quote-field">
                <label>Técnica de Estampa</label>
                <select value={tecnicaOrcamento} onChange={(e) => setTecnicaOrcamento(e.target.value)}>
                  <option value="Preciso de orientação">Preciso de orientação</option>
                  <option value="Silk Screen">Silk Screen</option>
                  <option value="DTF">DTF</option>
                </select>
              </div>
              <div className="quote-field full">
                <label>Observações (opcional)</label>
                <input
                  value={leadForm.notes}
                  onChange={(e) => setLeadForm({ ...leadForm, notes: e.target.value })}
                  placeholder="Ex: estampa frente e costas, prazo desejado..."
                />
              </div>
              <div className="full" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <span style={{ fontSize: "0.84rem", color: "#d2b18d" }}>{leadStatus}</span>
                <button type="submit" className="button button-gold">
                  Solicitar Orçamento no WhatsApp ↗
                </button>
              </div>
            </form>
          </div>
        </section>

        {realReviews.length > 0 && (
          <section className="section-wrap" style={{ paddingTop: 0 }}>
            <span className="eyebrow">AVALIAÇÕES VERIFICADAS</span>
            <h2 style={{ marginBottom: 20 }}>O que nossos clientes dizem</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: 16 }}>
              {realReviews.slice(0, 4).map((rev) => (
                <div key={rev.id} style={{ background: "#181818", border: "1px solid rgba(210,177,141,0.18)", borderRadius: 16, padding: 20 }}>
                  <div style={{ color: "#d2b18d", marginBottom: 8 }}>{"★".repeat(Math.max(1, Math.min(5, rev.rating || 5)))}</div>
                  <p style={{ fontSize: "0.92rem", margin: "0 0 10px" }}>&ldquo;{rev.text}&rdquo;</p>
                  <small style={{ color: "#9b9488" }}>{rev.author}{rev.company ? ` • ${rev.company}` : ""}</small>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="section-wrap" id="faq" style={{ paddingTop: 20 }}>
          <div className="section-header-split">
            <div>
              <span className="eyebrow">TIRE SUAS DÚVIDAS</span>
              <h2>Perguntas frequentes</h2>
            </div>
          </div>

          <div className="faq-list-pro">
            {[
              ["Qual é o pedido mínimo?", "Trabalhamos com pedidos comerciais a partir de 20 peças, podendo mesclar tamanhos dentro do mesmo lote."],
              ["Como envio minha arte?", "Envie sua ideia ou arquivo pelo WhatsApp. Alinhamos e aprovamos a arte digital antes de iniciar a produção."],
              ["Quais técnicas estão disponíveis?", "Silk Screen e DTF. Orientamos a melhor escolha conforme sua arte, quantidade e tipo de tecido."],
              ["Qual é o preço e o prazo?", "Informamos valores e prazo de produção transparentes no orçamento, conforme o modelo e a tiragem."],
              ["Posso escolher cores e tamanhos?", "Sim. Consulte as opções do catálogo, confira as tabelas de medidas e confirme a disponibilidade pelo WhatsApp."],
            ].map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="footer-pro">
        <div className="footer-grid">
          <div className="footer-col">
            <a href="#inicio" className="logo" style={{ marginBottom: 12 }}>
              <Shirt size={28} color="#ea822f" strokeWidth={2.2} />
              <span className="logo-text-wrap">
                <span className="logo-title" style={{ color: "#ffffff" }}>Estamify</span>
                <span className="logo-sub" style={{ color: "#c9bfb4" }}>Personalização Têxtil</span>
              </span>
            </a>
            <p style={{ color: "#c9bfb4", fontSize: "0.88rem", maxWidth: 320 }}>
              SUA ARTE. SEU ESTILO. Personalização têxtil profissional em Silk Screen e DTF em Mogi das Cruzes e para todo o Brasil.
            </p>
          </div>

          <div className="footer-col">
            <h4>Navegação</h4>
            <a href="#produtos">Catálogo de Peças</a>
            <a href="#tecnicas">Silk Screen &amp; DTF</a>
            <a href="#como-funciona">Como Funciona</a>
            <a href="#orcamento-rapido">Orçamento Rápido</a>
          </div>

          <div className="footer-col">
            <h4>Segmentos</h4>
            <a href="/empresas" onClick={(e) => { e.preventDefault(); navigateTo("/empresas"); }}>Empresas &amp; Uniformes</a>
            <a href="/escolas" onClick={(e) => { e.preventDefault(); navigateTo("/escolas"); }}>Escolas &amp; Formaturas</a>
            <a href="/eventos" onClick={(e) => { e.preventDefault(); navigateTo("/eventos"); }}>Eventos &amp; Feiras</a>
            <a href="/igrejas" onClick={(e) => { e.preventDefault(); navigateTo("/igrejas"); }}>Igrejas &amp; Ministérios</a>
            <a href="/equipes-esportivas" onClick={(e) => { e.preventDefault(); navigateTo("/equipes-esportivas"); }}>Equipes Esportivas</a>
          </div>

          <div className="footer-col">
            <h4>Atendimento</h4>
            <a href={linkWhatsApp("Olá! Quero falar com a equipe Estamify.")} target="_blank" rel="noreferrer">WhatsApp: (11) 92735-1844</a>
            <span style={{ display: "block", color: "#9b9488", fontSize: "0.86rem", marginBottom: 8 }}>Mogi das Cruzes • Alto Tietê / SP</span>
            <a href="/admin" onClick={(e) => { e.preventDefault(); navigateTo("/admin"); }}>Acesso Administrativo</a>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} ESTAMIFY. Todos os direitos reservados.</span>
          <span>Pedido mínimo comercial: 20 peças • Silk Screen &amp; DTF</span>
        </div>
      </footer>

      {realReviews.length > 0 && (
        <section style={{ padding: "24px 6%", maxWidth: 1100, margin: "0 auto" }}>
          <span className="eyebrow">AVALIAÇÕES VERIFICADAS</span>
          <h2>O que nossos clientes dizem</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
            {realReviews.slice(0, 4).map((rev) => (
              <div key={rev.id} style={{ background: "#1e1e1e", border: "1px solid rgba(210,177,141,0.18)", borderRadius: 12, padding: 16 }}>
                <div style={{ color: "#d2b18d", marginBottom: 6 }}>{"★".repeat(Math.max(1, Math.min(5, rev.rating || 5)))}</div>
                <p style={{ fontSize: "0.9rem", margin: "0 0 8px" }}>"{rev.text}"</p>
                <small style={{ color: "#a6a097" }}>{rev.author}{rev.company ? ` • ${rev.company}` : ""}</small>
              </div>
            ))}
          </div>
        </section>
      )}

      {lgpdBannerVisible && (
        <div
          role="dialog"
          aria-label="Aviso de Privacidade LGPD"
          style={{
            position: "fixed",
            bottom: 16,
            left: 16,
            maxWidth: 360,
            background: "#1e1e1e",
            border: "1px solid rgba(210,177,141,0.35)",
            borderRadius: 12,
            padding: "12px 14px",
            zIndex: 1300,
            fontSize: "0.8rem",
            color: "#d8d2c9",
            boxShadow: "0 10px 30px rgba(0,0,0,0.45)",
          }}
        >
          Utilizamos cookies e métricas anônimas (LGPD) para melhorar sua navegação e atendimento.
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <button
              type="button"
              className="button button-gold"
              style={{ padding: "5px 12px", fontSize: "0.78rem" }}
              onClick={() => {
                setLgpdConsent("accepted");
                setLgpdBannerVisible(false);
              }}
            >
              Entendi
            </button>
          </div>
        </div>
      )}

      <VirtualAssistantWidget />

      {produtoMedidas && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-medidas"
          onClick={() => setProdutoMedidas(null)}
        >
          <div
            className="measure-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close"
              onClick={() => setProdutoMedidas(null)}
              aria-label="Fechar guia de tamanhos"
            >
              ×
            </button>

            <span className="eyebrow">GUIA DE TAMANHOS</span>
            <h2 id="titulo-modal-medidas">{produtoMedidas.nome}</h2>

            <p className="modal-description">
              Tabela de referência (largura × comprimento). As medidas
              podem variar conforme o tecido, corte e modelagem. Selecione
              um tamanho para consultar pelo WhatsApp:
            </p>

            <div
              className="size-selector"
              role="group"
              aria-label="Selecionar tamanho"
            >
              {(MEDIDAS_POR_PRODUTO[produtoMedidas.id] || []).map((m) => (
                <button
                  key={m.tamanho}
                  type="button"
                  className={
                    tamanhoSelecionado === m.tamanho
                      ? "size-pill active"
                      : "size-pill"
                  }
                  onClick={() => setTamanhoSelecionado(m.tamanho)}
                >
                  {m.tamanho}
                </button>
              ))}
            </div>

            <div className="measure-table-wrap">
              <table className="measure-table">
                <thead>
                  <tr>
                    <th>Tamanho</th>
                    <th>Largura</th>
                    <th>Comprimento</th>
                  </tr>
                </thead>

                <tbody>
                  {(MEDIDAS_POR_PRODUTO[produtoMedidas.id] || []).map(
                    (item) => (
                      <tr
                        key={item.tamanho}
                        className={
                          tamanhoSelecionado === item.tamanho
                            ? "selected-row"
                            : undefined
                        }
                        onClick={() =>
                          setTamanhoSelecionado(item.tamanho)
                        }
                        style={{ cursor: "pointer" }}
                      >
                        <td><strong>{item.tamanho}</strong></td>
                        <td>{item.largura}</td>
                        <td>{item.comprimento}</td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>

            <a
              className="button button-gold modal-cta"
              href={linkWhatsApp(
                `Olá! Gostaria de consultar as medidas de *${produtoMedidas.nome}*, tamanho *${tamanhoSelecionado}*, e também receber informações de personalização e preço.`
              )}
              target="_blank"
              rel="noreferrer"
            >
              Consultar tamanho no WhatsApp{" "}
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      )}
      <Analytics />
    </>
  );
}

export default App;

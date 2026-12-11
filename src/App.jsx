
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Analytics } from "@vercel/analytics/react";
import "./App.css";
import AdminDashboard from "./admin/AdminDashboard.jsx";
import SegmentLandingPage, { SEGMENT_PAGES } from "./components/SegmentLandingPage.jsx";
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
  `Olá! Vim pelo site da ESTAMIFY e tenho interesse em *${produto}*. Gostaria de conhecer as opções de personalização e consultar os preços. Sei que o pedido mínimo é de 10 peças.`;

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

      <header className="navbar">
        <a href="#inicio" className="logo" onClick={fecharMenu}>
          <span className="logo-name">
            Estamify<span>.</span>
          </span>
          <span className="logo-tag">Sua arte • Seu estilo</span>
        </a>

        <button
          type="button"
          className="menu-toggle"
          onClick={() => setMenuAberto((prev) => !prev)}
          aria-label={menuAberto ? "Fechar menu" : "Abrir menu"}
          aria-expanded={menuAberto}
          aria-controls="menu-principal"
        >
          {menuAberto ? "✕" : "☰"}
        </button>

        <nav
          id="menu-principal"
          className={menuAberto ? "nav-links open" : "nav-links"}
          aria-label="Navegação principal"
        >
          <a href="#inicio" onClick={fecharMenu}>Início</a>
          <a href="#produtos" onClick={fecharMenu}>Catálogo</a>
          <a href="#segmentos" onClick={fecharMenu}>Segmentos</a>
          <a href="#video" onClick={fecharMenu}>Nosso trabalho</a>
          <a href="#tecnicas" onClick={fecharMenu}>Estamparia</a>
          <a href="#sobre" onClick={fecharMenu}>Sobre</a>
          <a href="#faq" onClick={fecharMenu}>Dúvidas</a>
          <a
            href={linkWhatsApp("Olá! Vim pelo site da ESTAMIFY e gostaria de um orçamento.")}
            target="_blank" rel="noreferrer"
            className="nav-contact"
            onClick={fecharMenu}
          >
            Orçamento no WhatsApp
          </a>
        </nav>
      </header>

      <main>
        <section
          className="hero hero-showcase"
          id="inicio"
          ref={heroRef}
          onMouseMove={handleHeroMouseMove}
        >
          <div className="hero-content">
            <span className="eyebrow">ESTAMPARIA PROFISSIONAL · A PARTIR DE 10 PEÇAS</span>

            <h1>
              Sua marca,
              <br />
              <span>sua identidade.</span>
            </h1>

            <p>
              Camisetas personalizadas para empresas, equipes e eventos.
              Sua marca em peças feitas para o seu projeto.
            </p>

            <div className="hero-actions">
              <a
                className="button button-gold"
                href={linkWhatsApp(
                  "Olá! Vim pelo site da ESTAMIFY e quero personalizar camisetas. Gostaria de consultar as opções e os preços. Sei que o pedido mínimo é de 10 peças."
                )}
                target="_blank"
                rel="noreferrer"
              >
                Solicitar orçamento <span aria-hidden="true">↗</span>
              </a>
              <a className="button button-outline" href="#produtos">Ver catálogo</a>
            </div>

            <div className="hero-meta">
              <span className="hero-meta-item">
                <span className="dot-gold" aria-hidden="true" />
                Pedido mínimo de 10 peças
              </span>
              <span className="hero-meta-item"><span className="dot-gold" aria-hidden="true" />Silk Screen e DTF</span>
              <span className="hero-meta-item"><span className="dot-gold" aria-hidden="true" />Prazo transparente</span>
            </div>
          </div>

          <div className="hero-visual hero-shirt-visual">
            <img
              src="/estamify-premium/hero.webp"
              alt="Ilustração de modelos vestindo camisetas Estamify"
              loading="eager"
              fetchPriority="high"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          </div>
        </section>

        <div className="trust-strip">
          <span>✓ Personalização sob medida</span><span>✓ Atendimento direto</span><span>✓ Prazo transparente</span><span>✓ Empresas e equipes</span>
        </div>
        <section className="signature-section" id="personalizacao">
 <div className="signature-copy"><span className="eyebrow">INSPIRAÇÃO ESTAMIFY</span><h2>Da camiseta à sua identidade.</h2><p>Imagine sua marca no peito, nas costas ou nas mangas. A criação e a aprovação da arte acontecem diretamente pelo WhatsApp.</p><a className="button button-gold" href={linkWhatsApp("Olá! Quero personalizar camisetas com minha marca.")} target="_blank" rel="noreferrer">Personalizar minha camiseta ↗</a></div>
 <div className="signature-pair" style={{ display: "block", minWidth: 0, width: "100%" }}>
            <img src="/estamify-premium/estamify.png" alt="Camiseta Estamify estampada, frente e costas" loading="lazy" style={{ display: "block", width: "100%", height: "auto", aspectRatio: "auto", objectFit: "contain", borderRadius: "18px" }} />
            <small style={{ display: "block", marginTop: "10px" }}>Imagem ilustrativa de personalização.</small>
          </div>
 </section>
        <section className="conversion-panel">
        <div className="quick-quote" id="orcamento">
          <div><span className="eyebrow">ATENDIMENTO DIRETO</span><h2>Orçamento rápido</h2><p>Escolha a peça e a quantidade. Envie sua ideia pelo WhatsApp.</p></div>
          <form onSubmit={(e) => e.preventDefault()}>
            <label>Produto<select value={produtoOrcamento} onChange={(e) => setProdutoOrcamento(e.target.value)}>{PRODUTOS.map((p) => <option key={p.id}>{p.nome}</option>)}</select></label>
            <label>Quantidade<input type="number" min="10" step="1" required value={quantidadeOrcamento} onChange={(e) => setQuantidadeOrcamento(e.target.value)} /></label>
            <label>Técnica de estampa<select value={tecnicaOrcamento} onChange={(e) => setTecnicaOrcamento(e.target.value)}>{["Preciso de orientação", "Silk Screen", "DTF"].map(t => <option key={t}>{t}</option>)}</select></label>
            {Number.isInteger(Number(quantidadeOrcamento)) && Number(quantidadeOrcamento) >= 10 ? <a className="button button-gold" href={linkWhatsApp(`Olá! Gostaria de um orçamento para ${quantidadeOrcamento} peças de ${produtoOrcamento}. Técnica: ${tecnicaOrcamento}.`)} target="_blank" rel="noreferrer">Pedir orçamento no WhatsApp ↗</a> : <span role="status">Informe pelo menos 10 peças.</span>}
          </form>
          <small>Não tem a arte pronta? Converse com nossa equipe sobre as opções.</small>
        </div>

<div className="segments" id="segmentos"><h2>Atendemos diversos segmentos</h2><p>Encontre a solução para sua equipe.</p><div className="segment-grid">{[["Empresas", "Uniformes", "M3 21V5h12v16M15 11h6v10M7 9h4M7 13h4M7 17h4"],["Igrejas", "Ministérios", "M3 21h18V11l-9-6-9 6zM12 1v6M9 3h6M10 21v-6h4v6"],["Restaurantes", "Bares", "M5 3v7q0 3 3 3t3-3V3M8 3v18M19 3q-5 4-5 10h5v8z"],["Academias", "Esportes", "M3 8v8M7 5v14M17 5v14M21 8v8M7 12h10"],["Eventos", "Equipes", "M3 5h18v16H3zM7 2v6M17 2v6M3 10h18M8 15h8"],["Escolas", "Formaturas", "M2 9l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 9v8"]].map(([nome, detalhe, path]) => <a key={nome} href={linkWhatsApp(`Olá! Gostaria de um orçamento de peças personalizadas para ${nome.toLowerCase()}.`)} target="_blank" rel="noreferrer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path}/></svg><strong>{nome}</strong><small>{detalhe}</small></a>)}</div></div>
</section>
<section className="catalog-preview" aria-label="Atalhos do catálogo"><div className="preview-heading"><div><h2>Nosso catálogo</h2><p>Escolha o modelo ideal para seu projeto.</p></div><a href="#produtos" onClick={() => {setCategoriaAtiva("Todos");setBusca("");}}>Ver catálogo completo →</a></div><div className="preview-grid">{[...PRODUTOS].sort((a,b) => ["camisetas","polo","dry-fit","moletom-gorro","moletom-sem-gorro","manga-longa","baby-look","camisetas-infantis"].indexOf(a.id)-["camisetas","polo","dry-fit","moletom-gorro","moletom-sem-gorro","manga-longa","baby-look","camisetas-infantis"].indexOf(b.id)).map(p => <a key={p.id} href="#produtos" onClick={() => {setCategoriaAtiva("Todos");setBusca(p.nome);}}><div className="preview-image"><ImagemProduto basePath={p.vistas[0].src} alt={p.nome} loading="lazy" /></div><strong>{p.nome}</strong></a>)}</div></section>
        <section
          className="products-section reveal is-visible"
          id="produtos"
        >
          <div className="section-heading">
            <div>
              <span className="eyebrow">NOSSO CATÁLOGO</span>
              <h2>Escolha sua peça. A estampa é com você.</h2>
            </div>

            <p>
              Explore os modelos, confira as cores e veja os detalhes.
              Para personalizar e consultar valores, fale diretamente
              com a nossa equipe pelo WhatsApp.
            </p>
          </div>

          <div className="price-notice">
            <span className="eyebrow">ORÇAMENTO PELO WHATSAPP</span>
            <h3>Preços sob consulta</h3>

            <p>
              Os valores dependem do modelo, quantidade, tamanhos e tipo
              de personalização. Entre em contato para receber seu orçamento.
            </p>

            <a
              className="button button-gold"
              href={linkWhatsApp(
                "Olá! Gostaria de consultar os preços dos produtos e opções de personalização da ESTAMIFY."
              )}
              target="_blank"
              rel="noreferrer"
            >
              Consultar preços <span aria-hidden="true">↗</span>
            </a>
          </div>

          <div className="catalog-toolbar">
            <div
              className="filter-tabs"
              role="tablist"
              aria-label="Filtrar produtos por categoria"
            >
              {CATEGORIAS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={categoriaAtiva === cat}
                  className={
                    categoriaAtiva === cat
                      ? "filter-tab active"
                      : "filter-tab"
                  }
                  onClick={() => setCategoriaAtiva(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="search-box">
              <input
                type="search"
                className="search-input"
                placeholder="Buscar peça (ex: camiseta, polo, dry fit)..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                aria-label="Buscar produto no catálogo"
              />

              {busca && (
                <button
                  type="button"
                  className="search-clear"
                  onClick={() => setBusca("")}
                  aria-label="Limpar busca"
                >
                  ×
                </button>
              )}
            </div>
          </div>

          {produtosFiltrados.length === 0 ? (
            <div className="empty-catalog">
              <p>
                Nenhuma peça encontrada para &ldquo;{busca}&rdquo; na
                categoria <strong>{categoriaAtiva}</strong>.
              </p>

              <button
                type="button"
                className="button button-outline"
                onClick={() => {
                  setCategoriaAtiva("Todos");
                  setBusca("");
                }}
              >
                Limpar filtros
              </button>
            </div>
          ) : (
            <div className="product-grid">
              {produtosFiltrados.map((produto, idx) => {
                const indiceVista = vistasAtivas[produto.id] ?? 0;
                const vistaAtual = produto.vistas[indiceVista];
                const corAtual = coresAtivas[produto.id] ?? "#ffffff";

                const temMedidas = Boolean(
                  MEDIDAS_POR_PRODUTO[produto.id]?.length
                );

                return (
                  <article className="product-card" key={produto.id}>
                    <div
                      className="product-gallery-main"
                      style={{
                        position: "relative",
                        height: "300px",
                        backgroundColor: "#f5f3ef",
                        padding: "20px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        overflow: "hidden",
                      }}
                    >
                      <ImagemProduto
                        basePath={vistaAtual.src}
                        alt={`${produto.nome} - ${vistaAtual.rotulo}`}
                        loading={idx < 2 ? "eager" : "lazy"}
                        cor={corAtual}
                      />

                      <span className="product-number">
                        {produto.numero}
                      </span>

                      <span className="gallery-label">
                        {vistaAtual.rotulo.toUpperCase()}
                      </span>
                    </div>

                    <div
                      className="product-thumbs"
                      role="group"
                      aria-label={`Vistas de ${produto.nome}`}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                        gap: "8px",
                        padding: "14px 18px 6px",
                        margin: 0,
                        backgroundColor: "#f8f2e9",
                      }}
                    >
                      {produto.vistas.map((vista, indice) => {
                        const ativa = indiceVista === indice;

                        return (
                          <button
                            key={vista.rotulo}
                            type="button"
                            aria-pressed={ativa}
                            className={
                              ativa ? "thumb-btn active" : "thumb-btn"
                            }
                            onClick={() =>
                              selecionarVista(produto.id, indice)
                            }
                          >
                            {vista.rotulo}
                          </button>
                        );
                      })}
                    </div>

                    <div
                      className="product-colors"
                      style={{
                        backgroundColor: "#f8f2e9",
                        padding: "14px 18px",
                        display: "flex",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "10px",
                      }}
                    >
                      <span
                        style={{
                          color: "#625347",
                          fontSize: "0.75rem",
                          width: "100%",
                          marginBottom: "2px",
                        }}
                      >
                        CORES DISPONÍVEIS
                      </span>

                      {CORES.map((item) => {
                        const selecionada = corAtual === item.valor;

                        return (
                          <button
                            key={item.nome}
                            type="button"
                            title={item.nome}
                            aria-label={`Selecionar cor ${item.nome}`}
                            aria-pressed={selecionada}
                            onClick={() =>
                              setCoresAtivas((anterior) => ({
                                ...anterior,
                                [produto.id]: item.valor,
                              }))
                            }
                            style={{
                              width: "36px",
                              height: "36px",
                              borderRadius: "50%",
                              backgroundColor: item.valor,
                              border: selecionada
                                ? "3px solid #c9a66b"
                                : "2px solid #777",
                              outline: selecionada
                                ? "2px solid #c9a66b"
                                : "none",
                              outlineOffset: "2px",
                              cursor: "pointer",
                              padding: 0,
                              flexShrink: 0,
                            }}
                          />
                        );
                      })}

                      <span
                        style={{
                          color: "#625347",
                          fontSize: "0.75rem",
                          marginLeft: "4px",
                        }}
                      >
                        {CORES.find((item) => item.valor === corAtual)?.nome}
                      </span>
                    </div>

                    <div className="product-content">
                      <span className="product-category">
                        {produto.categoria} • {produto.numero}
                      </span>

                      <h3>{produto.nome}</h3>

                      <p>{produto.descricao}</p>

                      <p className="product-price-note">
                        Preço e personalização sob consulta.
                      </p>

                      <div className="product-actions">
                        {temMedidas && (
                          <button
                            type="button"
                            className="text-button"
                            onClick={() => abrirModalMedidas(produto)}
                          >
                            Ver medidas <span aria-hidden="true">↗</span>
                          </button>
                        )}

                        <a
                          className="product-whatsapp"
                          href={linkWhatsApp(
                            mensagemProduto(produto.nome)
                          )}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Personalizar e consultar{" "}
                          <span aria-hidden="true">↗</span>
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <p className="catalog-note">
            Este site é uma apresentação dos produtos ESTAMIFY. As imagens
            são ilustrativas. Modelos, cores, disponibilidade e valores
            devem ser confirmados pelo WhatsApp.
          </p>
        </section>

        <section className="intro-section reveal" id="sobre">
          <span className="eyebrow">QUEM SOMOS</span>

          <h2>Sua ideia merece uma identidade própria.</h2>

          <p>
            A ESTAMIFY transforma ideias em peças personalizadas.
            Trabalhamos com camisetas, baby looks, polos, moletons,
            dry fit e uniformes, oferecendo opções para empresas,
            equipes, eventos e marcas.

            Aqui você conhece nossos modelos e encontra a peça ideal
            para representar sua identidade. Você escolhe, personaliza
            e nós cuidamos da produção.
          </p>
        </section>

        <section className="video-section reveal" id="video">
          <div className="section-heading">
            <div>
              <span className="eyebrow">ESTAMIFY NA PRÁTICA</span>
              <h2>Por trás de cada estampa.</h2>
            </div>

            <p>
              Conheça um pouco do nosso trabalho e veja como
              transformamos ideias em produtos personalizados.
            </p>
          </div>

          <div className="video-container">
            <video
              src="/video.mp4"
              controls
              playsInline
              preload="none"
            >
              Seu navegador não conseguiu reproduzir este vídeo.
            </video>
          </div>
        </section>

        <section className="techniques-section reveal" id="tecnicas">
          <div className="section-heading">
            <div>
              <span className="eyebrow">NOSSA ESTAMPARIA</span>
              <h2>Sua ideia ganha vida na estampa.</h2>
            </div>

            <p>
              Conheça algumas das técnicas que utilizamos para transformar
              suas artes em peças personalizadas.
            </p>
          </div>

          <div className="technique-grid">
            {TECNICAS.map((tecnica) => (
              <article className="technique-card" key={tecnica.nome}>
                <img className="tech-photo" src={`/estamify-premium/${tecnica.numero === "01" ? "silk" : "dtf"}.webp`} alt={`Ilustração da técnica ${tecnica.titulo}`} loading="lazy" />
                <span className="tech-number">{tecnica.numero}</span>
                <span className="tech-label">{tecnica.nome}</span>
                <h3>{tecnica.titulo}</h3>
                <p>{tecnica.descricao}</p>

                <ul>
                  {tecnica.pontos.map((ponto) => (
                    <li key={ponto}>{ponto}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section className="benefits-section reveal">
          <span className="eyebrow">POR QUE ESTAMIFY?</span>
          <h2>Seu projeto merece atenção em cada detalhe.</h2>

          <div className="benefits-grid">
            {BENEFICIOS.map((item) => (
              <div className="benefit" key={item.num}>
                <span>{item.num}</span>
                <h3>{item.titulo}</h3>
                <p>{item.texto}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="process-section reveal">
          <span className="eyebrow">COMO FUNCIONA</span>
          <h2>Conheça. Escolha. Personalize.</h2>

          <div className="process-grid">
            {ETAPAS.map((etapa) => (
              <div key={etapa.num}>
                <span>{etapa.num}</span>
                <h3>{etapa.titulo}</h3>
                <p>{etapa.texto}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="benefits-section reveal" id="segmentos">
          <span className="eyebrow">ATENDIMENTO ESPECIALIZADO</span>
          <h2>Soluções sob medida para o seu segmento</h2>

          <div className="benefits-grid">
            {[
              { path: "/empresas", titulo: "Empresas & Uniformes", texto: "Camisetas, Polos e Manga Longa para equipes e atendimento." },
              { path: "/escolas", titulo: "Escolas & Formaturas", texto: "Grade infantil e adulto, terceirão, eventos e moletons." },
              { path: "/eventos", titulo: "Eventos & Feiras", texto: "Produção ágil para staffs, ações promocionais e brindes." },
              { path: "/igrejas", titulo: "Igrejas & Ministérios", texto: "Camisetas confortáveis para congressos, retiros e grupos." },
              { path: "/equipes-esportivas", titulo: "Equipes Esportivas", texto: "Dry Fit leve e resistente para times e academias." },
            ].map((seg) => (
              <a
                key={seg.path}
                href={seg.path}
                className="benefit"
                style={{ textDecoration: "none", display: "block" }}
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo(seg.path);
                }}
              >
                <span style={{ color: "#d2b18d" }}>VER SOLUÇÃO ↗</span>
                <h3>{seg.titulo}</h3>
                <p>{seg.texto}</p>
              </a>
            ))}
          </div>
        </section>

        <section className="order-section reveal" id="orcamento-rapido">
          <div style={{ width: "100%", maxWidth: 820, margin: "0 auto" }}>
            <span className="eyebrow">ORÇAMENTO RÁPIDO</span>
            <h2>Receba sua proposta comercial personalizada</h2>
            <p style={{ color: "#d8d2c9", marginBottom: 18 }}>
              Preencha os dados abaixo para registrar seu atendimento com nossa equipe e abrir o WhatsApp já com seu pedido estruturado (pedido mínimo comercial: 20 peças).
            </p>
            <form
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
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                gap: 12,
                textAlign: "left",
                background: "#1e1e1e",
                padding: 20,
                borderRadius: 14,
                border: "1px solid rgba(210,177,141,0.22)",
              }}
            >
              <div>
                <label style={{ display: "block", fontSize: "0.8rem", color: "#a6a097", marginBottom: 4 }}>Seu nome *</label>
                <input
                  required
                  value={leadForm.name}
                  onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                  placeholder="Ex: Maria Souza"
                  style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid rgba(210,177,141,0.25)", background: "#141414", color: "#f5f3ef" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8rem", color: "#a6a097", marginBottom: 4 }}>WhatsApp *</label>
                <input
                  required
                  value={leadForm.phone}
                  onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                  placeholder="(11) 99999-9999"
                  style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid rgba(210,177,141,0.25)", background: "#141414", color: "#f5f3ef" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8rem", color: "#a6a097", marginBottom: 4 }}>Empresa / Evento</label>
                <input
                  value={leadForm.company}
                  onChange={(e) => setLeadForm({ ...leadForm, company: e.target.value })}
                  placeholder="Opcional"
                  style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid rgba(210,177,141,0.25)", background: "#141414", color: "#f5f3ef" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8rem", color: "#a6a097", marginBottom: 4 }}>Produto</label>
                <select
                  value={produtoOrcamento}
                  onChange={(e) => setProdutoOrcamento(e.target.value)}
                  style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid rgba(210,177,141,0.25)", background: "#141414", color: "#f5f3ef" }}
                >
                  {PRODUTOS.map((p) => (
                    <option key={p.id} value={p.nome}>{p.nome}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8rem", color: "#a6a097", marginBottom: 4 }}>Quantidade (mín. 20)</label>
                <input
                  type="number"
                  min="20"
                  value={quantidadeOrcamento}
                  onChange={(e) => setQuantidadeOrcamento(e.target.value)}
                  style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid rgba(210,177,141,0.25)", background: "#141414", color: "#f5f3ef" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8rem", color: "#a6a097", marginBottom: 4 }}>Técnica</label>
                <select
                  value={tecnicaOrcamento}
                  onChange={(e) => setTecnicaOrcamento(e.target.value)}
                  style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid rgba(210,177,141,0.25)", background: "#141414", color: "#f5f3ef" }}
                >
                  <option value="Preciso de orientação">Preciso de orientação</option>
                  <option value="Silk Screen">Silk Screen</option>
                  <option value="DTF">DTF</option>
                </select>
              </div>
              <div style={{ gridColumn: "1 / -1", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 6 }}>
                <span style={{ fontSize: "0.84rem", color: "#d2b18d" }}>{leadStatus}</span>
                <button type="submit" className="button button-gold">
                  Solicitar Orçamento no WhatsApp ↗
                </button>
              </div>
            </form>
          </div>
        </section>

        <section className="order-section reveal">
          <div>
            <span className="eyebrow">INFORMAÇÕES IMPORTANTES</span>
            <h2>Vamos tirar sua ideia do papel?</h2>

            <p>
              Trabalhamos com <strong>pedido mínimo de 10 peças</strong>.
              Os preços são informados pelo WhatsApp e variam conforme
              o produto, a quantidade, os tamanhos e a personalização.
              Consulte nossa equipe para receber seu orçamento.
            </p>
          </div>

          <a
            className="button button-gold"
            href={linkWhatsApp(
              "Olá! Quero conhecer as opções de produtos personalizados da ESTAMIFY e consultar os preços. Sei que o pedido mínimo é de 10 peças."
            )}
            target="_blank"
            rel="noreferrer"
          >
            Solicitar orçamento pelo WhatsApp <span aria-hidden="true">↗</span>
          </a>
        </section>

        <section className="faq-section" id="faq"><span className="eyebrow">TIRE SUAS DÚVIDAS</span><h2>Perguntas frequentes</h2>{[["Qual é o pedido mínimo?", "Trabalhamos com pedidos a partir de 10 peças."],["Como envio minha arte?", "Envie sua ideia ou arquivo pelo WhatsApp. Alinhamos a arte antes da produção."],["Quais técnicas estão disponíveis?", "Silk Screen e DTF. Orientamos a escolha conforme sua arte e quantidade."],["Qual é o preço e o prazo?", "Informamos valores e prazo de produção no orçamento, conforme o projeto."],["Posso escolher cores e tamanhos?", "Sim. Consulte as opções do catálogo e confirme a disponibilidade pelo WhatsApp."]].map(([q,a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>
        <section className="contact-section reveal" id="contato">
          <span className="eyebrow">FALE COM A ESTAMIFY</span>
          <h2>Tem uma ideia? Vamos personalizar!</h2>

          <p>
            Escolha seu produto, conte o que você precisa e envie sua arte
            pelo WhatsApp. Nossa equipe conversa com você e prepara seu
            orçamento.
          </p>

          <a
            className="button button-gold"
            href={linkWhatsApp(
              "Olá! Vim pelo site da ESTAMIFY. Quero personalizar minhas peças e consultar os preços."
            )}
            target="_blank"
            rel="noreferrer"
          >
            <span>Falar com a equipe</span>{" "}
            <span aria-hidden="true">↗</span>
          </a>
        </section>
      </main>

      <footer className="footer">
        <a href="#inicio" className="logo">
          <span className="logo-name">
            Estamify<span>.</span>
          </span>
        </a>

        <p>
          SUA ARTE. SEU ESTILO. • Personalização que representa sua marca.
        </p>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "center", fontSize: "0.82rem", color: "#a6a097", margin: "8px 0" }}>
          <a href="/empresas" onClick={(e) => { e.preventDefault(); navigateTo("/empresas"); }}>Empresas</a>
          <a href="/escolas" onClick={(e) => { e.preventDefault(); navigateTo("/escolas"); }}>Escolas</a>
          <a href="/eventos" onClick={(e) => { e.preventDefault(); navigateTo("/eventos"); }}>Eventos</a>
          <a href="/igrejas" onClick={(e) => { e.preventDefault(); navigateTo("/igrejas"); }}>Igrejas</a>
          <a href="/equipes-esportivas" onClick={(e) => { e.preventDefault(); navigateTo("/equipes-esportivas"); }}>Equipes Esportivas</a>
          <a href="/admin" onClick={(e) => { e.preventDefault(); navigateTo("/admin"); }}>Painel Admin</a>
        </div>

        <span>
          © {new Date().getFullYear()} ESTAMIFY. Todos os direitos reservados.
        </span>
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

      <a
        className="floating-whatsapp"
        href={linkWhatsApp(
          "Olá! Vim pelo site da ESTAMIFY e gostaria de consultar produtos, personalização e preços."
        )}
        target="_blank"
        rel="noreferrer"
        aria-label="Falar com a ESTAMIFY pelo WhatsApp"
      >
        Solicitar orçamento pelo WhatsApp <span aria-hidden="true">↗</span>
      </a>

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

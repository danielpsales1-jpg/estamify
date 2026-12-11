import { useEffect, useState } from "react";
import { Lock, ShieldCheck } from "lucide-react";

const LOCAL_PASS_HASH_KEY = "estamify_pro_local_pass_hash";
const LOCAL_AUTH_SESSION_KEY = "estamify_pro_local_auth_ok";

async function sha256Hex(text) {
  const buf = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export default function AdminAuthGate({ children, onNavigatePublic }) {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [serverConfigured, setServerConfigured] = useState(false);
  const [hasLocalPass, setHasLocalPass] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function check() {
      const localHash = localStorage.getItem(LOCAL_PASS_HASH_KEY);
      setHasLocalPass(Boolean(localHash));
      try {
        const res = await fetch("/api/auth", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (!active) return;
          setServerConfigured(Boolean(data.serverConfigured));
          if (data.authenticated) {
            setAuthenticated(true);
            setLoading(false);
            return;
          }
          if (!data.serverConfigured && sessionStorage.getItem(LOCAL_AUTH_SESSION_KEY) === "1") {
            setAuthenticated(true);
          }
        } else if (sessionStorage.getItem(LOCAL_AUTH_SESSION_KEY) === "1") {
          setAuthenticated(true);
        }
      } catch {
        if (sessionStorage.getItem(LOCAL_AUTH_SESSION_KEY) === "1") {
          setAuthenticated(true);
        }
      }
      if (active) setLoading(false);
    }
    check();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (serverConfigured) {
      try {
        const res = await fetch("/api/auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "login", password }),
        });
        const data = await res.json();
        if (res.ok && data.authenticated) {
          setAuthenticated(true);
          return;
        }
        setError(data.error || "Senha incorreta.");
      } catch {
        setError("Falha ao conectar com o servidor de autenticação.");
      }
      return;
    }

    // Modo local protegido quando ADMIN_PASSWORD ainda nao foi definida na Vercel
    const existingHash = localStorage.getItem(LOCAL_PASS_HASH_KEY);
    if (!existingHash) {
      if (password.length < 6) {
        setError("Defina uma senha de pelo menos 6 caracteres.");
        return;
      }
      if (password !== confirmPass) {
        setError("As senhas não conferem.");
        return;
      }
      const h = await sha256Hex(password);
      localStorage.setItem(LOCAL_PASS_HASH_KEY, h);
      sessionStorage.setItem(LOCAL_AUTH_SESSION_KEY, "1");
      setHasLocalPass(true);
      setAuthenticated(true);
      return;
    }

    const inputHash = await sha256Hex(password);
    if (inputHash === existingHash) {
      sessionStorage.setItem(LOCAL_AUTH_SESSION_KEY, "1");
      setAuthenticated(true);
    } else {
      setError("Senha incorreta.");
    }
  };

  const handleLogout = async () => {
    sessionStorage.removeItem(LOCAL_AUTH_SESSION_KEY);
    try {
      await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });
    } catch {
      // ignore
    }
    setAuthenticated(false);
    setPassword("");
  };

  if (loading) {
    return (
      <div className="auth-screen">
        <div className="auth-box">Verificando sessão administrativa...</div>
      </div>
    );
  }

  if (!authenticated) {
    const needsSetup = !serverConfigured && !hasLocalPass;
    return (
      <div className="auth-screen">
        <form className="auth-box" onSubmit={handleSubmit}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <Lock size={22} color="#d2b18d" />
            <h1 style={{ margin: 0, fontSize: "1.3rem" }}>
              Estamify<span style={{ color: "#d2b18d" }}>.</span> Pro
            </h1>
          </div>

          <p style={{ color: "#a6a097", fontSize: "0.88rem", marginTop: 0 }}>
            {needsSetup
              ? "Primeiro acesso: defina uma senha administrativa para proteger seu painel."
              : "Acesso restrito à Central de Inteligência Comercial 360°."}
          </p>

          {!serverConfigured && (
            <div
              style={{
                background: "rgba(210, 177, 141, 0.1)",
                border: "1px solid rgba(210, 177, 141, 0.28)",
                borderRadius: 8,
                padding: "10px 12px",
                fontSize: "0.8rem",
                color: "#e6d2bc",
                marginBottom: 14,
              }}
            >
              <ShieldCheck size={14} style={{ verticalAlign: "middle", marginRight: 6 }} />
              Para autenticação server-side em múltiplos dispositivos, adicione{" "}
              <code>ADMIN_PASSWORD</code> nas Environment Variables da Vercel.
            </div>
          )}

          <div className="admin-field" style={{ marginBottom: 12 }}>
            <label htmlFor="admin-pass">{needsSetup ? "Criar senha mestre" : "Senha administrativa"}</label>
            <input
              id="admin-pass"
              type="password"
              className="admin-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Digite sua senha"
              required
              autoFocus
            />
          </div>

          {needsSetup && (
            <div className="admin-field" style={{ marginBottom: 12 }}>
              <label htmlFor="admin-pass-confirm">Confirmar senha</label>
              <input
                id="admin-pass-confirm"
                type="password"
                className="admin-input"
                value={confirmPass}
                onChange={(e) => setConfirmPass(e.target.value)}
                placeholder="Repita a senha"
                required
              />
            </div>
          )}

          {error && (
            <p style={{ color: "#ff8e8e", fontSize: "0.85rem", margin: "6px 0 12px" }}>{error}</p>
          )}

          <div style={{ display: "flex", gap: 10, justifyContent: "space-between", marginTop: 14 }}>
            <button type="button" className="btn-outline" onClick={onNavigatePublic}>
              Voltar ao site
            </button>
            <button type="submit" className="btn-gold">
              {needsSetup ? "Salvar e Entrar" : "Entrar no Painel"}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return typeof children === "function" ? children({ handleLogout }) : children;
}

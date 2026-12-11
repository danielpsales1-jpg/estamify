import { useEffect, useState } from "react";
import { Lock, ShieldAlert } from "lucide-react";

export default function AdminAuthGate({ children, onNavigatePublic }) {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [serverConfigured, setServerConfigured] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function check() {
      try {
        const res = await fetch("/api/auth", { cache: "no-store", credentials: "include" });
        if (res.ok) {
          const data = await res.json();
          if (!active) return;
          setServerConfigured(Boolean(data.serverConfigured));
          setAuthenticated(Boolean(data.authenticated));
        }
      } catch {
        // Sem backend /api/auth disponivel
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

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ action: "login", password }),
      });
      const data = await res.json();
      if (res.ok && data.authenticated) {
        setAuthenticated(true);
        setPassword("");
        return;
      }
      setError(data.error || "Falha ao autenticar.");
    } catch {
      setError("Servidor de autenticação indisponível.");
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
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
            Acesso restrito à Central de Inteligência Comercial 360°.
          </p>

          {!serverConfigured && (
            <div
              style={{
                background: "rgba(220, 68, 68, 0.12)",
                border: "1px solid rgba(220, 68, 68, 0.35)",
                borderRadius: 8,
                padding: "10px 12px",
                fontSize: "0.8rem",
                color: "#ffb4b4",
                marginBottom: 14,
              }}
            >
              <ShieldAlert size={14} style={{ verticalAlign: "middle", marginRight: 6 }} />
              Servidor aguardando configuração: defina <code>ADMIN_PASSWORD</code> e{" "}
              <code>ADMIN_SESSION_SECRET</code> nas Environment Variables da Vercel para liberar o login seguro.
            </div>
          )}

          <div className="admin-field" style={{ marginBottom: 12 }}>
            <label htmlFor="admin-pass">Senha administrativa</label>
            <input
              id="admin-pass"
              type="password"
              className="admin-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Digite sua senha"
              required
              autoFocus
              disabled={!serverConfigured}
            />
          </div>

          {error && (
            <p style={{ color: "#ff8e8e", fontSize: "0.85rem", margin: "6px 0 12px" }}>{error}</p>
          )}

          <div style={{ display: "flex", gap: 10, justifyContent: "space-between", marginTop: 14 }}>
            <button type="button" className="btn-outline" onClick={onNavigatePublic}>
              Voltar ao site
            </button>
            <button type="submit" className="btn-gold" disabled={!serverConfigured}>
              Entrar no Painel
            </button>
          </div>
        </form>
      </div>
    );
  }

  return typeof children === "function" ? children({ handleLogout }) : children;
}

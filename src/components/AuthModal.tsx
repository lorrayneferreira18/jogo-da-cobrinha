import { useState } from "react";
import { supabase, usernameToEmail } from "../supabaseClient";

type Mode = "login" | "signup";

type AuthModalProps = {
  isOpen: boolean;
  onClose: () => void;
  currentUsername: string | null;
  onAuthSuccess: (username: string) => void;
  onLogout: () => void;
};

export default function AuthModal({
  isOpen,
  onClose,
  currentUsername,
  onAuthSuccess,
  onLogout,
}: AuthModalProps) {
  const [mode, setMode] = useState<Mode>("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const resetForm = () => {
    setUsername("");
    setPassword("");
    setError("");
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanUsername = username.trim();
    if (cleanUsername.length < 3) {
      setError("Usuário precisa ter pelo menos 3 caracteres");
      return;
    }
    if (password.length < 6) {
      setError("Senha precisa ter pelo menos 6 caracteres");
      return;
    }

    setLoading(true);
    const email = usernameToEmail(cleanUsername);

    if (mode === "signup") {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { username: cleanUsername } },
      });
      setLoading(false);

      if (signUpError) {
        if (signUpError.message.toLowerCase().includes("already")) {
          setError("Esse usuário já existe. Tente entrar.");
        } else {
          setError("Não foi possível cadastrar. Tente outro usuário.");
        }
        return;
      }

      if (data.user) {
        onAuthSuccess(cleanUsername);
        handleClose();
      }
    } else {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      setLoading(false);

      if (signInError) {
        setError("Usuário ou senha incorretos");
        return;
      }

      if (data.user) {
        const savedUsername =
          (data.user.user_metadata?.username as string | undefined) ??
          cleanUsername;
        onAuthSuccess(savedUsername);
        handleClose();
      }
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    onLogout();
    handleClose();
  };

  return (
    <div
      onClick={handleClose}
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0,0,0,0.75)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 100,
        padding: "16px",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: "#000000",
          border: "2px solid #39ff14",
          borderRadius: "10px",
          padding: "24px",
          width: "100%",
          maxWidth: "320px",
          fontFamily: "'Courier New', monospace",
          color: "#39ff14",
        }}
      >
        {currentUsername ? (
          // Já logado: mostra perfil e botão de sair
          <div style={{ textAlign: "center" }}>
            <div
              style={{
                width: "64px",
                height: "64px",
                borderRadius: "50%",
                backgroundColor: "#39ff14",
                color: "#000000",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "28px",
                fontWeight: "bold",
                margin: "0 auto 12px auto",
              }}
            >
              {currentUsername.charAt(0).toUpperCase()}
            </div>
            <p style={{ fontSize: "16px", marginBottom: "20px" }}>
              Olá, {currentUsername}!
            </p>
            <button
              onClick={handleLogout}
              style={{
                padding: "10px 20px",
                backgroundColor: "transparent",
                border: "1px solid #ff0044",
                color: "#ff0044",
                fontFamily: "'Courier New', monospace",
                fontSize: "14px",
                cursor: "pointer",
                borderRadius: "6px",
              }}
            >
              SAIR
            </button>
          </div>
        ) : (
          // Não logado: formulário de login/cadastro
          <>
            <div style={{ display: "flex", marginBottom: "18px", gap: "8px" }}>
              <button
                onClick={() => { setMode("login"); setError(""); }}
                style={{
                  flex: 1,
                  padding: "8px",
                  backgroundColor: mode === "login" ? "#39ff14" : "transparent",
                  color: mode === "login" ? "#000000" : "#39ff14",
                  border: "1px solid #39ff14",
                  borderRadius: "6px",
                  fontFamily: "'Courier New', monospace",
                  cursor: "pointer",
                }}
              >
                ENTRAR
              </button>
              <button
                onClick={() => { setMode("signup"); setError(""); }}
                style={{
                  flex: 1,
                  padding: "8px",
                  backgroundColor: mode === "signup" ? "#39ff14" : "transparent",
                  color: mode === "signup" ? "#000000" : "#39ff14",
                  border: "1px solid #39ff14",
                  borderRadius: "6px",
                  fontFamily: "'Courier New', monospace",
                  cursor: "pointer",
                }}
              >
                CADASTRAR
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <input
                type="text"
                placeholder="Usuário"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                maxLength={20}
                style={{
                  padding: "10px",
                  backgroundColor: "#0a0a0a",
                  border: "1px solid #39ff14",
                  color: "#39ff14",
                  fontFamily: "'Courier New', monospace",
                  fontSize: "14px",
                  borderRadius: "6px",
                }}
              />
              <input
                type="password"
                placeholder="Senha (mín. 6 caracteres)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  padding: "10px",
                  backgroundColor: "#0a0a0a",
                  border: "1px solid #39ff14",
                  color: "#39ff14",
                  fontFamily: "'Courier New', monospace",
                  fontSize: "14px",
                  borderRadius: "6px",
                }}
              />

              {error && (
                <p style={{ color: "#ff0044", fontSize: "12px", margin: 0 }}>
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                style={{
                  padding: "10px",
                  backgroundColor: "#39ff14",
                  color: "#000000",
                  border: "none",
                  borderRadius: "6px",
                  fontFamily: "'Courier New', monospace",
                  fontSize: "14px",
                  fontWeight: "bold",
                  cursor: loading ? "default" : "pointer",
                  opacity: loading ? 0.6 : 1,
                }}
              >
                {loading ? "AGUARDE..." : mode === "login" ? "ENTRAR" : "CRIAR CONTA"}
              </button>
            </form>
          </>
        )}

        <button
          onClick={handleClose}
          style={{
            marginTop: "16px",
            width: "100%",
            padding: "6px",
            backgroundColor: "transparent",
            border: "none",
            color: "#39ff14",
            opacity: 0.6,
            fontFamily: "'Courier New', monospace",
            fontSize: "12px",
            cursor: "pointer",
          }}
        >
          FECHAR
        </button>
      </div>
    </div>
  );
}
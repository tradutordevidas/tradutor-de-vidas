"use client";

import { useState } from "react";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (res.ok) {
      window.location.href = "/admin";
    } else {
      setError(data.error || "Não foi possível entrar.");
    }
  }

  return (
    <main className="wrap panel" style={{ maxWidth: 440 }}>
      <h1>Área do autor</h1>
      <p className="muted">Só o Ricardo entra aqui. Quem visita o site apenas lê os textos.</p>
      <form onSubmit={submit}>
        <label htmlFor="password">Sua senha</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />
        {error && <p className="error">{error}</p>}
        <div className="row">
          <button type="submit" disabled={loading}>
            {loading ? "Entrando…" : "Entrar"}
          </button>
          <a href="/">Voltar aos textos</a>
        </div>
      </form>
    </main>
  );
}

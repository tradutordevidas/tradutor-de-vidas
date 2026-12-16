"use client";

import { useState } from "react";

// Leitores podem enviar uma página para esta leitura. Nada é publicado
// automaticamente: o Ricardo lê e aprova no admin antes de aparecer.
export default function ContributeForm({ postSlug = "", bookSlug = "", label = "esta leitura" }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", contact: "", content: "", website: "" });
  const [state, setState] = useState("");

  async function submit(e) {
    e.preventDefault();
    setState("sending");
    const res = await fetch("/api/contributions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, postSlug, bookSlug }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setState("sent");
      setForm({ name: "", contact: "", content: "", website: "" });
    } else {
      setState(data.error || "Não foi possível enviar. Tente de novo.");
    }
  }

  if (!open) {
    return (
      <div className="contribute-cta">
        <p>Quer fazer parte desta história?</p>
        <button className="secondary" onClick={() => setOpen(true)}>
          ✍️ Enviar uma página para {label}
        </button>
      </div>
    );
  }

  if (state === "sent") {
    return (
      <div className="contribute-cta">
        <p>
          Página recebida, obrigado! Ela passa pela leitura do autor e, se
          aprovada, aparece aqui com o seu nome. 💛
        </p>
      </div>
    );
  }

  return (
    <form className="contribute-form panel" onSubmit={submit}>
      <h2>Enviar uma página</h2>
      <p className="muted">
        Escreva a sua página para {label}. O autor lê antes de publicar e pode
        creditar o seu nome. Prefere apoiar de outro jeito? Use o botão
        “♡ apoiar” ao lado do título.
      </p>
      <label>Seu nome (como quer ser creditado)</label>
      <input
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
        maxLength={80}
        placeholder="Ex.: Maria de Lisboa"
      />
      <label>Seu e-mail ou @ (opcional, não aparece no site)</label>
      <input
        value={form.contact}
        onChange={(e) => setForm({ ...form, contact: e.target.value })}
        maxLength={120}
      />
      <label>Sua página</label>
      <textarea
        value={form.content}
        onChange={(e) => setForm({ ...form, content: e.target.value })}
        maxLength={8000}
        required
        placeholder="Escreva aqui…"
      />
      {/* Campo invisível anti-spam: humano não preenche */}
      <input
        type="text"
        value={form.website}
        onChange={(e) => setForm({ ...form, website: e.target.value })}
        style={{ display: "none" }}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
      />
      {state && state !== "sending" && <p className="error">{state}</p>}
      <div className="row">
        <button type="submit" disabled={state === "sending"}>
          {state === "sending" ? "Enviando…" : "Enviar para o autor"}
        </button>
        <button type="button" className="secondary" onClick={() => setOpen(false)}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

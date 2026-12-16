"use client";

import { useEffect, useState } from "react";

const emptyForm = { id: null, title: "", excerpt: "", content: "", published: true, book_id: "", chapter_order: 0, complete: true };
const emptyBook = { id: null, title: "", description: "", status: "em_construcao", sort_order: 0 };

function sourceName(referrer) {
  if (!referrer) return "Direto / link colado";
  try {
    const host = new URL(referrer).hostname.replace("www.", "");
    if (host.includes("instagram")) return "Instagram";
    if (host.includes("facebook")) return "Facebook";
    if (host.includes("google")) return "Google";
    if (host.includes("whatsapp")) return "WhatsApp";
    if (host.includes("t.co") || host.includes("twitter") || host.includes("x.com")) return "X / Twitter";
    return host;
  } catch {
    return referrer;
  }
}

export default function AdminClient({ hasDatabase }) {
  const [tab, setTab] = useState("textos");
  const [posts, setPosts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [stats, setStats] = useState(null);
  const [books, setBooks] = useState([]);
  const [bookForm, setBookForm] = useState(emptyBook);
  const [contributions, setContributions] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadPosts() {
    const res = await fetch("/api/posts");
    const data = await res.json().catch(() => ({}));
    if (res.ok) setPosts(data.posts);
    else if (hasDatabase) setError(data.error || "Erro ao carregar textos.");
  }

  async function loadStats() {
    const res = await fetch("/api/stats");
    if (res.ok) setStats(await res.json());
  }

  async function loadBooks() {
    const res = await fetch("/api/books");
    if (res.ok) setBooks((await res.json()).books);
  }

  async function loadContributions() {
    const res = await fetch("/api/contributions");
    if (res.ok) setContributions((await res.json()).contributions);
  }

  useEffect(() => {
    loadPosts();
    loadStats();
    loadBooks();
    loadContributions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function save(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    const url = form.id ? `/api/posts/${form.id}` : "/api/posts";
    const res = await fetch(url, {
      method: form.id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, book_id: form.book_id ? Number(form.book_id) : null }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "Não foi possível salvar.");
      return;
    }
    setMessage(form.published ? "Texto publicado ✓" : "Rascunho salvo ✓");
    setForm(emptyForm);
    loadPosts();
  }

  async function remove(post) {
    if (!confirm(`Apagar “${post.title}” para sempre?`)) return;
    await fetch(`/api/posts/${post.id}`, { method: "DELETE" });
    if (form.id === post.id) setForm(emptyForm);
    loadPosts();
  }

  async function saveBook(e) {
    e.preventDefault();
    setError(""); setMessage("");
    const url = bookForm.id ? `/api/books/${bookForm.id}` : "/api/books";
    const res = await fetch(url, {
      method: bookForm.id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(bookForm),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error || "Não foi possível salvar o livro."); return; }
    setMessage("Livro salvo ✓");
    setBookForm(emptyBook);
    loadBooks();
  }

  async function removeBook(book) {
    if (!confirm(`Apagar o livro “${book.title}”? Os textos dele ficam avulsos, não são apagados.`)) return;
    await fetch(`/api/books/${book.id}`, { method: "DELETE" });
    loadBooks(); loadPosts();
  }

  async function moderate(contribution, status) {
    await fetch(`/api/contributions/${contribution.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    loadContributions();
  }

  async function removeContribution(contribution) {
    if (!confirm("Apagar esta página enviada para sempre?")) return;
    await fetch(`/api/contributions/${contribution.id}`, { method: "DELETE" });
    loadContributions();
  }

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    window.location.href = "/";
  }

  return (
    <main className="wrap wrap-wide panel">
      <div className="row" style={{ justifyContent: "space-between", marginTop: 0 }}>
        <h1 style={{ margin: 0 }}>Tradutor de Vidas · Admin</h1>
        <span className="row" style={{ marginTop: 0 }}>
          <a href="/">Ver site</a>
          <button className="secondary" onClick={logout}>Sair</button>
        </span>
      </div>

      {!hasDatabase && (
        <p className="notice">
          O banco de dados ainda não está conectado, então salvar textos e ver
          acessos ainda não funciona. Na Vercel: <b>Storage → Create Database →
          Neon (grátis)</b>, conecte ao projeto e faça um novo deploy. O passo a
          passo completo está no README do projeto.
        </p>
      )}

      <div className="tabs">
        <button className={tab === "textos" ? "active" : ""} onClick={() => setTab("textos")}>
          Meus textos
        </button>
        <button className={tab === "livros" ? "active" : ""} onClick={() => { setTab("livros"); loadBooks(); }}>
          Livros de contos
        </button>
        <button className={tab === "paginas" ? "active" : ""} onClick={() => { setTab("paginas"); loadContributions(); }}>
          Páginas dos leitores{contributions.some((c) => c.status === "pending") ? ` (${contributions.filter((c) => c.status === "pending").length} novas)` : ""}
        </button>
        <button className={tab === "acessos" ? "active" : ""} onClick={() => { setTab("acessos"); loadStats(); }}>
          De onde acessaram
        </button>
      </div>

      {error && <p className="error">{error}</p>}
      {message && <p style={{ color: "#9fd48a" }}>{message}</p>}

      {tab === "textos" && (
        <>
          <form onSubmit={save}>
            <h2>{form.id ? "Editar texto" : "Novo texto"}</h2>
            <label>Título</label>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            <label>Resumo curto (aparece na página inicial, opcional)</label>
            <input value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} />
            <label>Texto</label>
            <textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} required />
            <label>Livro de contos</label>
            <select value={form.book_id || ""} onChange={(e) => setForm({ ...form, book_id: e.target.value })}>
              <option value="">Texto avulso (sem livro)</option>
              {books.map((b) => (
                <option key={b.id} value={b.id}>{b.title}</option>
              ))}
            </select>
            <label>Ordem no livro (capítulo nº)</label>
            <input type="number" value={form.chapter_order || 0} onChange={(e) => setForm({ ...form, chapter_order: e.target.value })} />
            <label style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <input
                type="checkbox"
                style={{ width: "auto" }}
                checked={form.complete !== false}
                onChange={(e) => setForm({ ...form, complete: e.target.checked })}
              />
              Texto completo (desmarque e ele ganha o aviso “Em construção — nos apoie nessa iniciativa”)
            </label>
            <label style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <input
                type="checkbox"
                style={{ width: "auto" }}
                checked={form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
              />
              Publicado (desmarque para guardar como rascunho, invisível para visitantes)
            </label>
            <div className="row">
              <button type="submit">{form.id ? "Salvar alterações" : "Publicar texto"}</button>
              {form.id && (
                <button type="button" className="secondary" onClick={() => setForm(emptyForm)}>
                  Cancelar edição
                </button>
              )}
            </div>
          </form>

          <h2 style={{ marginTop: 44 }}>Textos salvos ({posts.length})</h2>
          {posts.length === 0 && <p className="muted">Nenhum texto ainda. Publique o primeiro acima.</p>}
          {posts.map((post) => (
            <div className="card" key={post.id} style={{ cursor: "default" }}>
              <div className="date">{post.published ? "Publicado" : "Rascunho"}</div>
              <h2 style={{ fontSize: 22 }}>{post.title}</h2>
              <p>/texto/{post.slug}</p>
              <div className="row">
                <button className="secondary" onClick={() => { setForm(post); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                  Editar
                </button>
                {post.published && <a className="btn secondary" href={`/texto/${post.slug}`}>Abrir</a>}
                <button className="danger" onClick={() => remove(post)}>Apagar</button>
              </div>
            </div>
          ))}
        </>
      )}

      {tab === "livros" && (
        <>
          <form onSubmit={saveBook}>
            <h2>{bookForm.id ? "Editar livro" : "Novo livro de contos"}</h2>
            <label>Título do livro</label>
            <input value={bookForm.title} onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })} required />
            <label>Descrição curta</label>
            <input value={bookForm.description} onChange={(e) => setBookForm({ ...bookForm, description: e.target.value })} />
            <label>Situação</label>
            <select value={bookForm.status} onChange={(e) => setBookForm({ ...bookForm, status: e.target.value })}>
              <option value="em_construcao">Em construção (mostra o aviso pedindo apoio)</option>
              <option value="completo">Completo</option>
            </select>
            <label>Ordem na página inicial</label>
            <input type="number" value={bookForm.sort_order || 0} onChange={(e) => setBookForm({ ...bookForm, sort_order: e.target.value })} />
            <div className="row">
              <button type="submit">{bookForm.id ? "Salvar livro" : "Criar livro"}</button>
              {bookForm.id && <button type="button" className="secondary" onClick={() => setBookForm(emptyBook)}>Cancelar</button>}
            </div>
          </form>
          <h2 style={{ marginTop: 44 }}>Livros ({books.length})</h2>
          {books.length === 0 && <p className="muted">Nenhum livro ainda. Crie o primeiro acima e depois ligue cada texto a ele na aba “Meus textos”.</p>}
          {books.map((book) => (
            <div className="card" key={book.id}>
              <div className="date">{book.status === "completo" ? "Completo" : "Em construção 🚧"}</div>
              <h2 style={{ fontSize: 22 }}>📖 {book.title}</h2>
              <p>{book.description || `/livro/${book.slug}`}</p>
              <div className="row">
                <button className="secondary" onClick={() => { setBookForm(book); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Editar</button>
                <a className="btn secondary" href={`/livro/${book.slug}`}>Abrir</a>
                <button className="danger" onClick={() => removeBook(book)}>Apagar livro</button>
              </div>
            </div>
          ))}
        </>
      )}

      {tab === "paginas" && (
        <>
          <h2>Páginas enviadas pelos leitores</h2>
          <p className="muted">Nada aparece no site sem a sua aprovação. Aprove e a página entra em “Páginas dos leitores” naquela leitura, com o nome de quem enviou.</p>
          {contributions.length === 0 && <p className="muted">Nenhuma página recebida ainda.</p>}
          {contributions.map((c) => (
            <div className="card" key={c.id}>
              <div className="date">
                {c.status === "pending" ? "⏳ Aguardando sua leitura" : c.status === "approved" ? "✅ Publicada" : "Recusada"}
                {" · "}{new Date(c.created_at).toLocaleString("pt-BR")}
                {c.post_slug && ` · texto: ${c.post_slug}`}
                {c.book_slug && ` · livro: ${c.book_slug}`}
              </div>
              <p style={{ whiteSpace: "pre-wrap", color: "var(--text)" }}>{c.content}</p>
              <p className="muted">— {c.name || "Leitor anônimo"}{c.contact ? ` · contato (só você vê): ${c.contact}` : ""}</p>
              <div className="row">
                {c.status !== "approved" && <button onClick={() => moderate(c, "approved")}>Aprovar e publicar</button>}
                {c.status !== "rejected" && <button className="secondary" onClick={() => moderate(c, "rejected")}>Recusar</button>}
                <button className="danger" onClick={() => removeContribution(c)}>Apagar</button>
              </div>
            </div>
          ))}
        </>
      )}

      {tab === "acessos" && (
        <>
          {!stats && <p className="muted">Carregando…</p>}
          {stats && (
            <>
              <div className="grid">
                <div className="stat"><b>{stats.total}</b><span>aberturas nos últimos 30 dias</span></div>
                <div className="stat"><b>{stats.visitors}</b><span>visitantes diferentes (estimativa)</span></div>
                <div className="stat"><b>{stats.cities.length}</b><span>cidades alcançadas</span></div>
              </div>

              <h2>Cidades de onde leram</h2>
              {stats.cities.length === 0 && <p className="muted">Ainda sem acessos registrados. Compartilhe o link de um texto e volte aqui.</p>}
              {stats.cities.length > 0 && (
                <table>
                  <thead><tr><th>Cidade</th><th>Estado</th><th>País</th><th>Aberturas</th></tr></thead>
                  <tbody>
                    {stats.cities.map((c, i) => (
                      <tr key={i}><td>{c.city || "—"}</td><td>{c.region || "—"}</td><td>{c.country || "—"}</td><td>{c.n}</td></tr>
                    ))}
                  </tbody>
                </table>
              )}

              <h2>Páginas mais abertas</h2>
              {stats.pages.length > 0 && (
                <table>
                  <thead><tr><th>Página</th><th>Aberturas</th></tr></thead>
                  <tbody>
                    {stats.pages.map((p, i) => (
                      <tr key={i}><td>{p.path}</td><td>{p.n}</td></tr>
                    ))}
                  </tbody>
                </table>
              )}

              <h2>Acessos recentes</h2>
              {stats.recent.length > 0 && (
                <table>
                  <thead><tr><th>Quando</th><th>Onde</th><th>Página</th><th>Veio de</th><th>Aparelho</th></tr></thead>
                  <tbody>
                    {stats.recent.map((r, i) => (
                      <tr key={i}>
                        <td>{new Date(r.created_at).toLocaleString("pt-BR")}</td>
                        <td>{[r.city, r.region, r.country].filter(Boolean).join(", ") || "—"}</td>
                        <td>{r.path}</td>
                        <td>{sourceName(r.referrer)}</td>
                        <td>{r.device}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <p className="muted">
                A cidade é estimada pelo IP: acerta a região na maioria das vezes,
                mas VPN, rede móvel ou provedor de outra cidade podem deslocar o
                resultado. Não é GPS e não mostra endereço exato de ninguém.
              </p>
            </>
          )}
        </>
      )}
    </main>
  );
}

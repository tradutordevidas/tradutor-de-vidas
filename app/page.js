import { getBooksWithPosts, getPublishedPosts } from "../lib/db";
import DonateButton from "../components/DonateButton";
import BookCover from "../components/BookCover";

export const revalidate = 300; // cache público; o admin invalida ao editar

function formatDate(value) {
  return new Date(value).toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default async function Home() {
  const [books, posts] = await Promise.all([getBooksWithPosts(), getPublishedPosts()]);
  const loose = posts.filter((p) => !p.book_id && !p.book_slug);
  const hasContent = books.length > 0 || posts.length > 0;

  return (
    <main className="wrap">
      <header className="hero">
        <div className="kicker">Diário de Ricardo Schmitt</div>
        <h1>Tradutor de Vidas</h1>
        <p>“Levante sua cabeça e olhe para frente.”</p>
        <p className="muted" style={{ marginTop: 14, fontStyle: "normal", fontSize: 16 }}>
          Escolha um livro da estante e abra — os textos estão lá dentro.
        </p>
      </header>

      {!hasContent && <p className="muted">Nenhum texto publicado ainda.</p>}

      <div className="shelf">
        {books.map((book) => (
          <div key={book.id}>
            <a className="shelf-item" href={`/livro/${book.slug}`} aria-label={`Abrir o livro ${book.title}`}>
              <BookCover book={book} />
            </a>
            <div className="shelf-caption">
              <DonateButton />
              <p className="muted">
                {book.posts.length} {book.posts.length === 1 ? "texto" : "textos"}
                {book.status !== "completo" ? " · em construção 🚧" : " · livro completo"}
              </p>
            </div>
          </div>
        ))}
      </div>

      {loose.length > 0 && (
        <section className="book-section">
          <h2 className="book-title">Textos avulsos</h2>
          {loose.map((post) => (
            <div className="card" key={post.id}>
              <div className="date">{formatDate(post.created_at)}</div>
              <div className="title-row">
                <h2>
                  <a href={`/texto/${post.slug}`} style={{ color: "inherit" }}>
                    {post.title}
                  </a>
                </h2>
                <DonateButton />
              </div>
              <p style={{ marginTop: 8 }}>{post.excerpt || (post.content_preview || post.content || "").slice(0, 180) + "…"}</p>
            </div>
          ))}
        </section>
      )}
    </main>
  );
}

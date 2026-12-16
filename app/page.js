import { getBooksWithPosts, getPublishedPosts } from "../lib/db";
import DonateButton from "../components/DonateButton";
import ConstructionNotice from "../components/ConstructionNotice";

export const dynamic = "force-dynamic";

function formatDate(value) {
  return new Date(value).toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function PostCard({ post }) {
  return (
    <div className="card">
      <div className="date">
        {formatDate(post.created_at)}
        {post.complete === false && " · em construção 🚧"}
      </div>
      <div className="title-row">
        <h2>
          <a href={`/texto/${post.slug}`} style={{ color: "inherit" }}>
            {post.title}
          </a>
        </h2>
        <DonateButton />
      </div>
      <p style={{ marginTop: 8 }}>
        <a href={`/texto/${post.slug}`} style={{ color: "inherit" }}>
          {post.excerpt || post.content.slice(0, 180) + "…"}
        </a>
      </p>
    </div>
  );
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
      </header>

      {!hasContent && <p className="muted">Nenhum texto publicado ainda.</p>}

      {books.map((book) => (
        <section key={book.id} className="book-section">
          <div className="title-row">
            <h2 className="book-title">
              <a href={`/livro/${book.slug}`} style={{ color: "inherit" }}>
                📖 {book.title}
              </a>
            </h2>
            <DonateButton />
          </div>
          {book.description && <p className="muted">{book.description}</p>}
          {book.status !== "completo" && <ConstructionNotice what="Este livro" />}
          {book.posts.length === 0 && (
            <p className="muted">Os contos deste livro estão a caminho.</p>
          )}
          {book.posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </section>
      ))}

      {loose.length > 0 && (
        <section className="book-section">
          <h2 className="book-title">Textos avulsos</h2>
          {loose.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </section>
      )}
    </main>
  );
}

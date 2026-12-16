import { notFound } from "next/navigation";
import { getBookBySlug, getApprovedContributions } from "../../../lib/db";
import DonateButton from "../../../components/DonateButton";
import ConstructionNotice from "../../../components/ConstructionNotice";
import ContributeForm from "../../../components/ContributeForm";

export const revalidate = 300; // cache público; o admin invalida ao editar

export default async function LivroPage({ params }) {
  const { slug } = await params;
  const book = await getBookBySlug(slug);
  if (!book) notFound();
  const contributions = await getApprovedContributions({ bookSlug: slug });

  return (
    <main className="wrap">
      <a href="/">← Todos os livros</a>
      <div className="title-row" style={{ marginTop: 18 }}>
        <h1 style={{ fontSize: "clamp(34px,6vw,54px)", fontWeight: 500, margin: 0 }}>
          📖 {book.title}
        </h1>
        <DonateButton />
      </div>
      {book.description && <p className="muted" style={{ fontSize: 18 }}>{book.description}</p>}
      {book.status !== "completo" && <ConstructionNotice what="Este livro" />}

      <h2 style={{ marginTop: 36 }}>Contos</h2>
      {book.posts.length === 0 && <p className="muted">Os contos deste livro estão a caminho.</p>}
      {book.posts.map((post, i) => (
        <div className="card" key={post.id}>
          <div className="date">
            Capítulo {i + 1}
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
            {post.excerpt || (post.content_preview || post.content || "").slice(0, 180) + "…"}
          </p>
        </div>
      ))}

      {contributions.length > 0 && (
        <>
          <h2 style={{ marginTop: 44 }}>Páginas dos leitores</h2>
          {contributions.map((c) => (
            <div className="card" key={c.id}>
              <div className="body" style={{ whiteSpace: "pre-wrap", lineHeight: 1.8 }}>
                {c.content}
              </div>
              <p className="signature">— {c.name || "Leitor anônimo"}</p>
            </div>
          ))}
        </>
      )}

      <ContributeForm bookSlug={slug} label="este livro" />
    </main>
  );
}

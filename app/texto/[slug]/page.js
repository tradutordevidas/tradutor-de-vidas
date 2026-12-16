import { notFound } from "next/navigation";
import { getPostBySlug, getApprovedContributions } from "../../../lib/db";
import DonateButton from "../../../components/DonateButton";
import ConstructionNotice from "../../../components/ConstructionNotice";
import ContributeForm from "../../../components/ContributeForm";
import BookReader from "../../../components/BookReader";

export const revalidate = 300; // cache público; o admin invalida ao editar

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return {};
  return {
    title: `${post.title} — Tradutor de Vidas`,
    description: post.excerpt || post.content.slice(0, 160),
    openGraph: {
      title: post.title,
      description: post.excerpt || post.content.slice(0, 160),
      type: "article",
      locale: "pt_BR",
    },
  };
}

export default async function TextoPage({ params }) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) notFound();
  const contributions = await getApprovedContributions({ postSlug: slug });
  const underConstruction = post.complete === false || post.book_status === "em_construcao";

  return (
    <main className="wrap article">
      <a href={post.book_slug ? `/livro/${post.book_slug}` : "/"}>
        ← {post.book_title ? `Livro: ${post.book_title}` : "Todos os textos"}
      </a>
      <div className="title-row" style={{ marginTop: 18 }}>
        <h1>{post.title}</h1>
        <DonateButton />
      </div>
      <div className="date" style={{ marginTop: 10 }}>
        {new Date(post.created_at).toLocaleDateString("pt-BR", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })}
      </div>
      {underConstruction && <ConstructionNotice what="Este texto" />}
      <BookReader
        title={post.title}
        content={post.content}
        bookSlug={post.book_slug}
        bookTitle={post.book_title}
      />
      <p className="signature">— Ricardo A. Schmitt</p>

      {contributions.length > 0 && (
        <>
          <h2 style={{ marginTop: 48 }}>Páginas dos leitores</h2>
          {contributions.map((c) => (
            <div className="card" key={c.id}>
              <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.8, fontSize: 18 }}>
                {c.content}
              </div>
              <p className="signature">— {c.name || "Leitor anônimo"}</p>
            </div>
          ))}
        </>
      )}

      <ContributeForm postSlug={slug} label="esta leitura" />
    </main>
  );
}

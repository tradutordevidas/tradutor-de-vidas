import Sketch from "./Sketch";

const COVERS = {
  "contos-de-outono": { bg: "#3a2a1a", frame: "#d9a441" },
  "laco-e-outros-contos-sombrios": { bg: "#241d26", frame: "#a78bca" },
  "o-bicho-homem": { bg: "#26301f", frame: "#b5c48a" },
  "cartas-e-desencontros": { bg: "#3d2230", frame: "#e0a3b8" },
  inspiracoes: { bg: "#1e2e3d", frame: "#93bfd9" },
};

export default function BookCover({ book, large = false }) {
  const cover = COVERS[book.slug] || { bg: "#2b2113", frame: "#d9a441" };
  const [mainTitle, ...rest] = book.title.split(":");
  const subtitle = rest.join(":").trim();
  return (
    <div
      className={`book-cover${large ? " cover-large" : ""}`}
      style={{ background: `linear-gradient(160deg, ${cover.bg}, #171310 130%)`, borderColor: cover.frame }}
    >
      <div className="cover-frame" style={{ borderColor: cover.frame }}>
        <p className="cover-author">Ricardo A. Schmitt</p>
        <div className="cover-art">
          <Sketch bookSlug={book.slug} />
        </div>
        <h3 className="cover-title">{mainTitle.trim()}</h3>
        {subtitle && <p className="cover-subtitle">{subtitle}</p>}
        {book.status !== "completo" && <p className="cover-badge">🚧 em construção</p>}
      </div>
      <div className="cover-spine" aria-hidden="true" />
    </div>
  );
}

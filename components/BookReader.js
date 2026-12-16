"use client";

import { useMemo, useState } from "react";

// Ilustrações desenhadas à mão (traço de lápis com leve tremida), uma por livro.
function Sketch({ bookSlug }) {
  const common = {
    fill: "none",
    stroke: "#5a4632",
    strokeWidth: 2.2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  };
  const accent = { ...common, stroke: "#b07d2b" };
  const faint = { ...common, stroke: "#9a8468", strokeWidth: 1.4 };

  const scenes = {
    "contos-de-outono": (
      <>
        <path {...common} d="M70 250 L70 90 Q70 40 140 38 Q210 40 210 90 L210 250" />
        <path {...faint} d="M140 40 L140 250 M72 145 L208 143" />
        <path {...accent} d="M172 66 Q150 82 160 104 Q168 122 190 120 Q168 132 152 116 Q136 96 150 76 Q160 62 172 66Z" />
        <path {...common} d="M30 262 Q90 248 140 260 Q200 250 252 262" />
        <path {...accent} d="M96 196 q14-16 30-10 q-4 18-22 20 q-10 1-8-10Z M96 196 q10 6 22 8" />
        <path {...common} d="M182 216 q16-12 30-4 q-8 16-26 14 q-10-2-4-10Z M182 216 q12 4 24 4" />
        <path {...faint} d="M52 120 q6 10 0 20 M232 108 q6 10 0 20 M112 84 q5 8 0 16" />
      </>
    ),
    "laco-e-outros-contos-sombrios": (
      <>
        <path {...common} d="M140 150 C90 96 44 104 48 142 C52 178 104 178 140 150 C176 178 228 178 232 142 C236 104 190 96 140 150Z" />
        <path {...accent} d="M128 140 q12-12 24 0 q10 12-2 24 q-12 10-24-2 q-10-12 2-22Z" />
        <path {...common} d="M132 162 q-8 44-30 74 M150 162 q10 42 34 70" />
        <path {...faint} d="M102 236 l-14 14 M102 236 l4 18 M184 232 l16 12 M184 232 l-2 18" />
        <path {...faint} d="M36 70 q10 6 20 0 M224 62 q10 6 20 0 M140 44 q8 8 18 6" />
        <circle {...accent} cx="140" cy="152" r="4" />
      </>
    ),
    "o-bicho-homem": (
      <>
        <path {...common} d="M96 252 q-6-70 22-104 q10-34 44-38 q40-4 54 30 q22 8 18 30 q-3 18-24 20 l-4 62" />
        <path {...accent} d="M150 112 q-16-30-40-36 q22 22 24 44 M196 118 q16-26 40-30 q-20 20-22 40" />
        <circle {...common} cx="176" cy="152" r="7" />
        <circle cx="176" cy="152" r="2.4" fill="#5a4632" />
        <path {...common} d="M196 186 q14 6 26-2 M150 206 q24 12 48 2" />
        <path {...faint} d="M58 96 a26 26 0 1 1 26 26 a26 26 0 1 1-26-26 M84 84 v-14 M84 160 v-14 M46 122 H32 M136 122 h-14 M58 96 l-10-10 M110 96 l10-10 M58 148 l-10 10 M110 148 l10 10" />
        <path {...faint} d="M40 264 Q140 250 244 264" />
      </>
    ),
    "cartas-e-desencontros": (
      <>
        <path {...common} d="M48 150 L140 214 L234 150 L234 248 L48 248 Z" />
        <path {...common} d="M48 150 L140 92 L234 150" />
        <path {...accent} d="M96 128 L96 70 Q96 58 110 58 L172 58 Q186 58 186 72 L186 128" />
        <path {...faint} d="M110 84 q30-8 62 0 M110 102 q30-8 62 0" />
        <path {...accent} d="M140 196 c-14-16-36-6-30 10 c4 12 20 18 30 28 c10-10 26-16 30-28 c6-16-16-26-30-10Z" />
        <path {...faint} d="M216 52 q-16 12-8 28 q7 14 24 12 q-16 10-30-2 q-12-12-4-28 q7-12 18-10Z" />
        <path {...faint} d="M44 76 q8-8 16 0 q8-8 16 0" />
      </>
    ),
    inspiracoes: (
      <>
        <path {...common} d="M62 208 L218 208 L196 244 L86 244 Z" />
        <path {...common} d="M140 208 L140 66" />
        <path {...accent} d="M140 72 Q196 108 190 176 L140 176 Z" />
        <path {...common} d="M132 88 Q92 120 96 176 L132 176 Z" />
        <path {...faint} d="M140 66 l34 8 l-34 10" />
        <path {...common} d="M28 262 q18-14 36 0 q18 14 36 0 q18-14 36 0 q18 14 36 0 q18-14 36 0 q18 14 36 0" />
        <path {...faint} d="M44 84 q10-12 22-4 q10-10 22-2 M196 44 q8-10 18-4 q8-8 18-2" />
        <path {...accent} d="M228 96 l3 10 10 3-10 3-3 10-3-10-10-3 10-3Z" />
      </>
    ),
  };

  return (
    <svg viewBox="0 0 280 300" className="book-sketch" role="img" aria-label="Ilustração desenhada à mão">
      <defs>
        <filter id="pencil-wobble">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" />
        </filter>
      </defs>
      <g filter="url(#pencil-wobble)">{scenes[bookSlug] || scenes.inspiracoes}</g>
    </svg>
  );
}

function paginate(content) {
  const paragraphs = content.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const chunks = [];
  for (const p of paragraphs) {
    if (p.length <= 900) {
      chunks.push(p);
    } else {
      const sentences = p.match(/[^.!?…]+[.!?…]+["”']?\s*/g) || [p];
      let cur = "";
      for (const s of sentences) {
        if ((cur + s).length > 850 && cur) {
          chunks.push(cur.trim());
          cur = s;
        } else {
          cur += s;
        }
      }
      if (cur.trim()) chunks.push(cur.trim());
    }
  }
  const pages = [];
  let page = "";
  for (const c of chunks) {
    if ((page + "\n\n" + c).length > 950 && page) {
      pages.push(page);
      page = c;
    } else {
      page = page ? page + "\n\n" + c : c;
    }
  }
  if (page) pages.push(page);
  return pages.length ? pages : [content];
}

export default function BookReader({ title, content, bookSlug, bookTitle }) {
  const pages = useMemo(() => paginate(content), [content]);
  const [page, setPage] = useState(0);
  const [flip, setFlip] = useState(null); // "next" | "prev"
  const [bookMode, setBookMode] = useState(true);

  const turn = (dir) => {
    if (flip) return;
    const target = page + dir;
    if (target < 0 || target >= pages.length) return;
    setFlip(dir > 0 ? "next" : "prev");
    window.setTimeout(() => {
      setPage(target);
      setFlip(null);
    }, 720);
  };

  if (!bookMode) {
    return (
      <>
        <div className="book-toggle">
          <button type="button" className="secondary" onClick={() => setBookMode(true)}>
            📖 Ler como livro
          </button>
        </div>
        <div className="body">{content}</div>
      </>
    );
  }

  return (
    <div className="book-reader">
      <div className="book-toggle">
        <button type="button" className="secondary" onClick={() => setBookMode(false)}>
          Ler texto corrido
        </button>
      </div>
      <div className="book-spread">
        <div className="book-page book-left">
          <Sketch bookSlug={bookSlug} />
          <p className="book-hand-title">{title}</p>
          {bookTitle && <p className="book-hand-book">{bookTitle}</p>}
          <span className="book-pagenum">{page * 2 + 1}</span>
        </div>
        <div
          className="book-page book-right"
          onClick={() => turn(1)}
          title={page < pages.length - 1 ? "Toque para virar a página" : undefined}
        >
          <div className="book-text">{pages[page]}</div>
          <span className="book-pagenum">{page * 2 + 2}</span>
        </div>
        {flip && (
          <div className={`book-leaf ${flip === "next" ? "leaf-next" : "leaf-prev"}`} aria-hidden="true">
            <div className="leaf-face leaf-front">
              <div className="book-text">{flip === "next" ? pages[page] : pages[page - 1]}</div>
            </div>
            <div className="leaf-face leaf-back">
              <Sketch bookSlug={bookSlug} />
            </div>
          </div>
        )}
      </div>
      <div className="book-controls">
        <button type="button" className="secondary" onClick={() => turn(-1)} disabled={page === 0 || !!flip}>
          ← Voltar página
        </button>
        <span>
          Página {page + 1} de {pages.length}
        </span>
        <button
          type="button"
          className="secondary"
          onClick={() => turn(1)}
          disabled={page >= pages.length - 1 || !!flip}
        >
          Virar página →
        </button>
      </div>
    </div>
  );
}

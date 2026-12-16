"use client";

import { useMemo, useState } from "react";
import Sketch from "./Sketch";

function paginate(content) {
  // Páginas curtas o bastante para caber na tela do celular sem rolar:
  // quebra por frases (e por versos, em poemas) mirando ~520 caracteres.
  const LIMIT = 520;
  const units = [];
  for (const para of content.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean)) {
    if (para.length <= LIMIT) { units.push(para); continue; }
    const isVerse = para.includes("\n");
    const pieces = isVerse
      ? para.split("\n")
      : para.match(/[^.!?…]+[.!?…]+["”']?\s*/g) || [para];
    let cur = "";
    for (const piece of pieces) {
      const joiner = isVerse ? "\n" : "";
      if (cur && (cur + joiner + piece).length > LIMIT) {
        units.push(cur.trim());
        cur = piece;
      } else {
        cur = cur ? cur + joiner + piece : piece;
      }
      while (cur.length > LIMIT) {
        units.push(cur.slice(0, LIMIT).trim());
        cur = cur.slice(LIMIT);
      }
    }
    if (cur.trim()) units.push(cur.trim());
  }
  const pages = [];
  let page = "";
  for (const u of units) {
    if (page && (page + "\n\n" + u).length > LIMIT) {
      pages.push(page);
      page = u;
    } else {
      page = page ? page + "\n\n" + u : u;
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
          <div className="book-text page-in" key={page}>{pages[page]}</div>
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

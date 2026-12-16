import { NextResponse } from "next/server";
import { hasDatabase, query } from "../../../../lib/db";
import { isAdmin } from "../../../../lib/auth";

async function guard() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  if (!hasDatabase()) {
    return NextResponse.json({ error: "Banco de dados não conectado." }, { status: 503 });
  }
  return null;
}

export async function PUT(request, { params }) {
  const blocked = await guard();
  if (blocked) return blocked;
  const { id } = await params;
  const { title, excerpt, content, published, book_id, chapter_order, complete } = await request.json().catch(() => ({}));
  if (!title?.trim() || !content?.trim()) {
    return NextResponse.json({ error: "Título e texto são obrigatórios." }, { status: 400 });
  }
  const { rows } = await query(
    `UPDATE posts SET title=$1, excerpt=$2, content=$3, published=$4, book_id=$5, chapter_order=$6, complete=$7, updated_at=now()
     WHERE id=$8
     RETURNING id, title, slug, excerpt, content, published, book_id, chapter_order, complete, created_at`,
    [title.trim(), excerpt?.trim() || "", content, Boolean(published), book_id || null, Number(chapter_order) || 0, complete !== false, id]
  );
  if (!rows[0]) return NextResponse.json({ error: "Texto não encontrado." }, { status: 404 });
  return NextResponse.json({ post: rows[0] });
}

export async function DELETE(request, { params }) {
  const blocked = await guard();
  if (blocked) return blocked;
  const { id } = await params;
  await query("DELETE FROM posts WHERE id=$1", [id]);
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { hasDatabase, query } from "../../../../lib/db";
import { isAdmin } from "../../../../lib/auth";
import { revalidatePath } from "next/cache";
import {
  badRequest,
  crossSiteBlocked,
  dbErrorResponse,
  forbidden,
  optString,
  readJson,
  validId,
} from "../../../../lib/security";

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
  if (crossSiteBlocked(request)) return forbidden();
  const blocked = await guard();
  if (blocked) return blocked;
  const { id } = await params;
  if (!validId(id)) return badRequest();
  const { body, response } = await readJson(request, 1048576);
  if (response) return response;
  const { title, excerpt, content, published, book_id, chapter_order, complete } = body;
  if (
    typeof title !== "string" || !title.trim() || title.length > 300 ||
    typeof content !== "string" || !content.trim() || content.length > 200000 ||
    optString(excerpt, 1000) === null ||
    (book_id !== null && book_id !== undefined && !Number.isInteger(book_id))
  ) {
    return badRequest("Título e texto são obrigatórios (verifique os tamanhos).");
  }
  try {
  const { rows } = await query(
    `UPDATE posts SET title=$1, excerpt=$2, content=$3, published=$4, book_id=$5, chapter_order=$6, complete=$7, updated_at=now()
     WHERE id=$8
     RETURNING id, title, slug, excerpt, content, published, book_id, chapter_order, complete, created_at`,
    [title.trim(), (excerpt || "").trim(), content, Boolean(published), book_id || null, Number(chapter_order) || 0, complete !== false, id]
  );
  if (!rows[0]) return NextResponse.json({ error: "Texto não encontrado." }, { status: 404 });
  revalidatePath("/", "layout");
  return NextResponse.json({ post: rows[0] });
  } catch (error) {
    return dbErrorResponse(error);
  }
}

export async function DELETE(request, { params }) {
  if (crossSiteBlocked(request)) return forbidden();
  const blocked = await guard();
  if (blocked) return blocked;
  const { id } = await params;
  if (!validId(id)) return badRequest();
  try {
    await query("DELETE FROM posts WHERE id=$1", [id]);
  } catch (error) {
    return dbErrorResponse(error);
  }
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}

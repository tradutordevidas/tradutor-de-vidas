import { NextResponse } from "next/server";
import { hasDatabase, query, slugify } from "../../../lib/db";
import { isAdmin } from "../../../lib/auth";
import { revalidatePath } from "next/cache";
import {
  badRequest,
  crossSiteBlocked,
  dbErrorResponse,
  forbidden,
  optString,
  readJson,
} from "../../../lib/security";

async function guard() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  if (!hasDatabase()) {
    return NextResponse.json(
      { error: "Banco de dados não conectado. Configure DATABASE_URL na Vercel." },
      { status: 503 }
    );
  }
  return null;
}

export async function GET() {
  const blocked = await guard();
  if (blocked) return blocked;
  const { rows } = await query(
    "SELECT id, title, slug, excerpt, content, published, book_id, chapter_order, complete, created_at, updated_at FROM posts ORDER BY created_at DESC"
  );
  return NextResponse.json({ posts: rows });
}

export async function POST(request) {
  if (crossSiteBlocked(request)) return forbidden();
  const blocked = await guard();
  if (blocked) return blocked;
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
  let slug = slugify(title);
  const existing = await query("SELECT slug FROM posts WHERE slug LIKE $1", [slug + "%"]);
  const taken = new Set(existing.rows.map((r) => r.slug));
  if (taken.has(slug)) {
    let n = 2;
    while (taken.has(`${slug}-${n}`)) n++;
    slug = `${slug}-${n}`;
  }
  const { rows } = await query(
    `INSERT INTO posts (title, slug, excerpt, content, published, book_id, chapter_order, complete)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     RETURNING id, title, slug, excerpt, content, published, book_id, chapter_order, complete, created_at`,
    [title.trim(), slug, (excerpt || "").trim(), content, Boolean(published), book_id || null, Number(chapter_order) || 0, complete !== false]
  );
  revalidatePath("/", "layout");
  return NextResponse.json({ post: rows[0] });
  } catch (error) {
    return dbErrorResponse(error);
  }
}

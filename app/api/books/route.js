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

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  if (!hasDatabase()) return NextResponse.json({ books: [] });
  const { rows } = await query("SELECT * FROM books ORDER BY sort_order ASC, created_at ASC");
  return NextResponse.json({ books: rows });
}

export async function POST(request) {
  if (crossSiteBlocked(request)) return forbidden();
  if (!(await isAdmin())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  if (!hasDatabase()) return NextResponse.json({ error: "Banco de dados não conectado." }, { status: 503 });
  const { body, response } = await readJson(request, 16384);
  if (response) return response;
  const { title, description, status, sort_order } = body;
  if (typeof title !== "string" || !title.trim() || title.length > 300 || optString(description, 2000) === null) {
    return badRequest("Título é obrigatório.");
  }
  try {
  let slug = slugify(title);
  const existing = await query("SELECT slug FROM books WHERE slug LIKE $1", [slug + "%"]);
  const taken = new Set(existing.rows.map((r) => r.slug));
  if (taken.has(slug)) {
    let n = 2;
    while (taken.has(`${slug}-${n}`)) n++;
    slug = `${slug}-${n}`;
  }
  const { rows } = await query(
    `INSERT INTO books (title, slug, description, status, sort_order)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [
      title.trim(),
      slug,
      (description || "").trim(),
      status === "completo" ? "completo" : "em_construcao",
      Number(sort_order) || 0,
    ]
  );
  revalidatePath("/", "layout");
  return NextResponse.json({ book: rows[0] });
  } catch (error) {
    return dbErrorResponse(error);
  }
}

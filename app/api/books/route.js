import { NextResponse } from "next/server";
import { hasDatabase, query, slugify } from "../../../lib/db";
import { isAdmin } from "../../../lib/auth";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  if (!hasDatabase()) return NextResponse.json({ books: [] });
  const { rows } = await query("SELECT * FROM books ORDER BY sort_order ASC, created_at ASC");
  return NextResponse.json({ books: rows });
}

export async function POST(request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  if (!hasDatabase()) return NextResponse.json({ error: "Banco de dados não conectado." }, { status: 503 });
  const { title, description, status, sort_order } = await request.json().catch(() => ({}));
  if (!title?.trim()) return NextResponse.json({ error: "Título é obrigatório." }, { status: 400 });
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
      description?.trim() || "",
      status === "completo" ? "completo" : "em_construcao",
      Number(sort_order) || 0,
    ]
  );
  return NextResponse.json({ book: rows[0] });
}

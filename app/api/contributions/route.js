import { NextResponse } from "next/server";
import { hasDatabase, query } from "../../../lib/db";
import { isAdmin } from "../../../lib/auth";

// Envio público de página por leitor. Entra como "pending": só aparece no
// site depois que o Ricardo aprova no admin.
export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const { name, contact, content, postSlug, bookSlug, website } = body;

  if (website) return NextResponse.json({ ok: true }); // robô de spam
  if (!content?.trim() || content.trim().length < 20) {
    return NextResponse.json(
      { error: "Escreva um pouco mais na sua página (pelo menos algumas linhas)." },
      { status: 400 }
    );
  }
  if (!hasDatabase()) {
    return NextResponse.json(
      { error: "As contribuições ainda não estão ativadas neste site." },
      { status: 503 }
    );
  }
  await query(
    `INSERT INTO contributions (post_slug, book_slug, name, contact, content)
     VALUES ($1,$2,$3,$4,$5)`,
    [
      String(postSlug || "").slice(0, 120),
      String(bookSlug || "").slice(0, 120),
      String(name || "").trim().slice(0, 80),
      String(contact || "").trim().slice(0, 120),
      content.trim().slice(0, 8000),
    ]
  );
  return NextResponse.json({ ok: true });
}

// Lista para o admin moderar.
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  if (!hasDatabase()) return NextResponse.json({ contributions: [] });
  const { rows } = await query(
    "SELECT * FROM contributions ORDER BY (status = 'pending') DESC, created_at DESC LIMIT 200"
  );
  return NextResponse.json({ contributions: rows });
}

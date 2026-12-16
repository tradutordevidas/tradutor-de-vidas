import { NextResponse } from "next/server";
import { hasDatabase, query } from "../../../../lib/db";
import { isAdmin } from "../../../../lib/auth";

async function guard() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  if (!hasDatabase()) return NextResponse.json({ error: "Banco de dados não conectado." }, { status: 503 });
  return null;
}

export async function PUT(request, { params }) {
  const blocked = await guard();
  if (blocked) return blocked;
  const { id } = await params;
  const { title, description, status, sort_order } = await request.json().catch(() => ({}));
  if (!title?.trim()) return NextResponse.json({ error: "Título é obrigatório." }, { status: 400 });
  const { rows } = await query(
    `UPDATE books SET title=$1, description=$2, status=$3, sort_order=$4 WHERE id=$5 RETURNING *`,
    [
      title.trim(),
      description?.trim() || "",
      status === "completo" ? "completo" : "em_construcao",
      Number(sort_order) || 0,
      id,
    ]
  );
  if (!rows[0]) return NextResponse.json({ error: "Livro não encontrado." }, { status: 404 });
  return NextResponse.json({ book: rows[0] });
}

export async function DELETE(request, { params }) {
  const blocked = await guard();
  if (blocked) return blocked;
  const { id } = await params;
  // Os textos do livro não são apagados: voltam a ficar avulsos.
  await query("DELETE FROM books WHERE id=$1", [id]);
  return NextResponse.json({ ok: true });
}

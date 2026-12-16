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
  const { status } = await request.json().catch(() => ({}));
  if (!["approved", "rejected", "pending"].includes(status)) {
    return NextResponse.json({ error: "Status inválido." }, { status: 400 });
  }
  const { rows } = await query(
    "UPDATE contributions SET status=$1 WHERE id=$2 RETURNING *",
    [status, id]
  );
  if (!rows[0]) return NextResponse.json({ error: "Contribuição não encontrada." }, { status: 404 });
  return NextResponse.json({ contribution: rows[0] });
}

export async function DELETE(request, { params }) {
  const blocked = await guard();
  if (blocked) return blocked;
  const { id } = await params;
  await query("DELETE FROM contributions WHERE id=$1", [id]);
  return NextResponse.json({ ok: true });
}

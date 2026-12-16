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
  if (!(await isAdmin())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  if (!hasDatabase()) return NextResponse.json({ error: "Banco de dados não conectado." }, { status: 503 });
  return null;
}

export async function PUT(request, { params }) {
  if (crossSiteBlocked(request)) return forbidden();
  const blocked = await guard();
  if (blocked) return blocked;
  const { id } = await params;
  if (!validId(id)) return badRequest();
  const { body, response } = await readJson(request, 16384);
  if (response) return response;
  const { title, description, status, sort_order } = body;
  if (typeof title !== "string" || !title.trim() || title.length > 300 || optString(description, 2000) === null) {
    return badRequest("Título é obrigatório.");
  }
  try {
  const { rows } = await query(
    `UPDATE books SET title=$1, description=$2, status=$3, sort_order=$4 WHERE id=$5 RETURNING *`,
    [
      title.trim(),
      (description || "").trim(),
      status === "completo" ? "completo" : "em_construcao",
      Number(sort_order) || 0,
      id,
    ]
  );
  if (!rows[0]) return NextResponse.json({ error: "Livro não encontrado." }, { status: 404 });
  revalidatePath("/", "layout");
  return NextResponse.json({ book: rows[0] });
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
    // Os textos do livro não são apagados: voltam a ficar avulsos.
    await query("DELETE FROM books WHERE id=$1", [id]);
  } catch (error) {
    return dbErrorResponse(error);
  }
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}

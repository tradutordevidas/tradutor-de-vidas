import { NextResponse } from "next/server";
import { hasDatabase, query } from "../../../../lib/db";
import { isAdmin } from "../../../../lib/auth";
import { revalidatePath } from "next/cache";
import {
  badRequest,
  crossSiteBlocked,
  dbErrorResponse,
  forbidden,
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
  const { body, response } = await readJson(request, 4096);
  if (response) return response;
  const { status } = body;
  if (!["approved", "rejected", "pending"].includes(status)) {
    return NextResponse.json({ error: "Status inválido." }, { status: 400 });
  }
  try {
    const { rows } = await query(
      "UPDATE contributions SET status=$1 WHERE id=$2 RETURNING *",
      [status, id]
    );
    if (!rows[0]) return NextResponse.json({ error: "Contribuição não encontrada." }, { status: 404 });
    revalidatePath("/", "layout");
    return NextResponse.json({ contribution: rows[0] });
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
    await query("DELETE FROM contributions WHERE id=$1", [id]);
  } catch (error) {
    return dbErrorResponse(error);
  }
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}

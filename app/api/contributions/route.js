import { NextResponse } from "next/server";
import { hasDatabase, query, slugExists } from "../../../lib/db";
import { isAdmin } from "../../../lib/auth";
import {
  badRequest,
  clientIp,
  crossSiteBlocked,
  dbErrorResponse,
  forbidden,
  hashIp,
  optString,
  readJson,
} from "../../../lib/security";
import { countRecent, recordEvent } from "../../../lib/ratelimit";

const IP_LIMIT = 3; // envios por IP por hora
const PENDING_CAP = 500; // teto global de páginas aguardando leitura

// Envio público de página por leitor. Entra como "pending": só aparece no
// site depois que o Ricardo aprova no admin.
export async function POST(request) {
  if (crossSiteBlocked(request)) return forbidden();

  const { body, response } = await readJson(request, 32768);
  if (response) return response;
  const { name, contact, content, postSlug, bookSlug, website } = body;

  if (website) return NextResponse.json({ ok: true }); // robô de spam (honeypot)

  const cleanName = optString(name, 80);
  const cleanContact = optString(contact, 120);
  const cleanPostSlug = optString(postSlug, 120);
  const cleanBookSlug = optString(bookSlug, 120);
  if (
    cleanName === null ||
    cleanContact === null ||
    cleanPostSlug === null ||
    cleanBookSlug === null ||
    typeof content !== "string" ||
    content.length > 8000
  ) {
    return badRequest();
  }
  if (content.trim().length < 20) {
    return NextResponse.json(
      { error: "Escreva um pouco mais na sua página (pelo menos algumas linhas)." },
      { status: 400 }
    );
  }
  // A página precisa pertencer a um texto ou livro que existe de verdade.
  if (!cleanPostSlug && !cleanBookSlug) return badRequest();
  if (!hasDatabase()) {
    return NextResponse.json(
      { error: "As contribuições ainda não estão ativadas neste site." },
      { status: 503 }
    );
  }

  const ipKey = hashIp(clientIp(request));
  if ((await countRecent("contrib_ip", ipKey, 3600)) >= IP_LIMIT) {
    return NextResponse.json(
      { error: "Você já enviou páginas há pouco. Tente de novo mais tarde." },
      { status: 429, headers: { "Retry-After": "3600" } }
    );
  }

  try {
    if (!(await slugExists({ postSlug: cleanPostSlug, bookSlug: cleanBookSlug }))) {
      return badRequest();
    }
    const pending = await query(
      "SELECT COUNT(*)::int AS n FROM contributions WHERE status = 'pending'"
    );
    if (pending.rows[0].n >= PENDING_CAP) {
      return NextResponse.json(
        { error: "Recebemos muitas páginas e estamos lendo. Tente em alguns dias." },
        { status: 429 }
      );
    }
    await query(
      `INSERT INTO contributions (post_slug, book_slug, name, contact, content)
       VALUES ($1,$2,$3,$4,$5)`,
      [cleanPostSlug, cleanBookSlug, cleanName.trim(), cleanContact.trim(), content.trim()]
    );
  } catch (error) {
    return dbErrorResponse(error);
  }
  await recordEvent("contrib_ip", ipKey);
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

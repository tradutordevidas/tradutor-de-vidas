import crypto from "crypto";
import { NextResponse } from "next/server";

// IP do visitante. Na Vercel, x-forwarded-for é definido pela plataforma.
export function clientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for") || "";
  return forwarded.split(",")[0].trim() || "desconhecido";
}

// Nunca guardamos o IP puro: só um hash salgado com o segredo do servidor.
export function hashIp(ip) {
  return crypto
    .createHash("sha256")
    .update(`ip|${ip}|${process.env.ADMIN_SECRET || "tdv"}`)
    .digest("hex")
    .slice(0, 32);
}

// Defesa CSRF complementar ao sameSite=lax: navegador sempre manda Origin
// em POST; se vier de outro site, recusamos. Sem Origin (curl, testes)
// deixamos passar — CSRF é ataque de navegador.
export function crossSiteBlocked(request) {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") return true;
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host !== request.headers.get("host");
  } catch {
    return true;
  }
}

export function forbidden() {
  return NextResponse.json({ error: "Requisição recusada." }, { status: 403 });
}

export function badRequest(message = "Dados inválidos.") {
  return NextResponse.json({ error: message }, { status: 400 });
}

// Lê JSON com teto de tamanho ANTES de parsear tudo: corpo gigante é
// recusado sem custo de parse. Retorna { body } ou { response } (erro pronto).
export async function readJson(request, maxBytes) {
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > maxBytes) {
    return {
      response: NextResponse.json(
        { error: "Dados grandes demais." },
        { status: 413 }
      ),
    };
  }
  const text = await request.text().catch(() => "");
  if (text.length > maxBytes) {
    return {
      response: NextResponse.json(
        { error: "Dados grandes demais." },
        { status: 413 }
      ),
    };
  }
  try {
    const body = text ? JSON.parse(text) : {};
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return { response: badRequest() };
    }
    return { body };
  } catch {
    return { response: badRequest() };
  }
}

// String opcional com tipo e tamanho validados. Retorna null se inválida.
export function optString(value, maxLength) {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string" || value.length > maxLength) return null;
  return value;
}

export function validId(value) {
  return /^[1-9]\d{0,9}$/.test(String(value));
}

// Erros do Postgres causados por dado inválido viram 400 limpo, sem vazar
// detalhe interno; o resto vira 500 genérico.
export function dbErrorResponse(error) {
  if (error?.code === "23503" || error?.code === "22P02") {
    return badRequest("Referência inválida.");
  }
  console.error("Erro de banco:", error?.code || error?.message);
  return NextResponse.json(
    { error: "Algo deu errado. Tente de novo." },
    { status: 500 }
  );
}

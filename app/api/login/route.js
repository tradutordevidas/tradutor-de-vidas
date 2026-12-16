import { NextResponse } from "next/server";
import { adminConfigured, checkPassword, setSessionCookie } from "../../../lib/auth";
import { clientIp, crossSiteBlocked, forbidden, hashIp, readJson } from "../../../lib/security";
import { clearEvents, countRecent, recordEvent } from "../../../lib/ratelimit";

// Limites contra força bruta: por IP e global (ataque distribuído).
const IP_LIMIT = 10; // falhas por IP…
const IP_WINDOW = 15 * 60; // …em 15 minutos
const GLOBAL_LIMIT = 50; // falhas no total…
const GLOBAL_WINDOW = 60 * 60; // …em 1 hora

export async function POST(request) {
  if (crossSiteBlocked(request)) return forbidden();

  const { body, response } = await readJson(request, 4096);
  if (response) return response;

  // Mensagem genérica: não revelamos o que falta configurar.
  if (!adminConfigured()) {
    console.error("Login indisponível: configuração do admin incompleta.");
    return NextResponse.json(
      { error: "Login temporariamente indisponível." },
      { status: 503 }
    );
  }

  const ipKey = hashIp(clientIp(request));
  const [ipFailures, globalFailures] = await Promise.all([
    countRecent("login_ip", ipKey, IP_WINDOW),
    countRecent("login_global", "todos", GLOBAL_WINDOW),
  ]);
  if (ipFailures >= IP_LIMIT || globalFailures >= GLOBAL_LIMIT) {
    return NextResponse.json(
      { error: "Muitas tentativas. Aguarde alguns minutos e tente de novo." },
      { status: 429, headers: { "Retry-After": "900" } }
    );
  }

  if (!checkPassword(body.password)) {
    await Promise.all([
      recordEvent("login_ip", ipKey),
      recordEvent("login_global", "todos"),
    ]);
    // Atraso progressivo: cada falha recente deixa a próxima mais lenta.
    const delay = Math.min(800 + ipFailures * 400, 5000);
    await new Promise((r) => setTimeout(r, delay));
    return NextResponse.json({ error: "Senha incorreta." }, { status: 401 });
  }

  await clearEvents("login_ip", ipKey);
  await setSessionCookie();
  return NextResponse.json({ ok: true });
}

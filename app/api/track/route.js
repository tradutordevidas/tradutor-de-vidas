import { NextResponse } from "next/server";
import { hasDatabase, query } from "../../../lib/db";
import { hashVisitor } from "../../../lib/auth";
import { clientIp, crossSiteBlocked, hashIp, readJson } from "../../../lib/security";
import { countRecent, recordEvent } from "../../../lib/ratelimit";

const BOT = /bot|crawler|spider|preview|facebookexternalhit|whatsapp|telegram/i;
// Só rotas públicas reais do site entram nas estatísticas.
const VALID_PATH = /^(\/|\/privacidade|\/livro\/[a-z0-9-]{1,120}|\/texto\/[a-z0-9-]{1,120})$/;
const IP_LIMIT = 60; // registros por IP por minuto

function deviceFrom(ua) {
  if (/iphone|android.*mobile|mobile/i.test(ua)) return "Celular";
  if (/ipad|tablet/i.test(ua)) return "Tablet";
  return "Computador";
}

// Coordenada arredondada para ~11 km: cidade, nunca ponto exato.
function roundCoord(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n.toFixed(1) : "";
}

// De onde veio, sem query string (que pode carregar dado pessoal/token).
function cleanReferrer(value) {
  if (typeof value !== "string" || !value) return "";
  try {
    const url = new URL(value);
    return `${url.origin}${url.pathname}`.slice(0, 300);
  } catch {
    return "";
  }
}

export async function POST(request) {
  const done = (stored) => NextResponse.json({ ok: true, stored });
  if (!hasDatabase()) return done(false);
  if (crossSiteBlocked(request)) return done(false);

  const ua = request.headers.get("user-agent") || "";
  if (BOT.test(ua)) return done(false);

  const { body, response } = await readJson(request, 4096);
  if (response) return done(false);
  const { path, referrer } = body;
  if (typeof path !== "string" || !VALID_PATH.test(path)) return done(false);

  const ip = clientIp(request);
  const ipKey = hashIp(ip);
  if ((await countRecent("track_ip", ipKey, 60, { memoryOnly: true })) >= IP_LIMIT) return done(false);
  await recordEvent("track_ip", ipKey, { memoryOnly: true });

  // Localização aproximada que a Vercel entrega a partir do IP do visitante.
  const h = request.headers;
  const decode = (v) => {
    try {
      return decodeURIComponent(v || "");
    } catch {
      return v || "";
    }
  };
  const slug = path.startsWith("/texto/") ? path.replace("/texto/", "") : null;

  try {
    await query(
      `INSERT INTO page_views
         (path, post_slug, referrer, country, region, city, latitude, longitude, device, visitor_hash)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        path,
        slug,
        cleanReferrer(referrer),
        (h.get("x-vercel-ip-country") || "").slice(0, 8),
        decode(h.get("x-vercel-ip-country-region")).slice(0, 80),
        decode(h.get("x-vercel-ip-city")).slice(0, 80),
        roundCoord(h.get("x-vercel-ip-latitude")),
        roundCoord(h.get("x-vercel-ip-longitude")),
        deviceFrom(ua),
        ip !== "desconhecido" ? hashVisitor(ip) : "",
      ]
    );
  } catch {
    // Estatística nunca pode quebrar a leitura do texto.
    return done(false);
  }
  return done(true);
}

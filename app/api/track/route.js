import { NextResponse } from "next/server";
import { hasDatabase, query } from "../../../lib/db";
import { hashVisitor } from "../../../lib/auth";

const BOT = /bot|crawler|spider|preview|facebookexternalhit|whatsapp|telegram/i;

function deviceFrom(ua) {
  if (/iphone|android.*mobile|mobile/i.test(ua)) return "Celular";
  if (/ipad|tablet/i.test(ua)) return "Tablet";
  return "Computador";
}

export async function POST(request) {
  if (!hasDatabase()) return NextResponse.json({ ok: true, stored: false });

  const ua = request.headers.get("user-agent") || "";
  if (BOT.test(ua)) return NextResponse.json({ ok: true, stored: false });

  const { path, referrer } = await request.json().catch(() => ({}));
  if (!path || typeof path !== "string" || path.startsWith("/admin")) {
    return NextResponse.json({ ok: true, stored: false });
  }

  // Localização aproximada que a Vercel entrega a partir do IP do visitante.
  const h = request.headers;
  const decode = (v) => {
    try {
      return decodeURIComponent(v || "");
    } catch {
      return v || "";
    }
  };
  const ip = (h.get("x-forwarded-for") || "").split(",")[0].trim();
  const slug = path.startsWith("/texto/") ? path.replace("/texto/", "") : null;

  try {
    await query(
      `INSERT INTO page_views
         (path, post_slug, referrer, country, region, city, latitude, longitude, device, visitor_hash)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        path.slice(0, 300),
        slug,
        String(referrer || "").slice(0, 500),
        h.get("x-vercel-ip-country") || "",
        decode(h.get("x-vercel-ip-country-region")),
        decode(h.get("x-vercel-ip-city")),
        h.get("x-vercel-ip-latitude") || "",
        h.get("x-vercel-ip-longitude") || "",
        deviceFrom(ua),
        ip ? hashVisitor(ip) : "",
      ]
    );
  } catch {
    // Estatística nunca pode quebrar a leitura do texto.
    return NextResponse.json({ ok: true, stored: false });
  }
  return NextResponse.json({ ok: true, stored: true });
}

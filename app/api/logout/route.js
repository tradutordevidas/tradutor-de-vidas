import { NextResponse } from "next/server";
import { clearSessionCookie } from "../../../lib/auth";
import { crossSiteBlocked, forbidden } from "../../../lib/security";

export async function POST(request) {
  if (crossSiteBlocked(request)) return forbidden();
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}

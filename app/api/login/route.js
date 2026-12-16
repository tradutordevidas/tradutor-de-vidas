import { NextResponse } from "next/server";
import { checkPassword, setSessionCookie } from "../../../lib/auth";

export async function POST(request) {
  const { password } = await request.json().catch(() => ({}));
  if (!process.env.ADMIN_PASSWORD || !process.env.ADMIN_SECRET) {
    return NextResponse.json(
      { error: "Configure ADMIN_PASSWORD e ADMIN_SECRET na Vercel primeiro." },
      { status: 503 }
    );
  }
  if (!checkPassword(password)) {
    // Pequena espera para dificultar tentativa e erro
    await new Promise((r) => setTimeout(r, 800));
    return NextResponse.json({ error: "Senha incorreta." }, { status: 401 });
  }
  await setSessionCookie();
  return NextResponse.json({ ok: true });
}

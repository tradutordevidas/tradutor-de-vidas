import { NextResponse } from "next/server";
import { cleanupOldData, hasDatabase, query } from "../../../lib/db";
import { isAdmin } from "../../../lib/auth";

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  if (!hasDatabase()) {
    return NextResponse.json({ setup: true, total: 0, visitors: 0, cities: [], pages: [], recent: [] });
  }
  await cleanupOldData().catch(() => {});
  const [total, visitors, cities, pages, recent] = await Promise.all([
    query("SELECT COUNT(*)::int AS n FROM page_views WHERE created_at > now() - interval '30 days'"),
    query("SELECT COUNT(DISTINCT visitor_hash)::int AS n FROM page_views WHERE created_at > now() - interval '30 days' AND visitor_hash <> ''"),
    query(
      `SELECT city, region, country, COUNT(*)::int AS n FROM page_views
       WHERE created_at > now() - interval '30 days'
       GROUP BY city, region, country ORDER BY n DESC LIMIT 15`
    ),
    query(
      `SELECT path, COUNT(*)::int AS n FROM page_views
       WHERE created_at > now() - interval '30 days'
       GROUP BY path ORDER BY n DESC LIMIT 15`
    ),
    query(
      `SELECT path, referrer, city, region, country, device, created_at
       FROM page_views ORDER BY created_at DESC LIMIT 50`
    ),
  ]);
  return NextResponse.json({
    setup: false,
    total: total.rows[0].n,
    visitors: visitors.rows[0].n,
    cities: cities.rows,
    pages: pages.rows,
    recent: recent.rows,
  });
}

// Endereço público do site, para Google (sitemap, compartilhamento).
// Defina NEXT_PUBLIC_SITE_URL na Vercel quando tiver domínio próprio,
// ex.: https://tradutordevidas.com.br
export function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL)
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "https://tradutor-de-vidas.vercel.app";
}

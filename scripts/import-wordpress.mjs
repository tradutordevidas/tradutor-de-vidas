// Importa os textos do WordPress público do Ricardo para lib/seed.json,
// já organizados nos livros aprovados (ver ORGANIZACAO-LIVROS.md).
// Uso: node scripts/import-wordpress.mjs
import { writeFileSync } from "fs";

const SITE = "tradutordevidas.wordpress.com";
const API = `https://public-api.wordpress.com/wp/v2/sites/${SITE}/posts?per_page=100&_fields=slug,date,title,excerpt,content`;

const BOOKS = [
  {
    title: "Contos de Outono: o amor que não se traduz",
    slug: "contos-de-outono",
    description: "O ciclo novo, aberto em 2024. Um amor que tenta se traduzir e nem sempre consegue.",
    status: "em_construcao",
    sort_order: 1,
    chapters: [
      "estrangeiro", "reflexos-no-tempo", "desencontros", "visao-silenciosa",
      "entre-nevoas-perfumadas", "entre-nevoas-perfumadas-2", "fogo-e-brisa",
      "ecos-do-passado", "repente-escuridao",
    ],
  },
  {
    title: "Laço e outros contos sombrios",
    slug: "laco-e-outros-contos-sombrios",
    description: "Contos escuros. Laço ainda só tem a Parte I — envie uma página e ajude a continuar.",
    status: "em_construcao",
    sort_order: 2,
    chapters: ["laco", "mercurio-cromo", "varal", "nina-underground-2", "nina-underground"],
  },
  {
    title: "O Bicho Homem: crônicas da razão livre",
    slug: "o-bicho-homem",
    description: "Crônicas e manifestos: razão, liberdade e o homem diante de si mesmo.",
    status: "em_construcao",
    sort_order: 3,
    chapters: [
      "levanta-da-cama", "massa-alienada", "linguagem-escrita", "malemolencia",
      "anarquia", "sentido", "os-fortes", "cegos", "liberdade-de-expressao",
      "amor", "o-pulo-do-homem", "o-bicho-homem",
    ],
  },
  {
    title: "Cartas e Desencontros",
    slug: "cartas-e-desencontros",
    description: "Poemas e cartas de amor, 2006–2012. Livro completo.",
    status: "completo",
    sort_order: 4,
    chapters: [
      "labios-de-mel", "neurose", "aquel-dia", "carta-de-razao",
      "uma-folha-amassada", "vilipendiado", "tempo", "amor-religiao", "um-selo",
      "guardiao", "italiana-es-tu", "ouca-o-que-digo", "cancao-ludica",
      "menino-do-rio-pequeno", "valente-es-tu", "a-preguica", "interruptor",
      "o-doce-fel", "lua-cheia", "o-relogio", "a-chuva-de-duas-meninas",
      "doce-ilusao", "tatuagem-perfida", "olhos-de-negrume",
    ],
  },
  {
    title: "Inspirações",
    slug: "inspiracoes",
    description: "Textos nascidos de outros textos.",
    status: "completo",
    sort_order: 5,
    chapters: ["a-um-hospede"],
  },
];

// Textos de terceiros: fora dos livros (não monetizar como obra do autor).
const EXCLUDED = ["hemisferio", "mal-menor", "o-desastres-de-sofia"];
const INCOMPLETE = new Set(["laco", "cegos"]);
// Slugs antigos do WordPress que não combinam com o título: endereço novo no site.
const SLUG_OVERRIDE = {
  "nina-underground-2": "nina-underground",
  "nina-underground": "os-dias",
  "aquel-dia": "decima-do-alfabeto",
  "olhos-de-negrume": "negrume",
};

function decodeEntities(text) {
  return text
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&hellip;/g, "…")
    .replace(/&mdash;/g, "—")
    .replace(/&ndash;/g, "–");
}

function htmlToText(html) {
  const images = [...html.matchAll(/<img[^>]+src="([^"]+)"/gi)].map((m) => m[1]);
  let text = html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<\/div>/gi, "\n")
    .replace(/<li[^>]*>/gi, "- ")
    .replace(/<\/li>/gi, "\n")
    .replace(/<[^>]+>/g, "");
  text = decodeEntities(text)
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { text, images };
}

const res = await fetch(API);
if (!res.ok) throw new Error(`WordPress API respondeu ${res.status}`);
const posts = await res.json();
const bySlug = new Map(posts.map((p) => [p.slug, p]));

const seedBooks = [];
const missing = [];
for (const book of BOOKS) {
  const chapters = [];
  book.chapters.forEach((slug, i) => {
    const post = bySlug.get(slug);
    if (!post) {
      missing.push(slug);
      return;
    }
    const { text, images } = htmlToText(post.content?.rendered || "");
    const excerpt = htmlToText(post.excerpt?.rendered || "").text.replace(/\s+/g, " ").slice(0, 200);
    let content = text;
    if (content.length < 20) {
      content =
        "🚧 Este capítulo nasceu como uma imagem e ainda está em construção — nos apoie nessa iniciativa, enviando uma página ou financeiramente." +
        (images[0] ? `\n\nImagem original: ${images[0]}` : "");
    }
    chapters.push({
      title: decodeEntities(post.title?.rendered || slug).trim(),
      slug: SLUG_OVERRIDE[slug] || slug,
      excerpt: slug === "a-um-hospede" ? "Inspirado em Castro Alves." : excerpt,
      content,
      published: true,
      complete: !INCOMPLETE.has(slug),
      chapter_order: i + 1,
      created_at: post.date,
    });
  });
  seedBooks.push({ ...book, chapters: undefined, posts: chapters });
}

const imported = seedBooks.reduce((n, b) => n + b.posts.length, 0);
writeFileSync(
  new URL("../lib/seed.json", import.meta.url),
  JSON.stringify({ books: seedBooks }, null, 2)
);
console.log(`Importados ${imported} textos em ${seedBooks.length} livros.`);
console.log(`Excluídos (terceiros): ${EXCLUDED.join(", ")}`);
if (missing.length) console.log(`NÃO encontrados: ${missing.join(", ")}`);
for (const b of seedBooks) console.log(`- ${b.title}: ${b.posts.length} textos (${b.status})`);

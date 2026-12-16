import { Pool } from "pg";
import seed from "./seed.json";

// Textos importados do WordPress (51 textos em 5 livros). Servem de
// conteúdo inicial: aparecem mesmo antes do banco e são gravados no
// banco na primeira visita depois que ele é conectado.
const seedBooks = seed.books.map((book, i) => ({ ...book, id: i + 1 }));
const seedPosts = seedBooks.flatMap((book) =>
  book.posts.map((post, i) => ({
    ...post,
    id: `${book.id}-${i + 1}`,
    book_id: book.id,
    book_title: book.title,
    book_slug: book.slug,
    book_status: book.status,
  }))
);

let pool;
let schemaReady;

export function hasDatabase() {
  return Boolean(process.env.DATABASE_URL);
}

function getPool() {
  if (!pool) {
    const raw = process.env.DATABASE_URL || "";
    const local = /localhost|127\.0\.0\.1/.test(raw);
    let connectionString = raw;
    if (!local) {
      // Verificação completa do certificado do banco (Neon usa certificado
      // público válido). sslmode=verify-full na string + rejectUnauthorized
      // garantem que ninguém se passe pelo banco no caminho (MITM).
      try {
        const url = new URL(raw);
        url.searchParams.set("sslmode", "verify-full");
        connectionString = url.toString();
      } catch {}
    }
    pool = new Pool({
      connectionString,
      ssl: local ? false : { rejectUnauthorized: true },
      max: 3,
    });
  }
  return pool;
}

export async function query(text, params = []) {
  if (!hasDatabase()) throw new Error("DATABASE_URL não configurada");
  if (!schemaReady) {
    schemaReady = (async () => {
      const p = getPool();
      await p.query(`
        CREATE TABLE IF NOT EXISTS books (
          id SERIAL PRIMARY KEY,
          title TEXT NOT NULL,
          slug TEXT UNIQUE NOT NULL,
          description TEXT DEFAULT '',
          status TEXT DEFAULT 'em_construcao',
          sort_order INT DEFAULT 0,
          created_at TIMESTAMPTZ DEFAULT now()
        );
        CREATE TABLE IF NOT EXISTS posts (
          id SERIAL PRIMARY KEY,
          title TEXT NOT NULL,
          slug TEXT UNIQUE NOT NULL,
          excerpt TEXT DEFAULT '',
          content TEXT NOT NULL,
          published BOOLEAN DEFAULT false,
          book_id INT REFERENCES books(id) ON DELETE SET NULL,
          chapter_order INT DEFAULT 0,
          complete BOOLEAN DEFAULT true,
          created_at TIMESTAMPTZ DEFAULT now(),
          updated_at TIMESTAMPTZ DEFAULT now()
        );
        ALTER TABLE posts ADD COLUMN IF NOT EXISTS book_id INT REFERENCES books(id) ON DELETE SET NULL;
        ALTER TABLE posts ADD COLUMN IF NOT EXISTS chapter_order INT DEFAULT 0;
        ALTER TABLE posts ADD COLUMN IF NOT EXISTS complete BOOLEAN DEFAULT true;
        CREATE TABLE IF NOT EXISTS contributions (
          id SERIAL PRIMARY KEY,
          post_slug TEXT DEFAULT '',
          book_slug TEXT DEFAULT '',
          name TEXT DEFAULT '',
          contact TEXT DEFAULT '',
          content TEXT NOT NULL,
          status TEXT DEFAULT 'pending',
          created_at TIMESTAMPTZ DEFAULT now()
        );
        CREATE TABLE IF NOT EXISTS page_views (
          id SERIAL PRIMARY KEY,
          path TEXT NOT NULL,
          post_slug TEXT,
          referrer TEXT DEFAULT '',
          country TEXT DEFAULT '',
          region TEXT DEFAULT '',
          city TEXT DEFAULT '',
          latitude TEXT DEFAULT '',
          longitude TEXT DEFAULT '',
          device TEXT DEFAULT '',
          visitor_hash TEXT DEFAULT '',
          created_at TIMESTAMPTZ DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS page_views_created_idx ON page_views (created_at DESC);
        CREATE INDEX IF NOT EXISTS posts_published_idx ON posts (published, created_at DESC);
        CREATE INDEX IF NOT EXISTS contributions_status_idx ON contributions (status, created_at DESC);
        CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY, value TEXT);
        CREATE TABLE IF NOT EXISTS rate_events (
          id SERIAL PRIMARY KEY,
          bucket TEXT NOT NULL,
          key_hash TEXT NOT NULL,
          created_at TIMESTAMPTZ DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS rate_events_idx ON rate_events (bucket, key_hash, created_at DESC);
      `);
      const seeded = await p.query("SELECT value FROM app_meta WHERE key = 'seeded'");
      if (seeded.rows.length === 0) {
        const existing = await p.query("SELECT COUNT(*)::int AS n FROM books");
        if (existing.rows[0].n === 0) {
          for (const book of seedBooks) {
            const { rows } = await p.query(
              "INSERT INTO books (title, slug, description, status, sort_order) VALUES ($1,$2,$3,$4,$5) RETURNING id",
              [book.title, book.slug, book.description, book.status, book.sort_order]
            );
            for (const post of book.posts) {
              await p.query(
                `INSERT INTO posts (title, slug, excerpt, content, published, book_id, chapter_order, complete, created_at)
                 VALUES ($1,$2,$3,$4,true,$5,$6,$7,$8)
                 ON CONFLICT (slug) DO NOTHING`,
                [post.title, post.slug, post.excerpt, post.content, rows[0].id, post.chapter_order, post.complete, post.created_at]
              );
            }
          }
        }
        await p.query("INSERT INTO app_meta (key, value) VALUES ('seeded', '1') ON CONFLICT (key) DO NOTHING");
      }
    })();
  }
  try {
    await schemaReady;
  } catch (error) {
    schemaReady = undefined; // próxima requisição tenta de novo
    throw error;
  }
  return getPool().query(text, params);
}

export function slugify(title) {
  return (
    title
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "texto"
  );
}

const LIST_FIELDS =
  "p.id, p.title, p.slug, p.excerpt, left(p.content, 200) AS content_preview, p.published, p.book_id, p.chapter_order, p.complete, p.created_at, b.title AS book_title, b.slug AS book_slug, b.status AS book_status";

const POST_FIELDS =
  "p.id, p.title, p.slug, p.excerpt, p.content, p.published, p.book_id, p.chapter_order, p.complete, p.created_at, b.title AS book_title, b.slug AS book_slug, b.status AS book_status";

export async function getPublishedPosts() {
  if (!hasDatabase()) return seedPosts;
  const { rows } = await query(
    `SELECT ${LIST_FIELDS} FROM posts p LEFT JOIN books b ON b.id = p.book_id
     WHERE p.published = true ORDER BY p.created_at DESC`
  );
  return rows;
}

export async function getBooksWithPosts() {
  if (!hasDatabase()) {
    return seedBooks.map((book) => ({
      ...book,
      posts: seedPosts.filter((p) => p.book_id === book.id),
    }));
  }
  const books = (
    await query("SELECT * FROM books ORDER BY sort_order ASC, created_at ASC")
  ).rows;
  const posts = (
    await query(
      `SELECT ${LIST_FIELDS} FROM posts p LEFT JOIN books b ON b.id = p.book_id
       WHERE p.published = true ORDER BY p.chapter_order ASC, p.created_at ASC`
    )
  ).rows;
  return books.map((book) => ({
    ...book,
    posts: posts.filter((p) => p.book_id === book.id),
  }));
}

export async function getBookBySlug(slug) {
  if (!hasDatabase()) {
    const book = seedBooks.find((b) => b.slug === slug);
    if (!book) return null;
    return { ...book, posts: seedPosts.filter((p) => p.book_id === book.id) };
  }
  const { rows } = await query("SELECT * FROM books WHERE slug = $1", [slug]);
  if (!rows[0]) return null;
  const posts = (
    await query(
      `SELECT ${LIST_FIELDS} FROM posts p LEFT JOIN books b ON b.id = p.book_id
       WHERE p.published = true AND p.book_id = $1
       ORDER BY p.chapter_order ASC, p.created_at ASC`,
      [rows[0].id]
    )
  ).rows;
  return { ...rows[0], posts };
}

// Para validar contribuição pública: o slug precisa existir de verdade.
export async function slugExists({ postSlug = "", bookSlug = "" }) {
  if (!hasDatabase()) {
    if (postSlug && !seedPosts.some((p) => p.slug === postSlug)) return false;
    if (bookSlug && !seedBooks.some((b) => b.slug === bookSlug)) return false;
    return true;
  }
  if (postSlug) {
    const { rows } = await query(
      "SELECT 1 FROM posts WHERE slug = $1 AND published = true",
      [postSlug]
    );
    if (rows.length === 0) return false;
  }
  if (bookSlug) {
    const { rows } = await query("SELECT 1 FROM books WHERE slug = $1", [bookSlug]);
    if (rows.length === 0) return false;
  }
  return true;
}

// Retenção (M6/A2): estatísticas e rejeitadas antigas não ficam para sempre.
export async function cleanupOldData() {
  if (!hasDatabase()) return;
  await query("DELETE FROM page_views WHERE created_at < now() - interval '90 days'");
  await query(
    "DELETE FROM contributions WHERE status = 'rejected' AND created_at < now() - interval '90 days'"
  );
  await query("DELETE FROM rate_events WHERE created_at < now() - interval '2 days'");
}

export async function getPostBySlug(slug) {
  if (!hasDatabase()) return seedPosts.find((p) => p.slug === slug) || null;
  const { rows } = await query(
    `SELECT ${POST_FIELDS} FROM posts p LEFT JOIN books b ON b.id = p.book_id
     WHERE p.slug = $1 AND p.published = true`,
    [slug]
  );
  return rows[0] || null;
}

export async function getApprovedContributions({ postSlug = "", bookSlug = "" }) {
  if (!hasDatabase()) return [];
  const { rows } = await query(
    `SELECT id, name, content, created_at FROM contributions
     WHERE status = 'approved' AND post_slug = $1 AND book_slug = $2
     ORDER BY created_at ASC`,
    [postSlug, bookSlug]
  );
  return rows;
}

import { getBooksWithPosts, getPublishedPosts } from "../lib/db";
import { siteUrl } from "../lib/site";

export const revalidate = 300; // cache público; o admin invalida ao editar

// Mapa do site para o Google encontrar cada livro e cada texto.
export default async function sitemap() {
  const base = siteUrl();
  const [books, posts] = await Promise.all([getBooksWithPosts(), getPublishedPosts()]);
  return [
    { url: base, changeFrequency: "weekly", priority: 1 },
    ...books.map((book) => ({
      url: `${base}/livro/${book.slug}`,
      changeFrequency: "weekly",
      priority: 0.9,
    })),
    ...posts.map((post) => ({
      url: `${base}/texto/${post.slug}`,
      lastModified: post.created_at,
      changeFrequency: "monthly",
      priority: 0.8,
    })),
  ];
}

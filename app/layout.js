import "./globals.css";
import Tracker from "../components/Tracker";
import { siteUrl } from "../lib/site";

export const metadata = {
  metadataBase: new URL(siteUrl()),
  title: "Tradutor de Vidas — Diário de Ricardo Schmitt",
  description:
    "Livros de contos, poemas e crônicas de Ricardo A. Schmitt. Leia, apoie o autor e envie uma página.",
  openGraph: {
    title: "Tradutor de Vidas — Diário de Ricardo Schmitt",
    description: "Livros de contos, poemas e crônicas de Ricardo A. Schmitt.",
    type: "website",
    locale: "pt_BR",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>
        <Tracker />
        {children}
        <footer className="footer">
          <span>Tradutor de Vidas · Ricardo A. Schmitt</span>
          <span>
            <a href="/privacidade">Privacidade</a> · <a href="/admin">Área do autor</a>
          </span>
        </footer>
      </body>
    </html>
  );
}

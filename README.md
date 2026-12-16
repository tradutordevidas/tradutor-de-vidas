# Tradutor de Vidas — site de textos do Ricardo

Site próprio para publicar textos, pronto para a Vercel:

- **Página pública**: quem entra pelo link só lê. Não consegue editar nada.
- **Login só seu** em `/admin` (senha definida por você): publicar, editar,
  apagar e guardar rascunhos.
- **De onde acessaram**: no admin, aba "De onde acessaram" mostra cidade,
  estado e país estimados pelo IP de quem abriu cada texto, de onde veio
  (Instagram, WhatsApp, Google…) e o aparelho. É localização aproximada,
  não GPS: VPN e rede móvel podem deslocar a cidade.
- **Livros de contos**: no admin, aba "Livros de contos", você cria os livros
  e liga cada texto a um livro com ordem de capítulo. Livro ou texto marcado
  como incompleto ganha o aviso "🚧 Em construção — nos apoie nessa
  iniciativa", com o botão de apoiar ao lado.
- **Páginas dos leitores**: em cada texto e livro, o leitor pode enviar uma
  página. Nada é publicado sozinho: chega na aba "Páginas dos leitores" do
  admin e só aparece no site, com o nome de quem enviou, se você aprovar.
- **Doações discretas**: ao lado do título de cada texto há um botãozinho
  "♡ apoiar". Tocando, abrem as opções configuradas: **PayPal** (mundo todo),
  **Pix** (Brasil), **Bitcoin** e **Lightning**.

## Como publicar na Vercel (uma vez só)

1. Suba esta pasta para um repositório no GitHub (ou peça ajuda para isso).
2. Na Vercel: **Add New → Project**, importe o repositório e faça o deploy.
   O site já abre com seus 51 textos importados do WordPress, organizados nos livros.
3. No projeto da Vercel: **Storage → Create Database → Neon** (grátis) e
   conecte ao projeto. Isso cria a variável `DATABASE_URL` sozinho.
4. Em **Settings → Environment Variables**, adicione:
   - `ADMIN_PASSWORD` — a senha só sua do `/admin` (forte, não compartilhe).
   - `ADMIN_SECRET` — um texto longo e aleatório (40+ caracteres).
   - `NEXT_PUBLIC_PAYPAL_LINK` — seu link, ex. `https://paypal.me/seunome`.
   - `NEXT_PUBLIC_PIX_KEY` — sua chave Pix (opcional).
   - `NEXT_PUBLIC_BTC_ADDRESS` — endereço público de recebimento Bitcoin.
     **Nunca** coloque chave privada ou seed em variável nenhuma.
   - `NEXT_PUBLIC_LIGHTNING_ADDRESS` — opcional, se tiver carteira Lightning.
5. Faça um novo deploy (**Deployments → ⋯ → Redeploy**) para as variáveis
   valerem.
6. Abra `seusite.vercel.app/admin`, entre com sua senha e publique o
   primeiro texto. As tabelas do banco são criadas automaticamente.

## Segurança, em linguagem simples

- Visitante não edita: as rotas de salvar/apagar conferem sua sessão no
  servidor. Esconder botão não é a proteção; a conferência é no servidor.
- Sua senha fica só nas variáveis da Vercel, nunca no código.
- O IP do visitante não é guardado em texto puro: guardamos um código
  embaralhado que muda todo dia, só para estimar visitantes diferentes.
- Use um endereço Bitcoin só para doações, separado do resto, e confira
  sempre a rede (Bitcoin de verdade, não outra moeda com nome parecido).

## Rodar no seu computador (opcional)

```bash
npm install
cp .env.example .env.local   # preencha as variáveis
npm run dev
```

Sem `DATABASE_URL`, o site mostra os textos importados (somente leitura) e
o admin avisa que o banco não está conectado. Na primeira visita depois de
conectar o banco, os 51 textos e os livros são gravados nele automaticamente. A localização por IP só funciona publicado
na Vercel (é ela quem entrega cidade/estado/país do visitante).

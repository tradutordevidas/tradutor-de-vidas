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
- Sua senha fica só nas variáveis da Vercel, nunca no código. Use uma
  **frase-senha longa e única** (4+ palavras) — ela é a chave de tudo.
- `ADMIN_SECRET` precisa ter **32+ caracteres aleatórios** (ex.:
  `openssl rand -hex 32`); com menos que isso o login nem funciona.
- **Tentativa e erro tem limite**: 10 senhas erradas por IP em 15 minutos
  (e 50 no total por hora) bloqueiam novas tentativas, com espera cada vez
  maior. Enviar páginas também tem limite (3 por hora por pessoa) e teto
  de páginas aguardando leitura.
- Sua sessão dura **3 dias**. **Suspeitou de invasão ou vazamento?** Troque
  `ADMIN_PASSWORD` e `ADMIN_SECRET` na Vercel e faça redeploy: isso
  invalida todas as sessões abertas na hora. Trocar só o `SESSION_VERSION`
  também desloga todo mundo, sem mudar a senha.
- O IP do visitante não é guardado em texto puro: guardamos um código
  embaralhado que muda todo dia, só para estimar visitantes diferentes.
  Coordenadas são arredondadas (cidade, nunca ponto exato) e os registros
  de acesso são apagados depois de 90 dias.
- Banco: use a connection string do Neon **com pooler** (host com
  `-pooler`). A conexão já verifica o certificado do banco
  (`sslmode=verify-full`); se um dia trocar de provedor e a conexão
  falhar por certificado, confira a `DATABASE_URL` antes de afrouxar isso.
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

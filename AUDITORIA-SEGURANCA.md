# Auditoria de segurança — Tradutor de Vidas

Data: 16/12/2026 · Escopo: código em `tradutor-de-vidas/` + checagem externa somente leitura do site publicado (headers, `/admin`, `/api/posts`, `robots.txt`). Nenhum código foi alterado nesta auditoria.

## Resumo executivo

A base está **bem construída**: todas as consultas SQL são parametrizadas, não há `dangerouslySetInnerHTML` (React escapa todo o conteúdo de posts e contribuições), todas as APIs de escrita e de leitura administrativa conferem a sessão no servidor, a comparação de senha é em tempo constante, o cookie é `httpOnly` + `secure` (produção) + `sameSite=lax`, e **nenhum segredo real está no repositório público** (só Pix/PayPal, públicos por design). Verificado ao vivo: `/admin` redireciona para login e `/api/posts` sem sessão responde 401.

Os riscos reais concentram-se em **abuso automatizado** (força bruta no login e flood nos endpoints públicos que escrevem no banco) e em **endurecimento** (headers de segurança, revogação de sessão, cache). Não foi encontrado caminho de invasão direta (sem SQLi, sem XSS, sem bypass de autenticação) no estado atual — mas dois achados altos viram problema sério assim que o banco Neon e a senha forem configurados, se nada mudar.

| Severidade | Quantidade |
|---|---|
| Crítico | 0 |
| Alto | 2 |
| Médio | 6 |
| Baixo | 10 |

---

## Achados altos

### A1. Login sem limite de tentativas — força bruta viável
- **Onde:** `app/api/login/route.js:12-15`
- **Problema:** a única defesa é um atraso fixo de 800 ms por tentativa errada. Como cada requisição roda em paralelo (serverless), um atacante dispara centenas de tentativas simultâneas e o atraso não limita nada — dá para testar dezenas de milhares de senhas por hora contra a **única** senha que protege todo o admin. Não há bloqueio por IP, contador de falhas, CAPTCHA nem alerta.
- **Exploração:** script com lista de senhas comuns/vazadas (credential stuffing) contra `POST /api/login`. Se a senha do Ricardo for fraca ou reutilizada, o admin cai — e com ele edição/apagamento de todos os textos e leitura dos contatos dos leitores.
- **Correção (código):** rate limit por IP + global antes de conferir a senha. Sem serviço externo, dá para usar uma tabela no próprio Postgres (`login_attempts` com IP hash + timestamp; bloquear após ~10 falhas/15 min por IP e ~50/hora global) ou Upstash/Vercel KV. Somar atraso progressivo. Alternativa de configuração: Vercel Firewall (regra de rate limit em `/api/login`) — disponível mesmo no Hobby com limites.
- **Correção (configuração):** senha longa e única (frase-senha de 4+ palavras) — é a defesa principal enquanto não há rate limit.

### A2. Endpoints públicos que escrevem no banco sem nenhum limite — flood/spam/custo
- **Onde:** `app/api/contributions/route.js:7-35` e `app/api/track/route.js:13-58`
- **Problema:** qualquer pessoa (ou robô) pode enviar contribuições e page views em volume ilimitado. O honeypot (`website`) só pega robô ingênuo que preenche formulário HTML; quem chama a API direto simplesmente omite o campo — e o código é público, então o nome do campo é conhecido. Não há rate limit, CAPTCHA, nem teto de registros pendentes.
- **Exploração:** script enche `contributions` com milhões de linhas de até 8.000 caracteres e `page_views` idem → estoura a cota gratuita do Neon, enterra contribuições legítimas (a moderação lista só 200, `contributions/route.js:43`), polui estatísticas e pode gerar custo. É o ataque mais provável contra um site pequeno e divulgado em redes sociais.
- **Correção (código):**
  - Rate limit por IP hash: ex. contribuições 3/hora/IP; track 60/min/IP (ou amostragem).
  - Teto global: recusar novas contribuições se houver >500 pendentes.
  - Validar que `postSlug`/`bookSlug` existem (hoje aceita qualquer string de 120 chars — `route.js:28-29`).
  - Considerar Cloudflare Turnstile (grátis) no formulário de contribuição quando o volume justificar.
  - Limpeza automática: apagar `page_views` com mais de ~90 dias e contribuições rejeitadas antigas (cron da Vercel ou na própria query de stats).

---

## Achados médios

### M1. Sem headers de segurança (CSP, anti-clickjacking, nosniff)
- **Onde:** não existe `next.config.js` nem `middleware.js`. Confirmado ao vivo: a resposta traz HSTS (da Vercel), mas **não** traz `Content-Security-Policy`, `X-Frame-Options`/`frame-ancestors`, `X-Content-Type-Options` nem `Referrer-Policy`. Também expõe `X-Powered-By: Next.js` (fingerprint, cosmético).
- **Risco:** `/login` e `/admin` podem ser embutidos em iframe de site malicioso (clickjacking — induzir o Ricardo logado a clicar em aprovar/apagar), e sem CSP um eventual XSS futuro não tem segunda linha de defesa.
- **Correção (código):** criar `next.config.mjs` com `headers()` para todas as rotas: CSP restritiva (o site não carrega script de terceiros; `default-src 'self'`, `img-src 'self' data:`, `frame-ancestors 'none'`, ajustar `script-src`/`style-src` ao que o Next injeta — testar em modo report-only primeiro), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` mínima e `poweredByHeader: false`.

### M2. Sessão sem revogação — cookie roubado vale 7 dias
- **Onde:** `lib/auth.js:5,26-29,42-55`
- **Problema:** a sessão é stateless (só expiração + HMAC). Logout apenas apaga o cookie do navegador; uma cópia do cookie continua válida até expirar (7 dias). Não há como "deslogar de todos os lugares" exceto trocar o `ADMIN_SECRET` (o que invalida tudo — bom saber). Também não há rotação nem vínculo com IP/navegador (este último é opcional e pode atrapalhar).
- **Correção (código):** incluir uma "versão de sessão" no valor assinado comparada a um valor guardado (env ou `app_meta`), permitindo revogar trocando a versão; ou reduzir `MAX_AGE` para 2–3 dias. Documentar no README: suspeitou de vazamento → trocar `ADMIN_SECRET` + `ADMIN_PASSWORD` na Vercel e redeploy.

### M3. Força do `ADMIN_SECRET` e da senha não é verificada
- **Onde:** `lib/auth.js:7-9,21-24`
- **Problema:** qualquer valor não-vazio é aceito. Se o segredo for curto/adivinhável (ex.: nome, data), um atacante que obtenha um cookie válido qualquer (ou force o login a emitir um com senha conhecida dele mesmo — não, sem a senha não emite)… na prática: segredo fraco permite forjar cookie de admin se o atacante conseguir um par (expiração, assinatura) para testar palpites offline — por exemplo, de um log, print ou vazamento parcial. E senha fraca cai no A1.
- **Correção (código):** recusar login se `ADMIN_SECRET` tiver < 32 caracteres (erro de configuração claro no admin/login). **Configuração:** gerar segredo aleatório de 32+ bytes (ex.: `openssl rand -hex 32`) e frase-senha longa e única.

### M4. TLS do banco sem verificação de certificado
- **Onde:** `lib/db.js:30-32` — `ssl: { rejectUnauthorized: false }`
- **Problema:** a conexão com o Neon é criptografada, mas não autentica o servidor: um MITM na rota Vercel→Neon poderia se passar pelo banco e ler/alterar tudo (incl. contatos de leitores). Risco prático baixo, correção barata.
- **Correção (código):** usar a CA pública: `ssl: { rejectUnauthorized: true }` (o Neon usa certificado público válido; a connection string do Neon já costuma trazer `sslmode=require`). Testar após conectar o banco; se falhar, fornecer o CA via `ssl.ca`.

### M5. Todas as páginas dinâmicas e pesadas — amplificação de custo/DoS
- **Onde:** `force-dynamic` em `app/page.js:5`, `app/livro/[slug]/page.js:7`, `app/texto/[slug]/page.js:8`, `app/sitemap.js:4`; `lib/db.js:150-170` (`getBooksWithPosts` carrega **o conteúdo completo de todos os posts publicados** a cada requisição, inclusive na home e em cada página de livro); `getBookBySlug` busca tudo para achar um.
- **Problema:** com banco conectado, cada visita (e cada robô) dispara queries que trazem os 51 textos inteiros. Sem cache de CDN (`Cache-Control: private, no-store` confirmado ao vivo), um flood de leitura vira flood no Neon (cota/custo) e latência. Hoje, sem banco, é só CPU — o problema nasce com o Neon.
- **Correção (código):** páginas públicas com ISR (`export const revalidate = 300`) + `revalidatePath` nas APIs de escrita do admin; queries enxutas (home/livro sem `content`, só metadados e excerpt; `getBookBySlug` com `WHERE slug=$1`). Manter `force-dynamic` só em `/admin`.

### M6. Privacidade/LGPD do tracking: latitude/longitude precisas e retenção infinita
- **Onde:** `lib/db.js:88-89`, `app/api/track/route.js:48-49`, stats em `app/api/stats/route.js`
- **Problema:** o IP bruto não é guardado (bom) e o `visitor_hash` é salgado com o segredo e rotaciona por dia (bom). Mas latitude/longitude da geolocalização por IP são gravadas e nada é apagado nunca. Combinado com cidade + horário + página, é dado pessoal desnecessário para o objetivo (saber cidade/país). A página `/privacidade` existe — conferir se descreve exatamente o que é coletado.
- **Correção (código):** não gravar lat/long (ou arredondar para ~1 casa decimal); retenção de 90 dias com limpeza periódica; garantir que `/privacidade` liste: cidade/estado/país aproximados, página, origem, aparelho, hash diário — e que contato de contribuição só é visto pelo autor.

---

## Achados baixos

1. **CSRF residual** (`lib/auth.js:36`): `sameSite=lax` já bloqueia o cookie em POST cross-site nos navegadores modernos, e todas as mutações são POST/PUT/DELETE — risco prático baixo. Endurecer com checagem de `Origin`/`Sec-Fetch-Site` nas rotas de escrita e `sameSite: "strict"` se não atrapalhar o uso. Logout sem autenticação (`app/api/logout/route.js`) permite logout forçado via CSRF — incômodo, não invasão.
2. **`.gitignore` incompleto**: cobre `.env` e `.env*.local`, mas **não** `.env.production`, `.env.development` etc. Trocar por `.env*` com exceção `!.env.example`. (Hoje nenhum `.env` real existe no repo — verificado.)
3. **Erros 500 por tipo inválido**: `title`/`content` numéricos quebram `.trim()` (`app/api/posts/route.js:30-31` e equivalentes); `id` não numérico e `book_id` inexistente geram erro do Postgres sem tratamento. Não vaza stack em produção (Next devolve genérico), mas polui log e facilita sondagem. Validar tipos e capturar erros retornando 400/404 limpos.
4. **Sem limite explícito de payload**: o teto prático é o da Vercel (~4,5 MB); o corte de 8.000 chars da contribuição acontece **depois** de parsear o JSON inteiro. Checar `content-length` e recusar corpos grandes nas rotas públicas e no login (senha gigante = hash gigante).
5. **Login revela estado de configuração** (`app/api/login/route.js:6-11`): responde 503 dizendo quais variáveis faltam. Útil para o Ricardo, mas entrega mapa ao atacante. Manter genérico para fora e detalhar só em log — ou aceitar conscientemente pela usabilidade.
6. **Contribuições**: nome pode impersonar qualquer pessoa (inclusive "Ricardo Schmitt") — a moderação é a defesa; contato guardado em texto puro sem prazo de descarte (definir retenção e apagar ao rejeitar). Conteúdo aprovado é renderizado escapado (sem XSS), mas links de phishing escritos como texto continuam sendo risco editorial na aprovação.
7. **Track aceita `path`/`referrer` arbitrários** (até 300/500 chars): poluição de estatísticas e strings estranhas no admin (escapadas na renderização — sem XSS). Validar `path` contra padrão de rotas do site.
8. **`x-forwarded-for` como fonte do IP** (`app/api/track/route.js:33`): na Vercel o header é controlado pela plataforma, então spoofing direto é improvável; ainda assim, preferir o IP que a Vercel expõe de forma confiável e tratar o hash como estimativa (já é).
9. **Descoberta do admin**: link "Área do autor" no rodapé público (`app/layout.js:27`) e ausência de `noindex` em `/admin` e `/login` (o `robots.txt` desencoraja, mas não impede indexação de URL conhecida). Adicionar `robots: { index: false }` nos metadados dessas páginas. Segurança por obscuridade não é defesa — é só higiene.
10. **Robustez do banco**: DDL + seed rodam na primeira query de cada instância (`lib/db.js:41-122`); se falhar uma vez, a promise rejeitada fica cacheada e a instância responde erro até reciclar. Pool `max: 3` por instância pode estourar conexões do Neon sob muitas instâncias — usar a connection string com pooler do Neon (`-pooler`). Sem backup/exportação previstos: vale rotina de backup do Neon e exportação dos textos.

## Dependências
- Lockfile atual: Next **15.5.31**, React 19.3.1, pg 8.23.1 — versões recentes. `package.json` declara faixas (`next ^15.3.0`), então o que vale é o lockfile commitado: manter `package-lock.json` sempre no repo (está).
- `npm audit` não retornou resultado neste ambiente (sem acesso ao registry) — rodar `npm audit` e ativar Dependabot/alertas do GitHub no repo. Framework web público = atualizar rápido quando sair correção de segurança do Next/React (houve CVE crítica de RSC no fim de 2025; a versão travada aqui já é posterior às correções).

## O que foi verificado e está correto (não mexer sem motivo)
- SQL 100% parametrizado (`$1..$n`), inclusive slugs e ids; `LIKE slug%` seguro porque `slugify` remove `%`/`_`.
- Sem `dangerouslySetInnerHTML`, sem markdown/HTML de usuário, `href`s internos montados de slugs saneados; link do PayPal vem de env do próprio Ricardo com `rel="noreferrer"`.
- Autorização no servidor em **todas** as rotas: posts, books, contributions (GET/PUT/DELETE), stats; POST público de contribuição entra `pending` e contato não aparece em nenhuma rota pública (`getApprovedContributions` seleciona só `id, name, content, created_at` — `lib/db.js:190`).
- Comparação de senha e de assinatura em tempo constante sobre hashes (`lib/auth.js:15-19`); login falha fechado sem env configurada; cookie `httpOnly`/`secure`/`sameSite=lax` com expiração conferida no servidor.
- Sem uploads, sem SSRF (nenhum fetch a URL do usuário), sem open redirect, sem path traversal (slugs comparados em memória/query parametrizada).
- Segredos: varredura no repo não achou chave/senha/token real; `.env.example` só com placeholders + Pix/PayPal públicos por design. QR do PayPal em `public/` é o destino público de doação.
- `robots.txt` bloqueia `/admin`, `/login`, `/api/`; sitemap só lista livros/textos publicados. Source maps de produção não são servidos por padrão no Next. HSTS presente via Vercel.

---

## Plano de correção

### Corrigir já no código (antes ou junto de conectar o Neon)
1. Rate limit no login (A1) e nos endpoints públicos (A2) + teto de pendentes + validar slugs da contribuição.
2. `next.config.mjs` com headers de segurança e `poweredByHeader: false` (M1).
3. Exigir `ADMIN_SECRET` ≥ 32 chars; versão de sessão revogável ou `MAX_AGE` menor (M2, M3).
4. `rejectUnauthorized: true` no TLS do banco (M4).
5. ISR nas páginas públicas + queries enxutas (M5).
6. Parar de gravar lat/long; retenção/limpeza de `page_views` e contribuições rejeitadas (M6, A2).
7. `.gitignore` para `.env*` (exceto example); validação de tipos/erros limpos nas APIs; limite de `content-length`; `noindex` em admin/login; checagem de `Origin` nas escritas.

### Depende de configuração (Vercel/Neon/Ricardo)
1. Frase-senha longa e única para `ADMIN_PASSWORD`; `ADMIN_SECRET` aleatório 32+ bytes, só na Vercel (nunca no chat/repo).
2. Connection string do Neon **com pooler**; confirmar plano/limites e backup.
3. Opcional: Vercel Firewall rate-limit em `/api/login` e `/api/contributions` como segunda camada; alertas de uso/custo na Vercel e no Neon.
4. Ativar Dependabot no GitHub; rodar `npm audit` com rede.
5. Se um dia suspeitar de invasão: trocar senha + segredo na Vercel (invalida sessões), revisar contribuições aprovadas e textos alterados.

---

## Status das correções (16/12/2026, aplicadas no código, aguardando deploy)

### Corrigido no código ✅
- **A1** Rate limit no login: 10 falhas/IP/15 min + 50 falhas globais/hora, atraso progressivo (800 ms → até 5 s), bloqueio 429 com `Retry-After`. Contagem na tabela `rate_events` quando há banco; memória da instância como fallback sem banco. Sucesso limpa o contador do IP. Login não revela mais quais variáveis faltam (503 genérico).
- **A2** Contribuições: 3 envios/hora/IP, teto de 500 pendentes, slug de texto/livro precisa existir, tipos/tamanhos validados, payload máx. 32 KB, honeypot mantido. Track: 60 registros/min/IP (memória), só rotas públicas reais, payload máx. 4 KB, referrer sem query string. Limpeza de retenção ao abrir as estatísticas (page_views e rejeitadas > 90 dias, rate_events > 2 dias).
- **M1** `next.config.mjs` com CSP (`default-src 'self'`, `frame-ancestors 'none'`…), `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP e `poweredByHeader: false`. Verificado com `curl -I` local.
- **M2** Sessão de 3 dias (era 7) + versão de sessão revogável (`SESSION_VERSION`); revogação documentada no README.
- **M3** `ADMIN_SECRET` com menos de 32 caracteres desativa o login (falha fechado).
- **M4** TLS do banco com `rejectUnauthorized: true` + `sslmode=verify-full` forçado na connection string (exceto localhost). **Testar na primeira conexão com o Neon** — se falhar, conferir a `DATABASE_URL` (pooler) antes de afrouxar.
- **M5** Páginas públicas com ISR de 5 min (`revalidate = 300`) e invalidação automática (`revalidatePath`) em toda escrita do admin e moderação; listagens sem o conteúdo completo dos textos (só prévia de 200 chars); `getBookBySlug` busca só o livro pedido.
- **M6** Latitude/longitude arredondadas para 1 casa decimal (~11 km); retenção de 90 dias; `/privacidade` descreve coleta, hash diário, retenção e contato de contribuição.
- **Baixos**: checagem de `Origin`/`Sec-Fetch-Site` em todas as mutações (incl. logout); `.gitignore` com `.env*` exceto `.env.example`; validação de tipos/ids com 400 limpo e erros de banco genéricos (FK/tipo inválido = 400); limite de `content-length` em todas as rotas que leem corpo; `noindex/nofollow` em `/admin` e `/login`; falha de schema não fica mais cacheada na instância.

### Continua dependendo de configuração ⏳
1. Frase-senha longa e única em `ADMIN_PASSWORD`; `ADMIN_SECRET` aleatório 32+ bytes — só na Vercel.
2. Neon: connection string **com pooler**; confirmar que a conexão com verificação de certificado funciona após conectar; backup/exportação.
3. Opcional: Vercel Firewall como segunda camada em `/api/login` e `/api/contributions`; alertas de uso/custo (Vercel e Neon).
4. Dependabot no GitHub + `npm audit` com rede.
5. Não corrigido de propósito: `sameSite` continua `lax` (strict atrapalharia abrir o admin por link externo; a checagem de Origin cobre o CSRF), nome de contribuição pode impersonar (moderação é a defesa), link "Área do autor" no rodapé (higiene, não defesa), Turnstile/CAPTCHA só se houver abuso real.

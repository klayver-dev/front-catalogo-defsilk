# front-catalogo — Catálogo Déf Silk (Next.js)

Migração do protótipo `front-puro` (HTML/CSS/JS) para **Next.js 16 (App Router) + React 19 + TypeScript**, integrada à API `back-catalogo`.

- **Visual**: o CSS original (`app/styles/defsilk.css`) foi mantido; o Tailwind é carregado **sem o preflight** para não alterar títulos, listas e botões do design. Utilitários do Tailwind ficam disponíveis para o que for novo.
- **Dados do servidor**: TanStack React Query (catálogo e painel), com invalidação após cada alteração.
- **Formulários**: React Hook Form + Zod (`app/schemas`), com as mesmas regras do protótipo.
- **Estado client-side** (Zustand, `store/`): sessão (access token **só em memória**), carrinho (salvo no navegador, como no protótipo) e aviso (toast).

## Estrutura

```text
app/
  page.tsx                 catálogo (?cat= e ?q=)
  produto/[id]/            página do produto
  admin/login/             login do painel
  admin/(painel)/          produtos, novo, [id] (edição), categorias, configuracoes
  components/              catalog/ (loja), admin/ (painel), ícones, toast, tema
  providers/               React Query + reidratação do carrinho
  services/                chamadas à API (catálogo público e /admin)
  schemas/                 validações Zod
  styles/defsilk.css       CSS original + estados novos (skeleton, erros, login)
hooks/                     queries/mutations, tema, sessão, efeitos de UI
lib/                       cliente HTTP, fluxo de autenticação, regras de preço, imagem
store/                     Zustand (auth, carrinho, toast)
types/                     contratos da API
```

## Configuração

```bash
npm install
cp .env.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:3333
npm run dev                  # http://localhost:3000
```

A API precisa liberar a origem do frontend em `CORS_ORIGINS`.

## Autenticação no frontend

Centralizada em `lib/auth-client.ts`:

- Login devolve o access token (guardado em memória) e o refresh token vai em cookie **HttpOnly** definido pela API — o JavaScript nunca o lê; nada vai para `localStorage`/`sessionStorage`.
- Ao abrir o painel, a sessão é recuperada com `POST /auth/refresh`.
- Toda chamada de `/admin` passa por `authRequest`: renova antes de expirar, e se a API responder 401 renova **uma vez** e repete a requisição **uma vez**. Renovações simultâneas compartilham a mesma requisição.
- Se a renovação falhar, a sessão é limpa e o painel redireciona ao login com aviso (sem loops).
- As rotas de sessão enviam o cabeçalho `X-CSRF-Protection: 1` exigido pela API.
- A proteção de rotas no frontend é só de experiência; a autorização real é feita pela API.

## Scripts

`npm run dev` · `npm run build` · `npm run start` · `npm run lint` · `npx tsc --noEmit`

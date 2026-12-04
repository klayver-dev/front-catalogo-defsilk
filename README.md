# front-catalogo — Catálogo Defsilk (Next.js)

Catálogo de embalagens personalizadas da Defsilk e painel de administração, em **Next.js 16 (App Router) + React 19 + TypeScript**, integrado à API `back-catalogo`.

- **Produção:** https://defsilkembalagens.vercel.app (painel em `/painel`)
- **Paleta:** verde `#5FA37B` (principal), azul `#069ED4` (destaques) e preto. A loja é só tema claro; o painel é sempre escuro (classe `.theme-dark`).

> Este projeto usa uma versão nova do Next.js com mudanças em relação ao que costuma aparecer em tutoriais. Antes de mexer em rotas, cache ou config, consulte `node_modules/next/dist/docs/`.

## Começando

```bash
npm install
cp .env.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:3333
npm run dev                  # http://localhost:3000
```

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` / `npm run start` | Build e servidor de produção |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Checagem de tipos |

## Estrutura de pastas

```text
app/                         Rotas (App Router) e tudo que é da interface
  layout.tsx                 HTML base, fonte, providers e toast
  page.tsx                   Catálogo (/?cat=<id> e /?q=<busca>)
  produto/[id]/page.tsx      Página do produto
  orcamento/[token]/page.tsx Link público do orçamento (sem login, fora dos buscadores)
  painel/                    Painel de administração
    login/page.tsx           /painel/login
    (painel)/                Páginas protegidas (o grupo não aparece na URL)
      layout.tsx             Casca do painel + checagem de sessão
      page.tsx               /painel (produtos; ?novo=1 abre o cadastro)
      orcamentos/            /painel/orcamentos (lista), /novo, /[id] (detalhes), /[id]/editar
      categorias/            /painel/categorias
      administradores/       /painel/administradores
      configuracoes/         /painel/configuracoes
  components/
    catalog/                 Componentes da loja (header, footer, banners, carrinho, cards...)
    admin/                   Componentes do painel (listas, formulários, modais)
      quotes/                Orçamentos: lista, editor, seletor de produtos, detalhes
    quote/                   Orçamento visto pelo cliente: folha (HTML), PDF (@react-pdf/renderer), página pública
    icons.tsx                Todos os ícones SVG
    toaster.tsx              Container do React Toastify (avisos)
  providers/                 React Query + reidratação do carrinho
  services/                  Chamadas HTTP à API (uma função por endpoint)
  schemas/                   Validações Zod dos formulários
  styles/defsilk.css         Todo o CSS da aplicação
  globals.css                Importa Tailwind (sem preflight) e o defsilk.css
hooks/                       Hooks React: queries/mutations (use-catalog, use-admin), sessão, efeitos de UI
lib/                         Código sem React: cliente HTTP, autenticação, regras de preço, imagem
store/                       Estado global com Zustand (auth, carrinho)
types/                       Tipos dos contratos da API
public/                      Arquivos estáticos (logo, ícones)
```

## Regras para manter a estrutura

Sempre siga estas regras ao criar ou mover código:

1. **Rotas só em `app/<rota>/page.tsx`.** A página é fina: importa um componente de `app/components/` e envolve em `<Suspense>` quando usa `useSearchParams`/`useParams`. Lógica e markup ficam no componente.
2. **Componente novo vai para a pasta da área:** `components/catalog/` (loja) ou `components/admin/` (painel). Um componente por arquivo, nome em `kebab-case.tsx`, export nomeado em `PascalCase` (`site-footer.tsx` → `SiteFooter`).
3. **Nada de `fetch` dentro de componente.** Endpoint novo vira função em `app/services/*.service.ts`, e o componente usa um hook em `hooks/` (React Query) que chama o serviço. Quem fala com a API é só `lib/api.ts` (público) e `lib/auth-client.ts` (painel).
4. **Tipos da API ficam em `types/api.ts`**, iguais aos DTOs do backend. Não redeclare tipos de produto, categoria etc. em outros lugares.
5. **Formulários:** React Hook Form + schema Zod em `app/schemas/`. A mensagem de erro é definida no schema.
6. **Estado global só em `store/`** (Zustand), e só quando mais de uma tela precisa dele. Estado de uma tela fica no próprio componente.
7. **Regras de negócio puras** (preço, formatação, links do WhatsApp) ficam em `lib/` e não importam React.
8. **Estilize com classes do Tailwind CSS** direto no JSX. Use `app/styles/defsilk.css` só para o que o Tailwind não resolve (animações com keyframes, seletores complexos, estilos já existentes agrupados por seção). Para cores use as variáveis (`bg-(--accent)`, `text-(--muted)`, `border-(--line)`...), nunca a cor direto. Variáveis disponíveis: `--accent`, `--blue`, `--black`, `--text`, `--muted`, `--line`... O `defsilk.css` fica fora das camadas do Tailwind e ganha dele em conflito: quando uma classe do Tailwind não pegar, use o `!` no fim (`hover:text-(--text)!`). Não há troca de tema: a loja é clara e tudo dentro do painel usa `.theme-dark`, que só redefine as variáveis.
9. **Ícones** são adicionados em `app/components/icons.tsx` com os helpers `stroke`/`filled`. Não instale bibliotecas de ícones.
10. **Carregamento usa skeleton** (classe `.skeleton`, ou `.skeleton.dark` em fundo escuro) no lugar de texto "Carregando..." sempre que o conteúdo tem forma conhecida (cards, listas, títulos).
11. **Imagens de produto são sempre quadradas** e recortadas pelo centro (`object-fit: cover`). Não crie moldura de imagem fora desse padrão.
12. **Animações discretas:** gavetas e modais usam transições de ~0,35–0,45 s com `cubic-bezier(.32,.72,0,1)`. Evite entradas bruscas.
13. **Avisos (toast) com React Toastify:** `import { toast } from "react-toastify"` e use `toast.success`, `toast.error` (erros da API com `errorMessage`), `toast.warning` (validação) ou `toast.info`. O container fica no `app/layout.tsx`; não crie outro sistema de aviso.
14. **Telas de cadastro do painel** seguem o mesmo padrão (veja `products-list.tsx`, `categories-manager.tsx`, `admins-manager.tsx`): título + botão **Adicionar**; filtros acima da tabela; paginação de **10 em 10** com `Pagination`; cadastro e edição em modal (`FormModal` ou modal próprio); exclusão sempre pelo `ConfirmDialog` (nunca `confirm()` do navegador). Campos de senha usam `PasswordInput`. Colunas ordenáveis estilo DataTables com `SortableTh` + `useSort`/`sortList` (e `SortSelect` no celular, onde a tabela não tem cabeçalho), de `sortable.tsx`. Cada item do menu lateral leva a uma página.
15. **Carrinho sempre conferido:** o carrinho fica no navegador, então `useCartSync` (usado no `CartDrawer`) confere com a API ao carregar, ao voltar para a aba, ao abrir o carrinho e antes de enviar ao WhatsApp. Produto excluído/oculto, quantidade ou opção que sumiu tira o item; preço diferente atualiza e avisa. A regra fica em `lib/cart-sync.ts`. Se mudar preço/opções do produto, mantenha essa conferência.
16. **Orçamentos:** valores sempre em **centavos** (desconto percentual em pontos-base: 1250 = 12,50%). A conta em `lib/quote.ts` só mostra o valor ao vivo; quem calcula e valida é a API. Versão publicada não muda: alterações viram uma nova versão no mesmo link. Cada item guarda nome, descrição, foto e preço (snapshot), então mudar o catálogo não altera orçamentos. O PDF é gerado no navegador com `QuotePdf` a partir da versão, nunca dos preços atuais. Evite a classe `grid` do Tailwind: o `defsilk.css` tem uma classe `.grid` (grade de cards) que ganha dela; use `[display:grid]`. O mesmo vale para `hidden` (lá é `!important`): use `max-md:hidden` e afins.
17. **Commits** seguem Conventional Commits (veja abaixo).

## Autenticação do painel

Centralizada em `lib/auth-client.ts`:

- O login devolve o access token (guardado **só em memória**). O refresh token vai em cookie **HttpOnly** definido pela API: o JavaScript nunca o lê, e nada vai para `localStorage`/`sessionStorage`.
- Ao abrir o painel, a sessão é recuperada com `POST /auth/refresh`.
- Toda chamada de `/admin` passa por `authRequest`: renova antes de expirar e, se a API responder 401, renova **uma vez** e repete a requisição **uma vez**. Renovações simultâneas compartilham a mesma requisição.
- Se a renovação falhar, a sessão é limpa e o painel volta ao login com aviso (sem loops).
- As rotas de sessão enviam o cabeçalho `X-CSRF-Protection: 1` exigido pela API.
- A proteção de rotas no front é só experiência; quem autoriza de verdade é a API.

## Commits

Seguimos [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/):

```text
<tipo>(escopo opcional): descrição curta no imperativo, em minúsculas

corpo opcional explicando o porquê
```

| Tipo | Quando usar |
| --- | --- |
| `feat` | Nova funcionalidade |
| `fix` | Correção de bug |
| `style` | Visual/CSS sem mudar comportamento |
| `refactor` | Mudança de código sem mudar comportamento |
| `perf` | Melhoria de desempenho |
| `docs` | Documentação |
| `test` | Testes |
| `build` | Dependências e build |
| `ci` | Pipelines |
| `chore` | Manutenção que não entra nos outros |
| `revert` | Desfaz um commit |

Exemplos: `feat(carrinho): adicionar cupom de desconto`, `fix(painel): corrigir redirecionamento após login`, `style(footer): centralizar copyright`. Mudança que quebra compatibilidade leva `!` (`feat!: ...`) ou o rodapé `BREAKING CHANGE:`.

No Claude Code, use a skill `/commit` (em `.claude/skills/commit/`), que já segue esse padrão.

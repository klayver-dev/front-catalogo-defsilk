---
name: commit
description: Cria commits neste repositório seguindo Conventional Commits 1.0.0 (feat, fix, chore, style, refactor, docs...). Use sempre que for pedido para commitar, salvar as alterações no git ou escrever uma mensagem de commit.
---

# Commit (Conventional Commits)

Todo commit deste projeto segue https://www.conventionalcommits.org/en/v1.0.0/.

## Formato

```text
<tipo>(<escopo opcional>): <descrição>

[corpo opcional]

[rodapé(s) opcional(is)]
```

- **descrição**: em português, no imperativo, minúscula, sem ponto final, até ~72 caracteres. Ex.: `adicionar cupom no carrinho`, não `Adicionado cupom.`
- **escopo** (opcional): a área afetada, em minúsculas. Use os já usados no projeto: `catalogo`, `produto`, `carrinho`, `header`, `footer`, `banners`, `categorias`, `busca`, `painel`, `auth`, `mock`, `estilo`, `deps`.
- **corpo** (opcional): explica o porquê, não o como. Linha em branco depois do título.
- **quebra de compatibilidade**: `!` antes dos dois pontos (`feat(painel)!: ...`) e/ou rodapé `BREAKING CHANGE: <o que quebra>`.

## Tipos

| Tipo | Quando |
| --- | --- |
| `feat` | Funcionalidade nova para o usuário |
| `fix` | Correção de bug |
| `style` | Só visual/CSS, sem mudar comportamento |
| `refactor` | Reorganiza código sem mudar comportamento |
| `perf` | Desempenho |
| `docs` | README, comentários, documentação |
| `test` | Testes |
| `build` | Dependências, config de build (`package.json`, `next.config.ts`) |
| `ci` | Pipelines de CI |
| `chore` | Manutenção que não se encaixa nos outros (configs, limpeza, skills) |
| `revert` | Desfaz um commit anterior (`revert: <título original>`) |

Na dúvida entre dois tipos, escolha o que descreve o efeito para quem usa o site: mudou o que o usuário vê ou faz → `feat`/`fix`/`style`; não mudou → `refactor`/`chore`.

## Passo a passo

1. Rode `git status` e `git diff` (e `git diff --staged`) para ver tudo o que mudou. Leia o diff; não escreva a mensagem só pelos nomes dos arquivos.
2. Se houver mudanças sem relação entre si (ex.: um bug corrigido e um visual novo), faça **um commit por assunto**, adicionando os arquivos de cada um com `git add <arquivos>`.
3. Nunca adicione arquivos de segredo (`.env`, `.env.local`, credenciais). Se aparecerem no status, avise e deixe-os de fora.
4. Antes de commitar código, rode `npx tsc --noEmit` e `npm run lint`. Se falhar, conserte ou avise; não commite quebrado.
5. Escreva a mensagem no formato acima e commite. Use um heredoc para mensagens com corpo.
6. Não use `--no-verify` nem `--amend` em commits já enviados, e não faça push sem pedido.
7. Mostre ao final o `git log --oneline -n <qtd>` dos commits criados.

## Exemplos

```text
feat(carrinho): adicionar contador de lotes e cupom de desconto
fix(painel): voltar para a página certa depois do login
style(footer): centralizar copyright e deixar ícones em verde
refactor(catalogo): mover busca para modal reutilizável
docs: documentar estrutura de pastas no readme
chore(mock): atualizar dados simulados do catálogo
feat(painel)!: mover rotas de /admin para /painel

BREAKING CHANGE: links antigos de /admin deixam de funcionar.
```

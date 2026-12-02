# Quick wins aplicados — dezembro/2026

- **Data:** 02/12/2026
- **Branch:** `feat/quick-wins-2026-12` (commits locais; sem push e sem deploy)
- **Base:** auditoria em `docs/AUDIT.md`

## Resultado da verificação

| Verificação | Resultado |
|---|---|
| `npm install` | OK (npm 12 bloqueou o script de postinstall do `esbuild`; o build funciona mesmo assim) |
| `npm run build` (`tsc -b && vite build`) | **Passou**, sem erros de TypeScript. JS 517,96 kB (164,18 kB gzip), CSS 61,73 kB. O aviso de chunk > 500 kB já existia. |
| `npm run lint` | **Passou**, 0 erros. Antes eram 3 (2 em `Featuredprojects.tsx`, 1 no `WelcomeModal.tsx`). |
| Paridade i18n PT/EN | 264 chaves em cada idioma, nenhuma diferença |
| Teste no navegador (build servido por `vite preview`, Chromium headless) | Home em PT renderiza com a nova timeline; `/projects/sapo` mostra o projeto; `/labs` cai em Projetos |

Não testei em produção nem na Vercel, e não abri o site em inglês no navegador (só a paridade de chaves foi conferida).

## Imagens: antes e depois

| | Antes | Depois |
|---|---|---|
| Total (`src/assets` + imagens de `public/`) | **16,47 MB** | **0,67 MB** (673.633 bytes) |

| Arquivo novo | Origem | Dimensão | Tamanho |
|---|---|---|---|
| `perfil.webp` | `Perfil.jpg` (531 kB) | 512×683 | 10,8 kB |
| `chibi_senior.webp` | `chibi_senior.png` (2,96 MB) | 640×427 | 85,8 kB |
| `chibi_stacks.webp` | `chibi_stacks.png` (392 kB) | 960×640 | 97,6 kB |
| `chibi_young.webp` | `chibi_young.png` (428 kB) | 612×408 | 46,8 kB |
| `hackathon.webp` | `hackathon.png` (1,94 MB) | 1000×705 | 173,1 kB |
| `setup.webp` | `setup.png` (1,73 MB) | 512×512 | 44,7 kB |
| `gym.webp` | `gym.jpeg` (204 kB) | 512×683 | 59,2 kB |
| `carbonara.webp` | `Carbonara.jpeg` (176 kB) | 512×683 | 30,7 kB |
| `livros.webp` | `Livros.jpeg` (136 kB) | 512×768 | 32,5 kB |
| `public/favicon-32.png` | `favicon.png` (1,5 MB, 1024 px) | 32×32 | 1,5 kB |
| `public/apple-touch-icon.png` | idem | 180×180 | 6,7 kB |
| `public/icon-512.png` | idem | 512×512 | 37,7 kB |
| `public/og-image.jpg` | foto de perfil + texto | 1200×630 | 46,6 kB |

A conversão foi feita com `sharp` em um script temporário; o `sharp` foi desinstalado depois, então `package.json` e `package-lock.json` não mudaram.

## O que mudou

### 1. Rewrite de SPA
- `frontend/vercel.json` (novo): rewrite `/(.*)` → `/index.html`. A Vercel serve arquivos existentes antes de aplicar rewrites, então assets, PDF, `robots.txt` e `sitemap.xml` continuam saindo direto.

### 2. Experiência e textos
- `frontend/src/components/Timeline.tsx`
  - Nova linha no topo: A Mentoria ENEM, "out/2026 — Atual" ("Oct 2026 — Present" em inglês).
  - SETHAS encerrada: "2025 — out/2026". Cargo e descrição não foram alterados.
  - A linha da UFRN ("2026") ficou como estava.
  - Os períodos das duas linhas alteradas agora vêm do i18n (`timeline.periods`).
  - Stack da A Mentoria no "Deep Dive".
  - Listas de `highlights`, `responsibilities` e `impact` não quebram mais a página se faltar uma chave em um idioma. O bloco "Impacto" só aparece quando há itens.
  - Rótulos "Contexto/Responsabilidades/Impacto" passaram de `slate-400` para `slate-600` (contraste).
- `frontend/src/locales/pt/translation.json` e `en/translation.json`
  - `timeline.events.amentoria` (novo, nos dois idiomas), sem menção a codinome de projeto interno. O `impact` está vazio de propósito: não havia impacto confirmado para publicar.
  - `home.subtitle`: "Desenvolvedor Full Stack…" / "Full Stack Developer…".
  - `home.badges`: Full Stack, Microsserviços, GraphQL Federation, APIs.
  - `contact.footer`: "Desenvolvedor Full Stack" / "Full Stack Developer".
  - `contact.subtitle`: "desenvolvimento backend" → "desenvolvimento full stack".
  - `skills.hard.graphql` (novo): "GraphQL Federation / Microsserviços".
  - `skills.soft.english.desc`: lê e escreve bem; conversação em desenvolvimento.
  - `projects.back` e `projects.view_source` (novos; o botão "Ver Código-fonte" do modal estava fixo em português).
- `frontend/src/components/SkillsMatrix.tsx`: linha `graphql` com nível 3 ("Já utilizei em projetos reais").

Previsão de formatura: procurei no código e nos textos e não havia nenhuma menção; nada a remover. O JSON-LD também não a inclui.

### 3. SEO e compartilhamento
- `frontend/index.html`: `lang="pt-BR"`, título "Lucas Daniel — Desenvolvedor Full Stack", meta description, Open Graph, Twitter Card, canonical, favicons novos e JSON-LD `Person` (nome, cargo, empregador, Natal/RN, e-mail de contato do site, tecnologias, LinkedIn e GitHub). A referência quebrada a `/logo192.png` saiu.
- `frontend/public/robots.txt` e `frontend/public/sitemap.xml` (novos; o sitemap lista `/` e `/projects`).
- `frontend/src/i18n.ts`: o atributo `lang` do `<html>` acompanha a troca de idioma.

### 4. Imagens e arquivos removidos
- Imports atualizados para `.webp` em `Timeline.tsx`, `SkillsMatrix.tsx`, `BeyondTheCode.tsx`, `Featuredprojects.tsx`, `ProjectModal.tsx` e `ProfilePicture.tsx`. Imagens abaixo da dobra ganharam `loading="lazy"`; a foto de perfil, `fetchPriority="high"`.
- Removidos: todos os PNG/JPEG originais de `src/assets`, `chibi_1.png`, `chibi_2.png` e `chibi_follow-me.png` (só o WelcomeModal usava), `chibi_3.png`, `react.svg`, `avatar-placeholder.svg`, `src/App.css`, `public/favicon.png` e `public/favicon1.png`.

### 5. WelcomeModal
- `frontend/src/components/WelcomeModal.tsx` removido, junto com o uso em `frontend/src/pages/Home.tsx`.

### 6. Cor de ação acessível
- `frontend/tailwind.config.js` e `frontend/src/index.css`: `manjaro-green` virou variável CSS. No modo claro vale `#1A7F3C` (5,07:1 com branco); no escuro continua `#35bf5c`.
- `Home.tsx`: o botão "Ver Projetos" usa texto escuro no modo escuro (branco sobre `#35bf5c` dava 2,40:1).
- `Home.tsx`, `Projects.tsx`, `ProjectDetails.tsx`: o gradiente dos títulos termina em `teal-600` no claro (`teal-400` continua no escuro).
- `TerminalModal.tsx`: como o terminal é sempre escuro, mantém o verde claro nos dois temas (classe `accent-on-dark`).

### 7. Rotas sem backend
- `frontend/src/App.tsx`: `/labs` redireciona para `/projects`; rota desconhecida redireciona para `/`.
- `frontend/src/pages/ProjectDetails.tsx`: reescrita para usar os dados estáticos das traduções. Aceita `/projects/sapo`, `/plp`, `/prp`, `/cineReserve`, `/crowdless`, `/miniShell`, `/fitTrack` (sem diferenciar maiúsculas); slug inexistente volta para `/projects`.
- `frontend/src/data/projects.ts` (novo): lista de projetos compartilhada entre `Projects.tsx` e `ProjectDetails.tsx`.
- Removidos por só existirem para chamar `localhost:8001`: `pages/Labs.tsx`, `components/tools/WordCounter.tsx` e `components/SystemInfo.tsx`. As chaves `labs.*` do i18n ficaram, sem uso.
- A pasta `backend/` não foi tocada. A única ocorrência de "localhost" que resta no bundle é interna do react-router, não é uma chamada de rede.

### 8. Repositório
- `git rm --cached dev.log backend/db.sqlite3`. O `dev.log` foi apagado do disco; o `backend/db.sqlite3` continua no disco, só deixou de ser rastreado.
- `.gitignore` da raiz: `dev.log`, `*.log`, `*.sqlite3`.
- O histórico não foi reescrito e a `SECRET_KEY` não foi alterada.

### Lint
- `Featuredprojects.tsx`: removido o `@ts-ignore` e trocado `t: any` por `TFunction`.

## Pendências para o Lucas

1. **Rotacionar a `SECRET_KEY` de desenvolvimento do Django.** Ela está em `backend/core/settings.py` e no histórico do git. Se o backend voltar a ser usado, gere outra e leia de variável de ambiente.
2. **Atualizar o PDF do currículo** (`frontend/public/lucas-daniel-curriculo.pdf`). O botão "Baixar Currículo" ainda entrega a versão com SETHAS "2025 - Atual" e sem a A Mentoria ENEM. O telefone no PDF também não foi mexido.
3. **Descrição da SETHAS no presente.** Mantive o texto como pedido, mas ele ainda diz "Trabalho com backend e dados…" / "Working with backend and data…". Vale passar para o passado.
4. **Nível da skill "GraphQL Federation / Microsserviços".** Coloquei 3 de 5, o menor nível que é verdadeiro com certeza. Ajuste em `SkillsMatrix.tsx` se quiser.
5. **Impacto na A Mentoria ENEM.** Quando houver algo que possa ser público, preencha `timeline.events.amentoria.deepDive.impact` nos dois idiomas.
6. **`contact.subtitle`** ainda diz "sempre aberto a novos desafios". Só troquei "backend" por "full stack"; o tom, agora que você está empregado, é decisão sua.
7. **JSON-LD:** usei o nome "Lucas Daniel", como no site. Não incluí UFRN, IFBA nem nome completo. Diga se quer acrescentar.
8. **Console do navegador** (`Layout.tsx`): a mensagem "Hire me? [y/n]" continua lá.
9. **Divergências da seção 7 do AUDIT não respondidas** (hackathon, Crowdless, datas UFRN/UERN/IFBA/4PUMP, "8 anos programando"): nada foi alterado.
10. **Código morto que ficou:** `BentoGrid.tsx`, `OffDutyGallery.tsx`, `Tooltip.tsx` e as chaves `bento.*` e `labs.*` do i18n.
11. **Conferir depois do deploy:** acesso direto a `/projects` e `/projects/sapo`, e a pré-visualização do link no WhatsApp/LinkedIn. Confirmar também que o Root Directory do projeto na Vercel é `frontend`, senão o `vercel.json` não é lido.
12. **Vulnerabilidades de dependências:** o `npm install` ainda acusa os advisories listados na seção 1.4 do AUDIT; nenhuma dependência foi atualizada.

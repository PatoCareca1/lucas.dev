# Auditoria do site lucasdaniel.dev.br

- **Data:** 02/12/2026
- **Branch auditada:** `audit/2026-12` (commit `9017f82`)
- **Escopo:** repositório completo (`frontend/`, `backend/`, arquivos da raiz), site publicado em https://lucasdaniel.dev.br e o PDF de currículo servido pelo site.
- **Fase:** somente diagnóstico. Nenhum código do site foi alterado.

## Como esta auditoria foi feita

| Verificação | Status | Observação |
|---|---|---|
| Build local (`tsc -b && vite build`) | **Não executado** | Só existe `node` v26.13.1 na máquina. `npm`, `npx`, `pnpm`, `yarn`, `bun`, `deno` e `corepack` não estão instalados, e `frontend/node_modules` não existe. Não instalei nada globalmente. A análise de código é estática. |
| Lint (`eslint .`) | **Não executado** | Mesmo motivo. |
| Bundle publicado | Medido | Baixei o `index.html`, o JS e o CSS de produção com `curl` e medi os tamanhos. |
| Vulnerabilidades | Consultado | Enviei as versões do `package-lock.json` ao endpoint público de advisories do npm (`/-/npm/v1/security/advisories/bulk`). O payload tinha só nomes e versões de pacotes. |
| Versões mais recentes | Consultado | `registry.npmjs.org/<pkg>/latest`, em 02/12/2026. |
| Contraste de cores | Calculado | Fórmula de luminância relativa da WCAG aplicada aos hex do Tailwind usados no código. |
| Testes com leitor de tela, Lighthouse e dispositivo real | **Não executados** | Os itens de acessibilidade e performance vêm de leitura de código e medição de arquivos. Rodar Lighthouse/axe depois do primeiro ciclo de correções. |

---

## 0. Resumo executivo

O site tem personalidade (chibis, terminal escondido, partículas) e um bom esqueleto de conteúdo: timeline com "deep dive", projetos no formato desafio → solução → impacto, i18n PT/EN. Hoje, porém, ele **vende o profissional errado** (backend Python/Django na SETHAS, quando o Lucas é Full Stack Júnior em microsserviços/GraphQL federado). Além disso, **quebra em acessos diretos**, **pesa mais de 14 MB** e é **invisível para SEO e para pré-visualizações de link**.

### Top 5 problemas

1. **Conteúdo profissional desatualizado em todo lugar.** O hero diz "Desenvolvedor Backend especializado em Python e Django" (`pt/translation.json:11`). A timeline mostra SETHAS como "2025 — Atual" (`Timeline.tsx:22`). O rodapé diz "Desenvolvedor Backend" (`pt:249`/`en:249`) e o PDF do currículo também lista SETHAS como "2025 - Atual". A A Mentoria ENEM, o Andromeda, os microsserviços e o GraphQL federado não aparecem em lugar nenhum.
2. **Rotas quebram em acesso direto (404 na Vercel).** `https://lucasdaniel.dev.br/projects` retorna `404` porque falta o rewrite de SPA (não existe `vercel.json`). Se alguém compartilha o link "Projetos" ou dá F5 nessa página, cai num erro. `/labs` e `/projects/:slug` também estão quebradas por outro motivo: dependem de um backend Django que não está publicado. `Labs` chama `http://localhost:8001` em produção.
3. **Peso extremo de imagens.** São cerca de 12,6 MB de PNG/JPEG no bundle, mais um `favicon.png` de 1,5 MB (1024×1024). Exemplos: `chibi_senior.png` tem 2,96 MB e é exibido a ~288 px; `chibi_2.png` tem 2,3 MB; `hackathon.png`, 1,9 MB. Isso soma-se a um JS único de 524 KB (163 KB gzip) e a 50 "esferas" animadas que re-renderizam o layout a cada `mousemove`. Em 4G, a primeira impressão é lenta.
4. **SEO e compartilhamento inexistentes.** O `index.html` tem só `<title>Lucas Dev</title>` e `<html lang="en">` (o conteúdo padrão é PT). Não há meta description, Open Graph, Twitter Card, canonical, `hreflang`, `robots.txt` (404), `sitemap.xml` (404) nem JSON-LD. Como é SPA sem pré-renderização, o HTML servido tem `<div id="root"></div>` vazio: LinkedIn e WhatsApp mostram um card em branco.
5. **Acessibilidade abaixo da WCAG 2.2 AA em pontos centrais.** O botão principal ("Ver Projetos": branco sobre `#35bf5c`) tem contraste de **2,40:1**, e o verde também é usado como cor de link no modo claro. Os modais não têm `role="dialog"`, `aria-modal` nem focus trap. Os cards do carrossel são `div` com `onClick`, inacessíveis por teclado. Não há skip link nem suporte a `prefers-reduced-motion`. O modal de boas-vindas abre sozinho em 1,5 s, todo em PT hardcoded, perguntando "Você é um recrutador?".

### Top 5 quick wins (≤ 1 h cada)

1. **Adicionar `frontend/vercel.json`** com rewrite `/(.*) → /index.html` (≈5 min). Resolve os 404 de `/projects`.
2. **Atualizar a experiência:** criar a entrada `amentoria`, encerrar a SETHAS e trocar o título do hero e do rodapé para "Desenvolvedor Full Stack". Passo a passo na §2.4 (≈45 min).
3. **Meta tags no `index.html`:** `lang="pt-BR"`, description, OG/Twitter com imagem 1200×630, canonical, JSON-LD `Person`, além de `robots.txt` e `sitemap.xml` em `public/` (≈40 min).
4. **Comprimir imagens:** converter para WebP/AVIF no tamanho exibido, reduzir o favicon para 32/180/512 px e remover arquivos não usados (`chibi_3.png`, `react.svg`, `avatar-placeholder.svg`, `App.css`, `favicon` sem referência). Ganho estimado: > 10 MB → < 1 MB (≈1 h).
5. **Remover ou adiar o modal "Você é um recrutador?"** e escurecer o verde de ação para algo como `#1A7F3C`, que dá **5,07:1** com branco (≈20 min).

---

## 1. Stack, build, deploy e saúde das dependências

### 1.1 Stack

| Camada | Tecnologia | Fonte |
|---|---|---|
| Framework | React 19.2.4 + TypeScript 5.9.3 (SPA, `BrowserRouter`) | `frontend/package-lock.json` |
| Build | Vite 7.3.1 + `@vitejs/plugin-react` 5.1.4 (Babel) | `frontend/vite.config.ts` |
| Estilo | Tailwind CSS 3.4.19 + PostCSS + Autoprefixer, `darkMode: 'class'` | `frontend/tailwind.config.js` |
| Animação | framer-motion 12.34.5, canvas-confetti 1.9.4 | — |
| i18n | i18next 25.8.13 + react-i18next 16.5.4, recursos inline (PT e EN no bundle) | `frontend/src/i18n.ts` |
| Ícones | lucide-react 0.576.0 | — |
| Roteamento | react-router-dom 7.13.1 | `frontend/src/App.tsx` |
| Hospedagem | Vercel (`server: Vercel`, edge `gru1`), HTTPS com HSTS, `http://` → `308` | headers de produção |
| Backend legado | Django + Django Ninja (`backend/`), **não publicado** | `backend/core/settings.py` |

O `README.md` da raiz diz que o projeto foi "reestruturado para ser uma aplicação puramente frontend", mas o diretório `backend/` continua versionado e o frontend ainda tem código que depende dele (§1.5).

### 1.2 Build e deploy

- **Não existe `vercel.json`** (nem na raiz nem em `frontend/`, e nunca existiu no histórico). A configuração de projeto da Vercel (Root Directory, comando de build) está só no painel e não é reproduzível a partir do repo.
- **Rotas SPA sem rewrite:** resultados de `curl` em produção:
  - `/` → 200
  - `/projects` → **404**
  - `/labs` → **404**
  - `/qualquer-coisa` → 404 (texto padrão da Vercel, não uma página 404 do site)
  - `/lucas-daniel-curriculo.pdf` → 200 (idêntico ao arquivo do repo)
  - `/logo192.png` → **404** (referenciado em `index.html:7` como `apple-touch-icon`)
- **Não há CI** (nenhum workflow de GitHub Actions). Nada roda `tsc`/`eslint`/build antes do merge.
- **Sem `engines`/`.nvmrc`**: a versão de Node do build na Vercel não está fixada.
- `dev.sh` usa `npm run dev` e mata a porta 5173 com `fuser -k`. Funciona, mas o `npm` não está instalado nesta máquina hoje.
- **README raiz incompleto:** termina no bloco `git clone ...` sem fechar o code fence e sem instruções de instalação, dev ou deploy. `frontend/README.md` ainda é o template padrão do Vite.

### 1.3 Versões e defasagem (em 02/12/2026)

| Pacote | Instalado (lock) | Última | Defasagem |
|---|---|---|---|
| react / react-dom | 19.2.4 | 19.3.1 | minor |
| react-router-dom | 7.13.1 | 7.18.7 | **5 minors, com advisories** |
| vite | 7.3.1 | 8.4.1 | **major**, com advisories na linha 7.3.x ≤ 7.3.6 |
| @vitejs/plugin-react | 5.1.4 | 6.3.1 | major |
| tailwindcss | 3.4.19 | 4.3.5 | **major** (v4 muda a config para CSS-first) |
| framer-motion | 12.34.5 | 14.14.0 | 2 majors (o pacote oficial agora é `motion`) |
| i18next | 25.8.13 | 27.2.10 | 2 majors, com advisory |
| react-i18next | 16.5.4 | 18.0.3 | 2 majors |
| lucide-react | 0.576.0 | 1.86.0 | major (1.x) |
| typescript | 5.9.3 | 7.0.2 | major (compilador nativo) |
| eslint / @eslint/js | 9.39.3 | 10.16.0 | major |
| typescript-eslint | 8.56.1 | 8.74.0 | minor |
| globals | 16.5.0 | 17.15.0 | major |
| @types/node | 24.11.0 | 26.6.11 | major (o Node local é o 26) |

**Problemas de classificação no `package.json`:** `@types/canvas-confetti`, `autoprefixer`, `postcss` e `tailwindcss` estão em `dependencies`, mas são ferramentas de build e deveriam ir para `devDependencies`. O impacto prático é baixo (o Vite faz tree-shaking), mas a organização fica confusa.

### 1.4 Vulnerabilidades conhecidas (advisories npm, lockfile atual)

19 pacotes do lockfile (306 no total) têm advisories. O mais importante é separar o que afeta **o site em produção** do que afeta **só a máquina de desenvolvimento/build**:

**Runtime (vai para o navegador):**

| Pacote | Versão | Advisories relevantes | Risco real neste site |
|---|---|---|---|
| react-router | 7.13.1 | ~20 advisories (altas/moderadas). A maioria é de SSR, RSC ou modo framework (turbo-stream, `__manifest`, single-fetch), que este SPA não usa. Aplicáveis ao modo SPA: **ReDoS em `matchPath`/`matchRoutes`** (GHSA-x8j4-g9rr-8j87, alta) e **open redirect via `\` em `<Link>`/`useNavigate`** (GHSA-wrjc-x8rr-h8h6, moderada). | Baixo: as rotas e os links são estáticos, não vêm de input do usuário. Mesmo assim, atualizar para ≥ 7.18.5 é trivial. |
| i18next | 25.8.13 | GHSA-6jcc-5g8w-32mx (DoS em `deepExtend`, < 26.3.4) | Baixo: os recursos são estáticos. |

**Build/dev (não chegam ao navegador):**

- **vite 7.3.1:** leitura arbitrária de arquivos via WebSocket do dev server (GHSA-p9ff-h696-f583, alta), bypass de `server.fs.deny` (GHSA-v2wj-q39q-566r, alta), path traversal em `.map` e vários advisories de `launch-editor`. Só importam com `vite dev` exposto na rede, mas o dev server roda na máquina pessoal do Lucas. Atualizar para ≥ 7.3.7, ou migrar para 8.x.
- **postcss 8.5.8:** leitura de arquivos via `sourceMappingURL` e XSS no stringify (< 8.5.23).
- **cross-spawn** (crítica, mas só Windows + `.bat`), **brace-expansion**, **picomatch**, **minimatch**, **flatted**, **js-yaml**, **nanoid**, **browserslist**, **source-map-js**, **esbuild** (Windows), **@babel/core** (baixa), **zod**, **@humanfs/node**, **baseline-browser-mapping**, **postcss-selector-parser**: são dependências transitivas de ESLint, Vite e Tailwind. Um `npm update` seguido de um `npm audit` limpo resolve quase todas.

Recomendação: atualizar o lockfile em uma branch, rodar build e lint, e adicionar `npm audit --omit=dev` ao CI.

### 1.5 Código morto e dependências de backend inexistente

| Arquivo | Problema |
|---|---|
| `frontend/src/pages/Labs.tsx` + `components/tools/WordCounter.tsx:30` | Faz `fetch('http://localhost:8001/api/labs/word-counter')` **em produção** (a string está no bundle publicado). Sob HTTPS, isso é conteúdo misto bloqueado e, de qualquer forma, não existe servidor. Nenhum link leva a `/labs`. |
| `frontend/src/pages/ProjectDetails.tsx:26` | `fetch('/api/v1/bio/projects/${slug}')`: a API não existe, então a rota `/projects/:slug` sempre mostra "Projeto não encontrado". |
| `frontend/src/components/SystemInfo.tsx:16` | Chama `localhost:8001`. Componente **não importado** em lugar nenhum. |
| `components/BentoGrid.tsx`, `OffDutyGallery.tsx`, `Tooltip.tsx` | **Não importados.** As chaves `bento.*` do i18n existem só por causa deles (e dizem "Backend sênior"). |
| `src/App.css` | Resto do template do Vite (`.logo`, `.read-the-docs`), **não importado**. |
| `src/assets/chibi_3.png` (2,3 MB), `react.svg`, `avatar-placeholder.svg` | Não referenciados. |
| `Featuredprojects.tsx:7` | `// @ts-ignore` em import de PNG, desnecessário porque `vite/client` já tipa assets. `t: any` na linha 214. |
| Nome `Featuredprojects.tsx` | Fora do padrão PascalCase do resto (`FeaturedProjects`). |

### 1.6 Arquivos que não deveriam estar versionados

| Arquivo | Por quê | Ação sugerida |
|---|---|---|
| `dev.log` (154 linhas) | Log de execução local com stack trace do Babel e caminhos absolutos da máquina (`/home/pato/Projetos/lucas-portfolio-pro/...`). O `.gitignore` da raiz não cobre `*.log`; só o de `frontend/` cobre. | `git rm --cached dev.log` e adicionar `*.log` ao `.gitignore` raiz. |
| `backend/db.sqlite3` (128 KB) | Está no `.gitignore` raiz, mas foi commitado antes (em 04/03/2026), então continua rastreado. Inspecionei em modo somente leitura: só tem tabelas de migração e permissão, `auth_user` com 0 linhas e nenhuma sessão. **Não há dados sensíveis**, mas o arquivo não pertence ao repo. | `git rm --cached backend/db.sqlite3`. |
| `backend/core/settings.py:23,26,28` | `SECRET_KEY = 'django-insecure-…'` commitada, `DEBUG = True`, `ALLOWED_HOSTS = []`. É o padrão de `startproject` e nunca foi para produção, mas é **mau sinal num portfólio** (recrutadores técnicos olham o repo). | Se o backend for mantido, usar variável de ambiente. Se não for (recomendado, ver §6), remover `backend/` inteiro e mover para um branch/tag `legacy-django`. |
| `frontend/public/favicon.png` (1,5 MB) | Não é questão de versionamento, mas é um asset absurdo para favicon. | Ver §4. |

O `.git` tem 18 MB, a maior parte imagens. Um `git rm` não reduz o histórico. Só vale reescrever o histórico se o tamanho incomodar, e **não recomendo** fazer isso nesta fase.

### 1.7 Qualidade de código (observações estáticas)

- **Risco de crash por i18n:** `Timeline.tsx:35-36` e `:132` fazem `t(..., { returnObjects: true }) as string[]` seguido de `.map`. Se uma entrada nova esquecer `highlights`, `responsibilities` ou `impact` em **um** dos idiomas, o i18next devolve a chave como *string*, o `.map` lança `TypeError` e, **sem Error Boundary, a página inteira fica em branco**. Isso é relevante para o passo a passo da §2.4.
- `ProjectModal.tsx:89`: `siteUrl` usa `'#'` como valor padrão. O SAPO não tem `site_url`, então o botão principal "Acessar Site do Projeto" abre `#` numa nova aba.
- O easter egg do console (`Layout.tsx:125`) diz "10 years of passion, 8 years of code. Hire me?". Num momento em que o Lucas acabou de ser contratado, a mensagem perde sentido (§2).
- Os dados de conteúdo estão espalhados: datas e ordem em `Timeline.tsx`, stacks em `stacksMap` dentro do componente, textos no JSON, e a lista de projetos em `Projects.tsx:7`, `Featuredprojects.tsx:12-26` e `ProjectModal.tsx:53-61`, cada um com seu mapa de gradientes. Ver §6 (centralizar em `src/data/`).

---

## 2. Auditoria de conteúdo

### 2.1 O que está desatualizado ou incorreto, à luz dos fatos novos

| # | Onde | Hoje | Deveria ser |
|---|---|---|---|
| C1 | `Timeline.tsx:22` | `{ year: '2025 — Atual', experience: { key: 'sethas' } }` | SETHAS de 2025 até out/2026 (passado) |
| C2 | `Timeline.tsx:20-27` | Nenhuma entrada para A Mentoria ENEM | Nova linha "out/2026 — Atual", Full Stack Júnior, projeto Andromeda |
| C3 | `pt/translation.json:11`, `en:11` (`home.subtitle`) | "Desenvolvedor Backend especializado em Python e Django…" | Título atual: Desenvolvedor Full Stack (Júnior), com microsserviços e GraphQL federado |
| C4 | `pt:12-17`, `en:12-17` (`home.badges`) | Backend Engineering, APIs, Data Processing, Automation | Incluir Full Stack, Microsserviços e GraphQL Federation (manter APIs) |
| C5 | `pt:249`, `en:249` (`contact.footer`) | "© 2026 Lucas Daniel • Desenvolvedor Backend • Natal, RN" | "… • Desenvolvedor Full Stack • …" |
| C6 | `pt:248`, `en:248` (`contact.subtitle`) | "Estou sempre aberto a novos desafios em desenvolvimento backend…" | Empregado agora: reformular para conversas, colaboração e pesquisa (depende do input do Lucas, §7) |
| C7 | `pt:20-37`, `en:20-37` (`home.stacks`) e `Home.tsx:22-43` | 4 cards: Python/Django, DevOps, React, PostgreSQL | Sem GraphQL nem microsserviços. Rever para refletir o trabalho atual. |
| C8 | `pt:262-290` (`skills.hard`) e `SkillsMatrix.tsx:12-20` | Sem GraphQL, sem arquitetura distribuída. Python 5/5 descrito como "sistemas governamentais". | Adicionar GraphQL (Federation) e Microsserviços. Rever a descrição de Python (`pt:265`/`en:265`). |
| C9 | `Timeline.tsx:41-46` (`stacksMap`) | Não tem `amentoria` | Adicionar a stack (precisa de input, §7) |
| C10 | `frontend/public/lucas-daniel-curriculo.pdf` | "Desenvolvedor Backend em Python/Django — 2025 - Atual — SETHAS/RN" | Gerar PDF novo com a A Mentoria. O botão "Baixar Currículo" (`Home.tsx:53`) entrega o PDF antigo. |
| C11 | `Layout.tsx:125` (console) | "Hire me? [y/n]" | Reescrever (ex.: convite para ver o código no GitHub) |
| C12 | `bento.django_desc` (`pt:54`) | "Backend sênior…" | Componente morto (BentoGrid). Remover junto com o componente para evitar que o texto volte por engano. |

### 2.2 Inconsistências entre o site e o currículo PDF publicado

São afirmações factuais que divergem entre duas fontes do próprio Lucas. **Não corrigi nenhuma**: todas estão listadas na §7 para confirmação.

| Item | Site | Currículo PDF |
|---|---|---|
| UFRN, início | `Timeline.tsx:21`: **2026** | **2025** – Atual (transferência, "nível estimado: 8º período") |
| UERN | `Timeline.tsx:24`: **2022** (só o ano de início) | **2022 – 2025** |
| IFBA | `Timeline.tsx:26`: **2016** | **2021** (é a data de conclusão? o site usa o início?) |
| 4PUMP | `Timeline.tsx:23`: **2023 — 2024** | **2023** |
| Estágio de 2021 | Chave `searh`, título "Secretaria de Educação" | "Secretaria Municipal de Educação, Jequié/BA". A chave `searh` sugere SEARH/RN, que é outro órgão. |
| Nome do hackathon | "Hackathon **HackaPower** — 1º Lugar" (`pt:182`, `pt:462`) | "Hackathon **Juventudes** (BA)". A URL da notícia oficial no próprio site é `.../equipe-do-ifba-jequie-e-campea-do-hackathon-juventudes`. |
| Stack do Crowdless | Python, **Flask, jQuery, Bootstrap** (`pt:481-486`) | Python (**Django**), **React, MySQL** |
| Duração do Crowdless | "maratona de 27 horas" | — |
| Projetos de IA | **Ausentes** | "IA para Planejamento de Dieta e Treino" (PyTorch, Scikit-learn, 2023) e "IA para Análise Comportamental no Cuidado de Idosos" (PyTorch, OpenCV, MongoDB, 2023, "redução estimada de 30%") |
| CSBC 2025 | **Ausente** | "Participante do 45º CSBC – 2025" |
| Anos de programação | "Há mais de 8 anos programando" (`pt:18`), "10 years of passion, 8 years of code" (console) | — |

**Privacidade:** o PDF público tem telefone celular e e-mail pessoal. Isso é escolha do Lucas, mas vale decidir conscientemente (§7). Na versão nova, dá para usar só o e-mail do domínio (`contato@lucasdaniel.dev.br`, que o site já usa) e o LinkedIn.

### 2.3 Onde ficam as entradas de experiência

A experiência é montada em **três camadas**:

1. **Estrutura e ordem:** `frontend/src/components/Timeline.tsx:20-27`, array `timelineData`. Cada linha tem `year` (string literal, **não traduzida**), `experience?` e `education?` (cada um com só uma `key`).
2. **Stack por evento:** `frontend/src/components/Timeline.tsx:41-46`, objeto `stacksMap` dentro de `DeepDiveContent`.
3. **Textos:** `timeline.events.<key>` em **dois arquivos**, que precisam ser mantidos em espelho:
   - `frontend/src/locales/pt/translation.json:79-222`
   - `frontend/src/locales/en/translation.json:79-222`
   - SETHAS: linhas **100-120** em ambos. 4PUMP: **121-141**. UFRN: **80-99**.
   - Campos obrigatórios por evento: `title`, `role`, `description`, `highlights[]`, `deepDive.context`, `deepDive.responsibilities[]`, `deepDive.impact[]`. Opcional: `deepDive.linkLabel` (só renderizado para `hackathon`, `Timeline.tsx:100`).

Outros lugares que repetem o cargo: `home.subtitle` (`:11`), `home.badges` (`:12-17`), `home.bio` (`:18`), `contact.subtitle`/`footer` (`:248-249`), `skills.hard.*` (`:262-290`), o PDF em `public/` e o console em `Layout.tsx:125`.

Para conferir paridade de chaves entre PT e EN, rodei um diff de chaves: **hoje as duas árvores são idênticas.** Esse cuidado precisa ser mantido.

### 2.4 Passo a passo: adicionar A Mentoria ENEM e encerrar a SETHAS

> Use só fatos confirmados. Os campos marcados `TODO(Lucas)` dependem de informação da §7. **Não publique com TODO**: troque o texto ou remova o item da lista. Lembre que todo array precisa ter pelo menos um item em **ambos** os idiomas (risco de crash descrito na §1.7).

**Passo 1. Estrutura (`Timeline.tsx:20-27`).** Hoje a linha `2026` só tem a UFRN, e a coluna de experiência fica vazia. Proposta:

```ts
const timelineData: TimelineRow[] = [
    { year: '2026 — Atual', experience: { key: 'amentoria' }, education: { key: 'ufrn' } }, // UFRN: confirmar 2025 vs 2026 (§7)
    { year: '2025 — 2026', experience: { key: 'sethas' } },
    { year: '2023 — 2024', experience: { key: '4pump' } },
    // … demais linhas sem alteração
];
```

Melhor ainda, e recomendado para o médio prazo: trocar `year: string` por `start`/`end` (ex.: `{ start: '2026-10', end: null }`) e formatar com `Intl.DateTimeFormat(i18n.language, { month: 'short', year: 'numeric' })`. Assim "Atual"/"Present" e "out/2026"/"Oct 2026" saem traduzidos. Hoje `'2025 — Atual'` aparece em português mesmo com o site em inglês.

**Passo 2. Stack (`Timeline.tsx:41-46`):**

```ts
'amentoria': ['GraphQL Federation', 'Microsserviços' /* TODO(Lucas): linguagens, frameworks, banco, infra */],
```

**Passo 3. Textos PT (`pt/translation.json`, dentro de `timeline.events`, antes de `"sethas"` na linha 100):**

```json
"amentoria": {
    "title": "A Mentoria ENEM",
    "role": "Desenvolvedor Full Stack Júnior",
    "description": "Desenvolvimento full stack no projeto Andromeda, com foco em arquitetura de microsserviços e GraphQL federado.",
    "highlights": [
        "Arquitetura de microsserviços",
        "GraphQL federado",
        "TODO(Lucas): terceiro destaque concreto"
    ],
    "deepDive": {
        "context": "TODO(Lucas): o que é o Andromeda, em uma frase que possa ser pública",
        "responsibilities": [
            "TODO(Lucas)"
        ],
        "impact": [
            "TODO(Lucas)"
        ]
    }
},
```

**Passo 4. Textos EN (`en/translation.json`, mesma posição):** espelho exato das chaves, com `"role": "Junior Full Stack Developer"` e `"description": "Full stack development on the Andromeda project, focused on microservices architecture and federated GraphQL."`.

**Passo 5. Encerrar a SETHAS (`pt:100-120`, `en:100-120`).** Passar os verbos para o passado:
- `description`: "Trabalhei com backend e dados em sistemas do governo do RN…" / "Worked on backend and data for RN government systems…"
- Revisar `role`: o site diz "Backend Developer / Analista de Dados", e o PDF diz "Desenvolvedor Backend em Python/Django". Escolher um (§7).

**Passo 6. Hero, rodapé e skills:**
- `home.subtitle` (`:11`), `home.badges` (`:12-17`), `contact.footer` (`:249`), `contact.subtitle` (`:248`) nos dois idiomas.
- `skills.hard`: adicionar `graphql` e `microservices` em `pt`/`en` **e** em `SkillsMatrix.tsx:12-20`. O nível de estrelas é decisão do Lucas.
- `home.stacks` + `Home.tsx:22-43`: considerar trocar o card "PostgreSQL & ETL" ou "DevOps" por "GraphQL Federation & Microsserviços".

**Passo 7. Currículo PDF:** substituir `frontend/public/lucas-daniel-curriculo.pdf`. Opcional: publicar uma versão EN e escolher o arquivo conforme `i18n.language`.

**Passo 8. Verificação** (quando houver gerenciador de pacotes):
1. `npm ci && npm run build && npm run lint`
2. Abrir o site em PT e EN e expandir o "Deep Dive" de A Mentoria e de SETHAS.
3. Rodar o script de paridade de chaves (o da §1 desta auditoria) para garantir que PT e EN tenham as mesmas chaves.

---

## 3. Design e UX

### 3.1 Hierarquia e arquitetura de informação

A Home é **uma página muito longa**, nesta ordem: hero → Core Stacks (4 cards) → Skills Matrix (chibi + 2 listas + legenda) → Trajetória (6 linhas × 2 colunas com deep dive) → Projetos em destaque (carrossel) → Além do Código (4 blocos grandes com foto e parágrafos longos) → Contato.

- **Projetos aparecem tarde** (5ª seção). Para um recrutador, a prova de trabalho vem depois de duas seções de autoavaliação (cards de stack e estrelas).
- **Redundância:** "Core Stacks" e "Hard Skills" dizem a mesma coisa duas vezes.
- **"Além do Código" ocupa mais área que os projetos**: quatro parágrafos de ~80 palavras com `text-justify` e fonte `text-lg`.
- **O carrossel de destaques começa no Crowdless** (`Featuredprojects.tsx:25`), um protótipo de hackathon de 2021 em Flask/jQuery, o projeto tecnicamente mais fraco. O SAPO, o mais recente e com melhor narrativa técnica (concorrência, auditoria append-only, OAuth), **nem está no carrossel**: só aparece em `/projects`.
- **A navegação só tem "Projetos".** Não há âncoras para Trajetória/Contato nem rodapé fora da Home (o rodapé fica dentro de `ContactSection`, então `/projects` não tem rodapé nem contato).
- **Modal de boas-vindas** (`WelcomeModal.tsx`): bloqueia a página 1,5 s depois de carregar, com um fluxo "Você é recrutador? → Não → Tem certeza?". É charmoso para amigos, mas é **fricção para o público-alvo**: recrutadores fazem triagem em segundos, e quem entra por um link direto recebe um interstício. A flag `hasSeenModalThisSession` é variável de módulo, então reaparece a cada recarga (não usa `sessionStorage`).
- **Títulos semânticos:** o `h1` é "Olá, eu sou Lucas." e a "subtitle" é `h2`. As seções principais usam `h3` (`Home.tsx:71, 94`), mas "Além do Código" usa `h2` em `text-4xl` (`BeyondTheCode.tsx:35`) e Contato usa `h2` em `text-3xl`. O nível visual e o semântico não batem. O `WelcomeModal` adiciona outro `h1`.

### 3.2 Tipografia

- **Não há fonte definida**, só a pilha padrão `font-sans` do Tailwind (fonte do sistema). Resultado: aparência diferente em Windows, macOS, Android e Linux, e nenhuma identidade tipográfica.
- **Não há escala tipográfica declarada.** Tamanhos arbitrários (`text-[15px]`, `text-[11px]`, `text-[10px]`) aparecem em vários componentes. Nos cards mobile do carrossel, o texto fica em **10-12 px** (`Featuredprojects.tsx:250-259`).
- **`text-justify`** em parágrafos longos (`Home.tsx:357` bio, `BeyondTheCode.tsx:38, 66`) gera "rios" de espaço, piores em colunas estreitas no mobile. Use `text-left`.
- Gradientes de texto (`bg-clip-text text-transparent`) no `h1` e no logo, cada um com um gradiente diferente: logo `blue-500 → teal-400` (`Navbar.tsx:22`), `h1` `manjaro-green → teal-400`. A marca fica inconsistente.

### 3.3 Cor e identidade

- O token `manjaro-green` (`#35bf5c`) é uma referência pessoal ao Manjaro Linux. Isso é ótimo como easter egg, mas como cor de ação no modo claro reprova em contraste (§3.6).
- Paleta inconsistente: azul (`blue-600`) para experiência, verde para educação, gradientes rosa, âmbar e índigo por projeto, ícones azuis nos FeatureCards. Ícones não batem com o conteúdo: PostgreSQL usa o ícone `Layout` e Python usa `Database` (`Home.tsx:26, 41`).
- Há três "pretos" diferentes no dark mode: `body` `gray-900` (`index.css:7`), wrapper `#0a0a0b` (`Layout.tsx:162`), navbar `gray-900/70`.

### 3.4 Responsividade (análise estática)

- **WelcomeModal no mobile:** imagem fixa de `300×300` + conteúdo com `min-h-[200px]` + `p-8` + `pt-[10vh]` num contêiner `fixed` **sem `overflow-y-auto`**. Em telas de 360×640, a soma passa de ~610 px, os botões provavelmente ficam fora da tela e não há como rolar. **Precisa de teste em dispositivo.**
- Os chibis da Timeline estão `hidden md:block`, o que está correto. Já o chibi da SkillsMatrix aparece no mobile com `max-h-[480px]` e empurra as skills para baixo.
- O carrossel mobile é uma grade 3×1 de cards quadrados com títulos truncados em `line-clamp-2` e 12 px.
- O `ProjectModal` no mobile empilha o painel colorido (`min-h-[280px]`) acima do conteúdo dentro de `max-h-[90vh]`. Sobra pouca altura útil para o texto.
- `Layout.tsx:94` lê `window.innerWidth`, mas as esferas usam `position: absolute` dentro de um `fixed` e recalculam a cada resize. Funciona, mas é caro (§4).

### 3.5 Dark mode

- Respeita `prefers-color-scheme` e persiste em `localStorage` (`ThemeContext.tsx:13-24`). Bom.
- **Flash de tema (FOUC):** a classe `dark` só é aplicada num `useEffect`, depois do primeiro render. Quem usa dark mode vê um flash branco. Correção: um script inline no `<head>` do `index.html` que lê `localStorage` e aplica a classe antes de pintar.
- `Layout.tsx:162`: `${isDark ? 'dark:bg-[#0a0a0b]' : ''}` é redundante (a variante `dark:` já depende da classe).
- Falta `<meta name="color-scheme" content="light dark">` e `theme-color` para as duas variantes.
- No modo claro, as 50 esferas ficam sólidas em azul-marinho com sombra (`Layout.tsx:64-70`), o que é visualmente ruidoso sobre o fundo branco.

### 3.6 Acessibilidade (WCAG 2.2 nível AA): itens concretos

Contrastes calculados com a fórmula da WCAG (mínimo AA: 4,5:1 para texto normal, 3:1 para texto grande e componentes):

| Combinação | Onde | Contraste | Resultado |
|---|---|---|---|
| Branco sobre `#35bf5c` | CTA "Ver Projetos" (`Home.tsx:364`), botões do WelcomeModal | **2,40:1** | ❌ 1.4.3 |
| `#35bf5c` sobre branco | links "Ver Projeto", "Ver todos", contatos, labels em modo claro | **2,40:1** | ❌ 1.4.3 |
| `#35bf5c` sobre `#0a0a0b` | mesmos elementos em dark | 8,25:1 | ✅ |
| `slate-400` sobre branco | labels "CONTEXTO", "RESPONSABILIDADES" (`Timeline.tsx:54`) | **2,56:1** | ❌ 1.4.3 |
| `teal-400` sobre branco | final do gradiente do `h1` | **1,86:1** | ❌ 1.4.3 (mesmo como texto grande) |
| `amber-600` sobre `amber-100` | selo "1º Lugar" | **2,86:1** | ❌ 1.4.3 |
| `gray-500` sobre `#0a0a0b` | labels em dark | 4,09:1 | ❌ para texto pequeno |
| `slate-500` sobre `#0a0a0b` | rodapé `text-xs` em dark | 4,16:1 | ❌ para texto pequeno |
| `slate-500` sobre branco | rodapé em modo claro | 4,76:1 | ✅ |

Checklist por critério:

| Critério | Problema | Local | Correção |
|---|---|---|---|
| **1.1.1** Conteúdo não textual | Alt genérico e em inglês ("Gym", "Setup", "Lucas Senior", "Chibi coding character", "Lucas Profile"). Chibis decorativos estão anunciados. | `BeyondTheCode.tsx:23-26`, `Timeline.tsx:226, 253`, `SkillsMatrix.tsx:86`, `ProfilePicture.tsx:9` | `alt=""` nos decorativos. Alt descritivo e traduzido (`t()`) na foto de perfil e no certificado. |
| **1.3.1** Informação e relações | Estrelas de proficiência sem equivalente textual. Cabeçalho de "tabela" da timeline feito com `div`s. Hierarquia de headings inconsistente. | `SkillsMatrix.tsx:29-41`, `Timeline.tsx:230-234` | `aria-label="Nível 4 de 5"` com `role="img"`, ou trocar estrelas por texto. Corrigir a ordem h1 → h2 → h3. |
| **1.4.3** Contraste mínimo | Tabela acima | — | Verde de ação `#1A7F3C` (5,07:1 com branco). Labels `slate-600`. Remover o gradiente `teal-400` no modo claro. |
| **1.4.11** Contraste não textual | Estrelas vazias `gray-300`, bordas `slate-200` dos cards | `SkillsMatrix.tsx:37` | Contornos ≥ 3:1 |
| **2.1.1** Teclado | Cards do carrossel (desktop e mobile) são `motion.div` com `onClick`, sem foco nem tecla. O gatilho invisível do terminal é uma `div` com `onClick`. | `Featuredprojects.tsx:143-169`, `Layout.tsx:199-203` | Usar `<button>`. O gatilho invisível pode virar um botão visível "Terminal" no rodapé. |
| **2.2.1** Tempo ajustável | WelcomeModal fecha sozinho em 7 s (`WelcomeModal.tsx:41-45`) | — | Remover o auto-close, ou remover o modal |
| **2.2.2 / 2.3.3** Movimento | 50 esferas que seguem o mouse, um holofote de 800 px, animações de entrada em todas as seções. Sem `prefers-reduced-motion`. | `Layout.tsx`, todos os `motion.*` | `<MotionConfig reducedMotion="user">` no root. Esconder as esferas com `@media (prefers-reduced-motion: reduce)`. |
| **2.4.1** Ignorar blocos | Sem skip link | `Layout.tsx` | Link "Pular para o conteúdo" → `<main id="conteudo">` |
| **2.4.2** Título da página | Sempre "Lucas Dev", em toda rota e idioma | `index.html:10` | `document.title` por rota (ou `<title>` do React 19) |
| **2.4.3 / 2.4.11** Ordem de foco / Foco não encoberto (novo na 2.2) | Modais sem focus trap e sem devolver o foco. A navbar `sticky` pode cobrir o elemento focado ao tabular. | `ProjectModal.tsx`, `WelcomeModal.tsx`, `TerminalModal.tsx` | `<dialog>` nativo ou `focus-trap`. `scroll-padding-top: 4rem` no `html`. |
| **2.4.7** Foco visível | Sem estilo `focus-visible` próprio. Depende do contorno padrão, que some sobre os fundos com blur. | global | `focus-visible:ring-2 ring-offset-2` em todos os interativos |
| **2.5.8** Tamanho do alvo (novo na 2.2) | A maioria passa (≥ 24 px). Verificar o link do hackathon `text-xs` (`Timeline.tsx:106`). | — | Padding mínimo |
| **3.1.1** Idioma da página | `<html lang="en">` com conteúdo padrão em PT, e não muda ao trocar de idioma | `index.html:2`, `Navbar.tsx:13` | `lang="pt-BR"` e `document.documentElement.lang = lng` no `languageChanged` |
| **3.2.6** Ajuda consistente (novo na 2.2) | Contato só no fim da Home | — | Rodapé global com contato em todas as rotas |
| **4.1.2** Nome, função, valor | Modais sem `role="dialog"`, `aria-modal`, `aria-labelledby`. Botão do menu mobile sem `aria-expanded`/`aria-controls`. "Technical Deep Dive" sem `aria-expanded`. Botão de idioma com `aria-label="Idioma"` que não diz para qual idioma vai. Botão de tema não comunica o estado. | `ProjectModal.tsx:111`, `Navbar.tsx:33, 39, 47`, `Timeline.tsx:185` | Adicionar os atributos ARIA. `aria-pressed` no tema. Rótulo "Mudar para English". |

### 3.7 Internacionalização

- **Idioma fixo em `lng: 'pt'`** (`i18n.ts:17`): não detecta o idioma do navegador e **não persiste** a escolha (ao recarregar, volta para PT).
- **Não há URL por idioma** (`/en/...`), então não dá para enviar o link "em inglês" a um recrutador estrangeiro, e o Google indexa só um idioma.
- **Strings hardcoded fora do i18n:**
  - `WelcomeModal.tsx` inteiro (PT)
  - "1º Lugar" (`Featuredprojects.tsx:91, 229, 253`)
  - "Certificado" (`:197`)
  - alt "Certificado Crowdless Hackathon"
  - "Ver Código-fonte" (`ProjectModal.tsx`)
  - "Stack" (`Timeline.tsx:74`)
  - todos os textos de `ProjectDetails.tsx`
  - períodos da timeline ("2025 — Atual")
  - pergunta do desafio do terminal (PT, dentro de um terminal em EN)
- **Rótulos em inglês dentro do PT:** "Technical Deep Dive", "Engineering Highlights" (`pt:76-77`), "Engineering Decision", "GraphQL Power", "Tech Lead".
- **Os dois idiomas vão no bundle inicial** (JSON importado estaticamente). São ~30 KB por idioma (sem compressão), aceitável, mas dá para carregar sob demanda.
- **Só há currículo em PT.**

---

## 4. Performance e SEO

### 4.1 Medições do site publicado (02/12/2026)

| Recurso | Tamanho | Observação |
|---|---|---|
| `index.html` | 563 B | Só `<div id="root">`: zero conteúdo para crawlers sem JS |
| JS (`index-CDF08Y5r.js`) | **524 KB** (163 KB gzip) | **Um único chunk**: React, Router, framer-motion, i18next, os 2 idiomas, lucide e canvas-confetti |
| CSS | 66 KB | Tailwind 3 purgado |
| `chibi_senior.png` | **2,96 MB** (1536×1024) | Exibido a ≤ 288 px; usado na Timeline e no ProjectModal |
| `chibi_2.png` | **2,34 MB** | Só no 2º passo do WelcomeModal |
| `hackathon.png` | **1,94 MB** | Certificado no destaque padrão (carrega na Home) |
| `setup.png` | **1,73 MB** | Foto do setup ("Além do Código") |
| `chibi_1.png` | **1,62 MB** | WelcomeModal, carrega em 1,5 s |
| `Perfil.jpg` | 531 KB | Foto do hero (≤ 256 px). Provável **LCP**. |
| `chibi_young.png`, `chibi_stacks.png`, `gym`, `Carbonara`, `Livros`, `chibi_follow-me` | ~1,5 MB juntos | — |
| `favicon.png` | **1,50 MB** (1024×1024) | Baixado por todo visitante |
| **Total de imagens** | **≈ 14,1 MB** | Mais 2,3 MB de `chibi_3.png` não usado (fora do bundle, mas no repo) |

### 4.2 Problemas de performance (runtime)

1. **Re-render global a cada `mousemove`:** `Layout.tsx:97-98` faz `setMousePosition` no estado do `Layout`. Isso re-renderiza o `Layout`, a `Navbar` e as **50** `AnimatedSphere`, cada uma recalculando física e chamando `springX.set`. Correção: usar `useMotionValue` em vez de `useState` (atualiza fora do React), ou Canvas/CSS. Desligar em `pointer: coarse` (mobile) e em reduced-motion.
2. **`backdrop-blur-[2px]` no `<main>` inteiro** (`Layout.tsx:193`), além de `backdrop-blur-md`/`xl` em dezenas de cards e de um `mix-blend-mode` num círculo de 800 px. Blur sobre área grande é caro para a GPU durante o scroll, especialmente em Android de entrada.
3. **Imagens sem `width`/`height`, `loading="lazy"`, `decoding="async"` ou `srcset`**, o que gera CLS e downloads desnecessários.
4. **WelcomeModal** baixa 1,6 MB a 2,3 MB de PNG logo no início da visita.
5. **Sem code-splitting:** `Projects`, `Labs`, `ProjectDetails`, `TerminalModal` e `canvas-confetti` entram todos no chunk inicial. Usar `React.lazy` nas rotas e no terminal, e `LazyMotion` + `m` do framer-motion (economiza ~25-30 KB gzip).

Metas razoáveis depois das correções (estimativas, validar com Lighthouse):
- JS inicial < 120 KB gzip
- imagens acima da dobra < 150 KB
- LCP < 2,5 s em 4G

### 4.3 Imagens: plano

- Converter para **AVIF/WebP** no tamanho exibido ×2 (retina):
  - perfil 512×512 (~30-50 KB)
  - chibis ≤ 600 px de largura (~40-80 KB cada)
  - certificado 1000 px (~100 KB)
- `vite-imagetools` ou `vite-plugin-image-optimizer` automatizam isso no build.
- Favicon: `favicon.ico` 32 px + `icon.svg` (se houver versão vetorial) + `apple-touch-icon.png` 180 px + ícones 192/512 num `site.webmanifest`. Remover a referência quebrada a `/logo192.png`.
- `<link rel="preload" as="image" fetchpriority="high">` na foto de perfil (LCP).

### 4.4 SEO e compartilhamento

| Item | Status | Ação |
|---|---|---|
| `<html lang>` | `en` (errado) | `pt-BR` + atualização dinâmica |
| `<title>` | "Lucas Dev", igual em todas as rotas | "Lucas Daniel — Desenvolvedor Full Stack \| Natal/RN" + título por rota |
| `meta description` | ❌ | ~150 caracteres com cargo, stack e cidade |
| Open Graph (`og:title`, `og:description`, `og:image` 1200×630, `og:url`, `og:locale`, `og:locale:alternate`) | ❌ | Criar imagem OG estática |
| Twitter Card | ❌ | `summary_large_image` |
| `canonical` | ❌ | `https://lucasdaniel.dev.br/` |
| `hreflang` | ❌ | Depois de ter URLs por idioma |
| `robots.txt` | ❌ (404) | Criar em `frontend/public/` com `Sitemap:` |
| `sitemap.xml` | ❌ (404) | `/`, `/projects` (e `/en/…` no futuro) |
| JSON-LD `Person` | ❌ | Ver modelo abaixo |
| Conteúdo no HTML inicial | ❌ (CSR puro) | Pré-renderizar (ver abaixo) |
| Página 404 | Padrão da Vercel | Rota `*` no React + `404.html` |
| Headers de segurança | Só HSTS | Em `vercel.json`: `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`. O `access-control-allow-origin: *` padrão é inofensivo para conteúdo estático. |
| Cache de assets | `max-age=0, must-revalidate` no HTML (correto) | Confirmar `immutable` em `/assets/*` (a Vercel costuma aplicar). Explicitar no `vercel.json`. |

**Pré-renderização:** como o conteúdo é estático, gerar HTML no build resolve SEO e previews de uma vez. Opções: `vite-react-ssg`, `vite-plugin-prerender`, ou migrar para Astro (ver §6). LinkedIn, WhatsApp, Slack e Discord **não executam JS**: hoje o card do link fica vazio.

**Modelo de JSON-LD `Person`.** Só com fatos confirmados. Os `TODO` dependem da §7, e o bloco vai no `<head>` do `index.html`:

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Person",
  "name": "Lucas Daniel Costa Souza",
  "url": "https://lucasdaniel.dev.br/",
  "image": "https://lucasdaniel.dev.br/og/perfil.jpg",
  "jobTitle": "Desenvolvedor Full Stack Júnior",
  "worksFor": { "@type": "Organization", "name": "A Mentoria ENEM" },
  "address": { "@type": "PostalAddress", "addressLocality": "Natal", "addressRegion": "RN", "addressCountry": "BR" },
  "affiliation": { "@type": "CollegeOrUniversity", "name": "Universidade Federal do Rio Grande do Norte" },
  "alumniOf": [
    { "@type": "EducationalOrganization", "name": "Instituto Federal da Bahia" }
  ],
  "knowsAbout": ["Desenvolvimento Full Stack", "Microsserviços", "GraphQL Federation", "Python", "Django", "TypeScript", "React", "PostgreSQL"],
  "sameAs": [
    "https://www.linkedin.com/in/lucas-daniel-costa-souza",
    "https://github.com/PatoCareca1"
  ]
}
</script>
```

Antes de publicar: confirmar o nome completo (o PDF usa "Lucas Daniel Costa Souza"; o site usa "Lucas Daniel" e "Lucas"), confirmar se pode citar o empregador publicamente, adicionar Lattes/ORCID ao `sameAs` se existirem, e avaliar se a UERN entra em `alumniOf`, já que houve transferência sem conclusão.

---

## 5. Visão do recrutador

### 5.1 Como o site é lido hoje: primeiros 10 segundos

1. Tela de carregamento branca (ou flash de tema) e, em seguida, o hero.
2. Aos 1,5 s, um **modal cobre a página** perguntando "Você é um recrutador?".
3. Depois de fechar: "Olá, eu sou Lucas." / "**Desenvolvedor Backend** especializado em Python e Django".
4. A trajetória diz "SETHAS — 2025 — Atual".

**Conclusão de quem triou:** "dev backend Django em órgão público". Não aparece nada de full stack, microsserviços, GraphQL federado ou IA, nem o emprego atual. **O site contradiz o LinkedIn atualizado** (supondo que o LinkedIn esteja atualizado, §7), e essa divergência é um sinal negativo por si só.

### 5.2 Pontos fortes que já existem

- **Formato de case "Desafio → Solução → Impacto"** no ProjectModal, que é o formato certo.
- **PLP/SETHAS:** Celery + RabbitMQ, JWT, PDFs com QR Code de validação, GitLab CI. São sinais reais de backend em produção.
- **SAPO:** concorrência com transações e constraints, auditoria append-only na mesma transação, OAuth restrito a domínio, validação server-side. É **o melhor case do site para um júnior**, e está escondido em `/projects`, que hoje dá 404 em acesso direto.
- **FitTrack:** REST + **GraphQL** (Graphene). É uma ponte natural para a narrativa de "GraphQL federado" atual.
- **CineReserve:** está **em produção** (`cinereserve.lucasdaniel.dev.br`) e tem repositório. Demo ao vivo vale muito.
- **Hackathon 1º lugar** como Tech Lead, com link para a notícia oficial.
- Bilíngue e com dark mode.

### 5.3 O que falta ou atrapalha: recrutadores de mercado (2026)

| Lacuna | Por que importa | Sugestão |
|---|---|---|
| Emprego atual ausente | O primeiro filtro é "onde está agora, fazendo o quê" | Hero: "Desenvolvedor Full Stack Júnior na A Mentoria ENEM · microsserviços e GraphQL federado" (se puder citar a empresa, §7) |
| Microsserviços / GraphQL Federation sem nenhuma evidência | São as palavras-chave do cargo atual e da busca por vagas em 2026 | Escrever **um case técnico genérico, sem segredos da empresa**: um projeto pessoal pequeno com 2-3 subgraphs + gateway (Apollo Federation ou similar), com repo, diagrama e README. É a prova pública mais eficiente possível. |
| IA ausente do site | O PDF lista dois projetos com PyTorch/OpenCV. "IA" está no posicionamento desejado e não aparece em lugar nenhum. | Trazer os dois projetos de IA para `/projects` **com repositório ou demo**. Sem repo, a métrica "redução estimada de 30%" fica fraca e convém explicar a metodologia ou remover (§7). |
| Autoavaliação por estrelas | "Liderança 5/5", "Resolução de problemas 5/5" e "Domínio avançado em Django" geram ceticismo, ainda mais com o título "Júnior" ao lado | Trocar estrelas por **evidências**: "Django: 2 sistemas estaduais em produção (PLP, PRP)". Remover soft skills autoavaliadas. |
| Tom de senioridade inconsistente | "Backend sênior" (texto morto do BentoGrid), "8+ anos", "Domínio avançado" × cargo Júnior | Assumir "Júnior com bagagem": "programo desde 2016 (técnico IFBA); profissionalmente desde 2021". É honesto e forte. |
| Modal de triagem | Fricção, e não traz informação nova | Remover. Manter o chibi como mascote no hero, se quiser. |
| Sem métricas verificáveis | "Milhares de registros", "escala estadual" | Números concretos que possam ser públicos (§7) |
| Sem GitHub vivo | Recrutadores técnicos clicam no GitHub | Fixar os 4-6 melhores repos no perfil, com READMEs bons. Opcional: card com os repos fixados (estático, sem chamar API em runtime). |
| Link para `/projects` quebrado | Recrutador compartilha o link com o time e o link dá 404 | §0, quick win 1 |
| CV desatualizado e só em PT | É o arquivo que vai para o ATS | Atualizar, publicar versão EN e nomear como `lucas-daniel-cv-pt.pdf`/`-en.pdf` |

### 5.4 Grupos de pesquisa do IMD/UFRN

Um professor ou grupo de pesquisa olha outras coisas: **interesse de pesquisa, maturidade acadêmica, capacidade de escrever, disponibilidade e fit temático.** Hoje o site não oferece nada disso.

| Falta | Sugestão |
|---|---|
| Seção "Pesquisa / Interesses acadêmicos" | 3-5 linhas: áreas de interesse (ex.: sistemas distribuídos, arquitetura de microsserviços, IA aplicada) e por quê. **Só o Lucas pode definir isso** (§7). |
| Currículo Lattes / ORCID | Para a academia brasileira, o Lattes é o documento de referência |
| Participação em eventos | O CSBC 2025 está no PDF e não no site |
| Iniciação científica, monitoria, TCC | Se existirem, são os itens mais relevantes para esse público (§7) |
| Escrita técnica | 1-2 textos longos (ex.: "Auditoria append-only no SAPO: decisões e trade-offs", "Lições de GraphQL Federation") demonstram comunicação, que é o que um orientador procura |
| Projeto SAPO como "projeto institucional UFRN" | Ótimo gancho, mas o disclaimer atual não explica o contexto (disciplina? demanda de um departamento? quem usa?) (§7) |
| Período e disponibilidade | Hoje o "nível estimado: 8º período" e a dupla UERN/UFRN confundem. Uma linha clara ajuda: "Bacharelado em CC na UFRN, previsão de conclusão X". |

**Nota geral, como vende hoje:**
- Recrutador de mercado: **4/10** (conteúdo bom escondido, cargo errado, fricção, 404).
- Grupo de pesquisa: **2/10** (nenhum sinal acadêmico).
- Potencial depois do plano da §6: 8/10 e 7/10.

---

## 6. Plano de redesign priorizado

### 6.1 Quick wins (1-2 dias no total)

| # | Tarefa | Esforço | Impacto |
|---|---|---|---|
| Q1 | `frontend/vercel.json` com rewrites SPA + headers de segurança + cache `immutable` em `/assets` | 15 min | Alto |
| Q2 | Atualizar experiência (§2.4), hero, badges, rodapé, console e PDF do CV | 1-2 h (mais o tempo do Lucas no CV) | **Muito alto** |
| Q3 | `index.html`: `lang="pt-BR"`, title, description, OG/Twitter, canonical, theme-color, JSON-LD, script anti-FOUC de tema. `robots.txt` e `sitemap.xml`. Imagem OG 1200×630. | 1 h | Alto |
| Q4 | Otimizar imagens (AVIF/WebP, dimensões) + favicon real + `loading="lazy"`/`width`/`height` | 1-2 h | Alto |
| Q5 | Remover o WelcomeModal (ou trocar por um balão não modal no hero) | 15 min | Alto |
| Q6 | Verde de ação `#1A7F3C` no modo claro (manter `#35bf5c`/`#4ADE80` no dark), labels `slate-600`, sem gradiente `teal-400` no claro | 30 min | Médio-alto |
| Q7 | `MotionConfig reducedMotion="user"` + esferas desligadas em `pointer: coarse`/reduced-motion | 30 min | Médio |
| Q8 | Remover código morto: `Labs`, `ProjectDetails`, `SystemInfo`, `BentoGrid`, `OffDutyGallery`, `Tooltip`, `App.css`, assets não usados. `git rm --cached dev.log backend/db.sqlite3`, `*.log` no `.gitignore`. | 30 min | Médio (limpeza que recrutadores técnicos notam) |
| Q9 | SAPO como destaque padrão do carrossel. Botão "Acessar site" só quando houver `site_url`. | 15 min | Médio |

### 6.2 Médio prazo (1-2 semanas)

| # | Tarefa | Esforço |
|---|---|---|
| M1 | **Centralizar o conteúdo** em `src/data/experience.ts` e `projects.ts` (datas `start`/`end`, stack, URLs, flags como `featured`), deixando no JSON só o texto traduzível. Acaba com os três mapas de gradiente duplicados e com o `stacksMap` dentro do componente. | 1 dia |
| M2 | **A11y completa:** `<dialog>` nativo nos 3 modais (com focus trap e retorno de foco), botões reais no carrossel, skip link, `aria-expanded`, `focus-visible`, títulos por rota, hierarquia h1-h3, alt traduzidos, estrelas → texto. Validar com axe + teclado + NVDA/Orca. | 1-2 dias |
| M3 | **i18n:** detecção (`i18next-browser-languagedetector`) + persistência + `html lang` dinâmico + rotas `/en/*` + `hreflang` + todas as strings hardcoded no JSON + datas com `Intl` + CV EN. | 1-2 dias |
| M4 | **Performance:** `useMotionValue` nas partículas (ou canvas), `LazyMotion`, `React.lazy` em rotas e terminal, remover os blurs de área grande, meta de JS inicial < 120 KB gzip. | 1 dia |
| M5 | **Reestruturar a Home:** Hero (cargo atual + CTA) → Projetos em destaque (3) → Experiência (timeline compacta, deep dive sob demanda) → Stack (uma seção só, com evidências) → Pesquisa/Escrita → Sobre/Além do código (curto, 4 fotos com legenda de 1 linha) → Contato + rodapé global. | 2-3 dias |
| M6 | **Atualização de dependências:** react-router ≥ 7.18.5, vite ≥ 7.3.7 (ou 8.x), i18next 26.3.4+/27, typescript-eslint, `npm audit` limpo. CI no GitHub Actions (build + lint + audit + checagem de paridade i18n). | 0,5-1 dia |
| M7 | **Pré-renderização** (`vite-react-ssg` ou similar) para HTML estático por rota e por idioma | 1 dia |
| M8 | **Decidir o destino do `backend/`:** remover e arquivar numa tag `legacy-django`, ou reaproveitar | 1 h |

### 6.3 Grande (2-4 semanas, opcional)

| # | Tarefa | Esforço |
|---|---|---|
| G1 | **Migrar para Astro** (ilhas React só no terminal e no toggle de tema): HTML estático por padrão, i18n por rota nativo, imagens otimizadas pelo `astro:assets`, praticamente zero JS na maior parte das páginas. Reaproveita os componentes React e os JSONs. A alternativa é Next.js com export estático, mas Astro é mais adequado para conteúdo. | 1-2 semanas |
| G2 | **Estudos de caso em MDX** (`/projetos/sapo`, `/projetos/plp`, `/projetos/graphql-federation-lab`) com diagrama de arquitetura, decisões e trade-offs, no lugar do modal | 1 semana (mais escrita) |
| G3 | **Projeto-vitrine de GraphQL Federation/microsserviços** (pessoal, público, sem relação com o Andromeda) com deploy, testes e um README em formato de case | 1-2 semanas |
| G4 | **Blog/notas técnicas** com RSS | 2-3 dias de setup |
| G5 | **Página acadêmica** (`/pesquisa`) com interesses, Lattes, eventos e, futuramente, publicações | 1 dia (mais conteúdo) |

### 6.4 Opções de direção visual

As três opções preservam a personalidade (o terminal escondido pode ficar em qualquer uma) e resolvem os problemas de contraste. Os contrastes listados foram calculados.

#### Opção A: "Terminal Editorial"

- **Conceito:** um portfólio sóbrio e tipográfico, com alma de terminal. Bastante espaço em branco e texto em coluna única de ~70 caracteres. Os elementos de terminal viram detalhes: prompt `$` antes dos títulos de seção, cursor piscando no hero e o terminal `Ctrl+Shift+K` como easter egg. O verde do Manjaro continua como assinatura, mas em tom acessível. Partículas saem; entra um grid sutil de pontos estático.
- **Paleta:**
  - Claro: fundo `#F5F3EE` (papel), texto `#111315`, acento `#1A7F3C` (4,57:1 sobre o papel; 5,07:1 com branco)
  - Escuro: fundo `#0B0D10`, texto `#E6E8EA`, acento `#4ADE80` (11,17:1)
- **Tipografia:** Geist (ou Inter) para texto, Geist Mono (ou JetBrains Mono) para títulos de seção, tags e datas. Escala 1,25: 14/16/20/25/31/39.
- **Referências:** brittanychiang.com (estrutura de uma página com navegação lateral), leerob.com (minimalismo tipográfico), paco.me (detalhe e restrição).
- **Para quem:** recrutadores de produto e startups. Menor esforço de migração a partir do site atual.

#### Opção B: "Blueprint de Sistemas"

- **Conceito:** o site como **diagrama de arquitetura**. O hero mostra um pequeno grafo: o "gateway" é o Lucas e os "subgraphs" são Backend, Frontend, Dados, IA. A experiência vira uma linha de "deploys" e cada projeto é um nó com as dependências que usa. Comunica visualmente **microsserviços e GraphQL federado** sem precisar dizer. Linhas finas, grid de engenharia, rótulos mono.
- **Paleta (dark-first):** fundo `#0E1A2B` (azul-blueprint), texto `#E6EDF3` (14,79:1), linhas e acento primário `#60A5FA` (6,88:1), sinal secundário `#F59E0B` (8,14:1). O modo claro inverte para papel `#F8FAFC` com linhas `#1D4ED8`.
- **Tipografia:** IBM Plex Sans + IBM Plex Mono (família coesa, com "cara de engenharia"; o Plex Sans Condensed serve para rótulos do diagrama).
- **Referências:** diagramas da documentação da Stripe, as páginas de changelog/"Method" da Linear, ilustrações de arquitetura da Vercel e do Apollo GraphQL.
- **Para quem:** vagas de backend/plataforma, que é **o melhor alinhamento com o cargo atual**. Esforço médio-alto (o diagrama do hero precisa de SVG cuidadoso e acessível, com descrição textual equivalente).

#### Opção C: "Caderno de Laboratório"

- **Conceito:** página pessoal de **estudante-pesquisador-engenheiro**. Fundo claro, títulos serifados, notas de rodapé, seções "Interesses de pesquisa", "Projetos", "Escritos" e "Experiência", com listas datadas no estilo de CV acadêmico. Os chibis podem aparecer como ilustrações na margem. É a direção que mais conversa com **grupos do IMD/UFRN**.
- **Paleta:** fundo `#FAFAF7`, texto `#1C1C1C` (16,3:1), links `#1D4ED8` (6,41:1), destaque `#9A3412` (terracota, 6,99:1). Dark: `#141414` / `#E8E6E1`.
- **Tipografia:** Source Serif 4 nos títulos + Source Sans 3 no corpo + Source Code Pro no código. É uma família de mesma origem, gratuita e com bom suporte a acentuação.
- **Referências:** tema al-folio (padrão de páginas acadêmicas em CS), Distill.pub (escrita técnica com figuras), páginas pessoais de pesquisadores no formato "bio + publicações + projetos".
- **Para quem:** mestrado, IC e grupos de pesquisa. Funciona também para mercado se os cases forem fortes. Esforço médio (combina bem com Astro + MDX, G1/G2).

**Recomendação:** **A como base, com o hero da B.** Use a tipografia e o espaçamento editoriais da A e um diagrama compacto de "federação" no hero, tirado da B. Para o público acadêmico, adicione a página `/pesquisa` no estilo C sem mudar o site inteiro. A direção final é decisão do Lucas (§7).

---

## 7. Precisa de input do Lucas

**Emprego atual (A Mentoria ENEM)**
1. Pode citar publicamente **o nome da empresa** e **o projeto "Andromeda"** no site, no CV e no JSON-LD? Há alguma restrição contratual ou NDA?
2. Mês de início para exibição: "out/2026" (início em 30/10/2026) está ok?
3. Stack concreta do Andromeda que pode ser divulgada (linguagens, frameworks, gateway/router de federação, banco, mensageria, infra/cloud)?
4. Três responsabilidades e, se houver, um impacto que possam ser públicos, para `highlights`, `deepDive.responsibilities` e `deepDive.impact`.
5. Contexto de uma frase sobre o Andromeda que possa ser público.

**SETHAS e histórico**
6. Mês de saída da SETHAS (outubro/2026?) e de entrada (2025, mês?).
7. Cargo oficial na SETHAS: "Backend Developer / Analista de Dados" (site) ou "Desenvolvedor Backend em Python/Django" (PDF)?
8. **UFRN:** início em 2025 (PDF) ou 2026 (site)? Previsão de conclusão?
9. **UERN:** 2022-2025, encerrada por transferência? Deve aparecer como período fechado?
10. **IFBA:** 2016 é início e 2021 conclusão? Qual dos dois exibir?
11. **4PUMP:** só 2023 (PDF) ou 2023-2024 (site)?
12. **Estágio de 2021:** é a Secretaria **Municipal** de Educação de Jequié/BA? A chave `searh` pode ser renomeada?
13. **Hackathon:** o nome correto é "HackaPower" ou "Hackathon Juventudes"? (A URL da notícia oficial diz "juventudes".)
14. **Crowdless:** a stack foi Flask/jQuery/Bootstrap (site) ou Django/React/MySQL (PDF)? 27 horas de maratona está correto?
15. "Há mais de 8 anos programando": contado desde quando? Prefere "programo desde 2016"?

**Projetos**
16. Os dois **projetos de IA** do PDF (dieta/treino e cuidado de idosos, 2023) têm repositório, demo ou relatório? Qual o contexto (acadêmico, 4PUMP, pessoal)? De onde vem a "redução estimada de 30%"?
17. **SAPO:** qual o contexto (disciplina, demanda de departamento, quem usa)? Está em uso? Há URL pública?
18. **PLP/PRP:** existem números públicos (usuários, municípios, refeições/dia, registros processados)?
19. **CineReserve** continua no ar e é mantido? O mesmo vale para o FitTrack.
20. Topa construir um **projeto público de GraphQL Federation** (G3) como vitrine, sem relação com o código da empresa?

**Público e posicionamento**
21. Objetivo principal do site em 2026: atrair recrutadores (mesmo empregado), entrar num grupo de pesquisa/IC no IMD, mestrado, freelas, ou uma combinação? Isso define a ordem das seções e a direção visual.
22. **Interesses de pesquisa** (2-3 áreas), Lattes/ORCID, IC, monitoria, TCC ou outras participações em eventos além do CSBC 2025.
23. Nível de inglês declarado (o site diz 4/5 em leitura e escrita). Há certificado ou nível de conversação?
24. Título no hero: "Desenvolvedor Full Stack Júnior", "Desenvolvedor Full Stack" ou "Engenheiro de Software"? (A sugestão é manter "Júnior" no cargo da timeline e usar "Desenvolvedor Full Stack" no hero.)

**Design e identidade**
25. Direção visual preferida: A, B, C ou o híbrido recomendado?
26. Os **chibis** ficam? (São a marca pessoal, mas pesam muito e podem soar informais para a academia.) Existem versões vetoriais ou em resolução menor?
27. Manter o **verde Manjaro** como assinatura (em tom acessível) ou mudar a cor de marca?
28. Manter a seção **"Além do Código"**? Se sim, aceita reduzir para legendas curtas?
29. Manter **WelcomeModal**, **terminal** (`Ctrl+Shift+K`) e **esferas**? (Recomendação: remover o modal, manter o terminal e trocar as esferas por algo estático.)

**Privacidade e infra**
30. O PDF público expõe telefone e e-mail pessoal. Deve continuar assim, ou a versão nova usa só `contato@lucasdaniel.dev.br` e o LinkedIn?
31. O **LinkedIn** já está atualizado com a A Mentoria ENEM? Site e LinkedIn precisam bater.
32. Pode remover o diretório `backend/` (Django) do repositório, arquivando numa tag?
33. Confirmar a configuração da Vercel (Root Directory = `frontend`? versão do Node?) para versionar em `vercel.json`.
34. Prefere instalar um gerenciador de pacotes local (ex.: `npm` via o pacote da distro, ou `pnpm`) para que as próximas fases possam rodar build, lint e testes? Nesta auditoria nada foi instalado.

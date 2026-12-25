# AGENTS.md — Help Concursos (HC)

Guia operacional e de **Design System** para agentes trabalhando neste repositório (Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4, Framer Motion, Recharts, Drizzle + Neon/JSON local).

---

## 1. Direção Visual & Princípios do Design System

- **Modo de superfície:** `Operate` — aplicativo de estudo focado em execução calma, alta escaneabilidade e zero ruído visual.
- **Identidade:** Minimalismo arquitetural **60-30-10** (Branco puro + Tinta de alto contraste + Verde Floresta Profundo `#164E3F`), com modo escuro *Deep Forest Obsidian* (`html.dark`).
- **Tom de interface (PT-BR):** Direto, calmo e objetivo. Sem pressão artificial, gamificação excessiva ou alertas alarmistas fora de erro real.
- **Refinar preserva; redesenhar só sob pedido:** Em melhorias incrementais, mantenha a identidade, a paleta e os primitivos existentes.

---

## 2. Paleta de Cores & Contrato de Tema Escuro

> **REGRA CRÍTICA:** O tema escuro em [src/app/globals.css](src/app/globals.css) funciona via overrides explícitos sob `html.dark` que miram **classes hex literais** (ex.: `.bg-white`, `.bg-\[\#F6F7F9\]`, `.text-\[\#0F1419\]`).
> **Nunca** invente novos hexes arbitrários sem mapear o equivalente em `html.dark`, e **não** misture tokens `@theme` sem override escuro.

### Superfícies & Bordas

| Papel | Classe Light (usar no JSX) | Equivalente automático no Dark (`globals.css`) |
|---|---|---|
| Canvas da página (`[data-app-shell]`) | `bg-white` | `#0B1110` |
| Cards elevados, modais, inputs | `bg-white` | `#121B18` |
| Superfície neutra / linhas / blocos | `bg-[#F6F7F9]` ou `bg-[#F3F5F7]` | `#182320` |
| Superfície accent (mint suave) | `bg-[#EDF7F3]` ou `bg-[#E2F3EC]` | `#152B24` |
| Borda neutra | `border-[#E6E9F0]`, `border-[#E5E8EE]`, `border-[#ECEEF2]`, `border-[#DCE2EA]` | `#23332E` |
| Borda accent (mint) | `border-[#C5E2D7]`, `border-[#B4D9CC]` | `#265445` |
| Inputs / selects / textareas | `bg-white border-[#DCE1EA] focus:border-[#164E3F]` | `#0E1614` / borda `#253832` / foco `#34B88C` |

### Marca & Tipografia

| Papel | Classe Light (usar no JSX) | Equivalente automático no Dark |
|---|---|---|
| Marca sólida (header, hero, botões primários) | `bg-[#164E3F]` / hover `bg-[#0F3D31]` / borda `#0F3D31` | Mantido (alto contraste em ambos) |
| Destaque vivo sobre `#164E3F` | `text-[#6EE7B7]` / `bg-[#6EE7B7]` / subtítulo `text-[#C8E4DA]` | Mantido |
| Texto primário | `text-[#0F1419]` (ou `#1F2937`, `#2B3445`) | `#F0F5F3` |
| Texto secundário | `text-[#4B5563]` ou `text-[#556070]` | `#A3B5AE` |
| Texto mudo / metadados | `text-[#6B7280]` ou `text-[#8490A0]` | `#7D928A` |
| Texto/link na cor da marca | `text-[#144A3C]` ou `text-[#164E3F]` | `#6EE7B7` |

### Semântica Estrita (usar apenas para o significado abaixo)

| Semântica | Fundo | Texto | Borda |
|---|---|---|---|
| **Erro / Atraso / Abaixo da meta** | `bg-[#FDF2F4]` / `bg-[#FDF3F5]` | `text-[#B83B4E]` / `text-[#9F3D52]` | `border-[#F3CDD4]` / `border-[#F5D5DC]` |
| **Aviso / Offline / Lacuna** | `bg-[#FDF8EE]` | `text-[#7A541D]` | `border-[#F1DFC2]` |
| **Questões / Em Revisão (info)** | `bg-[#EEF4FA]` | `text-[#28507A]` | — |
| **Simulado** | `bg-[#F3F0FA]` | `text-[#4C3B78]` | — |

### Exceções & Gráficos
- **`data-keep-light="true"`:** Obrigatório em elementos brancos sobre fundo `#164E3F` que **não** devem virar `#121B18` no dark mode (ex.: `TactileButton variant="onDark"`, pílula de status no header do modal, bolinha do `TactileSwitch`).
- **Gráficos (Recharts) e SVG (`CycleWheel`):** Sempre usar variáveis CSS `--chart-*` e `--wheel-*` definidas em `:root` e `html.dark` em [src/app/globals.css](src/app/globals.css) — nunca hardcode de cor em props SVG/Recharts.

---

## 3. Tipografia, Layout & Micro-interações

- **Fontes (`src/app/layout.tsx`):**
  - `font-sans` (`Plus Jakarta Sans`) para interface e títulos (`tracking-[-0.025em]` / `[-0.03em]`).
  - `font-mono` (`JetBrains Mono`) + `tabular-nums` **sempre** em códigos de assunto (`PT-01`, `T5-A01`), contadores, horas, porcentagens, datas e cronômetro.
- **Conteúdo digitado pelo usuário** (resumo de erro, correção, anotações): aplicar `whitespace-pre-line break-words` para preservar quebras de linha e evitar overflow horizontal.
- **Estrutura de página:**
  - Canvas centralizado `max-w-[1280px]` (gerenciado por `AppShell`, com `pb-24 md:pb-10` por causa da bottom nav mobile).
  - Toda view principal deve começar com `<PageTransition>` + `<PageHeader title="..." subtitle="..." actions={...} />`.
- **Elevação & Hover (`globals.css`):** Reutilize `.surface-elevated`, `.surface-interactive`, `.card-hover` e `.card-hover-accent` em vez de inventar novas sombras.
- **Motion:** Usar `EASE_CALM`, `TRANSITION_FAST` (`0.16s`) e `TRANSITION_MEDIUM` (`0.26s`). Toda animação já respeita `@media (prefers-reduced-motion: reduce)`.

---

## 4. Catálogo de Primitivos de UI (Reutilize antes de criar)

Antes de criar qualquer componente novo, verifique os primitivos existentes:

- **[src/components/ui/MotionPrimitives.tsx](src/components/ui/MotionPrimitives.tsx):**
  - `ModalShell` — **Obrigatório em todos os modais** (backdrop blur, borda `#164E3F/65`, header `#164E3F`, botão fechar acessível). Aceita `maxWidthClass`, `headerTop`, `onPaste`.
  - `PageTransition` e `PageHeader` — Cabeçalho e entrada padrão de todas as rotas.
  - `TactileButton` — Variantes `primary | secondary | soft | ghost | danger | onDark | onDarkGhost`; tamanhos `xs | sm | md`.
  - `SegmentedControl` — Filtros/abas com indicador animado (`layoutId` deve ser único por instância).
  - `TactileSwitch` — Toggle acessível (`role="switch"`).
  - `AnimatedProgressBar` — Barra de progresso GPU-friendly (`scaleX`).
  - `TopicCombobox` — Seletor com busca por código, título ou disciplina.
- **[src/components/ui/Badges.tsx](src/components/ui/Badges.tsx):** `ReviewStageBadge`, `SessionTypeBadge`, `AccuracyPill`.
- **[src/components/ui/BrandLogo.tsx](src/components/ui/BrandLogo.tsx):** Monograma HC para superfícies `#164E3F`.

---

## 5. Arquitetura & Convenções de Código

- **Persistência Dual (`src/db/repository.ts`):**
  - Sem `DATABASE_URL` o app usa `.data/study-db.json`; com `DATABASE_URL` usa Neon Postgres (Drizzle).
  - **Regra:** Toda alteração de schema ou regra de negócio deve funcionar nos **dois** modos. Extraia lógica pura em helpers compartilhados antes dos branches `if (!hasDatabaseUrl())` / Neon.
- **Estado Global (`src/components/StudyProvider.tsx`):**
  - Use o helper interno `requestJson` para chamadas de API.
  - Atenção ao contrato de exceções: ações chamadas por formulários (`createExam`, `updateExam`, `logSession`, `patchTopic`, `addTopic`, `addErrorNote`, `importCSV`) lançam erro para o modal exibir `formError`; ações inline (`deleteExam`, `removeSession`, `removeTopic`, `patchErrorNote`, `removeErrorNote`) já notificam via toast e não devem gerar *unhandled promise rejections*.
- **Helpers compartilhados (`src/lib/`):**
  - `study-engine.ts` — Funções puras de ciclo, revisão adaptativa (`computeNextReview`), datas timezone-safe (`toDateKey`, `parseDateKey`, `addDays`, `diffDays`) e métricas.
  - `csv.ts` — `MAX_CSV_BYTES`, `parseTopicsFromCSV`, `exportTopicsToCSV`, `escapeCSV`, `getCSVTemplate` (isomórfico: não usar APIs de DOM aqui).
  - `download.ts` — Helpers de browser (`slugify`, `triggerDownload`, `downloadCSVTemplate`).
  - `errors.ts` — `formatServerError`, `parseApiError`, `isNetworkError`, `validateErrorImageData`.
  - `error-export.ts` — Exportação Word, PDF (iframe), Markdown e Anki CSV.
- **Acessibilidade & Atalhos:**
  - `M` alterna menu lateral, `N` abre `LogStudyModal`, `Esc` fecha modais/drawers. Qualquer novo atalho deve ignorar `INPUT`, `TEXTAREA`, `SELECT` e `isContentEditable`.
  - Todo botão somente-ícone precisa de `aria-label` e `title`.
- **`localStorage`:** Tema usa `hc:theme`. Chaves legadas `cadencia:activeExamId` e `cadencia:study-timer-v1` **não devem ser renomeadas** sem rotina de migração para não apagar estado salvo dos usuários.

---

## 6. Workflow dos Agentes

### Skills do Workspace (`.agents/skills/`)
- **`impeccable`:** Usar em tarefas de UI/UX, design system, auditoria visual, polimento, acessibilidade e responsividade.
- **`ponytail`:** Usar em tarefas de implementação, correção e refatoração — menor mudança completa que resolve o problema, sem código especulativo ou dependências extras.

### Fluxo Padrão por Tarefa
1. **Contexto primeiro:** Leia os arquivos diretamente envolvidos e faça grep de todos os chamadores antes de alterar assinaturas, tipos ou contratos de API.
2. **Reuso antes de criação:** Confira `MotionPrimitives.tsx`, `Badges.tsx` e `src/lib/` antes de escrever novos componentes ou utilitários.
3. **Respeite os dois mundos:**
   - **UI:** Teste mentalmente (e no browser, quando aplicável) **Light + Dark** e **Desktop + Mobile (`< 768px`)**.
   - **Dados:** Mantenha paridade entre `local-json` e `neon` em `src/db/repository.ts`.
4. **Verificação obrigatória antes de concluir:**
   - `npm run typecheck` — obrigatório em toda mudança de código.
   - `npm run build` — obrigatório ao alterar rotas, `globals.css`, imports server/client ou estrutura de componentes.
   - `npm run db:push` — lembrar o usuário quando houver alteração em `src/db/schema.ts`.
5. **Entrega concisa:** Relate apenas o que mudou, o que foi validado e eventuais riscos ou pontos não verificados.

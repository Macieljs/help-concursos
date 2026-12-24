# Help Concursos (HC) — Ciclo de Estudos para Concursos

Aplicativo clean (estética **Notion + rosa suave**) reutilizável para **múltiplos concursos**, focado em **ciclo de estudos flexível por disciplina**, **revisões clássicas (`24h → 7d → 15d → 30d`)**, **caderno de erros**, **calendário semanal/mensal** e **dashboards de questões**.

## Funcionalidades

- **Múltiplos Concursos (Seletor na Sidebar):** Crie quantos concursos quiser (*BNB*, *Serpro*, *BB*, *Dataprev*, etc.), cada um com banca, data da prova, edital, ciclo, revisões e caderno de erros isolados — com modelo CSV pronto para baixar e importar.

- **Ciclo de Estudos Flexível (`/ciclo`):** Intercala matérias fixas (Português & RLM FGV) com a Onda ativa (`Onda 1`, `Onda 2`, `Onda 3`) sem grade fixa por dia da semana.
- **Visão Geral & Dashboards (`/`):** Horas líquidas na semana vs meta, média por dia ativo, streak, total de questões, `% de acerto por disciplina` (destacando disciplinas abaixo da meta FGV) e avanço por Onda.
- **Calendário Semanal & Mensal (`/calendario`):** Histórico real de estudos, revisões agendadas e projeção dinâmica da meta semanal.
- **Central de Revisões (`/revisoes`):** Curva clássica `24h → 7d → 15d → 30d → Dominada`, com ações rápidas para revisar, reforçar ou pausar assuntos dominados.
- **Caderno de Erros (`/erros`):** Registro de pegadinhas FGV com regra/correção oculta para memória ativa, exibido diretamente dentro das revisões e do assunto.
- **Edital Verticalizado (`/edital`):** Pré-carregado com os **68 assuntos** do CSV (65 ativos + 3 cortados + 7 lacunas BNB), com filtros, edição lateral, importação e exportação CSV.
- **Registro Rápido (atalho `N`):** Lança horas, questões feitas, acertos (`%` em tempo real), páginas lidas e anotações de qualquer tela.

---

## Rodar localmente (Zero-Config)

Sem configurar nenhuma variável de ambiente, o app roda imediatamente usando persistência local em `.data/study-db.json` já populado com o CSV do edital:

```bash
npm install
npm run dev
```

Acesse `http://localhost:3000`.

---

## Deploy na Vercel + Neon Postgres (1-clique)

1. Suba este repositório no **GitHub**.
2. Importe o projeto na **Vercel**.
3. Na aba **Storage** do projeto na Vercel, adicione a integração **Neon (Serverless Postgres)** — ela criará automaticamente a variável `DATABASE_URL`.
4. Crie as tabelas no Neon (localmente com a `DATABASE_URL` no `.env.local` ou via CLI):
   ```bash
   npm run db:push
   ```
5. Ao abrir o app na Vercel pela primeira vez, os **68 assuntos do CSV** e as configurações iniciais serão semeados automaticamente no Neon Postgres!

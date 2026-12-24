# Help Concursos (HC)

Aplicativo clean (tema claro e escuro em verde floresta) reutilizável para **múltiplos concursos**, focado em **ciclo de estudos flexível por disciplina**, **revisões adaptativas (`24h → 7d → 15d → 30d → 45d+`)**, **cronômetro / Pomodoro integrado**, **caderno de erros com print e link** e **calendário semanal/mensal**.

## Funcionalidades

- **Múltiplos Concursos (Menu lateral):** Crie, edite e alterne entre quantos concursos quiser (*BNB*, *Serpro*, *BB*, *Dataprev*, etc.), cada um com banca, data da prova, edital, ciclo, revisões e caderno de erros isolados.
- **Início focado (`/`):** Tela calma mostrando apenas o **Próximo no ciclo** (com marcador *Onde parei*) e as **Revisões de hoje**, sem pressão visual.
- **Meu desempenho (`/desempenho`):** Indicadores detalhados quando você quiser consultar — horas na semana, acerto dos últimos 30 dias vs. histórico geral, edital concluído por aulas (teoria vs. prática), gráficos e principais causas de erro.
- **Ciclo de Estudos Flexível (`/ciclo`):** Roda interativa por disciplina que alterna matérias fixas e ondas sem grade engessada por dia da semana.
- **Cronômetro / Pomodoro integrado:** Modo livre (hora líquida), `50/10` e `25/5`, persistido no navegador e integrado direto ao registro da sessão.
- **Central de Revisões (`/revisoes`):** Curva adaptativa (`24h → 7d → 15d → 30d → Manutenção 45d/60d`), reforçando automaticamente assuntos abaixo da meta de acerto.
- **Caderno de Erros (`/erros`):** Registro de pegadinhas com link/código da questão, print colado com `Ctrl+V` (comprimido automaticamente) e regra oculta para memória ativa.
- **Calendário (`/calendario`) e Edital (`/edital`):** Visão semanal/mensal, importação/exportação CSV e edição completa de assuntos.

---

## Rodar localmente (Zero-Config)

Sem configurar nenhuma variável de ambiente, o app roda imediatamente usando persistência local em `.data/study-db.json`:

```bash
npm install
npm run dev
```

Acesse `http://localhost:3000`.

---

## Deploy na Vercel + Neon Postgres

1. Suba este repositório (`help-concursos`) no **GitHub**.
2. Importe o projeto na **Vercel** (`vercel.com/new`).
3. Conecte um banco **Neon (Serverless Postgres)** na aba **Storage** da Vercel (ou adicione a variável de ambiente `DATABASE_URL`).
4. Crie as tabelas no Neon (com a `DATABASE_URL` no `.env.local`):
   ```bash
   npm run db:push
   ```
5. Ao abrir o app na Vercel pela primeira vez, os dados iniciais e configurações são semeados automaticamente no Neon Postgres.

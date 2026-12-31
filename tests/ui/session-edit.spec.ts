import { expect, Page, test } from "@playwright/test";

function todayLocalKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

async function waitForAppReady(page: Page) {
  await page.waitForSelector('[data-app-shell="true"]', { state: "visible" });
  await page.waitForSelector("main h1", { state: "visible", timeout: 25_000 });
  await page.waitForTimeout(180);
}

async function assertNoHorizontalOverflow(page: Page, context: string) {
  const metrics = await page.evaluate(() => ({
    innerWidth: window.innerWidth,
    scrollWidth: Math.max(
      document.documentElement.scrollWidth,
      document.body.scrollWidth
    ),
  }));
  expect(
    metrics.scrollWidth,
    `Horizontal overflow on ${context}: ${metrics.scrollWidth} > ${metrics.innerWidth}`
  ).toBeLessThanOrEqual(metrics.innerWidth + 1);
}

test.describe("Study session editing & timer time adjustments", () => {
  test.describe.configure({ mode: "serial" });

  test.afterAll(async ({ request }) => {
    const bootRes = await request.get("/api/bootstrap");
    if (!bootRes.ok()) return;
    const boot = await bootRes.json();
    const stray = (boot.topics as Array<{ id: string; code: string; discipline: string }>).filter(
      (t) => t.code.startsWith("TST-") && t.discipline === "Teste Automatizado"
    );
    for (const t of stray) {
      await request.delete(`/api/topics/${t.id}`);
    }
  });

  test("edits session from Calendar (weekly & monthly) and TopicDrawer, validates API, and recalculates topic totals", async ({
    page,
    request,
  }) => {
    const bootRes = await request.get("/api/bootstrap");
    expect(bootRes.ok()).toBe(true);
    const boot = await bootRes.json();
    const examId: string = boot.activeExamId;
    const today = todayLocalKey();
    const suffix = Date.now().toString().slice(-4);
    const codeA = `TST-E${suffix}`;
    const codeB = `TST-M${suffix}`;

    const createdTopicIds: string[] = [];

    try {
      const topicRes = await request.post("/api/topics", {
        data: {
          examId,
          code: codeA,
          title: `Assunto Temporário Edição ${suffix}`,
          block: "Conhecimentos Específicos",
          discipline: "Teste Automatizado",
          wave: "Fase 1",
          priority: 2,
          estimatedHours: 5,
        },
      });
      expect(topicRes.status()).toBe(201);
      const { topic } = await topicRes.json();
      createdTopicIds.push(topic.id);

      const secondTopicRes = await request.post("/api/topics", {
        data: {
          examId,
          code: codeB,
          title: `Assunto Temporário Destino ${suffix}`,
          block: "Conhecimentos Específicos",
          discipline: "Teste Automatizado",
          wave: "Fase 1",
          priority: 2,
          estimatedHours: 5,
        },
      });
      expect(secondTopicRes.status()).toBe(201);
      const { topic: secondTopic } = await secondTopicRes.json();
      createdTopicIds.push(secondTopic.id);

      const sessionRes = await request.post("/api/sessions", {
        data: {
          topicId: topic.id,
          studyDate: today,
          durationMinutes: 60,
          sessionType: "teoria",
          questionsDone: 10,
          questionsCorrect: 8,
          pagesRead: 12,
          notes: "Primeira hora de estudo",
        },
      });
      expect(sessionRes.status()).toBe(201);
      const { session } = await sessionRes.json();

      // 1. Edit session directly from Calendar desktop weekly view
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto("/calendario", { waitUntil: "domcontentloaded" });
      await waitForAppReady(page);

      const sessionCard = page
        .locator("div.group", { hasText: codeA })
        .first();
      await expect(sessionCard).toBeVisible();
      await expect(sessionCard).toContainText("1h");

      await sessionCard.getByRole("button", { name: "Editar sessão" }).click();

      const editDialog = page.getByRole("dialog", {
        name: "Editar estudo registrado",
      });
      await expect(editDialog).toBeVisible();
      await editDialog.getByRole("button", { name: "+30m" }).click();
      await expect(editDialog).toContainText("1h 30min");
      await expect(editDialog).toContainText("(+30m)");

      await editDialog.getByRole("button", { name: "Salvar alterações" }).click();
      await expect(editDialog).toBeHidden();
      await expect(sessionCard).toContainText("1h 30min");

      // Reload to verify persistence & recalculated topic hours (1.5h)
      await page.reload({ waitUntil: "domcontentloaded" });
      await waitForAppReady(page);
      await expect(
        page.locator("div.group", { hasText: codeA }).first()
      ).toContainText("1h 30min");

      // 2. Monthly calendar day panel also exposes Edit button
      await page.getByRole("button", { name: "Mensal" }).click();
      await page.waitForTimeout(180);
      const monthlyRow = page
        .locator("div.rounded-xl", { hasText: codeA })
        .first();
      await expect(monthlyRow).toBeVisible();
      await expect(
        monthlyRow.getByRole("button", { name: "Editar sessão" })
      ).toBeVisible();

      // Switch back to weekly and open TopicDrawer
      await page.getByRole("button", { name: "Semanal" }).click();
      await page.waitForTimeout(180);
      await page.locator("div.group", { hasText: codeA }).first().click();

      const drawer = page.getByRole("dialog", {
        name: `Assunto Temporário Edição ${suffix}`,
      });
      await expect(drawer).toBeVisible();

      // Edit session from inside TopicDrawer (+15m -> 1h 45min)
      await drawer.getByRole("button", { name: "Editar sessão" }).first().click();
      const drawerEditDialog = page.getByRole("dialog", {
        name: "Editar estudo registrado",
      });
      await expect(drawerEditDialog).toBeVisible();
      await drawerEditDialog.getByRole("button", { name: "+15m" }).click();
      await expect(drawerEditDialog).toContainText("1h 45min");
      await drawerEditDialog
        .getByRole("button", { name: "Salvar alterações" })
        .click();
      await expect(drawerEditDialog).toBeHidden();
      await expect(drawer).toContainText("1h 45min");

      // Opening LogStudyModal in create mode detects same-day session
      await drawer.getByRole("button", { name: "Registrar estudo" }).click();
      const createDialog = page.getByRole("dialog", {
        name: /Registrar estudo/,
      });
      await expect(createDialog).toBeVisible();
      await expect(createDialog).toContainText("Já existe uma sessão de 1h 45min");

      await createDialog
        .getByRole("button", { name: "Editar sessão anterior" })
        .click();
      const switchedEditDialog = page.getByRole("dialog", {
        name: "Editar estudo registrado",
      });
      await expect(switchedEditDialog).toBeVisible();
      await switchedEditDialog.getByRole("button", { name: "Cancelar" }).click();
      await expect(switchedEditDialog).toBeHidden();

      const afterEditBoot = await (
        await request.get(`/api/bootstrap?examId=${encodeURIComponent(examId)}`)
      ).json();
      const updatedTopic = afterEditBoot.topics.find(
        (t: { id: string }) => t.id === topic.id
      );
      expect(updatedTopic.studiedHours).toBe(1.75);

      // 3. API validation & cross-topic move recalculates both topics accurately
      const badAccRes = await request.patch(`/api/sessions/${session.id}`, {
        data: { questionsDone: 5, questionsCorrect: 8 },
      });
      expect(badAccRes.status()).toBe(400);

      const badDurationRes = await request.patch(`/api/sessions/${session.id}`, {
        data: { durationMinutes: 900 },
      });
      expect(badDurationRes.status()).toBe(400);

      const moveRes = await request.patch(`/api/sessions/${session.id}`, {
        data: { topicId: secondTopic.id, durationMinutes: 120 },
      });
      expect(moveRes.status()).toBe(200);
      const movedPayload = await moveRes.json();
      expect(movedPayload.session.topicId).toBe(secondTopic.id);
      expect(movedPayload.session.durationMinutes).toBe(120);

      const revertedOld = movedPayload.topics.find(
        (t: { id: string }) => t.id === topic.id
      );
      const movedTarget = movedPayload.topics.find(
        (t: { id: string }) => t.id === secondTopic.id
      );
      expect(revertedOld.studiedHours).toBe(0);
      expect(revertedOld.questionsDone).toBe(0);
      expect(movedTarget.studiedHours).toBe(2);
      expect(movedTarget.questionsDone).toBe(10);
    } finally {
      for (const id of createdTopicIds) {
        await request.delete(`/api/topics/${id}`);
      }
    }
  });

  test("mobile 360px + dark mode: edits session in Calendar and adjusts StudyTimer without overflow", async ({
    page,
    request,
  }) => {
    const bootRes = await request.get("/api/bootstrap");
    expect(bootRes.ok()).toBe(true);
    const boot = await bootRes.json();
    const examId: string = boot.activeExamId;
    const today = todayLocalKey();
    const suffix = Date.now().toString().slice(-4);
    const code = `TST-MOB${suffix}`;

    let topicId: string | null = null;
    try {
      const topicRes = await request.post("/api/topics", {
        data: {
          examId,
          code,
          title: `Assunto Mobile Dark ${suffix}`,
          block: "Conhecimentos Específicos",
          discipline: "Teste Automatizado",
          wave: "Fase 1",
          priority: 2,
          estimatedHours: 4,
        },
      });
      expect(topicRes.status()).toBe(201);
      topicId = (await topicRes.json()).topic.id;

      const sessionRes = await request.post("/api/sessions", {
        data: {
          topicId,
          studyDate: today,
          durationMinutes: 45,
          sessionType: "questoes",
          questionsDone: 15,
          questionsCorrect: 12,
          pagesRead: 0,
          notes: "Sessão mobile",
        },
      });
      expect(sessionRes.status()).toBe(201);

      await page.setViewportSize({ width: 360, height: 800 });
      await page.addInitScript(() => {
        window.localStorage.setItem("hc:theme", "dark");
        window.localStorage.removeItem("cadencia:study-timer-v1");
      });
      await page.goto("/calendario", { waitUntil: "domcontentloaded" });
      await waitForAppReady(page);
      await assertNoHorizontalOverflow(page, "360px dark Calendar");

      const mobileRow = page
        .locator("div.rounded-xl", { hasText: code })
        .first();
      await expect(mobileRow).toBeVisible();
      await mobileRow.getByRole("button", { name: "Editar sessão" }).click();

      const editDialog = page.getByRole("dialog", {
        name: "Editar estudo registrado",
      });
      await expect(editDialog).toBeVisible();
      await assertNoHorizontalOverflow(page, "360px dark EditSessionModal");

      await editDialog.getByRole("button", { name: "+15m" }).click();
      await expect(editDialog).toContainText("1h");
      await editDialog.getByRole("button", { name: "Salvar alterações" }).click();
      await expect(editDialog).toBeHidden();
      await expect(mobileRow).toContainText("1h");

      // StudyTimer inline editor fits 360px viewport cleanly
      await page.getByRole("button", { name: "Cronômetro de estudo" }).click();
      const timerDialog = page.getByRole("dialog", {
        name: "Cronômetro de estudo",
      });
      await expect(timerDialog).toBeVisible();
      await timerDialog
        .getByRole("button", { name: "Editar tempo do cronômetro" })
        .click();
      await assertNoHorizontalOverflow(page, "360px dark StudyTimer inline edit");

      const box = await timerDialog.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(361);
    } finally {
      if (topicId) {
        await request.delete(`/api/topics/${topicId}`);
      }
    }
  });

  test("StudyTimer quick adjustments, Pomodoro overflow switch, 'Comecei às' validation, and merge into existing session", async ({
    page,
    request,
  }) => {
    const bootRes = await request.get("/api/bootstrap");
    expect(bootRes.ok()).toBe(true);
    const boot = await bootRes.json();
    const examId: string = boot.activeExamId;
    const today = todayLocalKey();
    const suffix = Date.now().toString().slice(-4);
    const code = `TST-TMR${suffix}`;

    let topicId: string | null = null;
    try {
      const topicRes = await request.post("/api/topics", {
        data: {
          examId,
          code,
          title: `Assunto Timer Merge ${suffix}`,
          block: "Conhecimentos Específicos",
          discipline: "Teste Automatizado",
          wave: "Fase 1",
          priority: 2,
          estimatedHours: 5,
        },
      });
      expect(topicRes.status()).toBe(201);
      topicId = (await topicRes.json()).topic.id;

      // Pre-register a 1h session today on this topic
      const sessionRes = await request.post("/api/sessions", {
        data: {
          topicId,
          studyDate: today,
          durationMinutes: 60,
          sessionType: "teoria",
          questionsDone: 0,
          questionsCorrect: 0,
          pagesRead: 0,
          notes: "Bloco inicial 1h",
        },
      });
      expect(sessionRes.status()).toBe(201);

      await page.setViewportSize({ width: 1280, height: 800 });
      await page.addInitScript(() => {
        window.localStorage.removeItem("cadencia:study-timer-v1");
      });
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await waitForAppReady(page);

      await page.getByRole("button", { name: "Cronômetro de estudo" }).click();
      const dialog = page.getByRole("dialog", { name: "Cronômetro de estudo" });
      await expect(dialog).toBeVisible();

      // 1. Pomodoro 25/5 + "+30m" automatically switches to Livre without losing 30:00
      await dialog.getByRole("button", { name: "25 / 5" }).click();
      await dialog.getByRole("button", { name: "+30m" }).click();
      await expect(dialog).toContainText("30:00");
      await expect(dialog).toContainText("Pausado");

      // 2. Paused quick decrement: -5m -> 25:00
      await dialog.getByRole("button", { name: "-5m" }).click();
      await expect(dialog).toContainText("25:00");

      // 3. Inline editor: hours/minutes -> 01:15:00
      await dialog
        .getByRole("button", { name: "Editar tempo do cronômetro" })
        .click();
      await dialog.getByLabel("Horas").fill("1");
      await dialog.getByLabel("Minutos").fill("15");
      await dialog.getByRole("button", { name: "Aplicar" }).click();
      await expect(dialog).toContainText("01:15:00");

      // 4. 'Comecei às': rejects future time, accepts 20 min ago
      const now = new Date();
      const future = new Date(now.getTime() + 2 * 60 * 60 * 1000);
      const futureHHMM = `${String(future.getHours()).padStart(2, "0")}:${String(
        future.getMinutes()
      ).padStart(2, "0")}`;
      const past = new Date(now.getTime() - 20 * 60 * 1000);
      const pastHHMM = `${String(past.getHours()).padStart(2, "0")}:${String(
        past.getMinutes()
      ).padStart(2, "0")}`;

      await dialog
        .getByRole("button", { name: "Editar tempo do cronômetro" })
        .click();
      await dialog.getByRole("button", { name: "Comecei às" }).click();
      // Only assert future error when +2h stays on same calendar day (< 22:00)
      if (now.getHours() < 22) {
        await dialog
          .getByLabel("Horário em que comecei a estudar")
          .fill(futureHHMM);
        await expect(dialog).toContainText("Esse horário ainda não passou.");
      }
      await dialog
        .getByLabel("Horário em que comecei a estudar")
        .fill(pastHHMM);
      await expect(dialog).toContainText("decorridos até agora");
      await dialog.getByRole("button", { name: "Aplicar" }).click();
      await expect(dialog).toContainText(/20:\d{2}/);

      // 5. Running hides quick adjustment pills; clicking Pencil auto-pauses
      await dialog.getByRole("button", { name: "Retomar" }).click();
      await expect(dialog.getByRole("button", { name: "-5m" })).toBeHidden();
      await dialog
        .getByRole("button", { name: "Editar tempo do cronômetro" })
        .click();
      await expect(dialog).toContainText("Ajustar tempo decorrido");
      await dialog.getByLabel("Horas").fill("0");
      await dialog.getByLabel("Minutos").fill("30");
      await dialog.getByRole("button", { name: "Aplicar" }).click();
      await expect(dialog).toContainText("30:00");

      // 6. Select our temp topic and click "Finalizar e salvar (30 min)" -> merge into existing 1h session!
      await dialog.locator("button[aria-expanded]").click();
      await dialog
        .getByPlaceholder("Buscar por assunto, código ou disciplina...")
        .fill(code);
      await dialog.getByRole("button", { name: new RegExp(code) }).click();

      await dialog
        .getByRole("button", { name: /Finalizar e salvar \(30 min\)/ })
        .click();

      const createModal = page.getByRole("dialog", {
        name: /Registrar estudo/,
      });
      await expect(createModal).toBeVisible();
      await expect(createModal).toContainText("Já existe uma sessão de 1h");
      await createModal
        .getByRole("button", { name: /Somar \+30 min na anterior/ })
        .click();

      const mergedEditModal = page.getByRole("dialog", {
        name: "Editar estudo registrado",
      });
      await expect(mergedEditModal).toBeVisible();
      await expect(mergedEditModal).toContainText("1h 30min");
      await expect(mergedEditModal).toContainText("(+30m)");
      await expect(mergedEditModal).toContainText(
        "30 min do cronômetro já somados nesta sessão."
      );

      await mergedEditModal
        .getByRole("button", { name: "Salvar alterações" })
        .click();
      await expect(mergedEditModal).toBeHidden();

      // Verify topic hours updated to 1.5h AND timer was reset to idle
      const finalBoot = await (
        await request.get(`/api/bootstrap?examId=${encodeURIComponent(examId)}`)
      ).json();
      const updatedTopic = finalBoot.topics.find(
        (t: { id: string }) => t.id === topicId
      );
      expect(updatedTopic.studiedHours).toBe(1.5);

      const timerBtnText = await page
        .getByRole("button", { name: "Cronômetro de estudo" })
        .textContent();
      expect(timerBtnText).not.toContain("30:00");
    } finally {
      if (topicId) {
        await request.delete(`/api/topics/${topicId}`);
      }
    }
  });
});

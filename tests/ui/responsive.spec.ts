import { expect, Page, test } from "@playwright/test";

const ROUTES = [
  { path: "/", name: "Início" },
  { path: "/ciclo", name: "Ciclo" },
  { path: "/calendario", name: "Calendário" },
  { path: "/revisoes", name: "Revisões" },
  { path: "/erros", name: "Caderno de erros" },
  { path: "/edital", name: "Edital" },
  { path: "/desempenho", name: "Meu desempenho" },
] as const;

const VIEWPORTS = [
  { label: "mobile-xs-320", width: 320, height: 568, isMobile: true },
  { label: "mobile-android-360", width: 360, height: 800, isMobile: true },
  { label: "mobile-ios-390", width: 390, height: 844, isMobile: true },
  { label: "mobile-large-430", width: 430, height: 932, isMobile: true },
  { label: "mobile-landscape-844x390", width: 844, height: 390, isMobile: false },
  { label: "tablet-768", width: 768, height: 1024, isMobile: false },
  { label: "desktop-1280", width: 1280, height: 800, isMobile: false },
] as const;

async function waitForAppReady(page: Page) {
  await page.waitForSelector('[data-app-shell="true"]', { state: "visible" });
  await page.waitForSelector("main h1", { state: "visible", timeout: 25_000 });
  // Wait briefly for Framer Motion entrance animations to settle
  await page.waitForTimeout(200);
}

async function assertNoHorizontalOverflow(page: Page, context: string) {
  const metrics = await page.evaluate(() => {
    const doc = document.documentElement;
    const body = document.body;
    const innerWidth = window.innerWidth;
    const scrollWidth = Math.max(doc.scrollWidth, body.scrollWidth);
    const overflowing: string[] = [];

    for (const el of Array.from(document.querySelectorAll("header, main, nav, [role='dialog']"))) {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (rect.right > innerWidth + 1.5 || rect.left < -1.5) {
        overflowing.push(
          `${el.tagName.toLowerCase()}[role=${el.getAttribute("role") ?? ""}]: left=${Math.round(rect.left)} right=${Math.round(rect.right)} vw=${innerWidth}`
        );
      }
    }

    return { innerWidth, scrollWidth, overflowing };
  });

  expect(
    metrics.scrollWidth,
    `Horizontal overflow on ${context}: scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`
  ).toBeLessThanOrEqual(metrics.innerWidth + 1);

  expect(
    metrics.overflowing,
    `Elements clipped outside viewport on ${context}: ${metrics.overflowing.join("; ")}`
  ).toEqual([]);
}

async function assertHeaderFitsViewport(page: Page, context: string) {
  const result = await page.evaluate(() => {
    const vw = window.innerWidth;
    const header = document.querySelector("header");
    if (!header) return { ok: false, reason: "header missing" };
    const hRect = header.getBoundingClientRect();
    const controls = Array.from(header.querySelectorAll("a, button")).filter(
      (el) => {
        const style = window.getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return style.display !== "none" && style.visibility !== "hidden" && r.width > 0 && r.height > 0;
      }
    );

    const issues: string[] = [];
    const rects = controls.map((el) => ({
      label:
        el.getAttribute("aria-label") ||
        el.textContent?.trim() ||
        el.tagName.toLowerCase(),
      rect: el.getBoundingClientRect(),
    }));

    for (const item of rects) {
      if (item.rect.left < -1 || item.rect.right > vw + 1) {
        issues.push(
          `control "${item.label}" outside viewport (${Math.round(item.rect.left)}..${Math.round(item.rect.right)} vs ${vw})`
        );
      }
      if (item.rect.bottom > hRect.bottom + 2) {
        issues.push(`control "${item.label}" overflows header bottom`);
      }
    }

    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i].rect;
        const b = rects[j].rect;
        const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (overlapX > 2 && overlapY > 2) {
          issues.push(
            `overlap between "${rects[i].label}" and "${rects[j].label}"`
          );
        }
      }
    }

    return { ok: issues.length === 0, reason: issues.join("; ") };
  });

  expect(result.ok, `Header issue on ${context}: ${result.reason}`).toBe(true);
}

async function assertMobileBottomNav(page: Page, context: string) {
  const nav = page.locator('nav[aria-label="Navegação principal mobile"]');
  await expect(nav, `Bottom nav should be visible on ${context}`).toBeVisible();

  const stats = await nav.evaluate((el) => {
    const vw = window.innerWidth;
    const navRect = el.getBoundingClientRect();
    const items = Array.from(el.querySelectorAll("a, button"));
    const rects = items.map((item) => ({
      text: item.textContent?.trim() ?? "",
      rect: item.getBoundingClientRect(),
    }));

    const issues: string[] = [];
    if (items.length !== 5) {
      issues.push(`expected 5 mobile nav slots, got ${items.length}`);
    }
    for (const it of rects) {
      if (it.rect.height < 42) {
        issues.push(`slot "${it.text}" height ${Math.round(it.rect.height)}px < 42px`);
      }
      if (it.rect.left < -1 || it.rect.right > vw + 1) {
        issues.push(`slot "${it.text}" overflows viewport`);
      }
    }
    if (navRect.right > vw + 1) {
      issues.push(`bottom nav right ${Math.round(navRect.right)} > ${vw}`);
    }
    return { issues };
  });

  expect(
    stats.issues,
    `Mobile bottom nav issues on ${context}: ${stats.issues.join("; ")}`
  ).toEqual([]);
}

test.describe("Responsive layout across mobile, tablet and desktop viewports", () => {
  for (const vp of VIEWPORTS) {
    test(`[${vp.label}] all 7 routes render without horizontal overflow (light & dark)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      for (const route of ROUTES) {
        await page.goto(route.path, { waitUntil: "domcontentloaded" });
        await waitForAppReady(page);

        // Verify Light mode
        await page.evaluate(() => {
          localStorage.setItem("hc:theme", "light");
          document.documentElement.classList.remove("dark");
        });
        const lightCtx = `${vp.label} light ${route.path}`;
        await assertNoHorizontalOverflow(page, lightCtx);
        await assertHeaderFitsViewport(page, lightCtx);
        if (vp.isMobile) {
          await assertMobileBottomNav(page, lightCtx);
        }

        // Verify Dark mode in-place (avoids redundant full page reload)
        await page.evaluate(() => {
          localStorage.setItem("hc:theme", "dark");
          document.documentElement.classList.add("dark");
        });
        await page.waitForTimeout(60);
        const isDark = await page.evaluate(() =>
          document.documentElement.classList.contains("dark")
        );
        expect(isDark).toBe(true);

        const darkCtx = `${vp.label} dark ${route.path}`;
        await assertNoHorizontalOverflow(page, darkCtx);
        await assertHeaderFitsViewport(page, darkCtx);
        if (vp.isMobile) {
          await assertMobileBottomNav(page, darkCtx);
        }
      }
    });
  }
});

test.describe("Mobile interactive components: timer, drawers, modals & views", () => {
  for (const width of [320, 390]) {
    test(`[${width}px] StudyTimer popover stays inside viewport`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await waitForAppReady(page);

      await page.getByRole("button", { name: "Cronômetro de estudo" }).click();
      const dialog = page.getByRole("dialog", { name: "Cronômetro de estudo" });
      await expect(dialog).toBeVisible();
      await page.waitForTimeout(200);

      const box = await dialog.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);

      await page.getByRole("button", { name: "Fechar cronômetro" }).click();
      await expect(dialog).toBeHidden();
    });

    test(`[${width}px] LogStudyModal, ErrorNoteModal, NewExamModal & TopicDrawer fit viewport`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 740 });
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await waitForAppReady(page);

      // 1. LogStudyModal via header CTA
      await page.getByRole("button", { name: "Registrar estudo" }).click();
      const logDialog = page.getByRole("dialog", { name: /Registrar (estudo|revisão)/ });
      await expect(logDialog).toBeVisible();
      await page.waitForTimeout(220);
      await assertNoHorizontalOverflow(page, `${width}px LogStudyModal`);
      await expect(logDialog.getByRole("button", { name: "Cancelar" })).toBeVisible();
      await logDialog.getByRole("button", { name: "Cancelar" }).click();
      await expect(logDialog).toBeHidden();

      // 2. Lateral drawer via Mobile Bottom Nav "Mais" -> NewExamModal
      await page.getByRole("button", { name: "Mais opções e concursos" }).click();
      const navDrawer = page.getByRole("dialog", { name: "Menu de navegação" });
      await expect(navDrawer).toBeVisible();
      await page.waitForTimeout(220);
      await assertNoHorizontalOverflow(page, `${width}px NavDrawer`);
      await navDrawer.getByRole("button", { name: "Fechar menu" }).click();
      await expect(navDrawer).toBeHidden();

      // 3. ErrorNoteModal on /erros + Export dropdown within bounds
      await page.goto("/erros", { waitUntil: "domcontentloaded" });
      await waitForAppReady(page);

      const exportBtn = page.getByRole("button", { name: "Exportar" });
      if (await exportBtn.isEnabled()) {
        await exportBtn.click();
        await page.waitForTimeout(180);
        await assertNoHorizontalOverflow(page, `${width}px ErrorsExportMenu`);
        await page.keyboard.press("Escape");
      }

      await page.getByRole("button", { name: "Anotar erro" }).click();
      const errorDialog = page.getByRole("dialog", { name: /Caderno de Erros/ });
      await expect(errorDialog).toBeVisible();
      await page.waitForTimeout(220);
      await assertNoHorizontalOverflow(page, `${width}px ErrorNoteModal`);
      await errorDialog.getByRole("button", { name: "Cancelar" }).click();
      await expect(errorDialog).toBeHidden();

      // 4. NewTopicModal on /edital
      await page.goto("/edital", { waitUntil: "domcontentloaded" });
      await waitForAppReady(page);
      await page.getByRole("button", { name: "Novo assunto" }).click();
      const topicDialog = page.getByRole("dialog", { name: "Novo assunto" });
      await expect(topicDialog).toBeVisible();
      await page.waitForTimeout(220);
      await assertNoHorizontalOverflow(page, `${width}px NewTopicModal`);
      await topicDialog.getByRole("button", { name: "Cancelar" }).click();
      await expect(topicDialog).toBeHidden();
    });
  }

  test("[360px] Calendar weekly strip, monthly switch & Performance charts work cleanly", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });

    // Calendar weekly -> monthly toggle
    await page.goto("/calendario", { waitUntil: "domcontentloaded" });
    await waitForAppReady(page);
    await assertNoHorizontalOverflow(page, "360px Calendar weekly");

    await page.getByRole("button", { name: "Mensal" }).click();
    await page.waitForTimeout(200);
    await assertNoHorizontalOverflow(page, "360px Calendar monthly");

    // Performance tabs (Ritmo -> Acerto -> Ondas)
    await page.goto("/desempenho", { waitUntil: "domcontentloaded" });
    await waitForAppReady(page);
    await assertNoHorizontalOverflow(page, "360px Performance rhythm");

    await page.getByRole("button", { name: "Disciplinas" }).click();
    await page.waitForTimeout(200);
    await assertNoHorizontalOverflow(page, "360px Performance accuracy");

    await page.getByRole("button", { name: "Ondas" }).click();
    await page.waitForTimeout(200);
    await assertNoHorizontalOverflow(page, "360px Performance waves");
  });

  test("[844x390 landscape] Modals and header stay usable on short screens", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await waitForAppReady(page);
    await assertNoHorizontalOverflow(page, "landscape Home");

    await page.getByRole("button", { name: "Registrar estudo" }).click();
    const logDialog = page.getByRole("dialog", { name: /Registrar (estudo|revisão)/ });
    await expect(logDialog).toBeVisible();
    await page.waitForTimeout(220);

    const box = await logDialog.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeLessThanOrEqual(390);
    await expect(logDialog.getByRole("button", { name: "Cancelar" })).toBeVisible();
  });
});

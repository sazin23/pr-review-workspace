import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { drag, open, pane } from "./app";

test("the diff is the widest pane, and code gets most of it", async ({ page }) => {
  await open(page, "deep-audit");
  const width = async (kind: string) => (await pane(page, kind).boundingBox())!.width;
  const diff = await width("fileDiff");
  expect(diff).toBeGreaterThan(await width("fileTree"));
  expect(diff).toBeGreaterThan(await width("thread"));
  // Fixed tables take their widths from the first row, whose cells are merged
  const code = (await page.locator(".diff-line-code").first().boundingBox())!.width;
  expect(code).toBeGreaterThan(diff * 0.7);
  await expect(page.getByRole("button", { name: "Split", exact: true })).toBeVisible();
});

test("dropping a pane leaves the others scrolled and in sight", async ({ page }) => {
  await open(page, "triage");
  const scrolled = await pane(page, "commentsFeed").evaluate((section) => {
    const el = [...section.querySelectorAll("*")].find((e) => {
      const { overflowY } = getComputedStyle(e);
      return e.scrollHeight > e.clientHeight + 100 && /auto|scroll/.test(overflowY);
    })!;
    el.scrollTop = 80;
    el.id = "scrolled";
    const w = window as unknown as { faintest: number };
    w.faintest = 1;
    const watch = () => {
      w.faintest = Math.min(w.faintest, Number(getComputedStyle(section).opacity));
      requestAnimationFrame(watch);
    };
    watch();
    return el.scrollTop;
  });
  expect(scrolled).toBe(80);

  await drag(page, "prMeta", "prOverview", 0.06);
  await page.waitForTimeout(500); // the slide is 160ms
  const x = async (kind: string) => (await pane(page, kind).boundingBox())!.x;
  expect(await x("prMeta")).toBeLessThan(await x("prOverview"));
  expect(await page.locator("#scrolled").evaluate((el) => el.scrollTop)).toBe(80);
  expect(await page.evaluate(() => (window as unknown as { faintest: number }).faintest)).toBe(1);
});

test("a comment draft and a changed layout survive a reload", async ({ page }) => {
  page.on("dialog", (dialog) => void dialog.accept());
  await open(page, "triage");
  await pane(page, "checks").getByRole("button", { name: /close/i }).first().click();
  await expect(pane(page, "checks")).toHaveCount(0);
  await page.getByLabel("Leave a comment").fill("Looks good");
  await page.waitForTimeout(700); // Jali saves 400ms after the last change
  await page.goto("/");
  await expect(page.getByLabel("Leave a comment")).toHaveValue("Looks good");
  await expect(pane(page, "checks")).toHaveCount(0);
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(pane(page, "checks")).toBeVisible();
});

test("fits a phone, with every tab in reach", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "deep-audit");
  for (const name of ["Overview", "Commits", "Checks", "Files changed"]) {
    const box = (await page.locator(".gh-subtab", { hasText: name }).boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(390);
  }
});

for (const colorScheme of ["light", "dark"] as const)
  for (const preset of ["triage", "deep-audit", "cross-file-compare"] as const)
    test(`${preset} has no accessibility faults in ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await open(page, preset);
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
        .analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(" ")}`)).toEqual([]);
    });

test("says the pull request is made up, at every size", async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await open(page, "triage");
    await expect(page.getByText("everyone in it are made up")).toBeInViewport();
  }
});

test("merging waits for the required check", async ({ page }) => {
  await open(page, "triage");
  const merge = page.getByRole("button", { name: "Merge pull request" });
  await expect(pane(page, "prOverview")).toContainText("1 required check is failing");
  await expect(merge).toBeDisabled();
  await page.getByRole("button", { name: /^Re-run failed/ }).click();
  await merge.click();
  await expect(pane(page, "prOverview")).toContainText("Merged");
});

import type { Page } from "@playwright/test";

export const pane = (page: Page, kind: string) =>
  page.locator(`.jali-pane[data-kind="${kind}"]`).first();

export async function open(page: Page, preset: "triage" | "deep-audit" | "cross-file-compare") {
  await page.goto(`/?preset=${preset}`);
  await page.locator(".jali-pane:visible").first().waitFor();
}

/** Drag a pane by its header onto another one, `at` a share of its width from the left. */
export async function drag(page: Page, from: string, to: string, at: number) {
  const a = (await pane(page, from).boundingBox())!;
  const b = (await pane(page, to).boundingBox())!;
  await page.mouse.move(a.x + 60, a.y + 18);
  await page.mouse.down();
  await page.mouse.move(a.x + 90, a.y + 40, { steps: 3 });
  await page.mouse.move(b.x + b.width * at, b.y + b.height / 2, { steps: 8 });
  await page.locator(".jali-drop-indicator").waitFor();
  await page.mouse.up();
}

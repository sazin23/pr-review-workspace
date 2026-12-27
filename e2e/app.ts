import type { Page } from "@playwright/test";

export type Layout = "triage" | "deep-audit" | "compare";

export const pane = (page: Page, kind: string) =>
  page.locator(`.jali-pane[data-kind="${kind}"]`).first();

/** Opens a layout, and waits until its panes are on screen. */
export async function open(page: Page, layout: Layout) {
  await page.goto(`./?preset=${layout}`);
  await page.locator(".jali-pane:visible").first().waitFor();
  // An empty page would pass the sweep and axe: the panes must fill the room between the bars
  await page.waitForFunction(() => {
    const [panes, stage] = [".jali-layout", ".stage"].map((s) => document.querySelector(s)?.clientWidth ?? 0);
    return Boolean(panes && stage && panes >= Math.min(stage - 28, 1280));
  });
}

/** Drag a pane by its header onto another one, `at` a share of its width from the left. */
export async function drag(page: Page, from: string, to: string, at: number) {
  const a = await pane(page, from).boundingBox();
  const b = await pane(page, to).boundingBox();
  if (!a || !b) throw new Error(`${from} and ${to} must both be on screen`);
  await page.mouse.move(a.x + 60, a.y + 18);
  await page.mouse.down();
  await page.mouse.move(a.x + 90, a.y + 40, { steps: 3 });
  await page.mouse.move(b.x + b.width * at, b.y + b.height / 2, { steps: 8 });
  await page.locator(".jali-drop-indicator").waitFor();
  await page.mouse.up();
}

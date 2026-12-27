/** What only a browser can show: sizes, scrolling, focus, motion, and what a reload brings back. */
import { drag, open, pane } from "./app";
import { expect, test } from "./quality";

declare global {
  interface Window {
    /** The least opaque a pane has been since the test began to watch it. */
    faintest: number;
  }
}

const fileInDiff = ".file-base";

test("the diff gets the room, and its code most of that", async ({ page }) => {
  await open(page, "deep-audit");
  const width = async (kind: string) => (await pane(page, kind).boundingBox())?.width ?? 0;
  const diff = await width("diff");
  expect(diff).toBeGreaterThan(await width("files"));
  expect(diff).toBeGreaterThan(await width("thread"));
  const code = await page.locator(".line-code").first().boundingBox();
  expect(code?.width).toBeGreaterThan(diff * 0.75);
});

test("a thread brings its file, with its line in view", async ({ page }) => {
  await open(page, "deep-audit");
  const thread = pane(page, "thread");
  await page.getByRole("button", { name: "Next open thread" }).click();
  await expect(thread.getByRole("heading", { name: "useLiveDelays.ts:21" })).toBeVisible();
  await expect(page.locator(fileInDiff)).toHaveText("useLiveDelays.ts");
  await thread.getByRole("button", { name: /^parseDelays\.ts:31/ }).click();
  await expect(page.locator(fileInDiff)).toHaveText("parseDelays.ts");
  await expect(page.locator('[data-line="new:31"]')).toBeInViewport();
  await expect(thread.locator(".said code").first()).toHaveText("Number(null)");
});

test("the whole review, from the keyboard", async ({ page }) => {
  await open(page, "deep-audit");
  const list = page.getByRole("listbox", { name: "Changed files" });
  await list.focus();
  await page.keyboard.press("j");
  await expect(page.locator(fileInDiff)).toHaveText("useLiveDelays.ts");
  await page.keyboard.press("k");
  for (let i = 0; i < 8; i++) await page.keyboard.press("v");
  await expect(pane(page, "files")).toContainText("All viewed");
  await page.keyboard.press("F6");
  await expect(pane(page, "diff")).toHaveAttribute("data-focused", "true");
});

test("comments wait for the review through a reload, and are sent together", async ({ page }) => {
  await open(page, "deep-audit");
  const thread = pane(page, "thread");
  const reply = page.getByLabel("Write a reply", { exact: true });
  await reply.fill("Please skip these");
  await page.getByRole("button", { name: "Start a review" }).click();
  await expect(thread.getByText("Pending", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Comment on line 5", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(thread.getByRole("heading", { name: "parseDelays.ts:5" })).toBeVisible();
  await reply.fill("Why a string?");
  await reply.press("ControlOrMeta+Enter");
  await page.reload();

  const finish = page.getByRole("button", { name: /^Finish review/ });
  await expect(finish).toContainText("2");
  await finish.click();
  const box = page.getByRole("dialog", { name: "Your review" });
  await box.getByRole("button", { name: /parseDelays\.ts:31/ }).click();
  await expect(thread).toContainText("Please skip these");
  await finish.click();
  await box.getByRole("button", { name: "Send review" }).click();
  await expect(thread.getByText("Pending", { exact: true })).toHaveCount(0);
  await expect(thread).toContainText("Please skip these");
});

test("the review box: nothing to send, Esc, and discarding", async ({ page }) => {
  await open(page, "deep-audit");
  const button = page.getByRole("button", { name: "Review", exact: true });
  await button.click();
  const box = page.getByRole("dialog", { name: "Your review" });
  await expect(box.getByRole("button", { name: "Send review" })).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(box).toHaveCount(0);
  await expect(button).toBeFocused();
  await page.getByLabel("Write a reply", { exact: true }).fill("Hm");
  await page.getByRole("button", { name: "Start a review" }).click();
  await page.getByRole("button", { name: /^Finish review/ }).click();
  await box.getByRole("button", { name: "Discard comments" }).click();
  await box.getByRole("button", { name: "Really discard them?" }).click();
  await expect(box.getByRole("listitem")).toHaveCount(0);
});

test("in a narrow pane, a check takes the list's place, and focus goes with it", async ({ page }) => {
  await open(page, "triage");
  const checks = pane(page, "checks");
  await checks.getByRole("button", { name: /Bundle size/ }).click();
  const back = checks.getByRole("button", { name: "All checks" });
  await expect(back).toBeFocused();
  await checks.getByRole("button", { name: "DepartureBoard.tsx:5" }).click();
  await expect(page.locator('[data-line="new:5"]')).toBeInViewport();
  await back.click();
  await expect(checks.getByRole("button", { name: /Terminal tablet/ })).toBeFocused();
});

test("Bold wraps what is selected", async ({ page }) => {
  await open(page, "triage");
  const field = page.getByLabel("Leave a comment", { exact: true });
  await field.fill("so late");
  await field.evaluate((el: HTMLTextAreaElement) => el.setSelectionRange(3, 7));
  await pane(page, "comments").getByRole("button", { name: "Bold" }).click();
  await expect(field).toHaveValue("so **late**");
  await pane(page, "comments").getByRole("button", { name: "Preview" }).click();
  await expect(pane(page, "comments").locator(".composer-preview strong")).toHaveText("late");
});

test("dropping a pane leaves the others scrolled and in sight", async ({ page }) => {
  await open(page, "triage");
  const scroller = pane(page, "comments").locator(".composer");
  const scrolled = await scroller.evaluate((el) => {
    let box: Element | null = el;
    while (box && !(box.scrollHeight > box.clientHeight + 80 && /auto|scroll/.test(getComputedStyle(box).overflowY)))
      box = box.parentElement;
    if (!box) return 0;
    box.id = "scrolled";
    box.scrollTop = 60;
    const pane = el.closest(".jali-pane");
    window.faintest = 1;
    const watch = () => {
      if (pane) window.faintest = Math.min(window.faintest, Number(getComputedStyle(pane).opacity));
      requestAnimationFrame(watch);
    };
    watch();
    return box.scrollTop;
  });
  expect(scrolled).toBe(60);
  await drag(page, "details", "overview", 0.06);
  await page.waitForTimeout(500); // the slide is 160ms
  const x = async (kind: string) => (await pane(page, kind).boundingBox())?.x ?? 0;
  expect(await x("details")).toBeLessThan(await x("overview"));
  expect(await page.locator("#scrolled").evaluate((el) => el.scrollTop)).toBe(60);
  expect(await page.evaluate(() => window.faintest)).toBe(1);
});

test("the page is as wide as the person makes it, by pointer or keys", async ({ page }) => {
  await open(page, "triage");
  const edge = page.getByRole("separator", { name: "Page width, right edge" });
  const overview = pane(page, "overview");
  const before = (await overview.boundingBox())?.x ?? 0;
  await edge.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(edge).toHaveAttribute("aria-valuetext", "1240 pixels");
  await expect.poll(async () => (await overview.boundingBox())?.x).toBe(before + 20);
  await page.keyboard.press("Enter");
  await expect(edge).toHaveAttribute("aria-valuetext", "1280 pixels");
});

test("a draft and a changed layout come back, and Reset undoes the change", async ({ page }) => {
  page.on("dialog", (dialog) => void dialog.accept());
  await open(page, "triage");
  await pane(page, "checks").getByRole("button", { name: "Close Checks" }).click();
  await expect(pane(page, "checks")).toHaveCount(0);
  await page.getByLabel("Leave a comment", { exact: true }).fill("Looks good");
  await page.waitForTimeout(700); // Jali saves 400ms after the last change
  await page.goto("./");
  await expect(page.getByLabel("Leave a comment", { exact: true })).toHaveValue("Looks good");
  await expect(pane(page, "checks")).toHaveCount(0);
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(pane(page, "checks")).toBeVisible();
});

test("what others wrote is on screen, and the field opens to write in", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await open(page, "triage");
  const comments = pane(page, "comments");
  await expect(comments.getByText("Tried the preview on the tablet")).toBeInViewport({ ratio: 1 });
  const field = page.getByLabel("Leave a comment", { exact: true });
  await field.click();
  await expect(comments.getByRole("button", { name: "Comment", exact: true })).toBeVisible();
  await field.fill("Nice");
  await field.press("ControlOrMeta+Enter");
  await expect(comments.getByRole("button", { name: "Comment", exact: true })).toHaveCount(0);
  await expect(comments.getByText("Nice", { exact: true })).toBeInViewport();
});

test("a summary half written comes back after a reload", async ({ page }) => {
  await open(page, "triage");
  await page.getByRole("button", { name: "Review", exact: true }).click();
  await page.getByLabel("Summary").fill("Nearly there");
  await page.getByRole("radio", { name: /Request changes/ }).check();
  await page.reload();
  await page.getByRole("button", { name: "Review", exact: true }).click();
  await expect(page.getByLabel("Summary")).toHaveValue("Nearly there");
  await expect(page.getByRole("radio", { name: /Request changes/ })).toBeChecked();
});

test("a file is found by its name in the commands", async ({ page }) => {
  await open(page, "triage");
  await page.getByRole("button", { name: /Search commands/ }).click();
  await page.keyboard.type("DepartureRow");
  await page.keyboard.press("Enter");
  await expect(page.locator(fileInDiff)).toHaveText("DepartureRow.tsx");
  await expect(pane(page, "diff")).toHaveAttribute("data-focused", "true");
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test("a line's number starts a thread on it", async ({ page }) => {
    await open(page, "deep-audit");
    await expect(page.getByText("Tap a line's number")).toBeVisible();
    // The button lies over the number, so the finger goes by position
    const number = await page.locator("tr", { hasText: "sailing: SailingId" }).first().locator(".line-number").last().boundingBox();
    if (!number) throw new Error("line 5 must be on screen");
    await page.touchscreen.tap(number.x + number.width / 2, number.y + number.height / 2);
    await expect(pane(page, "thread").getByRole("heading", { name: "parseDelays.ts:5" })).toBeVisible();
  });
});

test("says that it is made up, on a phone too", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await open(page, "triage");
  await expect(page.getByText("everyone in it are made up")).toBeInViewport();
});

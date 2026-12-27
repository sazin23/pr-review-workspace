import { expect, test } from "@playwright/test";
import { open, pane } from "./app";

test("comments wait for the review, through a reload, and post together", async ({ page }) => {
  await open(page, "deep-audit");
  const thread = pane(page, "thread");
  const reply = page.getByLabel("Reply to review thread");
  await reply.fill("Please guard this");
  await page.getByRole("button", { name: "Start a review" }).click();
  await expect(thread.getByText("Pending", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Comment on line 5", exact: true }).click({ force: true });
  await expect(thread).toContainText("parseDelays.ts:5");
  await reply.fill("Why this name?");
  await page.getByRole("button", { name: "Add to review" }).click();
  await page.reload();

  const finish = page.getByRole("button", { name: /^Finish review/ });
  await expect(finish).toContainText("2");
  await finish.click();
  const box = page.getByRole("dialog", { name: "Submit pull request review" });
  await expect(box.getByRole("listitem")).toHaveCount(2);

  // A pending comment takes you to its line
  await box.getByRole("button", { name: /parseDelays\.ts:31/ }).click();
  await expect(thread).toContainText("Please guard this");

  await finish.click();
  await box.getByRole("button", { name: "Submit review" }).click();
  await expect(page.getByRole("button", { name: "Review submitted" })).toBeVisible();
  await expect(thread.getByText("Pending", { exact: true })).toHaveCount(0);
  await expect(thread).toContainText("Please guard this");
  // The demo writes code in backticks; the reader sees code
  await expect(thread.locator("code").first()).toHaveText("Number(null)");
});

test("an empty review can't be sent, and discarding asks twice", async ({ page }) => {
  await open(page, "deep-audit");
  await page.getByRole("button", { name: "Submit review" }).click();
  const box = page.getByRole("dialog", { name: "Submit pull request review" });
  await expect(box.getByRole("button", { name: "Submit review" })).toBeDisabled();
  await page.keyboard.press("Escape");

  await page.getByLabel("Reply to review thread").fill("Hm");
  await page.getByRole("button", { name: "Start a review" }).click();
  await page.getByRole("button", { name: /^Finish review/ }).click();
  await box.getByRole("button", { name: "Discard pending" }).click();
  await box.getByRole("button", { name: "Really discard?" }).click();
  await expect(box.getByRole("listitem")).toHaveCount(0);
});

import { expect, test } from "@playwright/test";
import { open, pane } from "./app";

test("a thread brings its file, with its line in view", async ({ page }) => {
  await open(page, "deep-audit");
  await page.getByRole("button", { name: "Next unresolved thread" }).click();
  await expect(pane(page, "thread")).toContainText("useResolvedCssColors.ts:13");
  await expect(page.locator(".diff-filepath-name")).toHaveText("useResolvedCssColors.ts");

  await page.getByRole("button", { name: /^EChart\.tsx:40/ }).click();
  await expect(page.locator(".diff-filepath-name")).toHaveText("EChart.tsx");
  await expect(page.locator('.diff-table [data-line="add:40"]')).toBeInViewport();
});

test("a file with no threads says so", async ({ page }) => {
  await open(page, "deep-audit");
  await page.getByRole("option", { name: /^package\.json/ }).click();
  await expect(pane(page, "thread")).toContainText("No threads in package.json yet");
});

test("marking files as viewed goes through all of them", async ({ page }) => {
  await open(page, "deep-audit");
  const name = page.locator(".diff-filepath-name");
  await page.getByRole("checkbox", { name: "Viewed" }).click();
  await expect(name).toHaveText("useResolvedCssColors.ts");
  await page.getByRole("listbox", { name: "Changed files" }).focus();
  for (let i = 0; i < 7; i++) await page.keyboard.press("v");
  await expect(pane(page, "fileTree")).toContainText("All files viewed");
});

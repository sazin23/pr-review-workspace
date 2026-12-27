/**
 * The type scale, checked: every size, leading and weight in the stylesheets is one of a few, so the type stays one
 * system as it grows. And the shared UI, checked: atoms use nothing of the app, molecules only types from it.
 */
import { describe, expect, it } from "vitest";

const sheets = import.meta.glob<string>("../**/*.css", { query: "?raw", import: "default", eager: true });
const parts = import.meta.glob<string>("../ui/**/*.tsx", { query: "?raw", import: "default", eager: true });

const lines = Object.entries(sheets)
  .filter(([file]) => !file.endsWith("tokens.css"))
  .flatMap(([file, text]) => text.split("\n").map((l, i) => ({ at: `${file}:${i + 1}`, text: l.trim() })));
const wrong = (rule: RegExp) => lines.filter((l) => rule.test(l.text)).map((l) => `${l.at} ${l.text}`);

describe("the stylesheets use the type scale", () => {
  it("every size, leading and weight is on it", () => {
    expect(Object.keys(sheets).length).toBeGreaterThan(10);
    expect(wrong(/^font-size: (?!var\(--type-[a-z]+\);)/)).toEqual([]);
    expect(wrong(/^line-height: (?!var\(--lead-[a-z]+\);|1;)/)).toEqual([]);
    expect(wrong(/^font-weight: (?!400;|500;|600;)/)).toEqual([]);
  });

  it("nothing on it is smaller than 11px", () => {
    const tokens = sheets["./tokens.css"] ?? "";
    const sizes = [...tokens.matchAll(/--type-[a-z]+: (\d+)px;/g)].map((m) => Number(m[1]));
    expect(sizes.length).toBe(5);
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(11);
  });
});

it("the shared UI imports only downward", () => {
  const upward = Object.entries(parts).flatMap(([file, text]) =>
    [...text.matchAll(/^import (type )?.*from "(\.\.?\/[^"]+)"/gm)]
      .filter(([, type, from = ""]) => {
        const app = from.startsWith("../../");
        if (file.includes("/atoms/")) return app || from.includes("/molecules/");
        return app && !type;
      })
      .map(([line]) => `${file}: ${line}`),
  );
  expect(Object.keys(parts).length).toBeGreaterThan(5);
  expect(upward).toEqual([]);
});

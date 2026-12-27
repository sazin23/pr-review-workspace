/** Dates, as a person says them. */
import { expect, it } from "vitest";
import { dayOf, when } from "./time";

it("says how long ago something was, and on which day", () => {
  const now = Date.parse("2026-12-26T12:00:00Z");
  const hours = (n: number) => now - n * 3_600_000;
  expect(when(hours(3), now)).toBe("3 hours ago");
  expect(when(hours(27), now)).toBe("yesterday");
  expect(when(now - 30_000, now)).toBe("just now");
  expect(dayOf(now)).toBe("26 December 2026");
});

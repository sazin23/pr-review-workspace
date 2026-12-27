import { expect, it } from "vitest";
import { when } from "./time";

it("says how long ago a date was, and leaves the story's own words alone", () => {
  const now = Date.parse("2026-12-26T12:00:00Z");
  expect(when("2026-12-26T09:00:00Z", now)).toBe("3 hours ago");
  expect(when("2026-12-25T09:00:00Z", now)).toBe("yesterday");
  expect(when("2026-12-26T11:59:30Z", now)).toBe("just now");
  expect(when("4 hours ago", now)).toBe("4 hours ago");
});

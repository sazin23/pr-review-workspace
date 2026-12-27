/** The workspace: its layouts, what follows what, and that nothing the person wrote is lost by accident. */
import { act as step, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { Jali, JaliOptions } from "jali-layout";
import { JaliRoot } from "jali-layout/react";
import { answerDiscard, discardQuestion, paneStateOf, testJaliOptions } from "jali-layout/testing";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createMarginJali } from "./create-margin-jali";
import { newThreadId } from "./review/places";
import { PR } from "./review/pull-request";
import { tabFor } from "./shell/layout-bar";
import { act, review } from "./state/work";
import { look } from "./state/view";
import {
  compareWith,
  goTo,
  goToChecks,
  goToCommits,
  goToFile,
  goToThread,
  goToThreads,
  PANE,
  toggleViewed,
} from "./workspace/moves";
import { diffRef } from "./workspace/refs";

const [first, second] = PR.files.map((f) => f.path) as [string, string];
const BOARD = "src/board/DepartureBoard.tsx";

function open(options: Partial<JaliOptions> & { search?: string } = {}) {
  const { search, size = { width: 1440, height: 900 }, ...rest } = options;
  const test = testJaliOptions({ size, ...(search ? { search } : {}) });
  return { jali: createMarginJali({ ...test.options, ...rest }), location: test.location };
}
const show = (jali: Jali) => render(<JaliRoot jali={jali} />);
const shown = (jali: Jali, id: string) => jali.model().pane(id)?.ref.params;
const select = (jali: Jali, path: string) => {
  jali.actions.select(PANE.files, diffRef(path));
  vi.advanceTimersByTime(200);
};

// jsdom lays nothing out: the workspace is given a size, and scrolling does nothing
beforeAll(() => {
  Element.prototype.scrollIntoView = () => {};
  Element.prototype.scrollTo = () => {};
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  for (const [side, size] of [["clientWidth", 1440], ["clientHeight", 900]] as const)
    Object.defineProperty(HTMLElement.prototype, side, {
      configurable: true,
      get: function (this: HTMLElement) {
        return this.classList.contains("jali-layout") ? size : 0;
      },
    });
});
beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  act.startOver();
  look.setDiffMode("unified");
  vi.useRealTimers();
});

describe("the layouts", () => {
  it.each(["triage", "deep-audit", "compare"])("%s shows every pane it names", (preset) => {
    const { jali } = open({ preset, size: { width: 1600, height: 1000 } });
    expect(jali.get().presetId).toBe(preset);
    for (const pane of jali.model().panes) expect(["shown", "tab"]).toContain(pane.where);
  });

  it("fold the details and the file list first", () => {
    const triage = open({ size: { width: 720, height: 360 } }).jali;
    expect(triage.model().pane(PANE.details)?.where).toBe("folded");
    expect(triage.model().pane(PANE.overview)?.where).toBe("shown");
    const audit = open({ preset: "deep-audit", size: { width: 780, height: 800 } }).jali;
    expect(audit.model().pane(PANE.files)?.where).toBe("folded");
    expect(audit.model().pane(PANE.diff)?.where).toBe("shown");
  });

  it("come back from a link, and with Back", () => {
    const { jali, location } = open();
    const stop = jali.start();
    jali.actions.preset("deep-audit");
    const audit = location.search();
    jali.actions.preset("compare");
    expect(open({ search: location.search() }).jali.model().pane(PANE.otherDiff)?.ref).toEqual(diffRef(BOARD));
    location.visit(audit);
    expect(jali.get().presetId).toBe("deep-audit");
    stop();
  });

  it("light the tab the person is in", () => {
    expect(tabFor("triage", "overview")).toBe("overview");
    expect(tabFor("triage", "checks")).toBe("checks");
    expect(tabFor("deep-audit", "diff")).toBe("files");
    expect(tabFor("compare", "diff")).toBeUndefined();
  });
});

describe("going somewhere", () => {
  it("brings what is open to the front, and never opens it twice", () => {
    const { jali } = open({ preset: "deep-audit" });
    const before = jali.model().panes.length;
    goToCommits(jali);
    expect(jali.get().view.focused).toBe(PANE.commits);
    goToChecks(jali);
    expect(jali.get().view.focused).toBe(PANE.checks);
    goTo(jali, diffRef(first));
    expect(jali.get().view.focused).toBe(PANE.diff);
    expect(jali.model().panes).toHaveLength(before);
  });

  it("opens what isn't, and goes there, so its tab lights up", () => {
    const { jali } = open();
    goToCommits(jali);
    const focused = jali.model().panes.find((p) => p.focused)?.ref.kind;
    expect(focused).toBe("commits");
    expect(tabFor("triage", focused)).toBe("commits");
  });
});

describe("finding things", () => {
  it("leads from the overview to the first open thread", () => {
    const { jali } = open();
    goToThreads(jali, PANE.overview);
    const thread = jali.model().panes.find((p) => p.focused);
    expect(thread?.ref).toEqual({ kind: "thread", params: { id: "unknown-delay" } });
  });

  it("goes to a file by its list where there is one, and opens it where there isn't", () => {
    const audit = open({ preset: "deep-audit" }).jali;
    goToFile(audit, second);
    vi.advanceTimersByTime(200);
    expect(shown(audit, PANE.diff)).toEqual({ path: second });
    expect(audit.get().view.focused).toBe(PANE.diff);
    const triage = open().jali;
    goToFile(triage, second);
    expect(triage.model().paneOf(diffRef(second))?.focused).toBe(true);
  });

  it("asks which file to compare with, and shows the two and no third", () => {
    const { jali } = open({ preset: "deep-audit" });
    show(jali);
    for (const [from, to] of [[second, "DelayBadge.tsx"], [first, "DepartureRow.tsx"]] as const) {
      step(() => compareWith(jali, from));
      step(() => void vi.advanceTimersByTime(100));
      fireEvent.click(screen.getByRole("option", { name: new RegExp(`^${to.replace(".", "\\.")}`) }));
      step(() => void vi.advanceTimersByTime(100));
      const diffs = jali.model().panes.filter((p) => p.ref.kind === "diff");
      expect(new Set(diffs.map((p) => p.ref.params.path))).toEqual(new Set([from, `src/board/${to}`]));
    }
  });
});

describe("the file list leads", () => {
  it("the diff, and each file's own thread", () => {
    const { jali } = open({ preset: "deep-audit" });
    expect(shown(jali, PANE.thread)).toEqual({ id: "unknown-delay" });
    select(jali, second);
    expect(shown(jali, PANE.diff)).toEqual({ path: second });
    expect(shown(jali, PANE.thread)).toEqual({ id: "late-answer" });
    select(jali, "package.json");
    expect(shown(jali, PANE.thread)).toEqual({ id: "none:package.json" });
  });

  it("and follows a thread to its file", () => {
    const { jali } = open({ preset: "deep-audit" });
    const thread = PR.threads.find((t) => t.path === BOARD);
    if (thread) goToThread(jali, thread);
    vi.advanceTimersByTime(200);
    expect(shown(jali, PANE.thread)).toEqual({ id: "row-key" });
    expect(shown(jali, PANE.diff)).toEqual({ path: BOARD });
  });

  it("on to the next file once one is viewed, and stays when it is unmarked", () => {
    const { jali } = open({ preset: "deep-audit" });
    toggleViewed(jali, first);
    vi.advanceTimersByTime(200);
    expect(shown(jali, PANE.diff)).toEqual({ path: second });
    toggleViewed(jali, first);
    vi.advanceTimersByTime(200);
    expect(shown(jali, PANE.diff)).toEqual({ path: second });
  });
});

describe("what the person writes", () => {
  it("stays through a filter, and goes once it is discarded", () => {
    const { jali } = open();
    show(jali);
    const field = () => screen.getByLabelText<HTMLTextAreaElement>("Leave a comment");
    fireEvent.change(field(), { target: { value: "Looks good" } });
    fireEvent.click(screen.getByRole("button", { name: "Mine" }));
    expect(discardQuestion(jali)).toBeNull();
    expect(paneStateOf(jali, PANE.comments)).toMatchObject({ draft: { text: "Looks good" }, filter: "mine" });

    step(() => void jali.actions.preset("deep-audit"));
    expect(discardQuestion(jali)?.panes).toEqual([PANE.comments]);
    step(() => void answerDiscard(jali, "discard"));
    step(() => void jali.actions.preset("triage"));
    expect(field().value).toBe("");
  });

  it("keeps the thread it is a reply to, while the diff moves on", () => {
    const { jali } = open({ preset: "deep-audit" });
    show(jali);
    fireEvent.change(screen.getByLabelText("Write a reply"), { target: { value: "Hm" } });
    step(() => select(jali, second));
    expect(shown(jali, PANE.diff)).toEqual({ path: second });
    expect(shown(jali, PANE.thread)).toEqual({ id: "unknown-delay" });
  });

  it("starts a thread only once it is sent", () => {
    const id = newThreadId({ path: first, side: "new", line: 5 });
    const { jali } = open({ preset: "deep-audit" });
    jali.actions.openHere(PANE.thread, { kind: "thread", params: { id } });
    show(jali);
    expect(review().threads).toHaveLength(PR.threads.length);
    fireEvent.change(screen.getByLabelText("Write a reply"), { target: { value: "Why?" } });
    fireEvent.click(screen.getByRole("button", { name: "Reply" }));
    expect(review().threads.at(-1)).toMatchObject({ id, line: 5, replies: [{ body: "Why?" }] });
  });

  it("waits for the review, and is sent with it", () => {
    const [thread] = PR.threads;
    if (!thread) throw new Error("no thread");
    act.addToReview(thread, "One");
    act.addToReview(thread, "Never mind");
    act.removeFromReview(review().pending[1]?.reply.id ?? "");
    expect(review().threads[0]?.replies).toHaveLength(thread.replies.length);
    act.draftReview({ verdict: "request-changes", summary: "One thing" });
    act.finishReview();
    expect(review().draft).toEqual({ verdict: "comment", summary: "" });
    expect(review().pending).toEqual([]);
    expect(review().threads[0]?.replies.at(-1)?.body).toBe("One");
    expect(review().comments[0]?.body).toBe("**Requested changes** with 1 comment\n\nOne thing");
  });
});

describe("starting over", () => {
  it("forgets a half-written comment too", () => {
    const { jali } = open();
    show(jali);
    const field = screen.getByLabelText<HTMLTextAreaElement>("Leave a comment");
    fireEvent.change(field, { target: { value: "Half" } });
    step(() => act.startOver());
    expect(field.value).toBe("");
    expect(jali.actions.preset("deep-audit").ok).toBe(true);
  });
});

describe("what is said, and when", () => {
  it("keeps its order as the days pass", () => {
    const { jali } = open();
    show(jali);
    act.comment("Mine");
    step(() => void vi.setSystemTime(Date.now() + 3 * 86_400_000));
    act.comment("Later");
    const said = review().comments.map((c) => c.at);
    expect(said).toEqual(said.toSorted((a, b) => b - a));
    expect(review().comments.map((c) => c.author)).toEqual(["sam-r", "sam-r", "tomas-k", "sam-r", "harbour-bot"]);
  });
});

describe("the checks", () => {
  it("run for a moment, and say so each time", () => {
    act.rerun(["size"]);
    const size = () => review().checks.find((c) => c.id === "size");
    expect(size()?.outcome).toBe("running");
    vi.advanceTimersByTime(3000);
    act.rerun(["size"]);
    vi.advanceTimersByTime(3000);
    expect(size()?.outcome).toBe("failure");
    expect(size()?.logs.filter((l) => l.startsWith("Ran again"))).toHaveLength(2);
  });

  it("don't let a merge pass someone who asked for changes, until they approve", () => {
    const { jali } = open();
    show(jali);
    const merge = () => screen.getByRole<HTMLButtonElement>("button", { name: "Merge pull request" });
    const decide = (verdict: "approve" | "comment" | "request-changes") =>
      step(() => {
        act.draftReview({ verdict, summary: "So" });
        act.finishReview();
      });
    step(() => {
      act.rerun(["tablet"]);
      vi.advanceTimersByTime(3000);
    });
    expect(merge().disabled).toBe(false);
    decide("request-changes");
    decide("comment"); // no new decision
    expect(merge().disabled).toBe(true);
    expect(screen.getAllByText(/asked for changes/i).length).toBeGreaterThan(1);
    decide("approve");
    expect(merge().disabled).toBe(false);
  });

  it("hold the merge until the required one passes", () => {
    const { jali } = open();
    show(jali);
    const merge = () => screen.getByRole<HTMLButtonElement>("button", { name: "Merge pull request" });
    expect(merge().disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Run failed again" }));
    expect(merge().disabled).toBe(true); // running
    step(() => void vi.advanceTimersByTime(3000));
    expect(merge().disabled).toBe(false);
    // The bundle is as big as it was
    expect(review().checks.filter((c) => c.outcome === "failure").map((c) => c.id)).toEqual(["size"]);
  });
});

it("says when a file or a thread isn't there", () => {
  const { jali } = open({ preset: "deep-audit" });
  jali.actions.openHere(PANE.thread, { kind: "thread", params: { id: "gone" } });
  jali.actions.openHere(PANE.diff, diffRef("gone.ts"));
  show(jali);
  expect(screen.getByText(/This thread isn't here/)).toBeDefined();
  expect(screen.getByText("gone.ts isn't in this pull request.")).toBeDefined();
});

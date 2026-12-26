import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { memoryLocation, memoryStorage } from "jali-layout";
import { JaliRoot } from "jali-layout/react";
import {
  answerDiscard,
  createTestJali,
  discardQuestion,
  paneStateOf,
  reportUnsaved,
} from "jali-layout/testing";
import {
  activateChecksTab,
  activateCommitsTab,
  activateFilesChangedTab,
  activateOverviewTab,
  createPrJali,
  deriveActiveTopTab,
  openCanonicalFileDiff,
} from "./layout/createPrJali";
import {
  DEFAULT_PR,
  FIRST_FILE_PATH,
  SECOND_FILE_PATH,
  buildPrPresets,
  prPanes,
} from "./layout/presets";
import { fileDiff } from "./panes/fileDiff";
import { thread } from "./panes/thread";
import { PR_FIXTURE } from "./data/prFixture";
import { diffScrollKey, workspaceStore } from "./store/workspaceStore";
import { lineThreadId } from "./utils/lineThread";

function makeTestWorkspace(size = { width: 1440, height: 900 }, search?: string) {
  return createTestJali({
    panes: [...prPanes],
    presets: buildPrPresets(DEFAULT_PR),
    preset: "triage",
    gap: 1,
    phone: { below: 600 },
    size,
    search,
  });
}

afterEach(() => {
  cleanup();
  workspaceStore.setDiffMode("unified");
  workspaceStore.reset();
  vi.useRealTimers();
});

describe("GitHub PR Review Workspace (jali-layout)", () => {
  it("enforces canonical fileDiff identity keyed by path while allowing multiple distinct files side by side", () => {
    const { jali } = makeTestWorkspace();
    expect(jali.actions.preset("cross-file-compare")).toMatchObject({ ok: true });

    const diffPanesBefore = jali.model().panes.filter((p) => p.ref.kind === "fileDiff");
    expect(diffPanesBefore).toHaveLength(2);
    expect(diffPanesBefore.map((p) => p.id)).toEqual(["diff-primary", "diff-secondary"]);

    // Opening an already-open path focuses it instead of duplicating
    const focusRes = openCanonicalFileDiff(
      jali,
      "diff-primary",
      SECOND_FILE_PATH,
      DEFAULT_PR,
    );
    expect(focusRes).toMatchObject({ ok: true, pane: "diff-secondary" });
    expect(jali.get().view.focused).toBe("diff-secondary");
    expect(jali.model().panes.filter((p) => p.ref.kind === "fileDiff")).toHaveLength(2);

    // Opening a third, distinct path adds a new fileDiff pane beside the source
    const thirdPath = PR_FIXTURE.files[1]!.path;
    const openThird = openCanonicalFileDiff(jali, "diff-secondary", thirdPath, DEFAULT_PR);
    expect(openThird.ok).toBe(true);
    expect(jali.model().panes.filter((p) => p.ref.kind === "fileDiff")).toHaveLength(3);
  });

  it("links fileTree selection to diff-primary in Deep Audit", () => {
    vi.useFakeTimers();
    const { jali } = makeTestWorkspace();
    expect(activateFilesChangedTab(jali)).toMatchObject({ ok: true });
    expect(jali.get().presetId).toBe("deep-audit");

    const primaryBefore = jali.model().pane("diff-primary");
    expect(primaryBefore?.ref).toEqual(
      fileDiff({ ...DEFAULT_PR, path: FIRST_FILE_PATH }),
    );

    const nextRef = fileDiff({ ...DEFAULT_PR, path: SECOND_FILE_PATH });
    expect(jali.actions.select("files", nextRef)).toMatchObject({ ok: true });
    vi.advanceTimersByTime(200);

    const primaryAfter = jali.model().pane("diff-primary");
    expect(primaryAfter?.ref.kind).toBe("fileDiff");
    if (primaryAfter?.ref.kind === "fileDiff") {
      expect(primaryAfter.ref.params.path).toBe(SECOND_FILE_PATH);
    }
  });

  it("wires top tabs non-destructively and keeps active tab styling synchronized", () => {
    const { jali } = makeTestWorkspace();
    expect(deriveActiveTopTab(jali.get().presetId, jali.get().view.focused, "prOverview")).toBe(
      "overview",
    );

    // In Triage, Checks is already mounted -> clicking Checks focuses it without tearing down splits
    const panesBeforeChecks = jali.model().panes.length;
    expect(activateChecksTab(jali)).toMatchObject({ ok: true, pane: "checks" });
    expect(jali.get().view.focused).toBe("checks");
    expect(jali.model().panes.length).toBe(panesBeforeChecks);
    expect(deriveActiveTopTab("triage", "checks", "checks")).toBe("checks");

    // In Triage, Commits is not mounted -> clicking Commits opens it beside active pane
    expect(activateCommitsTab(jali)).toMatchObject({ ok: true });
    const commitsPane = jali.model().panes.find((p) => p.ref.kind === "commitList");
    expect(commitsPane).toBeDefined();
    expect(deriveActiveTopTab("triage", commitsPane!.id, "commitList")).toBe("commits");

    // Switching to Files changed activates deep-audit, where Commits & Checks sit in the compact tab shelf
    expect(activateFilesChangedTab(jali)).toMatchObject({ ok: true });
    expect(jali.get().presetId).toBe("deep-audit");
    expect(deriveActiveTopTab("deep-audit", "diff-primary", "fileDiff")).toBe("files");

    // Clicking Commits in deep-audit unfolds/focuses the existing tabbed commits pane without creating a duplicate
    const countBefore = jali.model().panes.length;
    expect(activateCommitsTab(jali)).toMatchObject({ ok: true, pane: "commits" });
    expect(jali.model().panes.length).toBe(countBefore);
    expect(jali.model().pane("commits")?.where).toBe("shown");

    // In Cross-File Compare, Overview must never be mis-highlighted
    expect(jali.actions.preset("cross-file-compare")).toMatchObject({ ok: true });
    expect(deriveActiveTopTab("cross-file-compare", "diff-primary", "fileDiff")).toBeNull();

    // Overview returns to Triage
    expect(activateOverviewTab(jali)).toMatchObject({ ok: true });
    expect(jali.get().presetId).toBe("triage");
  });

  it("guards unsaved drafts on close and destructive preset switches, while preserving them across shared-pane switches, folds, and autoLayout", () => {
    const { jali } = makeTestWorkspace();

    // Mark comments pane as having an unsaved draft
    expect(reportUnsaved(jali, "comments", "an unsaved PR comment draft")).toMatchObject({
      ok: true,
    });

    // 1. Closing a dirty pane is blocked and triggers the discard prompt
    const closeAttempt = jali.actions.close("comments");
    expect(closeAttempt).toMatchObject({ ok: false, reason: "unsaved" });
    expect(discardQuestion(jali)?.panes).toContain("comments");
    expect(answerDiscard(jali, "keep")).toMatchObject({ ok: false, reason: "kept" });
    expect(jali.model().pane("comments")).toBeDefined();

    // 2. Switching to deep-audit drops comments -> blocked by unsaved guard
    const presetDrop = jali.actions.preset("deep-audit");
    expect(presetDrop).toMatchObject({ ok: false, reason: "unsaved" });
    expect(discardQuestion(jali)?.panes).toContain("comments");
    expect(answerDiscard(jali, "keep")).toMatchObject({ ok: false, reason: "kept" });
    expect(jali.get().presetId).toBe("triage");

    // 3. Switching to cross-file-compare keeps stable id "comments" -> succeeds without discarding draft!
    const presetShared = jali.actions.preset("cross-file-compare");
    expect(presetShared).toMatchObject({ ok: true });
    expect(jali.get().unsaved.comments).toBe("an unsaved PR comment draft");

    // 4. autoLayout keeps every pane mounted and preserves unsaved work without discarding
    const autoRes = jali.actions.autoLayout();
    expect(autoRes.ok || autoRes.reason === "nothing-to-do").toBe(true);
    expect(jali.model().pane("comments")).toBeDefined();
    expect(jali.get().unsaved.comments).toBe("an unsaved PR comment draft");

    // 5. Explicitly discarding on close removes the pane
    const closeSecond = jali.actions.close("comments");
    expect(closeSecond).toMatchObject({ ok: false, reason: "unsaved" });
    expect(answerDiscard(jali, "discard")).toMatchObject({ ok: true });
    expect(jali.model().pane("comments")).toBeUndefined();
  });

  it("round-trips layout state through urlSync and supports Back/Forward navigation via memoryLocation", () => {
    const location = memoryLocation();
    const jali = createPrJali({
      location,
      overrides: {
        storage: memoryStorage(),
        size: { width: 1440, height: 900 },
        moveFocus: false,
      },
    });
    const stop = jali.start();

    // Switch from Triage -> Deep Audit -> Cross-File Compare
    expect(jali.actions.preset("deep-audit")).toMatchObject({ ok: true });
    const deepAuditSearch = location.search();
    expect(deepAuditSearch).toContain("preset=deep-audit");

    expect(jali.actions.preset("cross-file-compare")).toMatchObject({ ok: true });
    const compareSearch = location.search();
    expect(compareSearch).toContain("preset=cross-file-compare");

    // Round-trip: a fresh instance initialized with compareSearch restores Cross-File Compare & its fileDiff panes
    const restoredLocation = memoryLocation(compareSearch);
    const restored = createPrJali({
      location: restoredLocation,
      overrides: {
        storage: memoryStorage(),
        size: { width: 1440, height: 900 },
        moveFocus: false,
      },
    });
    expect(restored.get().presetId).toBe("cross-file-compare");
    expect(restored.model().pane("diff-primary")?.ref.params.path).toBe(FIRST_FILE_PATH);
    expect(restored.model().pane("diff-secondary")?.ref.params.path).toBe(SECOND_FILE_PATH);
    restored.destroy();

    // Simulate browser Back -> returns to Deep Audit
    location.visit(deepAuditSearch);
    expect(jali.get().presetId).toBe("deep-audit");
    expect(jali.model().pane("files")).toBeDefined();

    // Simulate browser Forward -> returns to Cross-File Compare
    location.visit(compareSearch);
    expect(jali.get().presetId).toBe("cross-file-compare");

    stop();
    jali.destroy();
  });

  it("folds prMeta first in Triage and fileTree first in Deep Audit on constrained viewports", () => {
    // Triage at constrained height where the right column (checks + meta) cannot both fit vertically:
    // prMeta (priority: "supporting") folds before overview, comments, or checks.
    const triageNarrow = makeTestWorkspace({ width: 700, height: 340 });
    expect(triageNarrow.jali.model().pane("meta")?.where).toBe("folded");
    expect(triageNarrow.jali.model().pane("overview")?.where).toBe("shown");
    triageNarrow.jali.destroy();

    // Deep Audit at constrained width (760px: fileTree 220 + diff-primary 360 + thread 260 = 840 > 760):
    // fileTree (priority: "supporting") folds first while diff-primary remains shown!
    const deepAuditNarrow = createTestJali({
      panes: [...prPanes],
      presets: buildPrPresets(DEFAULT_PR),
      preset: "deep-audit",
      gap: 1,
      phone: { below: 600 },
      size: { width: 760, height: 800 },
    });
    expect(deepAuditNarrow.jali.model().pane("files")?.where).toBe("folded");
    expect(deepAuditNarrow.jali.model().pane("diff-primary")?.where).toBe("shown");
    deepAuditNarrow.jali.destroy();
  });

  it("persists virtualized diff scrollTop externally keyed by repo#number:path across remounts and folds", () => {
    const key = diffScrollKey(DEFAULT_PR.repo, DEFAULT_PR.number, FIRST_FILE_PATH);
    const jali = createPrJali({
      location: memoryLocation(),
      overrides: {
        preset: "deep-audit",
        storage: memoryStorage(),
        size: { width: 1440, height: 900 },
        moveFocus: false,
      },
    });

    const { unmount } = render(<JaliRoot jali={jali} />);
    const scrollEl = document.querySelector<HTMLDivElement>(`[data-diff-scroll-key="${key}"]`);
    expect(scrollEl).not.toBeNull();

    // Simulate user scrolling the diff container
    Object.defineProperty(scrollEl!, "scrollTop", { value: 240, writable: true });
    fireEvent.scroll(scrollEl!);
    expect(workspaceStore.getDiffScroll(key)).toBe(240);

    // Unmount and remount a fresh workspace pointing to the same file -> scrollTop is restored from external store
    unmount();
    const jali2 = createPrJali({
      location: memoryLocation(),
      overrides: {
        preset: "cross-file-compare",
        storage: memoryStorage(),
        size: { width: 1440, height: 900 },
        moveFocus: false,
      },
    });
    render(<JaliRoot jali={jali2} />);
    const restoredEl = document.querySelector<HTMLDivElement>(`[data-diff-scroll-key="${key}"]`);
    expect(restoredEl).not.toBeNull();
    expect(restoredEl!.scrollTop).toBe(240);

    jali.destroy();
    jali2.destroy();
  });

  it("keeps a comment draft and sort order when the filter changes, and drops the draft on discard", () => {
    const { jali } = makeTestWorkspace();
    render(<JaliRoot jali={jali} />);
    const composer = () => screen.getByLabelText<HTMLTextAreaElement>("Leave a comment");

    fireEvent.click(screen.getByLabelText("Sort comments (newest)"));
    fireEvent.change(composer(), { target: { value: "Looks great overall!" } });
    expect(paneStateOf(jali, "comments")?.draft).toBe("Looks great overall!");

    fireEvent.click(screen.getByText("Mine", { selector: "button" }));
    expect(discardQuestion(jali)).toBeNull();
    expect(paneStateOf(jali, "comments")?.filter).toBe("mine");
    expect(composer().value).toBe("Looks great overall!");
    expect(screen.getByLabelText("Sort comments (oldest)")).toBeDefined();

    act(() => {
      jali.actions.preset("deep-audit");
    });
    act(() => {
      answerDiscard(jali, "discard");
    });
    act(() => {
      jali.actions.preset("triage");
    });
    expect(composer().value).toBe("");
    jali.destroy();
  });

  it("stores a thread started on a diff line only once its first comment is posted", () => {
    const threadId = lineThreadId(FIRST_FILE_PATH, { side: "add", line: 5 });
    const { jali } = createTestJali({
      panes: [...prPanes],
      layout: thread({ ...DEFAULT_PR, threadId }),
    });
    const before = workspaceStore.getSnapshot().threads.length;
    render(<JaliRoot jali={jali} />);
    expect(screen.getByText("EChart.tsx:5")).toBeDefined();
    expect(workspaceStore.getSnapshot().threads).toHaveLength(before);

    fireEvent.change(screen.getByLabelText("Reply to review thread"), {
      target: { value: "Why this name?" },
    });
    fireEvent.click(screen.getByText("Reply", { selector: "button" }));
    const threads = workspaceStore.getSnapshot().threads;
    expect(threads).toHaveLength(before + 1);
    expect(threads.at(-1)).toMatchObject({ id: threadId, line: 5, replies: [{ body: "Why this name?" }] });
    jali.destroy();
  });

  it("keeps split view, with comment buttons, when another file is selected", () => {
    vi.useFakeTimers();
    workspaceStore.setDiffMode("split");
    const { jali } = createTestJali({
      panes: [...prPanes],
      presets: buildPrPresets(DEFAULT_PR),
      preset: "deep-audit",
    });
    render(<JaliRoot jali={jali} />);
    act(() => {
      jali.actions.select("files", fileDiff({ ...DEFAULT_PR, path: SECOND_FILE_PATH }));
      vi.advanceTimersByTime(200);
    });
    expect(screen.getByLabelText("Split diff of AppointmentAnalyticsPage.tsx")).toBeDefined();
    expect(screen.getAllByLabelText(/^Comment on line/).length).toBeGreaterThan(0);
    expect(screen.getAllByLabelText(/^Comment on deleted line/).length).toBeGreaterThan(0);
    jali.destroy();
  });

  it("tells screen readers which file is selected, and marks it viewed with V", () => {
    const { jali } = createTestJali({
      panes: [...prPanes],
      presets: buildPrPresets(DEFAULT_PR),
      preset: "deep-audit",
    });
    render(<JaliRoot jali={jali} />);
    const list = screen.getByLabelText("Changed files");
    const active = () => document.getElementById(list.getAttribute("aria-activedescendant")!);
    expect(active()?.getAttribute("aria-label")).toBe("EChart.tsx, added, not viewed");

    fireEvent.keyDown(list, { key: "v" });
    expect(active()?.getAttribute("aria-label")).toBe("EChart.tsx, added, viewed");
    fireEvent.keyDown(list, { key: "j" });
    expect(active()?.getAttribute("aria-label")).toBe("useResolvedCssColors.ts, added, not viewed");
    jali.destroy();
  });

  it("says a thread was not found instead of showing another one", () => {
    const { jali } = createTestJali({
      panes: [...prPanes],
      layout: thread({ ...DEFAULT_PR, threadId: "thread-gone" }),
    });
    render(<JaliRoot jali={jali} />);
    expect(screen.getByText("This review thread was not found.")).toBeDefined();
    jali.destroy();
  });
});

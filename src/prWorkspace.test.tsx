import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { memoryLocation, memoryStorage, type JaliOptions } from "jali-layout";
import { JaliRoot } from "jali-layout/react";
import {
  answerDiscard,
  createTestJali,
  discardQuestion,
  paneStateOf,
  reportUnsaved,
  testJaliOptions,
} from "jali-layout/testing";
import {
  activateChecksTab,
  activateCommitsTab,
  activateFilesChangedTab,
  activateOverviewTab,
  createPrJali,
  deriveActiveTopTab,
} from "./layout/createPrJali";
import {
  FIRST_FILE_PATH,
  SECOND_FILE_PATH,
  prPanes,
} from "./layout/presets";
import { goTo } from "./layout/paneActions";
import { goToThread, nextUnresolved, nextUnviewed } from "./layout/reviewFlow";
import { fileDiff } from "./panes/fileDiff";
import { thread } from "./panes/thread";
import { DEFAULT_PR, PR_FIXTURE } from "./data/prFixture";
import { diffScrollKey, workspaceStore } from "./store/workspaceStore";
import { lineThreadId, threadFromLineId } from "./utils/lineThread";
import { parseDiff } from "./data/parseDiff";
import { inTreeOrder, toTree } from "./utils/fileTree";
import { when } from "./utils/time";

/** The app's own instance, with its address and storage in memory. */
function makeTestWorkspace(
  { size = { width: 1440, height: 900 }, ...overrides }: Partial<JaliOptions> & {
    size?: { width: number; height: number };
  } = {},
) {
  const { options, location } = testJaliOptions({ size });
  return { jali: createPrJali({ overrides: { ...options, ...overrides } }), location };
}

afterEach(() => {
  cleanup();
  workspaceStore.setDiffMode("unified");
  workspaceStore.reset();
  vi.useRealTimers();
});

describe("the review workspace", () => {
  it("enforces canonical fileDiff identity keyed by path while allowing multiple distinct files side by side", () => {
    const { jali } = makeTestWorkspace();
    expect(jali.actions.preset("cross-file-compare")).toMatchObject({ ok: true });

    const diffPanesBefore = jali.model().panes.filter((p) => p.ref.kind === "fileDiff");
    expect(diffPanesBefore).toHaveLength(2);
    expect(diffPanesBefore.map((p) => p.id)).toEqual(["diff-primary", "diff-secondary"]);

    // Opening an already-open path focuses it instead of duplicating
    const focusRes = goTo(jali, "diff-primary", fileDiff({ ...DEFAULT_PR, path: SECOND_FILE_PATH }));
    expect(focusRes).toMatchObject({ ok: true, pane: "diff-secondary" });
    expect(jali.get().view.focused).toBe("diff-secondary");
    expect(jali.model().panes.filter((p) => p.ref.kind === "fileDiff")).toHaveLength(2);

    // Opening a third, distinct path adds a new fileDiff pane beside the source
    const thirdPath = PR_FIXTURE.files[1]!.path;
    const openThird = goTo(jali, "diff-secondary", fileDiff({ ...DEFAULT_PR, path: thirdPath }));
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
    const triageNarrow = makeTestWorkspace({ size: { width: 700, height: 340 } });
    expect(triageNarrow.jali.model().pane("meta")?.where).toBe("folded");
    expect(triageNarrow.jali.model().pane("overview")?.where).toBe("shown");
    triageNarrow.jali.destroy();

    // Deep Audit at constrained width (760px: fileTree 220 + diff-primary 360 + thread 260 = 840 > 760):
    // fileTree (priority: "supporting") folds first while diff-primary remains shown!
    const deepAuditNarrow = makeTestWorkspace({
      preset: "deep-audit",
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
    expect(screen.getByText("parseDelays.ts:5")).toBeDefined();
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
    const { jali } = makeTestWorkspace({ preset: "deep-audit" });
    render(<JaliRoot jali={jali} />);
    act(() => {
      jali.actions.select("files", fileDiff({ ...DEFAULT_PR, path: SECOND_FILE_PATH }));
      vi.advanceTimersByTime(200);
    });
    expect(screen.getByLabelText("Split diff of DepartureBoard.tsx")).toBeDefined();
    expect(screen.getAllByLabelText(/^Comment on line/).length).toBeGreaterThan(0);
    expect(screen.getAllByLabelText(/^Comment on deleted line/).length).toBeGreaterThan(0);
    jali.destroy();
  });

  it("tells screen readers which file is selected, and marks it viewed with V", () => {
    const { jali } = makeTestWorkspace({ preset: "deep-audit" });
    render(<JaliRoot jali={jali} />);
    const list = screen.getByLabelText("Changed files");
    const active = () => document.getElementById(list.getAttribute("aria-activedescendant")!);
    expect(active()?.getAttribute("aria-label")).toBe("parseDelays.ts, added, not viewed");

    // V marks the file and goes on to the next one not viewed; marking it unviewed stays put
    fireEvent.keyDown(list, { key: "v" });
    expect(screen.getByLabelText("parseDelays.ts, added, viewed")).toBeDefined();
    expect(active()?.getAttribute("aria-label")).toBe("useLiveDelays.ts, added, not viewed");
    fireEvent.keyDown(list, { key: "k" });
    fireEvent.keyDown(list, { key: "v" });
    expect(active()?.getAttribute("aria-label")).toBe("parseDelays.ts, added, not viewed");
    jali.destroy();
  });

  it("brings each file's own thread, and goes round the unresolved ones", () => {
    vi.useFakeTimers();
    const { jali } = makeTestWorkspace({ preset: "deep-audit" });
    const threadId = () => jali.model().pane("thread-active")?.ref.params.threadId;
    const select = (path: string) => {
      jali.actions.select("files", fileDiff({ ...DEFAULT_PR, path }));
      vi.advanceTimersByTime(200);
    };
    expect(threadId()).toBe("thread-unknown-delay");
    select(PR_FIXTURE.files[1]!.path);
    expect(threadId()).toBe("thread-late-answer");
    select("package.json");
    expect(threadId()).toBe("file:package.json");

    // A thread brings its file, and is still there on coming back to that file
    const { threads } = workspaceStore.getSnapshot();
    expect(nextUnresolved(threads, "thread-unknown-delay", 1)?.id).toBe("thread-late-answer");
    expect(nextUnresolved(threads, "thread-late-answer", 1)?.id).toBe("thread-unknown-delay");
    goToThread(jali, "thread-active", threads.find((t) => t.id === "thread-row-key")!);
    vi.advanceTimersByTime(200);
    expect(threadId()).toBe("thread-row-key");
    expect(jali.model().pane("diff-primary")?.ref.params.path).toBe(SECOND_FILE_PATH);
  });

  it("finds the next unviewed file, going round at the end", () => {
    const paths = PR_FIXTURE.files.map((f) => f.path);
    expect(nextUnviewed({ [paths[1]!]: true }, paths[0]!)).toBe(paths[2]);
    expect(nextUnviewed({}, paths.at(-1)!)).toBe(paths[0]);
    expect(nextUnviewed(Object.fromEntries(paths.map((p) => [p, true])), paths[0]!)).toBeUndefined();
  });

  it("keeps review comments back until the review is submitted, then posts them together", () => {
    const [first] = workspaceStore.getSnapshot().threads;
    const started = threadFromLineId(lineThreadId(FIRST_FILE_PATH, { side: "add", line: 5 }))!;
    const had = first!.replies.length;
    const threads = () => workspaceStore.getSnapshot().threads;
    const replies = () => threads().find((t) => t.id === first!.id)!.replies.length;

    workspaceStore.addToReview(first!, "One");
    workspaceStore.addToReview(started, "Two");
    workspaceStore.addToReview(started, "Never mind");
    expect(replies()).toBe(had);
    expect(threads()).toHaveLength(PR_FIXTURE.threads.length);
    workspaceStore.removeFromReview(workspaceStore.getSnapshot().work.pending[2]!.reply.id);

    workspaceStore.submitReview("request-changes", "Two small things");
    expect(workspaceStore.getSnapshot().work.pending).toEqual([]);
    expect(replies()).toBe(had + 1);
    expect(threads().find((t) => t.id === started.id)?.replies.map((r) => r.body)).toEqual(["Two"]);
    expect(workspaceStore.getSnapshot().comments[0]).toMatchObject({
      kind: "review",
      body: "**Requested changes** with 2 comments\n\nTwo small things",
    });
  });

  it("says how long ago a date was, and leaves other words alone", () => {
    const now = Date.parse("2026-12-26T12:00:00Z");
    expect(when("2026-12-26T09:00:00Z", now)).toBe("3 hours ago");
    expect(when("2026-12-25T09:00:00Z", now)).toBe("yesterday");
    expect(when("2026-12-26T11:59:30Z", now)).toBe("just now");
    expect(when("4 hours ago", now)).toBe("4 hours ago");
  });

  it("tells a story whose parts agree", () => {
    const { files, commits, checks, threads, comments } = PR_FIXTURE;
    const paths = files.map((f) => f.path);
    expect(inTreeOrder(files)).toEqual(files);
    // Every commit, check and thread points at something that is in the diff
    expect(new Set(commits.flatMap((c) => c.files))).toEqual(new Set(paths));
    const hasLine = (path: string, line: number) =>
      files.find((f) => f.path === path)?.hunks.some((h) => h.lines.some((l) => l.newLine === line));
    for (const at of [...threads, ...checks.flatMap((c) => c.annotations)]) {
      expect(hasLine(at.path, at.line), `${at.path}:${at.line}`).toBe(true);
    }
    expect(threads.map((t) => t.codeContext[2])).toEqual([
      "31      const minutes = Number(report.minutes);",
      "21          const response = await fetch(`/api/terminals/${terminal}/delays`);",
      "36              <DepartureRow key={sailing.id} sailing={sailing} delay={delays.get(sailing.id)} />",
    ]);
    for (const c of comments) if (c.threadId) expect(threads.map((t) => t.id)).toContain(c.threadId);
    const passed = checks.filter((c) => c.conclusion === "success").length;
    expect(commits.at(-1)!.checksSummary).toMatchObject({ passed, total: checks.length });
  });

  it("reads what git diff prints", () => {
    const [added, changed] = parseDiff(
      "diff --git a/x/new.ts b/x/new.ts\nnew file mode 100644\n--- /dev/null\n+++ b/x/new.ts\n@@ -0,0 +1 @@\n+one\ndiff --git a/y.md b/y.md\n--- a/y.md\n+++ b/y.md\n@@ -1,2 +1,2 @@\n same\n-old\n+new\n\\ No newline at end of file\n",
    );
    expect(added).toMatchObject({ path: "x/new.ts", dir: "x", status: "added", additions: 1 });
    expect(changed).toMatchObject({ dir: "", status: "modified", additions: 1, deletions: 1 });
    expect(changed!.hunks[0]!.lines).toEqual([
      { type: "context", oldLine: 1, newLine: 1, content: "same" },
      { type: "del", oldLine: 2, content: "old" },
      { type: "add", newLine: 2, content: "new" },
    ]);
  });

  it("joins folders that hold only a folder, and lists folders before files", () => {
    const tree = toTree(PR_FIXTURE.files);
    expect(tree.folders.map((f) => f.name)).toEqual(["src/board"]);
    expect(tree.folders[0]!.folders.map((f) => f.name)).toEqual(["live"]);
    expect(tree.files.map((f) => f.name)).toEqual(["package.json", "pnpm-lock.yaml"]);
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

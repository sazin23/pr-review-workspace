import type { Jali } from "jali-layout";
import { DEFAULT_PR, PR_FIXTURE, type ReviewThread } from "../data/prFixture";
import { fileDiff } from "../panes/fileDiff";
import { thread } from "../panes/thread";
import { workspaceStore } from "../store/workspaceStore";
import { fileThreadId, lineKey } from "../utils/lineThread";
import { showIn } from "./paneActions";

type AnyJali = Jali<any, any>;

const fileOrder = (path: string) => PR_FIXTURE.files.findIndex((f) => f.path === path);

/** Threads as a reviewer meets them: file by file, then down the file. */
export function inReadingOrder(threads: ReviewThread[]): ReviewThread[] {
  return [...threads].sort(
    (a, b) => fileOrder(a.path) - fileOrder(b.path) || a.line - b.line,
  );
}

/** The thread to show beside a file: the one last open there, else its first unresolved one, else its first. */
export function threadIdForFile(path: string): string {
  const { threads, lastThread, work } = workspaceStore.getSnapshot();
  const here = inReadingOrder(threads).filter((t) => t.path === path);
  const best =
    here.find((t) => t.id === lastThread[path]) ?? here.find((t) => !t.resolved) ?? here[0];
  const waiting = work.pending.find((p) => p.thread.path === path)?.thread;
  return (best ?? waiting)?.id ?? fileThreadId(path);
}

/** The unresolved thread after (1) or before (-1) `currentId`, going round at the ends. */
export function nextUnresolved(
  threads: ReviewThread[],
  currentId: string,
  step: 1 | -1,
): ReviewThread | undefined {
  // The current one keeps its place in the order even when it is resolved
  const order = inReadingOrder(threads).filter((t) => !t.resolved || t.id === currentId);
  const at = order.findIndex((t) => t.id === currentId);
  if (at < 0) return step === 1 ? order[0] : order.at(-1);
  const next = order[(at + step + order.length) % order.length];
  return next?.id === currentId ? undefined : next;
}

/** Show a thread, with its file beside it on the right line when the file list is open. */
export function goToThread(jali: AnyJali, source: string, item: ReviewThread) {
  const shown = showIn(
    jali,
    "thread-active",
    thread({ ...DEFAULT_PR, threadId: item.id }),
    source,
  );
  // A half-written reply keeps the pane where it is, so the file stays with it
  if (!shown.ok && shown.reason !== "nothing-to-do") return;
  workspaceStore.revealThread(item.id, item.path, lineKey(item));
  if (jali.model().pane("files")) {
    jali.actions.select("files", fileDiff({ ...DEFAULT_PR, path: item.path }));
  }
}

/** The next file not marked as viewed, going round at the end. */
export function nextUnviewed(viewed: Record<string, boolean>, path: string): string | undefined {
  const { files } = PR_FIXTURE;
  const at = fileOrder(path);
  const rest = [...files.slice(at + 1), ...files.slice(0, Math.max(at, 0))];
  return rest.find((f) => !viewed[f.path])?.path;
}

/** Mark a file as viewed and move the file list on to the next one that isn't; marking it unviewed stays put. */
export function toggleViewedAndGoOn(jali: AnyJali, path: string) {
  workspaceStore.toggleFileViewed(path);
  const { viewedFiles } = workspaceStore.getSnapshot().work;
  if (viewedFiles[path]) goToNextUnviewed(jali, path);
}

export function goToNextUnviewed(jali: AnyJali, path: string) {
  const next = nextUnviewed(workspaceStore.getSnapshot().work.viewedFiles, path);
  if (next && jali.model().pane("files")) {
    jali.actions.select("files", fileDiff({ ...DEFAULT_PR, path: next }));
  }
}

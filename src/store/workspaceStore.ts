import { useSyncExternalStore } from "react";
import {
  PR_FIXTURE,
  type CheckRun,
  type ReviewThread,
  type ThreadReply,
  type TimelineComment,
} from "../data/prFixture";

export interface PrMetaState {
  reviewers: string[];
  assignees: string[];
  labels: { name: string; color: string; bg: string }[];
  projects: string[];
  milestone: string | null;
  development: string[];
  prState: "open" | "draft" | "closed";
  locked: boolean;
  archived: boolean;
}

export type WorkspaceWidth = number | "full";
export type DiffMode = "unified" | "split";

export const DEFAULT_WORKSPACE_WIDTH = 1280;
export const MIN_WORKSPACE_WIDTH = 760;
const WIDTH_STORAGE_KEY = "gh-pr:workspace-width";
const DIFF_MODE_STORAGE_KEY = "gh-pr:diff-mode";

function readInitialWorkspaceWidth(): WorkspaceWidth {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(WIDTH_STORAGE_KEY) : null;
    if (raw === "full") return "full";
    if (raw) {
      const n = Number(raw);
      if (Number.isFinite(n) && n >= MIN_WORKSPACE_WIDTH) return Math.round(n);
    }
  } catch {
    // ignore storage failures in restricted environments
  }
  return DEFAULT_WORKSPACE_WIDTH;
}

function readInitialDiffMode(): DiffMode {
  try {
    return localStorage.getItem(DIFF_MODE_STORAGE_KEY) === "split" ? "split" : "unified";
  } catch {
    return "unified";
  }
}

export type Verdict = "comment" | "approve" | "request-changes";

/** A comment of yours on a line: the thread it belongs to (as it was found, without your comments) and what you said. */
export interface LineComment {
  thread: ReviewThread;
  reply: ThreadReply;
}

/** What you have done on this pull request. Kept on this device, apart from the pull request's own data. */
export interface MyWork {
  viewedFiles: Record<string, boolean>;
  comments: TimelineComment[];
  posted: LineComment[];
  /** Comments waiting for the review to be submitted. Nobody else would see these yet. */
  pending: LineComment[];
  /** Threads you resolved (true) or opened again (false) */
  resolved: Record<string, boolean>;
  review: { verdict: Verdict; at: string } | null;
}

const NO_WORK: MyWork = {
  viewedFiles: {},
  comments: [],
  posted: [],
  pending: [],
  resolved: {},
  review: null,
};

const workKey = () => `gh-pr:work:${PR_FIXTURE.fullRepo}#${PR_FIXTURE.number}`;

function readWork(): MyWork {
  try {
    return { ...NO_WORK, ...JSON.parse(localStorage.getItem(workKey()) ?? "{}") };
  } catch {
    return NO_WORK;
  }
}

/** The pull request's threads and comments with your work added. */
function withWork(work: MyWork) {
  const threads = PR_FIXTURE.threads.map((t) => ({ ...t, replies: [...t.replies] }));
  for (const { thread, reply } of work.posted) {
    const found = threads.find((t) => t.id === thread.id);
    if (found) found.replies.push(reply);
    else threads.push({ ...thread, replies: [reply] });
  }
  for (const t of threads) t.resolved = work.resolved[t.id] ?? t.resolved;
  return {
    work,
    threads,
    comments: [...work.comments, ...PR_FIXTURE.comments].map((c) => ({
      ...c,
      resolved: (c.threadId ? work.resolved[c.threadId] : undefined) ?? c.resolved,
    })),
  };
}

export interface WorkspaceSnapshot {
  /** Virtualized diff scrollTop offsets keyed by `${repo}#${number}:${path}` */
  diffScrollTop: Record<string, number>;
  work: MyWork;
  /** The thread last open in each file, so coming back to a file brings it back */
  lastThread: Record<string, string>;
  /** A line the diff of `path` should scroll to and point out, once */
  reveal: { path: string; line: string } | null;
  /** Live comments feed */
  comments: TimelineComment[];
  /** Live inline review threads */
  threads: ReviewThread[];
  /** Live checks (re-run updates conclusions) */
  checks: CheckRun[];
  /** PR sidebar metadata */
  meta: PrMetaState;
  /** Customizable centered workspace container width (px or "full") */
  workspaceWidth: WorkspaceWidth;
  /** How every diff is shown, remembered on this device */
  diffMode: DiffMode;
}

export function diffScrollKey(repo: string, number: number, path: string): string {
  return `${repo}#${number}:${path}`;
}

function createInitialState(): WorkspaceSnapshot {
  return {
    diffScrollTop: {},
    lastThread: {},
    reveal: null,
    ...withWork(readWork()),
    checks: PR_FIXTURE.checks.map((c) => ({
      ...c,
      logs: [...c.logs],
      annotations: c.annotations.map((a) => ({ ...a })),
    })),
    meta: {
      reviewers: [PR_FIXTURE.viewer],
      assignees: [],
      labels: [],
      projects: [],
      milestone: null,
      development: [],
      prState: PR_FIXTURE.state,
      locked: false,
      archived: false,
    },
    workspaceWidth: readInitialWorkspaceWidth(),
    diffMode: readInitialDiffMode(),
  };
}

let state: WorkspaceSnapshot = createInitialState();
const listeners = new Set<() => void>();

/** Every change to your work goes through here, so it is always saved. */
function setWork(patch: Partial<MyWork>) {
  const work = { ...state.work, ...patch };
  state = { ...state, ...withWork(work) };
  try {
    localStorage.setItem(workKey(), JSON.stringify(work));
  } catch {
    // ignore storage errors
  }
  emit();
}

const newId = (kind: string) => `${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const lineComment = (thread: ReviewThread, body: string): LineComment => ({
  thread: { ...thread, replies: [] },
  reply: {
    id: newId("tr"),
    author: PR_FIXTURE.viewer,
    role: "Reviewer",
    createdAt: new Date().toISOString(),
    body,
  },
});

function emit() {
  for (const fn of listeners) fn();
}

export const workspaceStore = {
  getSnapshot(): WorkspaceSnapshot {
    return state;
  },

  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  /** Forget everything, saved work included. */
  reset() {
    try {
      localStorage.removeItem(workKey());
    } catch {
      // ignore storage errors
    }
    state = createInitialState();
    emit();
  },

  getDiffScroll(key: string): number {
    return state.diffScrollTop[key] ?? 0;
  },

  setDiffScroll(key: string, scrollTop: number) {
    const rounded = Math.max(0, Math.round(scrollTop));
    if ((state.diffScrollTop[key] ?? 0) === rounded) return;
    state = {
      ...state,
      diffScrollTop: { ...state.diffScrollTop, [key]: rounded },
    };
    emit();
  },

  rememberThread(id: string, path: string) {
    state = { ...state, lastThread: { ...state.lastThread, [path]: id } };
    emit();
  },

  /** Remember a thread as its file's, and point out its line in the diff. */
  revealThread(id: string, path: string, line: string) {
    state = {
      ...state,
      lastThread: { ...state.lastThread, [path]: id },
      reveal: { path, line },
    };
    emit();
  },

  clearReveal() {
    if (!state.reveal) return;
    state = { ...state, reveal: null };
    emit();
  },

  toggleFileViewed(path: string) {
    const { viewedFiles } = state.work;
    setWork({ viewedFiles: { ...viewedFiles, [path]: !viewedFiles[path] } });
  },

  addComment(body: string, kind: TimelineComment["kind"] = "comment") {
    const trimmed = body.trim();
    if (!trimmed) return;
    const comment: TimelineComment = {
      id: newId("c"),
      author: PR_FIXTURE.viewer,
      role: "Reviewer",
      createdAt: new Date().toISOString(),
      body: trimmed,
      mine: true,
      resolved: false,
      kind,
    };
    setWork({ comments: [comment, ...state.work.comments] });
  },

  /** Posts a comment to a thread. A thread started on a diff line is stored with its first comment. */
  addThreadReply(thread: ReviewThread, body: string) {
    const trimmed = body.trim();
    if (trimmed) setWork({ posted: [...state.work.posted, lineComment(thread, trimmed)] });
  },

  /** Adds a comment to the review, to be posted with the rest when it is submitted. */
  addToReview(thread: ReviewThread, body: string) {
    const trimmed = body.trim();
    if (trimmed) setWork({ pending: [...state.work.pending, lineComment(thread, trimmed)] });
  },

  removeFromReview(replyId: string) {
    setWork({ pending: state.work.pending.filter((p) => p.reply.id !== replyId) });
  },

  discardReview() {
    setWork({ pending: [] });
  },

  toggleThreadResolved(threadId: string) {
    const now = state.threads.find((t) => t.id === threadId);
    if (now) setWork({ resolved: { ...state.work.resolved, [threadId]: !now.resolved } });
  },

  rerunCheck(runId: string) {
    state = {
      ...state,
      checks: state.checks.map((c) =>
        c.id === runId
          ? {
              ...c,
              conclusion: "success",
              duration: "14s",
              logs: [
                ...c.logs,
                `09:18:02  Re-run triggered manually`,
                `09:18:16  ✓ Re-run passed cleanly`,
              ],
            }
          : c,
      ),
    };
    emit();
  },

  rerunFailedChecks() {
    state = {
      ...state,
      checks: state.checks.map((c) =>
        c.conclusion === "failure"
          ? {
              ...c,
              conclusion: "success",
              duration: "16s",
              logs: [
                ...c.logs,
                "09:19:00  Re-run failed jobs triggered",
                "09:19:16  ✓ Passed on re-run",
              ],
            }
          : c,
      ),
    };
    emit();
  },

  assignSelf() {
    if (state.meta.assignees.includes(PR_FIXTURE.viewer)) return;
    state = {
      ...state,
      meta: {
        ...state.meta,
        assignees: [...state.meta.assignees, PR_FIXTURE.viewer],
      },
    };
    emit();
  },

  toggleReviewer(name: string) {
    const has = state.meta.reviewers.includes(name);
    state = {
      ...state,
      meta: {
        ...state.meta,
        reviewers: has
          ? state.meta.reviewers.filter((r) => r !== name)
          : [...state.meta.reviewers, name],
      },
    };
    emit();
  },

  toggleLabel(label: { name: string; color: string; bg: string }) {
    const has = state.meta.labels.some((l) => l.name === label.name);
    state = {
      ...state,
      meta: {
        ...state.meta,
        labels: has
          ? state.meta.labels.filter((l) => l.name !== label.name)
          : [...state.meta.labels, label],
      },
    };
    emit();
  },

  setPrState(prState: "open" | "draft" | "closed") {
    state = { ...state, meta: { ...state.meta, prState } };
    emit();
  },

  toggleLocked() {
    state = { ...state, meta: { ...state.meta, locked: !state.meta.locked } };
    emit();
  },

  toggleArchived() {
    state = { ...state, meta: { ...state.meta, archived: !state.meta.archived } };
    emit();
  },

  setWorkspaceWidth(width: WorkspaceWidth) {
    const next: WorkspaceWidth =
      width === "full" ? "full" : Math.max(MIN_WORKSPACE_WIDTH, Math.round(width));
    if (state.workspaceWidth === next) return;
    state = { ...state, workspaceWidth: next };
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(WIDTH_STORAGE_KEY, String(next));
      }
    } catch {
      // ignore storage errors
    }
    emit();
  },

  setDiffMode(diffMode: DiffMode) {
    if (state.diffMode === diffMode) return;
    state = { ...state, diffMode };
    try {
      localStorage.setItem(DIFF_MODE_STORAGE_KEY, diffMode);
    } catch {
      // ignore storage errors
    }
    emit();
  },

  resetWorkspaceWidth() {
    this.setWorkspaceWidth(DEFAULT_WORKSPACE_WIDTH);
  },

  /** Posts every waiting comment at once, with the verdict and summary. */
  submitReview(verdict: Verdict, summary: string) {
    const { posted, pending } = state.work;
    const count = pending.length;
    const at = new Date().toISOString();
    setWork({
      posted: [...posted, ...pending.map((p) => ({ ...p, reply: { ...p.reply, createdAt: at } }))],
      pending: [],
      review: { verdict, at },
    });
    const said = { comment: "Reviewed", approve: "Approved", "request-changes": "Requested changes" };
    const left = count ? ` with ${count} comment${count === 1 ? "" : "s"}` : "";
    workspaceStore.addComment(
      [`**${said[verdict]}**${left}`, summary.trim()].filter(Boolean).join("\n\n"),
      "review",
    );
  },
};

export function useWorkspaceStore<T>(selector: (snap: WorkspaceSnapshot) => T): T {
  return useSyncExternalStore(
    workspaceStore.subscribe,
    () => selector(workspaceStore.getSnapshot()),
    () => selector(workspaceStore.getSnapshot()),
  );
}

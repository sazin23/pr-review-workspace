import { useSyncExternalStore } from "react";
import {
  PR_FIXTURE,
  type CheckRun,
  type ReviewThread,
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

export interface WorkspaceSnapshot {
  /** Virtualized diff scrollTop offsets keyed by `${repo}#${number}:${path}` */
  diffScrollTop: Record<string, number>;
  /** Reviewed/viewed file paths */
  viewedFiles: Record<string, boolean>;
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
  /** Pending review status */
  reviewSubmitted: null | { verdict: "comment" | "approve" | "request-changes"; summary: string; at: string };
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
    viewedFiles: {},
    lastThread: {},
    reveal: null,
    comments: PR_FIXTURE.comments.map((c) => ({ ...c })),
    threads: PR_FIXTURE.threads.map((t) => ({
      ...t,
      replies: t.replies.map((r) => ({ ...r })),
    })),
    checks: PR_FIXTURE.checks.map((c) => ({
      ...c,
      logs: [...c.logs],
      annotations: c.annotations.map((a) => ({ ...a })),
    })),
    meta: {
      reviewers: [],
      assignees: [],
      labels: [],
      projects: [],
      milestone: null,
      development: [],
      prState: PR_FIXTURE.state,
      locked: false,
      archived: false,
    },
    reviewSubmitted: null,
    workspaceWidth: readInitialWorkspaceWidth(),
    diffMode: readInitialDiffMode(),
  };
}

let state: WorkspaceSnapshot = createInitialState();
const listeners = new Set<() => void>();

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

  reset() {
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
    const next = !state.viewedFiles[path];
    state = {
      ...state,
      viewedFiles: { ...state.viewedFiles, [path]: next },
    };
    emit();
  },

  addComment(body: string) {
    const trimmed = body.trim();
    if (!trimmed) return;
    const nextComment: TimelineComment = {
      id: `c-${Date.now()}`,
      author: PR_FIXTURE.author,
      role: "Author",
      createdAt: "just now",
      body: trimmed,
      mine: true,
      resolved: false,
      kind: "comment",
    };
    state = {
      ...state,
      comments: [nextComment, ...state.comments],
    };
    emit();
  },

  /** Posts a comment to a thread. A thread started on a diff line is stored with its first comment. */
  addThreadReply(thread: ReviewThread, body: string) {
    const trimmed = body.trim();
    if (!trimmed) return;
    const reply = {
      id: `tr-${Date.now()}`,
      author: PR_FIXTURE.author,
      role: "Author" as const,
      createdAt: "just now",
      body: trimmed,
    };
    const stored = state.threads.some((t) => t.id === thread.id);
    state = {
      ...state,
      threads: stored
        ? state.threads.map((t) =>
            t.id === thread.id ? { ...t, replies: [...t.replies, reply] } : t,
          )
        : [...state.threads, { ...thread, replies: [reply] }],
    };
    emit();
  },

  toggleThreadResolved(threadId: string) {
    state = {
      ...state,
      threads: state.threads.map((t) =>
        t.id === threadId ? { ...t, resolved: !t.resolved } : t,
      ),
      comments: state.comments.map((c) =>
        c.threadId === threadId ? { ...c, resolved: !c.resolved } : c,
      ),
    };
    emit();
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
    if (state.meta.assignees.includes(PR_FIXTURE.author)) return;
    state = {
      ...state,
      meta: {
        ...state.meta,
        assignees: [...state.meta.assignees, PR_FIXTURE.author],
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

  submitReview(verdict: "comment" | "approve" | "request-changes", summary: string) {
    state = {
      ...state,
      reviewSubmitted: { verdict, summary, at: "just now" },
      comments: summary.trim()
        ? [
            {
              id: `c-rev-${Date.now()}`,
              author: PR_FIXTURE.author,
              role: "Author",
              createdAt: "just now",
              body: `**Review (${verdict}):** ${summary.trim()}`,
              mine: true,
              resolved: false,
              kind: "review",
            },
            ...state.comments,
          ]
        : state.comments,
    };
    emit();
  },
};

export function useWorkspaceStore<T>(selector: (snap: WorkspaceSnapshot) => T): T {
  return useSyncExternalStore(
    workspaceStore.subscribe,
    () => selector(workspaceStore.getSnapshot()),
    () => selector(workspaceStore.getSnapshot()),
  );
}

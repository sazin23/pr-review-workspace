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

export const DEFAULT_WORKSPACE_WIDTH = 1280;
export const MIN_WORKSPACE_WIDTH = 760;
const WIDTH_STORAGE_KEY = "gh-pr:workspace-width";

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

export interface WorkspaceSnapshot {
  /** Unsaved composer drafts keyed by scope (e.g. "comments:acme-ui/clinic-web#128" or "thread:thread-echart-resize") */
  drafts: Record<string, string>;
  /** Virtualized diff scrollTop offsets keyed by `${repo}#${number}:${path}` */
  diffScrollTop: Record<string, number>;
  /** Reviewed/viewed file paths */
  viewedFiles: Record<string, boolean>;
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
}

export function diffScrollKey(repo: string, number: number, path: string): string {
  return `${repo}#${number}:${path}`;
}

export function commentsDraftKey(repo: string, number: number): string {
  return `comments:${repo}#${number}`;
}

export function threadDraftKey(threadId: string): string {
  return `thread:${threadId}`;
}

function createInitialState(): WorkspaceSnapshot {
  return {
    drafts: {},
    diffScrollTop: {},
    viewedFiles: {},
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

  getDraft(key: string): string {
    return state.drafts[key] ?? "";
  },

  setDraft(key: string, text: string) {
    if ((state.drafts[key] ?? "") === text) return;
    const nextDrafts = { ...state.drafts };
    if (text === "") {
      delete nextDrafts[key];
    } else {
      nextDrafts[key] = text;
    }
    state = { ...state, drafts: nextDrafts };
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

  toggleFileViewed(path: string) {
    const next = !state.viewedFiles[path];
    state = {
      ...state,
      viewedFiles: { ...state.viewedFiles, [path]: next },
    };
    emit();
  },

  addComment(body: string, repo: string, number: number) {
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
    const nextDrafts = { ...state.drafts };
    delete nextDrafts[commentsDraftKey(repo, number)];
    state = {
      ...state,
      comments: [nextComment, ...state.comments],
      drafts: nextDrafts,
    };
    emit();
  },

  addThreadReply(threadId: string, body: string) {
    const trimmed = body.trim();
    if (!trimmed) return;
    const nextDrafts = { ...state.drafts };
    delete nextDrafts[threadDraftKey(threadId)];
    state = {
      ...state,
      drafts: nextDrafts,
      threads: state.threads.map((t) =>
        t.id === threadId
          ? {
              ...t,
              replies: [
                ...t.replies,
                {
                  id: `tr-${Date.now()}`,
                  author: PR_FIXTURE.author,
                  role: "Author",
                  createdAt: "just now",
                  body: trimmed,
                },
              ],
            }
          : t,
      ),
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

  createThreadOnLine(path: string, line: number, codeLine: string, initialBody?: string): string {
    const existing = state.threads.find((t) => t.path === path && t.line === line);
    if (existing) return existing.id;
    const id = `thread-line-${path.split("/").pop()?.replace(/\W+/g, "-") ?? "file"}-${line}`;
    const newThread: ReviewThread = {
      id,
      path,
      line,
      side: "add",
      codeContext: [`${line}  ${codeLine}`],
      resolved: false,
      replies: initialBody
        ? [
            {
              id: `tr-${Date.now()}`,
              author: PR_FIXTURE.author,
              role: "Author",
              createdAt: "just now",
              body: initialBody,
            },
          ]
        : [],
    };
    state = {
      ...state,
      threads: [...state.threads, newThread],
    };
    emit();
    return id;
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

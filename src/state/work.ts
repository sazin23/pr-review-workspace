/**
 * What you have done on the pull request: files viewed, comments, the review under way, checks run again. It is kept
 * on this device, apart from the pull request itself, and the two are put together here for the panes to read.
 */
import { PR } from "../review/pull-request";
import type { Check, Comment, Said, Thread, Verdict } from "../review/types";
import { createStore, keep, readKept } from "./store";

/** A comment of yours on a line: the thread it is in, as it was without you, and what you said. */
export interface LineComment {
  thread: Thread;
  reply: Said;
}

export interface Work {
  viewed: string[];
  comments: Comment[];
  posted: LineComment[];
  /** Comments that wait for the review to be finished */
  pending: LineComment[];
  /** Threads you resolved (true) or opened again (false) */
  resolved: Record<string, boolean>;
  verdict: Verdict | null;
  /** Checks you ran again */
  rerun: string[];
  merged: boolean;
  reviewers: string[];
  assignees: string[];
  labels: string[];
}

const KEY = "margin:work:1";

const NONE: Work = {
  viewed: [],
  comments: [],
  posted: [],
  pending: [],
  resolved: {},
  verdict: null,
  rerun: [],
  merged: false,
  reviewers: [PR.viewer],
  assignees: [],
  labels: ["live data"],
};

const isWork = (value: unknown): value is Work =>
  typeof value === "object" &&
  value !== null &&
  Object.entries(NONE).every(([key, like]) => {
    const kept: unknown = Reflect.get(value, key);
    return Array.isArray(like) ? Array.isArray(kept) : key === "verdict" || typeof kept === typeof like;
  });

function ranAgain(check: Check): Check {
  const { again } = check;
  if (!again) return { ...check, logs: [...check.logs, "09:31:02  Ran again, with the same result"] };
  return { ...check, ...again, logs: [...check.logs, ...again.logs] };
}

/** The pull request with your work in it. */
function together(work: Work) {
  const threads = PR.threads.map((t) => ({ ...t, replies: [...t.replies] }));
  for (const { thread, reply } of work.posted) {
    const found = threads.find((t) => t.id === thread.id);
    if (found) found.replies.push(reply);
    else threads.push({ ...thread, replies: [reply] });
  }
  return {
    ...work,
    threads: threads.map((t) => ({ ...t, resolved: work.resolved[t.id] ?? t.resolved })),
    comments: [...work.comments, ...PR.comments],
    checks: PR.checks.map((c) => (work.rerun.includes(c.id) ? ranAgain(c) : c)),
  };
}

export type Review = ReturnType<typeof together>;

let work = readKept(KEY, isWork) ?? NONE;
const store = createStore(together(work));

function change(patch: Partial<Work>) {
  work = { ...work, ...patch };
  keep(KEY, work);
  store.set(together(work));
}

const toggled = (list: string[], item: string) =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

let count = 0;
const say = (body: string): Said => ({
  id: `mine-${Date.now()}-${count++}`,
  author: PR.viewer,
  role: "Reviewer",
  at: new Date().toISOString(),
  body: body.trim(),
});

const VERDICTS: Record<Verdict, string> = {
  comment: "Reviewed",
  approve: "Approved",
  "request-changes": "Requested changes",
};

/** The review as it is now. In a component, read a part of it with `useReview`. */
export const review = store.get;
export const useReview = store.use;

/** Every change you can make. Each is saved at once. */
export const act = {
  toggleViewed: (path: string) => change({ viewed: toggled(work.viewed, path) }),

  comment: (body: string) => change({ comments: [say(body), ...work.comments] }),

  reply: (thread: Thread, body: string) =>
    change({ posted: [...work.posted, { thread: { ...thread, replies: [] }, reply: say(body) }] }),

  /** Keeps a comment back, to be posted with the rest when the review is finished. */
  addToReview: (thread: Thread, body: string) =>
    change({ pending: [...work.pending, { thread: { ...thread, replies: [] }, reply: say(body) }] }),

  removeFromReview: (id: string) =>
    change({ pending: work.pending.filter((p) => p.reply.id !== id) }),

  discardReview: () => change({ pending: [] }),

  finishReview(verdict: Verdict, summary: string) {
    const many = work.pending.length;
    const left = many ? ` with ${many} comment${many === 1 ? "" : "s"}` : "";
    const words = [`**${VERDICTS[verdict]}**${left}`, summary.trim()].filter(Boolean).join("\n\n");
    change({
      posted: [...work.posted, ...work.pending],
      pending: [],
      verdict,
      comments: [say(words), ...work.comments],
    });
  },

  toggleResolved(id: string) {
    const thread = store.get().threads.find((t) => t.id === id);
    if (thread) change({ resolved: { ...work.resolved, [id]: !thread.resolved } });
  },

  rerun: (ids: string[]) => change({ rerun: [...new Set([...work.rerun, ...ids])] }),
  toggleMerged: () => change({ merged: !work.merged }),
  toggleReviewer: (name: string) => change({ reviewers: toggled(work.reviewers, name) }),
  toggleAssignee: (name: string) => change({ assignees: toggled(work.assignees, name) }),
  toggleLabel: (name: string) => change({ labels: toggled(work.labels, name) }),

  startOver: () => change(NONE),
};

/** The checks that failed, and whether merging waits for one of them. */
export function failing(checks: Check[]) {
  const failed = checks.filter((c) => c.outcome === "failure");
  return { failed, required: failed.filter((c) => c.required) };
}

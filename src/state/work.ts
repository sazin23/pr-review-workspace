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

/** The review you are about to send: kept, so a reload loses nothing. */
export interface Draft {
  verdict: Verdict;
  summary: string;
}

export interface Work {
  /** Your first visit, in milliseconds. The pull request's own times are counted from it. */
  since: number;
  viewed: string[];
  comments: Comment[];
  posted: LineComment[];
  /** Comments that wait for the review to be finished */
  pending: LineComment[];
  /** Threads you resolved (true) or opened again (false) */
  resolved: Record<string, boolean>;
  draft: Draft;
  /** What you decided. Only an approval or a request for changes is a decision. */
  verdict: Verdict | null;
  /** You have sent a review */
  reviewed: boolean;
  /** Checks you ran again, once for each time */
  rerun: string[];
  merged: boolean;
  reviewers: string[];
  assignees: string[];
  labels: string[];
}

const KEY = "margin:work:1";

const NO_DRAFT: Draft = { verdict: "comment", summary: "" };

const nothing = (): Work => ({
  since: Date.now(),
  viewed: [],
  comments: [],
  posted: [],
  pending: [],
  resolved: {},
  draft: NO_DRAFT,
  verdict: null,
  reviewed: false,
  rerun: [],
  merged: false,
  reviewers: [PR.viewer],
  assignees: [],
  labels: ["live data"],
});

const isWork = (value: unknown): value is Work =>
  typeof value === "object" &&
  value !== null &&
  Object.entries(nothing()).every(([key, like]) => {
    const kept: unknown = Reflect.get(value, key);
    return Array.isArray(like) ? Array.isArray(kept) : key === "verdict" || typeof kept === typeof like;
  });

/** A check as it stands after `times` more runs. The first may end another way; the rest end like it. */
function ranAgain(check: Check, times: number): Check {
  if (times === 0) return check;
  const { again } = check;
  const first = again ? [...check.logs, ...again.logs] : check.logs;
  const same = Array<string>(again ? times - 1 : times).fill("Ran again, with the same result");
  return { ...check, ...again, logs: [...first, ...same] };
}

/** The checks running now. Not kept: a reload stops them. */
let running: string[] = [];

function checkNow(check: Check, work: Work): Check {
  const now = ranAgain(check, work.rerun.filter((id) => id === check.id).length);
  return running.includes(check.id) ? { ...now, outcome: "running", duration: "running" } : now;
}

/** The pull request with your work in it. */
function together(work: Work) {
  const dated = <T extends { at: number }>(said: T): T => ({ ...said, at: work.since + said.at });
  const threads = PR.threads.map((t) => ({ ...t, replies: t.replies.map(dated) }));
  for (const { thread, reply } of work.posted) {
    const found = threads.find((t) => t.id === thread.id);
    if (found) found.replies.push(reply);
    else threads.push({ ...thread, replies: [reply] });
  }
  return {
    ...work,
    threads: threads.map((t) => ({ ...t, resolved: work.resolved[t.id] ?? t.resolved })),
    opened: work.since + PR.opened,
    // Newest first
    comments: [...work.comments, ...PR.comments.map(dated)].toSorted((a, b) => b.at - a.at),
    checks: PR.checks.map((c) => checkNow(c, work)),
  };
}

export type Review = ReturnType<typeof together>;

let work = readKept(KEY, isWork) ?? nothing();
keep(KEY, work); // at once, so the first visit stays the first
const store = createStore(together(work));

function change(patch: Partial<Work>) {
  work = { ...work, ...patch };
  keep(KEY, work);
  store.set(together(work));
}

/** Long enough to see that it runs, and short enough to wait for. */
const RUN_MS = 1400;

/** Shows a check as running, then with its new result. */
function run(id: string, ms: number) {
  if (running.includes(id)) return;
  const { since } = work;
  running = [...running, id];
  change({});
  setTimeout(() => {
    if (!running.includes(id) || work.since !== since) return;
    running = running.filter((r) => r !== id);
    change({ rerun: [...work.rerun, id] });
  }, ms);
}

const toggled = (list: string[], item: string) =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

let count = 0;
const say = (body: string): Said => ({
  id: `mine-${Date.now()}-${count++}`,
  author: PR.viewer,
  role: "Reviewer",
  at: Date.now(),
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

  /** What the review will say, as you write it. */
  draftReview: (patch: Partial<Draft>) => change({ draft: { ...work.draft, ...patch } }),

  finishReview() {
    const { verdict, summary } = work.draft;
    const many = work.pending.length;
    const left = many ? ` with ${many} comment${many === 1 ? "" : "s"}` : "";
    const words = [`**${VERDICTS[verdict]}**${left}`, summary.trim()].filter(Boolean).join("\n\n");
    change({
      posted: [...work.posted, ...work.pending],
      pending: [],
      draft: NO_DRAFT,
      // A plain comment leaves an earlier decision as it was
      verdict: verdict === "comment" ? work.verdict : verdict,
      reviewed: true,
      comments: [say(words), ...work.comments],
    });
  },

  toggleResolved(id: string) {
    const thread = store.get().threads.find((t) => t.id === id);
    if (thread) change({ resolved: { ...work.resolved, [id]: !thread.resolved } });
  },

  /** Runs checks again, one after the other. */
  rerun: (ids: string[]) => ids.forEach((id, i) => run(id, RUN_MS + i * 500)),
  toggleMerged: () => change({ merged: !work.merged }),
  toggleReviewer: (name: string) => change({ reviewers: toggled(work.reviewers, name) }),
  toggleAssignee: (name: string) => change({ assignees: toggled(work.assignees, name) }),
  toggleLabel: (name: string) => change({ labels: toggled(work.labels, name) }),

  startOver() {
    running = [];
    // Never the same visit twice: drafts belong to one (use-draft.ts)
    change({ ...nothing(), since: Math.max(Date.now(), work.since + 1) });
  },
};

/** The checks that failed, those running, and those merging waits for. */
export function standing(checks: Check[]) {
  const failed = checks.filter((c) => c.outcome === "failure");
  const running = checks.filter((c) => c.outcome === "running");
  return { failed, running, waiting: [...failed, ...running].filter((c) => c.required) };
}

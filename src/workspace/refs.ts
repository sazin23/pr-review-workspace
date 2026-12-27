/**
 * The pane kinds' names, and the refs to what they show. A pane that points at another builds its ref here, so no pane
 * imports another and nothing imports in a circle.
 */
import type { ObjectRef } from "jali-layout";

export const KIND = {
  overview: "overview",
  details: "details",
  comments: "comments",
  files: "files",
  diff: "diff",
  thread: "thread",
  checks: "checks",
  commits: "commits",
} as const;

export const overviewRef = (): ObjectRef => ({ kind: KIND.overview, params: {} });
export const detailsRef = (): ObjectRef => ({ kind: KIND.details, params: {} });
export const commentsRef = (): ObjectRef => ({ kind: KIND.comments, params: {} });
export const filesRef = (): ObjectRef => ({ kind: KIND.files, params: {} });
export const diffRef = (path: string): ObjectRef => ({ kind: KIND.diff, params: { path } });
export const threadRef = (id: string): ObjectRef => ({ kind: KIND.thread, params: { id } });
/** The checks, with one of them open. */
export const checksRef = (open?: string): ObjectRef => ({
  kind: KIND.checks,
  params: open ? { open } : {},
});
export const commitsRef = (): ObjectRef => ({ kind: KIND.commits, params: {} });

/** The file a ref shows, if it is a diff. */
export const pathOf = (ref: ObjectRef | undefined): string | undefined =>
  ref?.kind === KIND.diff ? String(ref.params.path) : undefined;

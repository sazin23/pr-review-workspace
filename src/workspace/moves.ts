/** The moves panes, buttons and commands make, so each is done one way wherever the person starts. */
import type { Jali, NodeId, ObjectRef } from "jali-layout";
import { fileName, inReadingOrder, nextUnresolved, nextUnviewed, noThreadId } from "../review/places";
import { PR } from "../review/pull-request";
import type { Thread } from "../review/types";
import { act, review, standing } from "../state/work";
import { look, view } from "../state/view";
import { checksRef, commentsRef, commitsRef, diffRef, pathOf, threadRef } from "./refs";

/** The panes the layouts give an id, so a move can find them whatever they show. */
export const PANE = {
  overview: "overview",
  details: "details",
  comments: "comments",
  files: "files",
  diff: "diff",
  otherDiff: "other-diff",
  thread: "thread",
  checks: "checks",
  commits: "commits",
} as const;

/** Bring an open pane to the front: out of the shelf, a tab or a fold, and focused. */
function bring(jali: Jali, id: NodeId) {
  if (jali.model().pane(id)?.where === "tucked") jali.actions.putBack(id);
  return jali.actions.focus(id);
}

/** Go to the pane that shows `ref`, or open it beside `from` (default: the focused pane) and go there. */
export function goTo(jali: Jali, ref: ObjectRef, from?: NodeId) {
  const m = jali.model();
  const open = m.paneOf(ref);
  if (open) return bring(jali, open.id);
  const source = from ?? jali.get().view.focused ?? m.panes[0]?.id;
  if (source === undefined) return undefined;
  const opened = jali.actions.openBeside(source, ref);
  // Jali leaves the focus where it was
  if (opened.ok && opened.pane) jali.actions.focus(opened.pane);
  return opened;
}

const goToPane = (jali: Jali, id: NodeId, ref: ObjectRef) =>
  jali.model().pane(id) ? bring(jali, id) : goTo(jali, ref);

export const goToChecks = (jali: Jali) => goToPane(jali, PANE.checks, checksRef());
export const goToCommits = (jali: Jali) => goToPane(jali, PANE.commits, commitsRef());
export const goToComments = (jali: Jali) => goToPane(jali, PANE.comments, commentsRef());

/** The thread to show beside a file: the one last open there, else its first unresolved one, else its first. */
export function threadFor(path: string): string {
  const { threads, pending } = review();
  const here = inReadingOrder(threads).filter((t) => t.path === path);
  const best =
    here.find((t) => t.id === view().lastThread[path]) ??
    here.find((t) => !t.resolved) ??
    here[0] ??
    pending.find((p) => p.thread.path === path)?.thread;
  return best?.id ?? noThreadId(path);
}

/** Show a thread, and its file beside it on the right line while the file list is open. */
export function goToThread(jali: Jali, thread: Thread, from?: NodeId) {
  const pane = jali.model().pane(PANE.thread);
  const ref = threadRef(thread.id);
  const shown = pane ? jali.actions.openHere(pane.id, ref) : goTo(jali, ref, from);
  // A half-written reply keeps the thread pane where it is, so the file stays with it
  if (shown?.ok === false && shown.reason !== "nothing-to-do") return;
  if (pane) bring(jali, pane.id);
  look.rememberThread(thread.path, thread.id);
  look.reveal(thread);
  selectFile(jali, thread.path);
}

/** The first open thread, else the first: where "Threads" in the overview leads. */
export function goToThreads(jali: Jali, from?: NodeId) {
  const { threads } = review();
  const thread = nextUnresolved(threads, "", 1) ?? inReadingOrder(threads)[0];
  if (thread) goToThread(jali, thread, from);
}

/** Go to a file's diff. Beside the file list, the list moves too, and the thread with it. */
export function goToFile(jali: Jali, path: string, from?: NodeId) {
  const m = jali.model();
  if (m.pane(PANE.files) && m.pane(PANE.diff)?.follows) {
    selectFile(jali, path);
    bring(jali, PANE.diff);
  } else goTo(jali, diffRef(path), from);
}

/** Ask which file to put beside this one, then show the two in the compare layout. */
export function compareWith(jali: Jali, path: string) {
  jali.dialogs.choose({
    title: `Compare ${fileName(path)} with…`,
    placeholder: "File name",
    items: PR.files.filter((f) => f.path !== path),
    label: (f) => f.name,
    hint: (f) => f.dir,
    onChoose: (f) => void compare(jali, [path, f.path]),
  });
}

async function compare(jali: Jali, paths: [string, string]) {
  if (jali.get().presetId !== "compare") {
    const switched = jali.actions.preset("compare");
    // Refused over unsaved words: go on once the person has let them go
    if (!switched.ok && !(await switched.settled)?.ok) return;
  }
  for (const path of paths) {
    const m = jali.model();
    if (m.paneOf(diffRef(path))) continue;
    const spare = [PANE.diff, PANE.otherDiff].find((id) => {
      const shown = pathOf(m.pane(id)?.ref);
      return shown !== undefined && !paths.includes(shown);
    });
    if (spare) jali.actions.openHere(spare, diffRef(path));
    else goTo(jali, diffRef(path));
  }
}

/** Move the file list to a file. The diff and the thread follow it. */
export function selectFile(jali: Jali, path: string) {
  if (jali.model().pane(PANE.files)) jali.actions.select(PANE.files, diffRef(path));
}

export function goToNextUnviewed(jali: Jali, from: string) {
  const next = nextUnviewed(review().viewed, from);
  if (next) selectFile(jali, next);
}

/** Mark a file as viewed and go on to the next one that isn't. Marking it unviewed stays put. */
export function toggleViewed(jali: Jali, path: string) {
  act.toggleViewed(path);
  if (review().viewed.includes(path)) goToNextUnviewed(jali, path);
}

export const rerunFailed = () =>
  act.rerun(standing(review().checks).failed.map((c) => c.id));

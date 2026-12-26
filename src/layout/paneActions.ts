import type { ActionResult, Jali, ObjectRef } from "jali-layout";

type AnyJali = Jali<any, any>;

/** Bring a pane that is already in the layout to the front: out of the shelf, a tab or a fold, and focused. */
function reveal(jali: AnyJali, paneId: string): ActionResult {
  if (jali.model().pane(paneId)?.where === "tucked") jali.actions.putBack(paneId);
  return jali.actions.focus(paneId);
}

/** Go to the pane that shows `ref`, or open it beside `source`. The same object never opens twice. */
export function goTo(jali: AnyJali, source: string, ref: ObjectRef): ActionResult {
  const existing = jali.model().paneOf(ref);
  return existing ? reveal(jali, existing.id) : jali.actions.openBeside(source, ref);
}

/** Go to the pane called `paneId`, whatever it shows, or open `ref` beside `source` (default: the focused pane). */
export function goToPane(
  jali: AnyJali,
  paneId: string,
  ref: ObjectRef,
  source = jali.get().view.focused ?? jali.model().panes[0]?.id,
): ActionResult {
  if (jali.model().pane(paneId)) return reveal(jali, paneId);
  return source ? goTo(jali, source, ref) : { ok: false, reason: "not-found" };
}

/** Show `ref` in the pane called `paneId` and go to it, or open it beside `source`. */
export function showIn(
  jali: AnyJali,
  paneId: string,
  ref: ObjectRef,
  source: string,
): ActionResult {
  if (!jali.model().pane(paneId)) return goTo(jali, source, ref);
  const shown = jali.actions.openHere(paneId, ref);
  reveal(jali, paneId);
  return shown;
}

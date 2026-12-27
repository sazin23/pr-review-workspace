/** What the person is writing in a pane, until they send it. */
import { usePaneState } from "jali-layout/react";
import { useReview } from "./work";

/**
 * Jali keeps it through folds, layouts and reloads. It belongs to this visit's review, so starting over leaves none
 * behind, not even in a pane that isn't on screen.
 */
export function useDraft(): [string, (text: string) => void] {
  const since = useReview((r) => r.since);
  const [draft, setDraft] = usePaneState("draft", { since, text: "" });
  return [draft.since === since ? draft.text : "", (text) => setDraft({ since, text })];
}

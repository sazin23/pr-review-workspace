/** A check's outcome, as an icon. */
import { CheckCircleFillIcon, SkipIcon, XCircleFillIcon } from "@primer/octicons-react";

const LOOK = {
  success: { Icon: CheckCircleFillIcon, tone: "good", word: "passed" },
  failure: { Icon: XCircleFillIcon, tone: "bad", word: "failed" },
  skipped: { Icon: SkipIcon, tone: "muted", word: "skipped" },
};

/** How a check ended: a shape and a colour, and a word for a screen reader. */
export function OutcomeIcon({ outcome, size = 14 }: { outcome: keyof typeof LOOK; size?: number }) {
  const { Icon, tone, word } = LOOK[outcome];
  return <Icon size={size} className={`tone-${tone}`} aria-label={word} />;
}

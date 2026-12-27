/** A button that copies. */
import { useEffect, useState } from "react";
import { CheckIcon, CopyIcon } from "@primer/octicons-react";

/** Copies `text`, and shows a tick for a moment. `what` names it: "Copy the branch name". */
export function CopyButton({ text, what }: { text: string; what: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1400);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <button
      type="button"
      className="icon-btn"
      aria-label={copied ? "Copied" : what}
      title={what}
      onClick={() => {
        navigator.clipboard.writeText(text).then(
          () => setCopied(true),
          () => setCopied(false),
        );
      }}
    >
      {copied ? <CheckIcon size={14} className="tone-good" /> : <CopyIcon size={14} />}
    </button>
  );
}

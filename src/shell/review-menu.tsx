/** Your review: the comments that wait for it, a verdict and a summary, sent together. */
import { useState } from "react";
import { TriangleDownIcon } from "@primer/octicons-react";
import { useJali } from "jali-layout/react";
import { fileName } from "../review/places";
import type { Verdict } from "../review/types";
import { look, useView } from "../state/view";
import { act, useReview, type LineComment } from "../state/work";
import { usePopover } from "../ui/lib/use-popover";
import { goToThread } from "../workspace/moves";

const VERDICTS: { id: Verdict; name: string; words: string }[] = [
  { id: "comment", name: "Comment", words: "Say what you think, without a verdict." },
  { id: "approve", name: "Approve", words: "This can be merged." },
  { id: "request-changes", name: "Request changes", words: "Something has to change first." },
];

function Waiting({ pending, onOpen }: { pending: LineComment[]; onOpen(comment: LineComment): void }) {
  return (
    <ul className="waiting" aria-label="Comments that wait for your review">
      {pending.map((comment) => (
        <li key={comment.reply.id}>
          <button type="button" onClick={() => onOpen(comment)}>
            <span className="mono">
              {fileName(comment.thread.path)}:{comment.thread.line}
            </span>
            <span className="waiting-words">{comment.reply.body}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Discarding asks once more, on the same button. */
function Discard() {
  const [sure, setSure] = useState(false);
  return (
    <button
      type="button"
      className="link-btn"
      onBlur={() => setSure(false)}
      onClick={() => (sure ? act.discardReview() : setSure(true))}
    >
      {sure ? "Really discard them?" : "Discard comments"}
    </button>
  );
}

export function ReviewMenu() {
  const jali = useJali();
  const pending = useReview((r) => r.pending);
  const { verdict, summary } = useReview((r) => r.draft);
  const open = useView((v) => v.finishing);
  const { close, button, around } = usePopover(open, look.finish);
  const empty = verdict !== "approve" && pending.length === 0 && !summary.trim();

  const send = () => {
    act.finishReview();
    close();
  };

  return (
    <div {...around}>
      <button
        ref={button}
        type="button"
        className="btn btn-primary"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => look.finish(!open)}
      >
        {pending.length ? "Finish review" : "Review"}
        {pending.length ? <span className="counter">{pending.length}</span> : <TriangleDownIcon size={12} />}
      </button>
      {open ? (
        <div className="popover" role="dialog" aria-label="Your review">
          <h2>Your review</h2>
          {pending.length ? (
            <Waiting
              pending={pending}
              onOpen={({ thread }) => {
                look.finish(false);
                goToThread(jali, thread);
              }}
            />
          ) : null}
          <textarea
            autoFocus
            className="field"
            aria-label="Summary"
            placeholder="Sum it up"
            value={summary}
            onChange={(e) => act.draftReview({ summary: e.target.value })}
          />
          {VERDICTS.map(({ id, name, words }) => (
            <label key={id} className="verdict">
              <input type="radio" name="verdict" checked={verdict === id} onChange={() => act.draftReview({ verdict: id })} />
              <span>
                <strong>{name}</strong>
                <span className="soft">{words}</span>
              </span>
            </label>
          ))}
          <div className="spread">
            {pending.length ? <Discard /> : <span className="soft">It stays on this device</span>}
            <button type="button" className="btn btn-primary" disabled={empty} onClick={send}>
              Send review
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

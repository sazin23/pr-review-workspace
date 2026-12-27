/** One thing a person said: a comment, or a reply in a thread. */
import type { ReactNode } from "react";
import type { Said as SaidBy } from "../../review/types";
import { Avatar } from "../atoms/avatar";
import { RichText } from "../atoms/rich-text";
import { when } from "../lib/time";
import "./said.css";

/** Something someone wrote: who, when, and the words. `pending` marks one of yours that nobody else sees yet. */
export function Said({
  said,
  pending = false,
  action,
}: {
  said: SaidBy;
  pending?: boolean;
  action?: ReactNode;
}) {
  return (
    <article className="said" data-pending={pending || undefined}>
      <header className="said-head">
        <Avatar name={said.author} />
        <strong>{said.author}</strong>
        <span className="chip">{pending ? "Pending" : said.role}</span>
        {pending ? null : <span className="said-when">{when(said.at)}</span>}
        {action}
      </header>
      <p className="said-body">
        <RichText>{said.body}</RichText>
      </p>
    </article>
  );
}

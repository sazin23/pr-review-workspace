/** Thread: the talk about one line. Beside the file list it follows, and shows the selected file's own thread. */
import { useEffect, useRef } from "react";
import { CheckIcon, ChevronDownIcon, ChevronUpIcon, TrashIcon } from "@primer/octicons-react";
import { keyHint } from "jali-layout";
import {
  definePane,
  useCommands,
  useJali,
  useUnsaved,
  type PaneProps,
} from "jali-layout/react";
import { codeAt, fileName, inReadingOrder, nextUnresolved, readThreadId } from "../../review/places";
import type { Thread as ThreadOf } from "../../review/types";
import { PR } from "../../review/pull-request";
import { useDraft } from "../../state/use-draft";
import { look } from "../../state/view";
import { act, useReview } from "../../state/work";
import { highlight } from "../../ui/lib/highlight";
import { Composer } from "../../ui/molecules/composer";
import { Said } from "../../ui/molecules/said";
import { paneIcons } from "../../workspace/icons";
import { goToThread, threadFor } from "../../workspace/moves";
import { KIND } from "../../workspace/refs";
import "./thread.css";

const at = ({ path, line }: ThreadOf) => `${fileName(path)}:${line}`;

/** How many threads are open, and the way to the next and the last. */
function Steps({ id }: { id: string }) {
  const jali = useJali();
  const threads = useReview((r) => r.threads);
  const open = threads.filter((t) => !t.resolved).length;
  const step = (by: 1 | -1) => {
    const next = nextUnresolved(threads, id, by);
    if (next) goToThread(jali, next);
  };
  const none = !nextUnresolved(threads, id, 1) && "No other thread is open";

  useCommands([
    { id: "next", title: "Go to the next open thread", disabled: none, run: () => step(1) },
    { id: "previous", title: "Go to the previous open thread", disabled: none, run: () => step(-1) },
  ]);

  return (
    <div className="spread">
      <span className="soft">{open === 0 ? "All threads resolved" : `${open} open`}</span>
      <div className="actions">
        <button type="button" className="icon-btn" aria-label="Previous open thread" disabled={!!none} onClick={() => step(-1)}>
          <ChevronUpIcon size={15} />
        </button>
        <button type="button" className="icon-btn" aria-label="Next open thread" disabled={!!none} onClick={() => step(1)}>
          <ChevronDownIcon size={15} />
        </button>
      </div>
    </div>
  );
}

/** Every thread in the pull request, so none is more than a press away. */
function AllThreads({ id }: { id: string }) {
  const jali = useJali();
  const threads = useReview((r) => r.threads);
  return (
    <section className="all-threads" aria-label="All threads">
      <h3>All threads</h3>
      {inReadingOrder(threads).map((t) => (
        <button
          key={t.id}
          type="button"
          className="file-chip mono"
          aria-current={t.id === id || undefined}
          title={t.path}
          onClick={() => goToThread(jali, t)}
        >
          {at(t)}
          {t.resolved ? <CheckIcon size={12} className="tone-good" aria-label="resolved" /> : null}
        </button>
      ))}
    </section>
  );
}

function Reply({ thread }: { thread: ThreadOf }) {
  const [draft, setDraft] = useDraft();
  const reviewing = useReview((r) => r.pending.length > 0);
  const written = draft.trim().length > 0;
  useUnsaved(written && "a reply you haven't sent");

  const send = (how: "now" | "review") => {
    if (!written) return;
    if (how === "now") act.reply(thread, draft);
    else act.addToReview(thread, draft);
    setDraft("");
  };
  // Once a review is under way, a comment goes into it unless the person says otherwise
  const first = reviewing ? "review" : "now";
  const second = reviewing ? "now" : "review";
  const words = { now: reviewing ? "Reply now" : "Reply", review: reviewing ? "Add to review" : "Start a review" };
  const waiting = !written && "Write a reply first";

  useCommands([
    { id: "send", title: words[first], keys: keyHint("Mod+Enter"), disabled: waiting, run: () => send(first) },
    { id: "other", title: words[second], disabled: waiting, run: () => send(second) },
  ]);

  return (
    <Composer
      label="Write a reply"
      value={draft}
      note={written ? "Kept until you send it" : "It stays on this device"}
      onChange={setDraft}
      onSend={() => send(first)}
    >
      <button type="button" className="btn" disabled={!written} onClick={() => send(second)}>
        {words[second]}
      </button>
      <button type="button" className="btn btn-primary" disabled={!written} onClick={() => send(first)}>
        {words[first]}
      </button>
    </Composer>
  );
}

/** The line the thread is on, between its neighbours, coloured as in the diff. */
function Excerpt({ thread }: { thread: ThreadOf }) {
  const language = PR.files.find((f) => f.path === thread.path)?.language ?? "text";
  const lines = codeAt(thread);
  // What every line is indented by says nothing here, and the pane is narrow
  const indent = Math.min(...lines.filter((l) => l.content.trim()).map((l) => l.content.search(/\S/)));
  return (
    <div className="excerpt code-box mono" role="group" aria-label={`The code at line ${thread.line}`}>
      {lines.map(({ number, content }) => (
        <div key={number} className="excerpt-line" data-here={number === thread.line || undefined}>
          <span className="excerpt-number">{number}</span>
          <span className="excerpt-code">{highlight(content.slice(indent), language)}</span>
        </div>
      ))}
    </div>
  );
}

/** Once a thread is resolved: the next one, or the review when none is left. */
function WhatNext({ id }: { id: string }) {
  const jali = useJali();
  const threads = useReview((r) => r.threads);
  const next = nextUnresolved(threads, id, 1);
  return (
    <div className="next spread">
      <span>{next ? "Resolved" : "Every thread is resolved"}</span>
      <button type="button" className="btn btn-sm" onClick={() => (next ? goToThread(jali, next) : look.finish(true))}>
        {next ? `Go on to ${at(next)}` : "Finish review"}
      </button>
    </div>
  );
}

function Talk({ thread, posted }: { thread: ThreadOf; posted: boolean }) {
  const pending = useReview((r) => r.pending);
  const waiting = pending.filter((p) => p.thread.id === thread.id);
  const resolve = () => act.toggleResolved(thread.id);
  const words = thread.resolved ? "Open again" : "Resolve";
  useCommands([
    { id: "resolve", title: `${words} this thread`, disabled: !posted && "Nobody has written in it", run: resolve },
  ]);
  return (
    <>
      <div className="spread">
        <h3 className="mono" title={thread.path}>
          {at(thread)}
        </h3>
        {posted ? (
          <button type="button" className="btn btn-sm" onClick={resolve}>
            {words}
          </button>
        ) : null}
      </div>
      {thread.resolved ? <WhatNext id={thread.id} /> : null}
      <Excerpt thread={thread} />
      {thread.replies.map((said) => (
        <Said key={said.id} said={said} />
      ))}
      {waiting.map(({ reply }) => (
        <Said
          key={reply.id}
          said={reply}
          pending
          action={
            <button type="button" className="icon-btn" aria-label="Remove this pending comment" onClick={() => act.removeFromReview(reply.id)}>
              <TrashIcon size={14} />
            </button>
          }
        />
      ))}
      <Reply thread={thread} />
    </>
  );
}

const params = { id: String };

function Thread({ params: { id } }: PaneProps<typeof params>) {
  const posted = useReview((r) => r.threads.find((t) => t.id === id));
  const waiting = useReview((r) => r.pending.find((p) => p.thread.id === id)?.thread);
  const { thread: started, fileWithout } = readThreadId(id);
  const thread = posted ?? waiting ?? started;

  // Another thread starts at its top, not where the last one was scrolled to
  const body = useRef<HTMLDivElement>(null);
  const shown = useRef(id);
  useEffect(() => {
    if (shown.current !== id) body.current?.scrollTo({ top: 0 });
    shown.current = id;
  }, [id]);

  return (
    <div ref={body} className="pane-body pane-scroll">
      <Steps id={id} />
      {thread ? (
        <Talk thread={thread} posted={!!posted} />
      ) : (
        <p className="empty">
          {fileWithout
            ? `No threads in ${fileName(fileWithout)} yet. Choose a line in the diff to start one.`
            : "This thread isn't here. It may belong to another pull request."}
        </p>
      )}
      <AllThreads id={id} />
    </div>
  );
}

export const threadPane = definePane(KIND.thread, {
  params,
  // Beside the file list, the thread follows the file
  follow: (selected) =>
    selected.kind === KIND.diff ? { id: threadFor(String(selected.params.path)) } : undefined,
  title: "Thread",
  icon: paneIcons.thread,
  width: { min: 270, comfortable: 330, max: 480 },
  height: { min: 200 },
  Component: Thread,
});

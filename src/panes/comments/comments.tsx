/** Comments: what people say about the whole change, and a place to add to it. */
import { keyHint } from "jali-layout";
import { definePane, useCommands, useJali, usePaneState, useUnsaved } from "jali-layout/react";
import { PR } from "../../review/pull-request";
import type { Comment } from "../../review/types";
import { useDraft } from "../../state/use-draft";
import { act, useReview } from "../../state/work";
import { Composer } from "../../ui/molecules/composer";
import { Said } from "../../ui/molecules/said";
import { paneIcons } from "../../workspace/icons";
import { goToThread } from "../../workspace/moves";
import { KIND } from "../../workspace/refs";

const FILTERS = {
  all: { label: "All", empty: "Nobody has said anything yet." },
  mine: { label: "Mine", empty: "You haven't said anything yet." },
} as const;
type Filter = keyof typeof FILTERS;

function ThreadLink({ id }: { id: string }) {
  const jali = useJali();
  const thread = useReview((r) => r.threads.find((t) => t.id === id));
  if (!thread) return null;
  return (
    <button type="button" className="link-btn" onClick={() => goToThread(jali, thread)}>
      Open thread
    </button>
  );
}

function Comments() {
  // Pane state, not params: a changed param is another object to Jali, which would ask about the draft
  const [filter, setFilter] = usePaneState<Filter>("filter", "all");
  const [oldestFirst, setOldestFirst] = usePaneState("oldest-first", false);
  const [draft, setDraft] = useDraft();
  const comments = useReview((r) => r.comments);
  const written = draft.trim().length > 0;
  useUnsaved(written && "a comment you haven't sent");

  const send = () => {
    if (!written) return;
    act.comment(draft);
    setDraft("");
  };

  useCommands([
    {
      id: "send",
      title: "Send your comment",
      keys: keyHint("Mod+Enter"),
      disabled: !written && "Write a comment first",
      run: send,
    },
    {
      id: "order",
      title: oldestFirst ? "Newest comments first" : "Oldest comments first",
      run: () => setOldestFirst(!oldestFirst),
    },
  ]);

  const mine = (c: Comment) => c.author === PR.viewer;
  const shown = comments.filter((c) => filter === "all" || mine(c));

  return (
    <div className="pane-body">
      <Composer
        label="Leave a comment"
        value={draft}
        note={written ? "Kept until you send it" : "It stays on this device"}
        onChange={setDraft}
        onSend={send}
      >
        <button type="button" className="btn btn-primary" disabled={!written} onClick={send}>
          Comment
        </button>
      </Composer>
      <div className="spread">
        <div className="segmented" role="group" aria-label="Whose comments">
          {(Object.keys(FILTERS) as Filter[]).map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {FILTERS[f].label}
            </button>
          ))}
        </div>
        <button type="button" className="link-btn" onClick={() => setOldestFirst(!oldestFirst)}>
          {oldestFirst ? "Oldest first" : "Newest first"}
        </button>
      </div>
      {(oldestFirst ? shown.toReversed() : shown).map((c) => (
        <Said key={c.id} said={c} action={c.threadId ? <ThreadLink id={c.threadId} /> : null} />
      ))}
      {shown.length === 0 ? <p className="empty">{FILTERS[filter].empty}</p> : null}
    </div>
  );
}

export const commentsPane = definePane(KIND.comments, {
  title: "Comments",
  icon: paneIcons.comments,
  width: { min: 300, comfortable: 480 },
  height: { min: 220 },
  Component: Comments,
});

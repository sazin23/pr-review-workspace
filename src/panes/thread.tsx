import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  CheckCircleFillIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CommentIcon,
  FileIcon,
  TrashIcon,
} from "@primer/octicons-react";
import { keyHint } from "jali-layout";
import {
  definePane,
  useActivity,
  useCommands,
  useJali,
  usePaneState,
  useUnsaved,
  type PaneProps,
} from "jali-layout/react";
import { paneIcons } from "../icons/githubIcons";
import { useWorkspaceStore, workspaceStore } from "../store/workspaceStore";
import {
  goToThread,
  inReadingOrder,
  nextUnresolved,
  threadIdForFile,
} from "../layout/reviewFlow";
import { fileOfThreadId, threadFromLineId } from "../utils/lineThread";
import { RichText } from "../components/RichText";
import { when } from "../utils/time";

export const threadParams = {
  repo: String,
  number: Number,
  threadId: String,
};

function ThreadPane({ params, node }: PaneProps<typeof threadParams>) {
  const jali = useJali();
  const threads = useWorkspaceStore((s) => s.threads);
  const postedThread = threads.find((t) => t.id === params.threadId);
  const pending = useWorkspaceStore((s) => s.work.pending);
  const waiting = pending.filter((p) => p.thread.id === params.threadId);
  const threadItem =
    postedThread ?? waiting[0]?.thread ?? threadFromLineId(params.threadId);
  const reviewing = pending.length > 0;
  const emptyFile = fileOfThreadId(params.threadId);
  const unresolved = threads.filter((t) => !t.resolved).length;
  const goToUnresolved = (step: 1 | -1) => {
    const next = nextUnresolved(threads, params.threadId, step);
    if (next) goToThread(jali, node.id, next);
  };
  const noneLeft = !nextUnresolved(threads, params.threadId, 1) && "No other unresolved threads";
  // Kept by Jali: survives folds, layout switches and reloads, and is cleared on discard
  const [draft, setDraft] = usePaneState("draft", "");
  const [composerTab, setComposerTab] = useState<"write" | "preview">("write");

  // Another thread starts at its top, not where the last one was scrolled to
  const bodyRef = useRef<HTMLDivElement>(null);
  const shownId = useRef(params.threadId);
  useEffect(() => {
    if (shownId.current === params.threadId) return;
    shownId.current = params.threadId;
    let el = bodyRef.current?.parentElement;
    while (el && !el.matches(".jali-pane")) {
      el.scrollTop = 0;
      el = el.parentElement;
    }
  }, [params.threadId]);

  const dirty = draft.trim().length > 0;
  useUnsaved(dirty && "an unsaved review thread reply");
  useActivity(dirty ? "needs-you" : undefined);

  const send = (how: "post" | "review") => {
    if (!threadItem || !draft.trim()) return;
    if (how === "review") workspaceStore.addToReview(threadItem, draft);
    else workspaceStore.addThreadReply(threadItem, draft);
    setDraft("");
    setComposerTab("write");
  };
  // Once a review is under way, comments go into it unless the person says otherwise
  const submitReply = () => send(reviewing ? "review" : "post");
  const notReady = !threadItem ? "Thread not found" : dirty ? false : "Write a reply first";

  useCommands([
    {
      id: "thread.reply",
      title: reviewing ? "Add comment to your review" : "Post reply to review thread",
      keys: keyHint("Mod+Enter"),
      disabled: notReady,
      run: submitReply,
    },
    {
      id: "thread.other-way",
      title: reviewing ? "Post reply now, outside your review" : "Start a review with this comment",
      disabled: notReady,
      run: () => send(reviewing ? "post" : "review"),
    },
    {
      id: "thread.next-unresolved",
      title: "Go to the next unresolved thread",
      disabled: noneLeft,
      run: () => goToUnresolved(1),
    },
    {
      id: "thread.previous-unresolved",
      title: "Go to the previous unresolved thread",
      disabled: noneLeft,
      run: () => goToUnresolved(-1),
    },
    {
      id: "thread.toggle-resolve",
      title: threadItem?.resolved ? "Unresolve conversation" : "Resolve conversation",
      disabled: postedThread ? false : "Post a comment first",
      run: () => {
        if (postedThread) workspaceStore.toggleThreadResolved(postedThread.id);
      },
    },
  ]);

  const nav = (
    <div className="thread-nav">
      <span className="meta-empty">
        {unresolved === 0 ? "No unresolved threads" : `${unresolved} unresolved`}
      </span>
      <span className="thread-nav-buttons">
        <button
          type="button"
          className="gh-strip-icon-btn"
          aria-label="Previous unresolved thread"
          title="Previous unresolved thread"
          disabled={!!noneLeft}
          onClick={() => goToUnresolved(-1)}
        >
          <ChevronUpIcon size={14} />
        </button>
        <button
          type="button"
          className="gh-strip-icon-btn"
          aria-label="Next unresolved thread"
          title="Next unresolved thread"
          disabled={!!noneLeft}
          onClick={() => goToUnresolved(1)}
        >
          <ChevronDownIcon size={14} />
        </button>
      </span>
    </div>
  );

  const allThreads = threads.length > 0 && (
    <div className="meta-section" style={{ borderBottom: 0, paddingBottom: 0 }}>
      <div className="meta-section-head">
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
          <CommentIcon size={13} /> All threads in this PR ({threads.length})
        </span>
      </div>
      <div className="meta-chips">
        {inReadingOrder(threads).map((t) => (
          <button
            key={t.id}
            type="button"
            className="thread-chip mono"
            aria-current={t.id === params.threadId ? "true" : undefined}
            title={t.path}
            onClick={() => goToThread(jali, node.id, t)}
          >
            {t.path.split("/").pop()}:{t.line}
            {t.resolved && (
              <CheckIcon size={12} className="gh-icon-success" aria-label="resolved" />
            )}
          </button>
        ))}
      </div>
    </div>
  );

  if (!threadItem) {
    return (
      <div ref={bodyRef} className="pane-body">
        {nav}
        <p className="meta-empty">
          {emptyFile
            ? `No threads in ${emptyFile.split("/").pop()} yet. Hover over a line in the diff and choose + to start one.`
            : "This review thread was not found."}
        </p>
        {dirty && (
          <textarea
            aria-label="Your unsent reply"
            className="composer-textarea"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
        )}
        {allThreads}
      </div>
    );
  }

  const onComposerKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      submitReply();
    }
  };

  const fileName = threadItem.path.split("/").pop() ?? threadItem.path;

  return (
    <div ref={bodyRef} className="pane-body">
      {nav}
      <div className="comments-toolbar">
        <div>
          <div
            style={{ fontWeight: 600, fontSize: 13, display: "flex", alignItems: "center", gap: 6 }}
            className="mono"
          >
            <FileIcon size={14} className="gh-icon-muted" />
            <span>
              {fileName}:{threadItem.line}
            </span>
          </div>
          <div className="meta-empty mono thread-path">
            {threadItem.path}
          </div>
        </div>
        {postedThread && (
          <button
            type="button"
            className="gh-btn gh-btn-sm"
            onClick={() => workspaceStore.toggleThreadResolved(threadItem.id)}
          >
            {threadItem.resolved ? "Unresolve conversation" : "Resolve conversation"}
          </button>
        )}
      </div>

      {threadItem.resolved && (
        <div className="thread-resolved-banner">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <CheckCircleFillIcon size={14} />
            This conversation was marked as resolved.
          </span>
          <button
            type="button"
            className="pr-link-btn"
            onClick={() => workspaceStore.toggleThreadResolved(threadItem.id)}
          >
            Reopen
          </button>
        </div>
      )}

      <pre
        className="thread-code-preview mono"
        tabIndex={0}
        role="region"
        aria-label="Commented code"
      >
        {threadItem.codeContext.join("\n")}
      </pre>

      <div className="timeline-list">
        {threadItem.replies.length === 0 && waiting.length === 0 ? (
          <div className="meta-empty">
            Start a new inline review comment on line {threadItem.line}.
          </div>
        ) : (
          threadItem.replies.map((reply) => (
            <div key={reply.id} className="timeline-item">
              <div className="timeline-item-head">
                <span className="timeline-item-author">
                  <span
                    className={`gh-avatar gh-avatar-sm ${
                      reply.role === "Reviewer" ? "gh-avatar-reviewer" : ""
                    }`}
                  >
                    {reply.author.slice(0, 2).toUpperCase()}
                  </span>
                  {reply.author}
                  {reply.role && <span className="timeline-role-badge">{reply.role}</span>}
                </span>
                <span>{when(reply.createdAt)}</span>
              </div>
              <div className="timeline-item-body"><RichText>{reply.body}</RichText></div>
            </div>
          ))
        )}
        {waiting.map(({ reply }) => (
          <div key={reply.id} className="timeline-item" data-pending="true">
            <div className="timeline-item-head">
              <span className="timeline-item-author">
                <span className="gh-avatar gh-avatar-sm">
                  {reply.author.slice(0, 2).toUpperCase()}
                </span>
                {reply.author}
                <span className="timeline-role-badge pending-badge">Pending</span>
              </span>
              <button
                type="button"
                className="gh-inline-icon-btn"
                aria-label="Remove this pending comment"
                title="Remove this pending comment"
                onClick={() => workspaceStore.removeFromReview(reply.id)}
              >
                <TrashIcon size={13} />
              </button>
            </div>
            <div className="timeline-item-body"><RichText>{reply.body}</RichText></div>
          </div>
        ))}
      </div>

      <div className="composer-box">
        <div className="composer-tabs-bar">
          <div className="composer-tabs" role="tablist" aria-label="Reply editor mode">
            <button
              type="button"
              role="tab"
              aria-selected={composerTab === "write"}
              className="composer-tab"
              onClick={() => setComposerTab("write")}
            >
              Write
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={composerTab === "preview"}
              className="composer-tab"
              onClick={() => setComposerTab("preview")}
            >
              Preview
            </button>
          </div>
        </div>
        {composerTab === "write" ? (
          <textarea
            aria-label="Reply to review thread"
            className="composer-textarea"
            placeholder="Write a reply..."
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onComposerKeyDown}
          />
        ) : (
          <div className="composer-preview">
            {draft.trim() ? <RichText>{draft}</RichText> : "Nothing to preview"}
          </div>
        )}
        <div className="composer-footer">
          <span>{dirty ? "Unsaved reply draft" : "Markdown supported"}</span>
          <div className="composer-actions">
            <button
              type="button"
              className="gh-btn gh-btn-sm"
              disabled={!dirty}
              onClick={() => send(reviewing ? "post" : "review")}
            >
              {reviewing ? "Reply now" : "Start a review"}
            </button>
            <button
              type="button"
              className="gh-btn gh-btn-primary gh-btn-sm"
              disabled={!dirty}
              onClick={submitReply}
            >
              {reviewing ? "Add to review" : "Reply"}
            </button>
          </div>
        </div>
      </div>

      {allThreads}
    </div>
  );
}

export const thread = definePane("thread", {
  params: threadParams,
  // Beside the file list, show the selected file's own thread
  follow: ({ params }) => ({
    repo: params.repo,
    number: params.number,
    threadId: threadIdForFile(String(params.path)),
  }),
  title: ({ threadId }) => {
    const file = fileOfThreadId(threadId);
    if (file) return `Threads · ${file.split("/").pop()}`;
    const started = threadFromLineId(threadId);
    return started
      ? `Thread · ${started.path.split("/").pop()}:${started.line}`
      : `Thread · ${threadId.replace(/^thread-/, "")}`;
  },
  icon: paneIcons.thread,
  width: { min: 260, comfortable: 320, max: 460 },
  height: { min: 200 },
  Component: ThreadPane,
});

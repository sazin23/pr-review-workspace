import { useState, type KeyboardEvent } from "react";
import {
  CheckCircleFillIcon,
  CommentIcon,
  FileIcon,
} from "@primer/octicons-react";
import { keyHint } from "jali-layout";
import {
  definePane,
  useActivity,
  useCommands,
  usePaneState,
  useUnsaved,
  type PaneProps,
} from "jali-layout/react";
import { paneIcons } from "../icons/githubIcons";
import { useWorkspaceStore, workspaceStore } from "../store/workspaceStore";
import { threadFromLineId } from "../utils/lineThread";

export const threadParams = {
  repo: String,
  number: Number,
  threadId: String,
};

function ThreadPane({ params }: PaneProps<typeof threadParams>) {
  const threads = useWorkspaceStore((s) => s.threads);
  const postedThread = threads.find((t) => t.id === params.threadId);
  const threadItem = postedThread ?? threadFromLineId(params.threadId);
  // Kept by Jali: survives folds, layout switches and reloads, and is cleared on discard
  const [draft, setDraft] = usePaneState("draft", "");
  const [composerTab, setComposerTab] = useState<"write" | "preview">("write");

  const dirty = draft.trim().length > 0;
  useUnsaved(dirty && "an unsaved review thread reply");
  useActivity(dirty ? "needs-you" : undefined);

  const submitReply = () => {
    if (!threadItem || !draft.trim()) return;
    workspaceStore.addThreadReply(threadItem, draft);
    setDraft("");
    setComposerTab("write");
  };

  useCommands([
    {
      id: "thread.reply",
      title: "Post reply to review thread",
      keys: keyHint("Mod+Enter"),
      disabled: !threadItem ? "Thread not found" : dirty ? false : "Write a reply first",
      run: submitReply,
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

  if (!threadItem) {
    return (
      <div className="pane-body">
        <p className="meta-empty">This review thread was not found.</p>
        {dirty && (
          <textarea
            aria-label="Your unsent reply"
            className="composer-textarea"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
        )}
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
    <div className="pane-body">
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
        {threadItem.replies.length === 0 ? (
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
                <span>{reply.createdAt}</span>
              </div>
              <div className="timeline-item-body">{reply.body}</div>
            </div>
          ))
        )}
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
            {draft.trim() || "Nothing to preview"}
          </div>
        )}
        <div className="composer-footer">
          <span>{dirty ? "Unsaved reply draft" : "Markdown supported"}</span>
          <div className="composer-actions">
            <button
              type="button"
              className="gh-btn gh-btn-primary gh-btn-sm"
              disabled={!dirty}
              onClick={submitReply}
            >
              Reply
            </button>
          </div>
        </div>
      </div>

      {threads.length > 1 && (
        <div className="meta-section" style={{ borderBottom: 0, paddingBottom: 0 }}>
          <div className="meta-section-head">
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
              <CommentIcon size={13} /> Other threads in this PR ({threads.length})
            </span>
          </div>
          <div className="meta-chips">
            {threads.map((t) => (
              <span
                key={t.id}
                className="timeline-role-badge mono"
                style={{
                  background: t.id === threadItem.id ? "var(--gh-accent-subtle)" : undefined,
                  color: t.id === threadItem.id ? "var(--gh-accent)" : undefined,
                }}
              >
                {t.path.split("/").pop()}:{t.line}
                {t.resolved ? " ✓" : ""}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export const thread = definePane("thread", {
  params: threadParams,
  title: ({ threadId }) => {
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

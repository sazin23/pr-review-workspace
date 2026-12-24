import { useMemo, useState, type KeyboardEvent } from "react";
import {
  BoldIcon,
  CheckIcon,
  CodeIcon,
  CopyIcon,
  FilterIcon,
  GitCommitIcon,
  GitPullRequestClosedIcon,
  HeadingIcon,
  ItalicIcon,
  LinkIcon,
  ListOrderedIcon,
  ListUnorderedIcon,
  MentionIcon,
  PaperclipIcon,
  QuoteIcon,
  SortDescIcon,
  TasklistIcon,
} from "@primer/octicons-react";
import { keyHint, oneOf, optional } from "jali-layout";
import {
  definePane,
  useActivity,
  useCommands,
  useJali,
  usePaneState,
  useUnsaved,
  type PaneProps,
} from "jali-layout/react";
import { PR_FIXTURE } from "../data/prFixture";
import { paneIcons } from "../icons/githubIcons";
import {
  commentsDraftKey,
  useWorkspaceStore,
  workspaceStore,
} from "../store/workspaceStore";
import { commitList } from "./commitList";
import { thread } from "./thread";

export const commentsFeedParams = {
  repo: String,
  number: Number,
  filter: optional(oneOf("all", "unresolved", "mine")),
};

function CommentsFeedPane({
  params,
  openHere,
  openBeside,
}: PaneProps<typeof commentsFeedParams>) {
  const jali = useJali();
  const activeFilter = params.filter ?? "all";
  const [sortOrder, setSortOrder] = usePaneState<"newest" | "oldest">("sort", "newest");
  const [composerTab, setComposerTab] = useState<"write" | "preview">("write");
  const [copiedSha, setCopiedSha] = useState<string | null>(null);

  const draftKey = commentsDraftKey(params.repo, params.number);
  const draft = useWorkspaceStore((s) => s.drafts[draftKey] ?? "");
  const comments = useWorkspaceStore((s) => s.comments);
  const prState = useWorkspaceStore((s) => s.meta.prState);

  const dirty = draft.trim().length > 0;
  useUnsaved(dirty && "an unsaved PR comment draft");
  useActivity(dirty ? "needs-you" : undefined);

  const submitComment = () => {
    if (!draft.trim()) return;
    workspaceStore.addComment(draft, params.repo, params.number);
    setComposerTab("write");
  };

  useCommands([
    {
      id: "comments.post",
      title: "Post pull request comment",
      keys: keyHint("Mod+Enter"),
      disabled: dirty ? false : "Write a comment first",
      run: submitComment,
    },
    {
      id: "comments.toggle-sort",
      title: sortOrder === "newest" ? "Sort comments oldest first" : "Sort comments newest first",
      run: () => setSortOrder((s) => (s === "newest" ? "oldest" : "newest")),
    },
  ]);

  const filteredComments = useMemo(() => {
    const base = comments.filter((c) => {
      if (activeFilter === "unresolved") return !c.resolved;
      if (activeFilter === "mine") return c.mine;
      return true;
    });
    return sortOrder === "newest" ? base : [...base].reverse();
  }, [comments, activeFilter, sortOrder]);

  const setFilter = (next: "all" | "unresolved" | "mine") => {
    if (next === activeFilter) return;
    openHere(commentsFeed({ ...params, filter: next }));
  };

  const insertSnippet = (snippet: string) => {
    workspaceStore.setDraft(draftKey, draft ? `${draft} ${snippet}` : snippet);
  };

  const onComposerKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      submitComment();
    }
  };

  const openThreadById = (threadId: string) => {
    const ref = thread({ repo: params.repo, number: params.number, threadId });
    const existing = jali.model().pane("thread-active");
    if (existing) {
      jali.actions.openHere(existing.id, ref);
      jali.actions.focus(existing.id);
    } else {
      openBeside(ref);
    }
  };

  const focusCommit = (sha: string) => {
    const ref = commitList({ repo: params.repo, number: params.number, sha });
    const existing = jali.model().pane("commits");
    if (existing) {
      if (existing.where === "tucked") jali.actions.putBack(existing.id);
      jali.actions.openHere(existing.id, ref);
      jali.actions.focus(existing.id);
    } else {
      openBeside(ref);
    }
  };

  return (
    <div className="pane-body">
      {/* Header matching Screenshot 2: Comments  |  [All | Unresolved | Mine] | [Filter] [Sort] */}
      <div className="comments-toolbar">
        <h2 className="comments-heading">Comments</h2>
        <div className="comments-controls">
          <div className="gh-segmented gh-segmented-md" role="group" aria-label="Filter comments">
            {(["all", "unresolved", "mine"] as const).map((f) => (
              <button
                key={f}
                type="button"
                className="gh-segmented-btn"
                aria-pressed={activeFilter === f}
                onClick={() => setFilter(f)}
              >
                {f === "all" ? "All" : f === "unresolved" ? "Unresolved" : "Mine"}
              </button>
            ))}
          </div>
          <div className="gh-global-divider" aria-hidden="true" />
          <button
            type="button"
            className="gh-square-btn"
            aria-label="Filter comment types"
            title="Filter comment types"
            onClick={() => setFilter(activeFilter === "unresolved" ? "all" : "unresolved")}
          >
            <FilterIcon size={14} />
          </button>
          <button
            type="button"
            className="gh-square-btn"
            aria-label={`Sort comments (${sortOrder})`}
            title={`Sorted: ${sortOrder === "newest" ? "Newest first" : "Oldest first"}`}
            onClick={() => setSortOrder((s) => (s === "newest" ? "oldest" : "newest"))}
          >
            <SortDescIcon size={14} />
          </button>
        </div>
      </div>

      {/* Exact GitHub Comment Composer (Screenshot 2) */}
      <div className="composer-wrap">
        <div className="composer-box">
          <div className="composer-tabs-bar">
            <div className="composer-tabs" role="tablist" aria-label="Comment editor mode">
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

            <div className="composer-md-tools" aria-label="Markdown formatting">
              <button
                type="button"
                className="composer-md-btn"
                title="Add heading"
                onClick={() => insertSnippet("### ")}
              >
                <HeadingIcon size={15} />
              </button>
              <button
                type="button"
                className="composer-md-btn"
                title="Add bold text"
                onClick={() => insertSnippet("**bold**")}
              >
                <BoldIcon size={15} />
              </button>
              <button
                type="button"
                className="composer-md-btn"
                title="Add italic text"
                onClick={() => insertSnippet("_italic_")}
              >
                <ItalicIcon size={15} />
              </button>
              <button
                type="button"
                className="composer-md-btn"
                title="Add quote"
                onClick={() => insertSnippet("> ")}
              >
                <QuoteIcon size={15} />
              </button>
              <button
                type="button"
                className="composer-md-btn"
                title="Add code"
                onClick={() => insertSnippet("`code`")}
              >
                <CodeIcon size={15} />
              </button>
              <button
                type="button"
                className="composer-md-btn"
                title="Add link"
                onClick={() => insertSnippet("[link](https://)")}
              >
                <LinkIcon size={15} />
              </button>
              <span className="composer-md-sep" aria-hidden="true" />
              <button
                type="button"
                className="composer-md-btn"
                title="Add bulleted list"
                onClick={() => insertSnippet("- ")}
              >
                <ListUnorderedIcon size={15} />
              </button>
              <button
                type="button"
                className="composer-md-btn"
                title="Add numbered list"
                onClick={() => insertSnippet("1. ")}
              >
                <ListOrderedIcon size={15} />
              </button>
              <button
                type="button"
                className="composer-md-btn"
                title="Add task list"
                onClick={() => insertSnippet("- [ ] ")}
              >
                <TasklistIcon size={15} />
              </button>
              <span className="composer-md-sep" aria-hidden="true" />
              <button
                type="button"
                className="composer-md-btn"
                title="Mention user"
                onClick={() => insertSnippet("@mira-chen")}
              >
                <MentionIcon size={15} />
              </button>
            </div>
          </div>

          <div className="composer-body-pad">
            {composerTab === "write" ? (
              <textarea
                aria-label="Leave a comment"
                className="composer-textarea-inner"
                placeholder="Leave a comment"
                value={draft}
                onChange={(e) => workspaceStore.setDraft(draftKey, e.target.value)}
                onKeyDown={onComposerKeyDown}
              />
            ) : (
              <div className="composer-preview-inner">
                {draft.trim() || "Nothing to preview"}
              </div>
            )}
            <div className="composer-attach-hint">
              <PaperclipIcon size={13} className="gh-icon-muted" />
              <span>
                {dirty
                  ? "Draft protected by Jali unsaved guard"
                  : "Paste, drop, or click to add files"}
              </span>
            </div>
          </div>
        </div>

        {/* Outside-the-box right-aligned action buttons, matching Screenshot 2 */}
        <div className="composer-outer-actions">
          <button
            type="button"
            className="gh-btn gh-btn-close-pr"
            onClick={() =>
              workspaceStore.setPrState(prState === "closed" ? "open" : "closed")
            }
          >
            <GitPullRequestClosedIcon size={15} className="gh-icon-danger" />
            <span>
              {prState === "closed" ? "Reopen pull request" : "Close pull request"}
            </span>
          </button>
          <button
            type="button"
            className="gh-btn gh-btn-primary"
            disabled={!dirty}
            onClick={submitComment}
          >
            Comment
          </button>
        </div>
      </div>

      {/* Commit Timeline with GitHub vertical connector rail (Screenshot 2) */}
      <div className="gh-commit-timeline">
        {PR_FIXTURE.commits.slice().reverse().map((c) => (
          <div key={c.sha} className="gh-commit-timeline-row">
            <span className="gh-commit-timeline-node" aria-hidden="true">
              <GitCommitIcon size={15} className="gh-icon-muted" />
            </span>
            <span className="gh-avatar gh-avatar-sm">
              {c.author.slice(0, 2).toUpperCase()}
            </span>
            <button
              type="button"
              className="gh-commit-timeline-title"
              onClick={() => focusCommit(c.shortSha)}
            >
              {c.title}
            </button>
            <span className="gh-commit-timeline-date">· {c.dateShort}</span>
            <div className="gh-commit-timeline-right">
              <button
                type="button"
                className="gh-sha-link mono"
                onClick={() => focusCommit(c.shortSha)}
              >
                {c.shortSha}
              </button>
              <button
                type="button"
                className="gh-inline-icon-btn"
                title={`Copy full SHA ${c.sha}`}
                aria-label={`Copy SHA ${c.shortSha}`}
                onClick={() => {
                  void navigator.clipboard?.writeText(c.sha);
                  setCopiedSha(c.shortSha);
                  setTimeout(() => setCopiedSha((x) => (x === c.shortSha ? null : x)), 1200);
                }}
              >
                {copiedSha === c.shortSha ? (
                  <CheckIcon size={13} className="gh-icon-success" />
                ) : (
                  <CopyIcon size={13} />
                )}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* PR Review & Conversation Comments */}
      <div className="timeline-list">
        {filteredComments.map((item) => (
          <article key={item.id} className="timeline-item">
            <div className="timeline-item-head">
              <span className="timeline-item-author">
                <span
                  className={`gh-avatar gh-avatar-sm ${
                    item.role === "Bot"
                      ? "gh-avatar-bot"
                      : item.role === "Collaborator"
                        ? "gh-avatar-reviewer"
                        : ""
                  }`}
                >
                  {item.author.slice(0, 2).toUpperCase()}
                </span>
                <strong>{item.author}</strong>
                {item.role && <span className="timeline-role-badge">{item.role}</span>}
                <span className="timeline-item-time">commented {item.createdAt}</span>
              </span>
              {item.threadId && (
                <button
                  type="button"
                  className="pr-link-btn"
                  onClick={() => openThreadById(item.threadId!)}
                >
                  Open thread →
                </button>
              )}
            </div>
            <div className="timeline-item-body">{item.body}</div>
          </article>
        ))}

        {filteredComments.length === 0 && (
          <div className="meta-empty">No comments match the "{activeFilter}" filter.</div>
        )}
      </div>
    </div>
  );
}

export const commentsFeed = definePane("commentsFeed", {
  params: commentsFeedParams,
  title: "Comments & Timeline",
  icon: paneIcons.commentsFeed,
  width: { min: 320, comfortable: 480 },
  height: { min: 220 },
  Component: CommentsFeedPane,
});

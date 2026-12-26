import { useEffect, useRef, useState } from "react";
import {
  AgentIcon,
  BookmarkIcon,
  CheckCircleFillIcon,
  CheckIcon,
  ChecklistIcon,
  CodeIcon,
  ColumnsIcon,
  CommandPaletteIcon,
  CommentIcon,
  CopyIcon,
  FileDiffIcon,
  GearIcon,
  GitCommitIcon,
  GitPullRequestClosedIcon,
  GitPullRequestDraftIcon,
  GitPullRequestIcon,
  GraphIcon,
  InboxIcon,
  IssueOpenedIcon,
  MarkGithubIcon,
  MoonIcon,
  NoteIcon,
  PlayIcon,
  PlusIcon,
  RepoLockedIcon,
  SearchIcon,
  ShieldIcon,
  SidebarCollapseIcon,
  SidebarExpandIcon,
  SunIcon,
  TableIcon,
  ThreeBarsIcon,
  TriangleDownIcon,
} from "@primer/octicons-react";
import {
  useJali,
  useJaliModel,
  useJaliShortcut,
  useJaliState,
  useJaliTheme,
} from "jali-layout/react";
import { DEFAULT_PR, PR_FIXTURE } from "../data/prFixture";
import {
  activateChecksTab,
  activateCommitsTab,
  activateFilesChangedTab,
  activateOverviewTab,
  deriveActiveTopTab,
} from "../layout/createPrJali";
import { goToPane } from "../layout/paneActions";
import { goToThread } from "../layout/reviewFlow";
import { commentsFeed } from "../panes/commentsFeed";
import {
  DEFAULT_WORKSPACE_WIDTH,
  useWorkspaceStore,
  workspaceStore,
} from "../store/workspaceStore";

/** GitHub's own pages. The demo shows their buttons for the look, but they lead nowhere. */
const notInDemo = { disabled: true, title: "Not part of this demo" };

export function GitHubOuterShell() {
  const jali = useJali();
  const presetId = useJaliState((s) => s.presetId);
  const focusedId = useJaliState((s) => s.view.focused);
  const focusedKind = useJaliModel((m) => m.pane(focusedId)?.ref.kind);

  const checks = useWorkspaceStore((s) => s.checks);
  const meta = useWorkspaceStore((s) => s.meta);
  const reviewSubmitted = useWorkspaceStore((s) => s.work.review);
  const pending = useWorkspaceStore((s) => s.work.pending);
  const workspaceWidth = useWorkspaceStore((s) => s.workspaceWidth);

  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewVerdict, setReviewVerdict] = useState<"comment" | "approve" | "request-changes">(
    "comment",
  );
  const [reviewSummary, setReviewSummary] = useState("");
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const nothingToSay =
    reviewVerdict !== "approve" && pending.length === 0 && !reviewSummary.trim();
  const reviewWrapRef = useRef<HTMLDivElement>(null);
  const reviewButtonRef = useRef<HTMLButtonElement>(null);
  const [copiedBranch, setCopiedBranch] = useState(false);
  // Collapsed at first: the panes need the height more than the branch details do
  const [compactHeader, setCompactHeader] = useState(true);
  const theme = useJaliTheme();
  const paletteKeys = useJaliShortcut("palette.toggle");

  const failingChecks = checks.filter((c) => c.conclusion === "failure").length;
  const activeTab = deriveActiveTopTab(presetId, focusedId, focusedKind);

  const handleCopyBranch = () => {
    void navigator.clipboard?.writeText(PR_FIXTURE.headBranch);
    setCopiedBranch(true);
    setTimeout(() => setCopiedBranch(false), 1400);
  };

  // The summary is kept, so closing by accident loses nothing
  const closeReview = () => {
    setReviewOpen(false);
    reviewButtonRef.current?.focus();
  };

  const handleSubmitReview = () => {
    workspaceStore.submitReview(reviewVerdict, reviewSummary);
    setReviewSummary("");
    closeReview();
  };

  useEffect(() => {
    if (!reviewOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!reviewWrapRef.current?.contains(e.target as Node)) setReviewOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [reviewOpen]);

  return (
    <header className="gh-shell" data-jali-chrome="">
      {/* Global Repository Nav Bar (GitHub Primer #f6f8fa) */}
      <div className="gh-global-bar">
        <div className="gh-global-top">
          <div className="gh-global-left">
            <button
              type="button"
              className="gh-square-btn"
              aria-label="Open command palette"
              title="Open command palette (Ctrl+K / ⌘K)"
              onClick={() => jali.dialogs.openPalette()}
            >
              <ThreeBarsIcon size={16} />
            </button>
            <span className="gh-mark" aria-hidden="true">
              <MarkGithubIcon size={32} />
            </span>
            <nav className="gh-breadcrumb" aria-label="Repository breadcrumb">
              <span className="gh-breadcrumb-owner">{PR_FIXTURE.owner}</span>
              <span className="gh-breadcrumb-sep">/</span>
              <RepoLockedIcon size={14} className="gh-icon-muted" />
              <span className="gh-breadcrumb-repo">{PR_FIXTURE.repo}</span>
              <TriangleDownIcon size={12} className="gh-icon-muted" />
            </nav>
          </div>

          <div className="gh-global-right">
            {/* Joined Search + Command Palette bar (exact Screenshot 1) */}
            <div className="gh-search-group">
              <button
                type="button"
                className="gh-search-trigger"
                aria-label="Search commands"
                onClick={() => jali.dialogs.openPalette()}
              >
                <SearchIcon size={15} className="gh-icon-muted" />
                <span className="gh-search-text">
                  Search commands <kbd className="gh-kbd mono">{paletteKeys}</kbd>
                </span>
              </button>
              <button
                type="button"
                className="gh-cmd-palette-btn"
                aria-label="Open command palette"
                title="Open command palette (⌘K / Ctrl+K)"
                onClick={() => jali.dialogs.openPalette()}
              >
                <CommandPaletteIcon size={15} />
              </button>
            </div>

            <div className="gh-global-divider" aria-hidden="true" />
            <button type="button" className="gh-square-btn gh-square-btn-wide" aria-label="Create new" {...notInDemo}>
              <PlusIcon size={15} />
              <TriangleDownIcon size={12} />
            </button>
            <button type="button" className="gh-square-btn" aria-label="Issues" {...notInDemo}>
              <IssueOpenedIcon size={15} />
            </button>
            <button type="button" className="gh-square-btn" aria-label="Pull requests" {...notInDemo}>
              <GitPullRequestIcon size={15} />
            </button>
            <button type="button" className="gh-square-btn" aria-label="Bookmarks" {...notInDemo}>
              <BookmarkIcon size={15} />
            </button>
            <button type="button" className="gh-square-btn" aria-label="Notifications" {...notInDemo}>
              <InboxIcon size={15} />
            </button>
            <span className="gh-avatar gh-avatar-lg" title={PR_FIXTURE.author}>
              {PR_FIXTURE.author.slice(0, 2).toUpperCase()}
            </span>
          </div>
        </div>

        <nav className="gh-repo-nav" aria-label="Repository sections">
          <span className="gh-repo-nav-item">
            <CodeIcon size={16} className="gh-icon-muted" />
            <span>Code</span>
          </span>
          <span className="gh-repo-nav-item">
            <IssueOpenedIcon size={16} className="gh-icon-muted" />
            <span>Issues</span>
          </span>
          <span className="gh-repo-nav-item" data-active="true">
            <GitPullRequestIcon size={16} />
            <span>Pull requests</span>
            <span className="gh-counter">14</span>
          </span>
          <span className="gh-repo-nav-item">
            <AgentIcon size={16} className="gh-icon-muted" />
            <span>Agents</span>
          </span>
          <span className="gh-repo-nav-item">
            <PlayIcon size={16} className="gh-icon-muted" />
            <span>Actions</span>
          </span>
          <span className="gh-repo-nav-item">
            <TableIcon size={16} className="gh-icon-muted" />
            <span>Projects</span>
          </span>
          <span className="gh-repo-nav-item">
            <ShieldIcon size={16} className="gh-icon-muted" />
            <span>Security and quality</span>
          </span>
          <span className="gh-repo-nav-item">
            <GraphIcon size={16} className="gh-icon-muted" />
            <span>Insights</span>
          </span>
          <span className="gh-repo-nav-item">
            <GearIcon size={16} className="gh-icon-muted" />
            <span>Settings</span>
          </span>
        </nav>
      </div>

      {/* Sticky PR Utility Strip (exact Screenshot 1 row: #128 title [copy]  |  Merge status  Submit review ▾ | 3 icons) */}
      <div className="gh-sticky-pr-strip">
        <div className="gh-sticky-pr-left">
          {compactHeader && (
            <span className="gh-pr-state-pill gh-pr-state-pill-sm" data-state={meta.prState}>
              {meta.prState === "open" ? (
                <GitPullRequestIcon size={13} />
              ) : meta.prState === "draft" ? (
                <GitPullRequestDraftIcon size={13} />
              ) : (
                <GitPullRequestClosedIcon size={13} />
              )}
              <span>
                {meta.prState === "open"
                  ? "Open"
                  : meta.prState === "draft"
                    ? "Draft"
                    : "Closed"}
              </span>
            </span>
          )}
          <span className="gh-sticky-pr-number">#{PR_FIXTURE.number}</span>
          {compactHeader && <h1 className="gh-sticky-pr-title">{PR_FIXTURE.title}</h1>}
          <button
            type="button"
            className="gh-inline-icon-btn"
            onClick={handleCopyBranch}
            title="Copy head branch name"
            aria-label="Copy head branch name"
          >
            {copiedBranch ? (
              <CheckIcon size={14} className="gh-icon-success" />
            ) : (
              <CopyIcon size={14} />
            )}
          </button>
        </div>

        <div className="gh-sticky-pr-right">
          <button
            type="button"
            className="gh-btn gh-btn-sm gh-strip-merge-btn"
            onClick={() => activateChecksTab(jali)}
            aria-label="Merge status"
            title="Inspect merge status and checks"
          >
            {failingChecks > 0 ? (
              <IssueOpenedIcon size={14} className="gh-icon-attention" />
            ) : (
              <CheckCircleFillIcon size={14} className="gh-icon-success" />
            )}
            <span className="gh-strip-label">Merge status</span>
          </button>

          <div
            ref={reviewWrapRef}
            className="gh-popover-wrap"
            onKeyDown={(e) => {
              if (e.key !== "Escape" || !reviewOpen) return;
              e.preventDefault(); // claimed: Jali leaves this Esc alone
              closeReview();
            }}
          >
            <button
              ref={reviewButtonRef}
              type="button"
              className="gh-btn gh-btn-sm gh-btn-primary gh-strip-review-btn"
              aria-expanded={reviewOpen}
              onClick={() => setReviewOpen((v) => !v)}
            >
              <span>
                {pending.length > 0
                  ? "Finish review"
                  : reviewSubmitted
                    ? "Review submitted"
                    : "Submit review"}
              </span>
              {pending.length > 0 ? (
                <span className="gh-counter gh-counter-on-primary">{pending.length}</span>
              ) : reviewSubmitted ? (
                <CheckIcon size={13} />
              ) : (
                <TriangleDownIcon size={12} />
              )}
            </button>

            {reviewOpen && (
              <div className="gh-popover" role="dialog" aria-label="Submit pull request review">
                <h2 className="gh-popover-title">Finish your review</h2>
                {pending.length > 0 && (
                  <ul className="pending-list" aria-label="Pending comments">
                    {pending.map(({ thread: at, reply }) => (
                      <li key={reply.id}>
                        <button
                          type="button"
                          className="pending-item"
                          onClick={() => {
                            setReviewOpen(false);
                            goToThread(jali, focusedId ?? jali.model().panes[0]!.id, at);
                          }}
                        >
                          <span className="mono">
                            {at.path.split("/").pop()}:{at.line}
                          </span>
                          <span className="pending-item-body">{reply.body}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <textarea
                  autoFocus
                  aria-label="Review summary"
                  className="composer-textarea-inner"
                  style={{ minHeight: 76 }}
                  placeholder="Leave a comment"
                  value={reviewSummary}
                  onChange={(e) => setReviewSummary(e.target.value)}
                />
                <div className="gh-popover-radio-list">
                  <label className="gh-popover-radio">
                    <input
                      type="radio"
                      name="review-verdict"
                      checked={reviewVerdict === "comment"}
                      onChange={() => setReviewVerdict("comment")}
                    />
                    <span>
                      <strong>Comment</strong>
                      <small>Submit general feedback without explicit approval.</small>
                    </span>
                  </label>
                  <label className="gh-popover-radio">
                    <input
                      type="radio"
                      name="review-verdict"
                      checked={reviewVerdict === "approve"}
                      onChange={() => setReviewVerdict("approve")}
                    />
                    <span>
                      <strong>Approve</strong>
                      <small>Submit feedback and approve merging these changes.</small>
                    </span>
                  </label>
                  <label className="gh-popover-radio">
                    <input
                      type="radio"
                      name="review-verdict"
                      checked={reviewVerdict === "request-changes"}
                      onChange={() => setReviewVerdict("request-changes")}
                    />
                    <span>
                      <strong>Request changes</strong>
                      <small>Submit feedback that must be addressed before merging.</small>
                    </span>
                  </label>
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                  {pending.length > 0 && (
                    <button
                      type="button"
                      className="gh-btn gh-btn-sm gh-btn-ghost"
                      style={{ marginRight: "auto" }}
                      onBlur={() => setConfirmDiscard(false)}
                      onClick={() => {
                        if (confirmDiscard) workspaceStore.discardReview();
                        setConfirmDiscard(!confirmDiscard);
                      }}
                    >
                      {confirmDiscard ? "Really discard?" : "Discard pending"}
                    </button>
                  )}
                  <button
                    type="button"
                    className="gh-btn gh-btn-sm"
                    onClick={closeReview}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="gh-btn gh-btn-sm gh-btn-primary"
                    disabled={nothingToSay}
                    title={nothingToSay ? "Write a summary, or add comments to your review" : undefined}
                    onClick={handleSubmitReview}
                  >
                    Submit review
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="gh-strip-divider" aria-hidden="true" />

          <button
            type="button"
            className="gh-strip-icon-btn gh-strip-comments-btn"
            title="Focus Comments pane"
            aria-label="Focus Comments pane"
            onClick={() =>
              goToPane(jali, "comments", commentsFeed(DEFAULT_PR))
            }
          >
            <CommentIcon size={14} />
          </button>
          <button
            type="button"
            className="gh-strip-icon-btn"
            title={theme === "dark" ? "Use light theme" : "Use dark theme"}
            aria-label={theme === "dark" ? "Use light theme" : "Use dark theme"}
            onClick={() =>
              jali.actions.changeSettings({ theme: theme === "dark" ? "light" : "dark" })
            }
          >
            {theme === "dark" ? <SunIcon size={14} /> : <MoonIcon size={14} />}
          </button>
          <button
            type="button"
            className="gh-strip-icon-btn"
            title={compactHeader ? "Expand PR header" : "Collapse PR header for more workspace room"}
            aria-label={compactHeader ? "Expand PR header" : "Collapse PR header"}
            aria-pressed={compactHeader}
            onClick={() => setCompactHeader((v) => !v)}
          >
            {compactHeader ? <SidebarExpandIcon size={14} /> : <SidebarCollapseIcon size={14} />}
          </button>
        </div>
      </div>

      {/* Full PR Title & Branch Meta Header (exact Screenshot 1 styling; collapsible via right button) */}
      {!compactHeader && (
        <div className="gh-pr-hero">
          <div className="gh-container-xl">
            <h1 className="gh-pr-hero-title">{PR_FIXTURE.title}</h1>

            <div className="gh-branch-row">
              <span className="gh-pr-state-pill" data-state={meta.prState}>
                {meta.prState === "open" ? (
                  <GitPullRequestIcon size={15} />
                ) : meta.prState === "draft" ? (
                  <GitPullRequestDraftIcon size={15} />
                ) : (
                  <GitPullRequestClosedIcon size={15} />
                )}
                <span>
                  {meta.prState === "open"
                    ? "Open"
                    : meta.prState === "draft"
                      ? "Draft"
                      : "Closed"}
                </span>
              </span>
              <span className="gh-avatar gh-avatar-sm">
                {PR_FIXTURE.author.slice(0, 2).toUpperCase()}
              </span>
              <span className="gh-branch-author-text">
                <strong>{PR_FIXTURE.author}</strong> opened {PR_FIXTURE.openedAt}
              </span>
              <span className="gh-branch-chip mono">
                <span>{PR_FIXTURE.baseBranch}</span>
              </span>
              <span className="gh-branch-arrow" aria-hidden="true">
                ←
              </span>
              <span className="gh-branch-chip mono">
                <span>{PR_FIXTURE.headBranch}</span>
                <button
                  type="button"
                  className="gh-chip-copy-btn"
                  aria-label="Copy branch"
                  onClick={handleCopyBranch}
                >
                  {copiedBranch ? <CheckIcon size={12} /> : <CopyIcon size={12} />}
                </button>
              </span>
              <span className="gh-diffstat mono">
                <span className="gh-diffstat-add">+{PR_FIXTURE.additions}</span>
                <span className="gh-diffstat-del">-{PR_FIXTURE.deletions}</span>
                <span className="gh-diffstat-blocks" aria-hidden="true">
                  <span className="gh-diffstat-block" data-kind="add" />
                  <span className="gh-diffstat-block" data-kind="add" />
                  <span className="gh-diffstat-block" data-kind="add" />
                  <span className="gh-diffstat-block" data-kind="add" />
                  <span className="gh-diffstat-block" />
                </span>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Sub-tab Strip + Subtle Right-Aligned Layout Switcher */}
      <div className="gh-subtabs-bar">
        <div className="gh-container-xl gh-subtabs-inner">
          <nav className="gh-subtabs-list" aria-label="Pull request views">
            <button
              type="button"
              className="gh-subtab"
              aria-current={activeTab === "overview" ? "page" : undefined}
              onClick={() => activateOverviewTab(jali)}
            >
              <NoteIcon size={15} className="gh-subtab-icon" />
              <span>Overview</span>
            </button>
            <button
              type="button"
              className="gh-subtab"
              aria-current={activeTab === "commits" ? "page" : undefined}
              onClick={() => activateCommitsTab(jali)}
            >
              <GitCommitIcon size={15} className="gh-subtab-icon" />
              <span>Commits</span>
              <span className="gh-counter">{PR_FIXTURE.commits.length}</span>
            </button>
            <button
              type="button"
              className="gh-subtab"
              aria-current={activeTab === "checks" ? "page" : undefined}
              onClick={() => activateChecksTab(jali)}
            >
              <ChecklistIcon size={15} className="gh-subtab-icon" />
              <span>Checks</span>
              <span className="gh-counter">{checks.length}</span>
            </button>
            <button
              type="button"
              className="gh-subtab"
              aria-current={activeTab === "files" ? "page" : undefined}
              onClick={() => activateFilesChangedTab(jali)}
            >
              <FileDiffIcon size={15} className="gh-subtab-icon" />
              <span>Files changed</span>
              <span className="gh-counter">{PR_FIXTURE.files.length}</span>
            </button>
          </nav>

          <div className="gh-layout-controls">
            <div className="gh-preset-select-wrap">
              <ColumnsIcon size={13} className="gh-icon-muted" />
              <select
                id="jali-preset-select"
                aria-label="Workspace layout preset"
                className="gh-preset-select"
                value={presetId ?? ""}
                onChange={(e) => {
                  if (e.target.value) jali.actions.preset(e.target.value);
                }}
              >
                {jali.presets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              className="gh-btn gh-btn-sm"
              onClick={() =>
                workspaceStore.setWorkspaceWidth(
                  workspaceWidth === "full" ? DEFAULT_WORKSPACE_WIDTH : "full",
                )
              }
              title="Toggle between GitHub default width (1280px) and full width — or drag outer edges"
            >
              <span className="mono" style={{ fontSize: 11.5 }}>
                {workspaceWidth === "full" ? "Full" : `${workspaceWidth}px`}
              </span>
            </button>
            <button
              type="button"
              className="gh-btn gh-btn-sm"
              onClick={() => jali.actions.autoLayout()}
              title="Auto-arrange open panes"
            >
              Tidy
            </button>
            <button
              type="button"
              className="gh-btn gh-btn-sm"
              onClick={() => jali.actions.resetLayout()}
              title="Go back to this layout's original arrangement"
            >
              Reset
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

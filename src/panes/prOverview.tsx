import { useState } from "react";
import {
  BeakerIcon,
  CheckCircleFillIcon,
  CheckIcon,
  ChevronRightIcon,
  PencilIcon,
  SmileyIcon,
  TriangleDownIcon,
} from "@primer/octicons-react";
import {
  definePane,
  useJali,
  type PaneProps,
} from "jali-layout/react";
import { PR_FIXTURE } from "../data/prFixture";
import { paneIcons } from "../icons/githubIcons";
import { useWorkspaceStore } from "../store/workspaceStore";
import { checksKind } from "./checks";
import { commentsFeed } from "./commentsFeed";

export const prOverviewParams = {
  repo: String,
  number: Number,
};

function PrOverviewPane({ params, openBeside }: PaneProps<typeof prOverviewParams>) {
  const jali = useJali();
  const checks = useWorkspaceStore((s) => s.checks);
  const comments = useWorkspaceStore((s) => s.comments);
  const threads = useWorkspaceStore((s) => s.threads);
  const reviewSubmitted = useWorkspaceStore((s) => s.reviewSubmitted);
  const [proveRan, setProveRan] = useState(false);
  const [mergedNotice, setMergedNotice] = useState(false);
  const [reacted, setReacted] = useState(false);

  const failingCount = checks.filter((c) => c.conclusion === "failure").length;
  const passingCount = checks.filter((c) => c.conclusion === "success").length;
  const neutralCount = checks.length - failingCount - passingCount;
  const unresolvedCount = threads.filter((t) => !t.resolved).length;
  const approvalCount = reviewSubmitted?.verdict === "approve" ? 1 : 0;

  const revealChecks = () => {
    const existing = jali.model().pane("checks");
    if (existing) {
      if (existing.where === "tucked") jali.actions.putBack(existing.id);
      jali.actions.focus(existing.id);
    } else {
      openBeside(checksKind({ repo: params.repo, number: params.number }));
    }
  };

  const revealComments = () => {
    const existing = jali.model().pane("comments");
    if (existing) {
      if (existing.where === "tucked") jali.actions.putBack(existing.id);
      jali.actions.focus(existing.id);
    } else {
      openBeside(commentsFeed({ repo: params.repo, number: params.number, filter: "all" }));
    }
  };

  return (
    <div className="pane-body">
      {/* Able to merge summary card (exact Screenshot 1) */}
      <div className="gh-card">
        <div className="merge-box-top">
          <div className="merge-box-status">
            <span
              className="merge-check-icon"
              data-ok={failingCount === 0 ? "true" : undefined}
              aria-hidden="true"
            >
              <CheckCircleFillIcon size={30} />
            </span>
            <div>
              <h2 className="merge-box-heading">
                {mergedNotice ? "Merge queued (demo)" : "Able to merge"}
              </h2>
              <p className="merge-box-sub">
                {failingCount > 0
                  ? PR_FIXTURE.mergeSubtitle
                  : "All checks have passed — ready to merge"}
              </p>
            </div>
          </div>
          <div className="gh-split-btn-group">
            <button
              type="button"
              className="gh-btn gh-split-btn-main"
              onClick={() => setMergedNotice((v) => !v)}
            >
              {mergedNotice ? "Cancel merge" : "Merge pull request"}
            </button>
            <button
              type="button"
              className="gh-btn gh-split-btn-caret"
              aria-label="Select merge method"
              onClick={() => setMergedNotice((v) => !v)}
            >
              <TriangleDownIcon size={14} />
            </button>
          </div>
        </div>

        <div className="merge-summary-grid">
          <button type="button" className="merge-summary-cell" onClick={revealChecks}>
            <div className="merge-summary-head">
              <span>
                <strong>Checks</strong>
                <span className="merge-summary-count">
                  {failingCount > 0 ? `${failingCount} failing` : `${passingCount} passing`}
                </span>
              </span>
              <ChevronRightIcon size={14} className="gh-icon-muted" />
            </div>
            <div className="merge-progress-track" aria-hidden="true">
              {passingCount > 0 && (
                <div
                  className="merge-progress-seg-pass"
                  style={{ flex: passingCount }}
                />
              )}
              {neutralCount > 0 && (
                <div
                  className="merge-progress-seg-neutral"
                  style={{ flex: neutralCount }}
                />
              )}
              {failingCount > 0 && (
                <div
                  className="merge-progress-seg-fail"
                  style={{ flex: failingCount }}
                />
              )}
            </div>
          </button>

          <button type="button" className="merge-summary-cell" onClick={revealComments}>
            <div className="merge-summary-head">
              <span>
                <strong>Comments</strong>
                {unresolvedCount > 0 && (
                  <span className="merge-summary-count">
                    {unresolvedCount} open · {comments.length} total
                  </span>
                )}
              </span>
              <ChevronRightIcon size={14} className="gh-icon-muted" />
            </div>
            <div className="merge-progress-track merge-progress-hatched" aria-hidden="true">
              {threads.length > 0 && unresolvedCount === 0 && (
                <div className="merge-progress-seg-pass" style={{ flex: 1 }} />
              )}
            </div>
          </button>

          <div className="merge-summary-cell" style={{ cursor: "default" }}>
            <div className="merge-summary-head">
              <span>
                <strong>Approvals</strong>
                {approvalCount > 0 && (
                  <span className="merge-summary-count">{approvalCount} approved</span>
                )}
              </span>
            </div>
            <div className="merge-progress-track merge-progress-hatched" aria-hidden="true">
              {approvalCount > 0 && (
                <div className="merge-progress-seg-pass" style={{ flex: 1 }} />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* PR description card (exact Screenshots 1 & 2) */}
      <div className="gh-card">
        <div className="gh-card-header">
          <span>
            Last edited by <strong style={{ color: "#1f2328" }}>{PR_FIXTURE.editedBy}</strong>{" "}
            {PR_FIXTURE.editedAt}
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 2 }}>
              Edited <TriangleDownIcon size={12} />
            </span>
            <button type="button" className="gh-inline-icon-btn" aria-label="Edit description">
              <PencilIcon size={13} />
            </button>
          </span>
        </div>
        <div className="gh-card-body">
          <p className="pr-desc-intro">{PR_FIXTURE.descriptionIntro}</p>
          <ul className="pr-desc-list">
            {PR_FIXTURE.descriptionBullets.map((item, idx) => (
              <li key={idx}>
                {item.text}
                {item.sub && (
                  <ul className="pr-desc-sublist">
                    {item.sub.map((sub, sIdx) => (
                      <li key={sIdx}>{sub}</li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>

          <hr className="pr-desc-hr" />

          <div className="pr-prove-block">
            <div className="pr-prove-row">
              <button
                type="button"
                className="gh-btn gh-btn-prove"
                onClick={() => setProveRan(true)}
              >
                {proveRan ? (
                  <CheckIcon size={14} className="gh-icon-success" />
                ) : (
                  <BeakerIcon size={14} />
                )}
                <span>{proveRan ? "Verification passed" : "Prove it works"}</span>
              </button>
              {proveRan && (
                <span style={{ color: "#1a7f37", fontWeight: 500, fontSize: 12.5 }}>
                  Smoke checks verified ECharts canvas &amp; mobile card widths.
                </span>
              )}
            </div>
            <div className="pr-prove-row pr-prove-subline">
              <button type="button" className="pr-link-btn" onClick={revealComments}>
                Open in [code]smith
              </button>
              <span>·</span>
              <span>
                Need help on this PR? Tag <code className="gh-inline-code">@codesmith</code> with
                what you need.
              </span>
            </div>
            <div className="pr-prove-row" style={{ marginTop: 4 }}>
              <button
                type="button"
                className="gh-reaction-btn"
                aria-pressed={reacted}
                onClick={() => setReacted((v) => !v)}
                title="Add reaction"
              >
                <SmileyIcon size={15} />
                {reacted && <span>1</span>}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export const prOverview = definePane("prOverview", {
  params: prOverviewParams,
  title: "Overview",
  icon: paneIcons.prOverview,
  width: { min: 340, comfortable: 540 },
  height: { min: 220 },
  Component: PrOverviewPane,
});

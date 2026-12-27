import { useState } from "react";
import { XCircleFillIcon, CheckCircleFillIcon, ChevronRightIcon } from "@primer/octicons-react";
import {
  definePane,
  useJali,
  type PaneProps,
} from "jali-layout/react";
import { PR_FIXTURE } from "../data/prFixture";
import { paneIcons } from "../icons/githubIcons";
import { goToPane } from "../layout/paneActions";
import { useWorkspaceStore } from "../store/workspaceStore";
import { checksKind } from "./checks";
import { commentsFeed } from "./commentsFeed";

export const prOverviewParams = {
  repo: String,
  number: Number,
};

function PrOverviewPane({ params, node }: PaneProps<typeof prOverviewParams>) {
  const jali = useJali();
  const checks = useWorkspaceStore((s) => s.checks);
  const comments = useWorkspaceStore((s) => s.comments);
  const threads = useWorkspaceStore((s) => s.threads);
  const review = useWorkspaceStore((s) => s.work.review);
  const [merged, setMerged] = useState(false);

  const failingCount = checks.filter((c) => c.conclusion === "failure").length;
  const passingCount = checks.filter((c) => c.conclusion === "success").length;
  const neutralCount = checks.length - failingCount - passingCount;
  const requiredFailing = checks.filter((c) => c.conclusion === "failure" && c.required).length;
  const status = merged
    ? { heading: "Merged", words: `Into ${PR_FIXTURE.baseBranch}, in this story` }
    : requiredFailing > 0
      ? {
          heading: "Not ready to merge",
          words: `${requiredFailing} required check${requiredFailing === 1 ? " is" : "s are"} failing`,
        }
      : {
          heading: "Ready to merge",
          words:
            failingCount > 0 ? "Only checks that aren't required are failing" : "Every check has passed",
        };
  const unresolvedCount = threads.filter((t) => !t.resolved).length;
  const approvalCount = review?.verdict === "approve" ? 1 : 0;

  const revealChecks = () => goToPane(jali, "checks", checksKind(params), node.id);
  const revealComments = () => goToPane(jali, "comments", commentsFeed(params), node.id);

  return (
    <div className="pane-body">
      {/* Able to merge summary card */}
      <div className="gh-card">
        <div className="merge-box-top">
          <div className="merge-box-status">
            <span
              className="merge-check-icon"
              data-ok={requiredFailing === 0 ? "true" : undefined}
              aria-hidden="true"
            >
              {requiredFailing > 0 ? <XCircleFillIcon size={30} /> : <CheckCircleFillIcon size={30} />}
            </span>
            <div>
              <h2 className="merge-box-heading">{status.heading}</h2>
              <p className="merge-box-sub">{status.words}</p>
            </div>
          </div>
          <button
            type="button"
            className="gh-btn"
            disabled={requiredFailing > 0}
            onClick={() => setMerged(!merged)}
          >
            {merged ? "Undo merge" : "Merge pull request"}
          </button>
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

      {/* PR description card */}
      <div className="gh-card">
        <div className="gh-card-header">
          <span>
            Last edited by <strong style={{ color: "var(--gh-fg-default)" }}>{PR_FIXTURE.editedBy}</strong>{" "}
            {PR_FIXTURE.editedAt}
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

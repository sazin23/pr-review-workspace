import { useState } from "react";
import {
  ArchiveIcon,
  CheckIcon,
  ChevronDownIcon,
  FilterIcon,
  GearIcon,
  GitPullRequestClosedIcon,
  GitPullRequestDraftIcon,
  ListUnorderedIcon,
  LockIcon,
  PlusIcon,
} from "@primer/octicons-react";
import { definePane, useCommands, type PaneProps } from "jali-layout/react";
import { PR_FIXTURE } from "../data/prFixture";
import { paneIcons } from "../icons/githubIcons";
import { useWorkspaceStore, workspaceStore } from "../store/workspaceStore";

export const prMetaParams = {
  repo: String,
  number: Number,
};

const SUGGESTED_REVIEWERS = ["mira-chen", "alex-k", "priya-d"];
const SUGGESTED_LABELS = [
  { name: "charts", color: "#0969da", bg: "#ddf4ff" },
  { name: "refactor", color: "#8250df", bg: "#fbefff" },
  { name: "mobile-fix", color: "#1a7f37", bg: "#dafbe1" },
];

function PrMetaPane(_props: PaneProps<typeof prMetaParams>) {
  const meta = useWorkspaceStore((s) => s.meta);
  const [pickingReviewers, setPickingReviewers] = useState(false);
  const [pickingLabels, setPickingLabels] = useState(false);

  useCommands([
    {
      id: "meta.assign-self",
      title: "Assign pull request to yourself",
      disabled: meta.assignees.includes(PR_FIXTURE.author) ? "Already assigned to you" : false,
      run: () => workspaceStore.assignSelf(),
    },
    {
      id: "meta.toggle-draft",
      title: meta.prState === "draft" ? "Mark ready for review" : "Convert pull request to draft",
      run: () => workspaceStore.setPrState(meta.prState === "draft" ? "open" : "draft"),
    },
  ]);

  return (
    <div className="pane-body">
      <div className="meta-section">
        <div className="meta-section-head">
          <span>Activity (since this pull request was created)</span>
          <FilterIcon size={14} className="gh-icon-muted" />
        </div>
        <div className="meta-empty">
          {meta.reviewers.length === 0 && meta.assignees.length === 0
            ? "No new activity"
            : `${meta.reviewers.length} reviewer(s) requested · ${meta.assignees.length} assignee(s)`}
        </div>
        <div className="meta-activity-link">
          <ListUnorderedIcon size={14} className="gh-icon-muted" />
          <span>View all activity</span>
        </div>
      </div>

      <div className="meta-section">
        <div className="meta-section-head">
          <span>Reviewers</span>
          <button
            type="button"
            className="gh-meta-gear-btn"
            aria-label="Edit reviewers"
            onClick={() => setPickingReviewers((v) => !v)}
          >
            <GearIcon size={14} />
          </button>
        </div>
        {meta.reviewers.length === 0 ? (
          <div className="meta-empty">No reviewers</div>
        ) : (
          <div className="meta-chips">
            {meta.reviewers.map((r) => (
              <span key={r} className="timeline-role-badge">
                @{r}
              </span>
            ))}
          </div>
        )}
        {pickingReviewers && (
          <div className="meta-picker-row">
            {SUGGESTED_REVIEWERS.map((r) => {
              const active = meta.reviewers.includes(r);
              return (
                <button
                  key={r}
                  type="button"
                  className="gh-btn gh-btn-sm"
                  aria-pressed={active}
                  onClick={() => workspaceStore.toggleReviewer(r)}
                >
                  {active ? <CheckIcon size={12} /> : <PlusIcon size={12} />}
                  <span>{r}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="meta-section">
        <div className="meta-section-head">
          <span>Assignees</span>
          <GearIcon size={14} className="gh-icon-muted" />
        </div>
        {meta.assignees.length === 0 ? (
          <div className="meta-empty">
            No one—
            <button
              type="button"
              className="pr-link-btn"
              onClick={() => workspaceStore.assignSelf()}
            >
              assign yourself
            </button>
          </div>
        ) : (
          <div className="meta-chips">
            {meta.assignees.map((a) => (
              <span key={a} className="timeline-role-badge">
                @{a}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="meta-section">
        <div className="meta-section-head">
          <span>Labels</span>
          <button
            type="button"
            className="gh-meta-gear-btn"
            aria-label="Edit labels"
            onClick={() => setPickingLabels((v) => !v)}
          >
            <GearIcon size={14} />
          </button>
        </div>
        {meta.labels.length === 0 ? (
          <div className="meta-empty">None yet</div>
        ) : (
          <div className="meta-chips">
            {meta.labels.map((l) => (
              <span
                key={l.name}
                className="meta-label-pill"
                style={{ color: l.color, background: l.bg }}
              >
                {l.name}
              </span>
            ))}
          </div>
        )}
        {pickingLabels && (
          <div className="meta-picker-row">
            {SUGGESTED_LABELS.map((l) => {
              const active = meta.labels.some((item) => item.name === l.name);
              return (
                <button
                  key={l.name}
                  type="button"
                  className="gh-btn gh-btn-sm"
                  aria-pressed={active}
                  onClick={() => workspaceStore.toggleLabel(l)}
                >
                  {active ? <CheckIcon size={12} /> : <PlusIcon size={12} />}
                  <span>{l.name}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="meta-section">
        <div className="meta-section-head">
          <span>Projects</span>
          <GearIcon size={14} className="gh-icon-muted" />
        </div>
        <div className="meta-empty">None yet</div>
      </div>

      <div className="meta-section">
        <div className="meta-section-head">
          <span>Milestone</span>
          <GearIcon size={14} className="gh-icon-muted" />
        </div>
        <div className="meta-empty">No milestone</div>
      </div>

      <div className="meta-section">
        <div className="meta-section-head">
          <span>Development</span>
          <GearIcon size={14} className="gh-icon-muted" />
        </div>
        <div className="meta-empty">Linked issue: CBS-434</div>
      </div>

      <div className="meta-section">
        <div className="meta-section-head">
          <span>{PR_FIXTURE.participants.length} participants</span>
        </div>
        <div className="meta-chips">
          {PR_FIXTURE.participants.map((p) => (
            <span
              key={p}
              className={`gh-avatar gh-avatar-sm ${
                p.includes("bot")
                  ? "gh-avatar-bot"
                  : p !== PR_FIXTURE.author
                    ? "gh-avatar-reviewer"
                    : ""
              }`}
              title={p}
            >
              {p.slice(0, 2).toUpperCase()}
            </span>
          ))}
        </div>
      </div>

      <details className="meta-danger-details">
        <summary>
          <span>Lifecycle &amp; danger actions</span>
          <ChevronDownIcon size={14} />
        </summary>
        <div className="meta-danger-actions">
          <button
            type="button"
            className="meta-action-link"
            onClick={() =>
              workspaceStore.setPrState(meta.prState === "draft" ? "open" : "draft")
            }
          >
            <GitPullRequestDraftIcon size={14} className="gh-icon-muted" />
            <span>
              {meta.prState === "draft" ? "Mark as ready for review" : "Convert to draft"}
            </span>
          </button>
          <button
            type="button"
            className="meta-action-link"
            onClick={() => workspaceStore.toggleArchived()}
          >
            <ArchiveIcon size={14} className="gh-icon-muted" />
            <span>{meta.archived ? "Unarchive pull request" : "Archive pull request"}</span>
          </button>
          <button
            type="button"
            className="meta-action-link"
            onClick={() => workspaceStore.toggleLocked()}
          >
            <LockIcon size={14} className="gh-icon-muted" />
            <span>{meta.locked ? "Unlock conversation" : "Lock conversation"}</span>
          </button>
          <button
            type="button"
            className="meta-action-link"
            data-danger="true"
            onClick={() =>
              workspaceStore.setPrState(meta.prState === "closed" ? "open" : "closed")
            }
          >
            <GitPullRequestClosedIcon size={14} />
            <span>
              {meta.prState === "closed" ? "Reopen pull request" : "Close pull request"}
            </span>
          </button>
        </div>
      </details>
    </div>
  );
}

export const prMeta = definePane("prMeta", {
  params: prMetaParams,
  title: "Details & Reviewers",
  icon: paneIcons.prMeta,
  width: { min: 240, comfortable: 290, max: 380 },
  height: { min: 180 },
  Component: PrMetaPane,
});

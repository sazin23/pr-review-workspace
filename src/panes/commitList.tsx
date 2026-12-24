import { useMemo, useState } from "react";
import {
  CheckCircleFillIcon,
  CheckIcon,
  CodeIcon,
  CopyIcon,
  GitCommitIcon,
  KebabHorizontalIcon,
  XCircleFillIcon,
} from "@primer/octicons-react";
import { optional } from "jali-layout";
import {
  definePane,
  useJali,
  type PaneProps,
} from "jali-layout/react";
import { PR_FIXTURE, type CommitEntry } from "../data/prFixture";
import { paneIcons } from "../icons/githubIcons";
import { fileDiff } from "./fileDiff";

export const commitListParams = {
  repo: String,
  number: Number,
  sha: optional(String),
};

function CommitListPane({ params, openHere, openBeside }: PaneProps<typeof commitListParams>) {
  const jali = useJali();
  const [expandedSha, setExpandedSha] = useState<string | null>(null);
  const [copiedSha, setCopiedSha] = useState<string | null>(null);

  const selectedSha = params.sha ?? "all";

  const visibleCommits = useMemo(() => {
    if (selectedSha === "all") return PR_FIXTURE.commits;
    return PR_FIXTURE.commits.filter(
      (c) => c.shortSha === selectedSha || c.sha === selectedSha,
    );
  }, [selectedSha]);

  const grouped = useMemo(() => {
    const map = new Map<string, CommitEntry[]>();
    for (const c of visibleCommits) {
      const list = map.get(c.dateGroup) ?? [];
      list.push(c);
      map.set(c.dateGroup, list);
    }
    return [...map.entries()];
  }, [visibleCommits]);

  const openCommitFile = (path: string) => {
    const ref = fileDiff({ repo: params.repo, number: params.number, path, mode: "unified" });
    const existing = jali.model().paneOf(ref);
    if (existing) {
      if (existing.where === "tucked") jali.actions.putBack(existing.id);
      jali.actions.focus(existing.id);
      return;
    }
    openBeside(ref);
  };

  const copySha = (sha: string) => {
    void navigator.clipboard?.writeText(sha);
    setCopiedSha(sha);
    setTimeout(() => setCopiedSha((curr) => (curr === sha ? null : curr)), 1400);
  };

  return (
    <div className="pane-body">
      <div className="comments-toolbar">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <label htmlFor="commit-range-select" className="meta-empty">
            Commit range
          </label>
          <select
            id="commit-range-select"
            className="gh-preset-select"
            value={selectedSha}
            onChange={(e) => {
              const val = e.target.value;
              openHere(
                commitList({
                  repo: params.repo,
                  number: params.number,
                  sha: val === "all" ? undefined : val,
                }),
              );
            }}
          >
            <option value="all">All commits ({PR_FIXTURE.commits.length})</option>
            {PR_FIXTURE.commits.map((c) => (
              <option key={c.shortSha} value={c.shortSha}>
                {c.shortSha} — {c.title.slice(0, 44)}
              </option>
            ))}
          </select>
        </div>
        <span className="meta-empty">
          {PR_FIXTURE.commits.length} commits in PR #{params.number}
        </span>
      </div>

      {/* Exact Screenshot 3 date-grouped commits with vertical left rail */}
      <div className="commits-timeline-wrap">
        {grouped.map(([dateLabel, commits]) => (
          <div key={dateLabel} className="commits-group">
            <div className="commits-date-label">
              <span className="commits-date-icon" aria-hidden="true">
                <GitCommitIcon size={16} className="gh-icon-muted" />
              </span>
              <span>{dateLabel}</span>
            </div>
            <div className="gh-card commits-card-indent">
              {commits.map((c) => {
                const isExpanded = expandedSha === c.shortSha;
                const isSelected = selectedSha === c.shortSha;
                return (
                  <div
                    key={c.sha}
                    className="commit-row"
                    data-selected={isSelected ? "true" : undefined}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="commit-title-line">
                        <button
                          type="button"
                          className="commit-title-btn"
                          onClick={() => openCommitFile(c.files[0]!)}
                        >
                          {c.title}
                        </button>
                        <button
                          type="button"
                          className="commit-ellipsis-btn"
                          aria-expanded={isExpanded}
                          aria-label="Toggle commit description"
                          onClick={() => setExpandedSha(isExpanded ? null : c.shortSha)}
                          title="Toggle commit details"
                        >
                          <KebabHorizontalIcon size={12} />
                        </button>
                      </div>
                      <div className="commit-meta">
                        <span className="gh-avatar gh-avatar-sm">
                          {c.author.slice(0, 2).toUpperCase()}
                        </span>
                        <span>
                          <strong>{c.author}</strong>
                          {c.coAuthor ? ` and ${c.coAuthor}` : ""} committed on {c.dateShort}
                        </span>
                        {c.checksSummary && (
                          <span
                            className="commit-checks-badge"
                            data-status={c.checksSummary.status}
                          >
                            {c.checksSummary.status === "fail" ? (
                              <XCircleFillIcon size={13} />
                            ) : (
                              <CheckCircleFillIcon size={13} />
                            )}
                            <span>
                              {c.checksSummary.passed} / {c.checksSummary.total}
                            </span>
                          </span>
                        )}
                      </div>
                      {isExpanded && (
                        <div className="commit-expanded-body">
                          <p style={{ margin: 0, fontSize: 12.5, color: "#59636e" }}>{c.body}</p>
                          <div className="meta-chips">
                            {c.files.map((filePath) => (
                              <button
                                key={filePath}
                                type="button"
                                className="gh-btn gh-btn-sm mono"
                                onClick={() => openCommitFile(filePath)}
                              >
                                {filePath.split("/").pop()}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="commit-sha-group">
                      <button
                        type="button"
                        className="gh-sha-link mono"
                        onClick={() => openCommitFile(c.files[0]!)}
                        title={`View commit ${c.shortSha}`}
                      >
                        {c.shortSha}
                      </button>
                      <button
                        type="button"
                        className="gh-inline-icon-btn"
                        onClick={() => copySha(c.sha)}
                        title={`Copy full SHA ${c.sha}`}
                        aria-label={`Copy SHA ${c.shortSha}`}
                      >
                        {copiedSha === c.sha ? (
                          <CheckIcon size={14} className="gh-icon-success" />
                        ) : (
                          <CopyIcon size={14} />
                        )}
                      </button>
                      <button
                        type="button"
                        className="gh-inline-icon-btn"
                        title="Browse files changed in this commit"
                        aria-label={`Inspect files in ${c.shortSha}`}
                        onClick={() => openCommitFile(c.files[0]!)}
                      >
                        <CodeIcon size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export const commitList = definePane("commitList", {
  params: commitListParams,
  title: "Commits",
  icon: paneIcons.commitList,
  width: { min: 280, comfortable: 380 },
  height: { min: 180 },
  Component: CommitListPane,
});

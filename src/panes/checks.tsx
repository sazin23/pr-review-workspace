import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertIcon,
  ArrowLeftIcon,
  CheckCircleFillIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CommentIcon,
  SkipIcon,
  SyncIcon,
  XCircleFillIcon,
} from "@primer/octicons-react";
import { optional } from "jali-layout";
import {
  PaneHeaderActions,
  definePane,
  useActivity,
  useCommands,
  useJali,
  type PaneProps,
} from "jali-layout/react";
import { PR_FIXTURE } from "../data/prFixture";
import { paneIcons } from "../icons/githubIcons";
import { useWorkspaceStore, workspaceStore } from "../store/workspaceStore";
import { fileDiff } from "./fileDiff";

export const checksParams = {
  repo: String,
  number: Number,
  runId: optional(String),
};

function ChecksDonut({ passing, failing, total }: { passing: number; failing: number; total: number }) {
  const r = 9;
  const c = 2 * Math.PI * r;
  const passLen = total > 0 ? (passing / total) * c : 0;
  const failLen = total > 0 ? (failing / total) * c : 0;
  return (
    <svg width={24} height={24} viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
      <circle cx={12} cy={12} r={r} fill="none" stroke="var(--gh-border)" strokeWidth={3.5} />
      {passLen > 0 && (
        <circle
          cx={12}
          cy={12}
          r={r}
          fill="none"
          stroke="var(--gh-success)"
          strokeWidth={3.5}
          strokeDasharray={`${passLen} ${c}`}
          transform="rotate(-90 12 12)"
        />
      )}
      {failLen > 0 && (
        <circle
          cx={12}
          cy={12}
          r={r}
          fill="none"
          stroke="var(--gh-danger)"
          strokeWidth={3.5}
          strokeDasharray={`${failLen} ${c}`}
          strokeDashoffset={-passLen}
          transform="rotate(-90 12 12)"
        />
      )}
    </svg>
  );
}

function ChecksPane({ params, openHere, openBeside }: PaneProps<typeof checksParams>) {
  const jali = useJali();
  const checks = useWorkspaceStore((s) => s.checks);
  const [collapsedSuites, setCollapsedSuites] = useState<Record<string, boolean>>({});

  // In a narrow pane one half shows at a time: the list, or the run named in the params
  const showsRun = checks.some((c) => c.id === params.runId);
  const listRef = useRef<HTMLElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const moveFocus = useRef(false);

  const showRun = (runId?: string) => {
    moveFocus.current = true;
    openHere(checksKind({ repo: params.repo, number: params.number, runId }));
  };

  // The control just pressed may now be hidden, so focus goes to the half that replaced it
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    if (backRef.current?.offsetParent) backRef.current.focus();
    else if (!showsRun) listRef.current?.querySelector("button")?.focus();
  }, [params.runId, showsRun]);

  const selectedRun =
    checks.find((c) => c.id === params.runId) ??
    checks.find((c) => c.conclusion === "failure") ??
    checks[0];

  const counts = useMemo(() => {
    let failing = 0;
    let passing = 0;
    let neutral = 0;
    for (const c of checks) {
      if (c.conclusion === "failure") failing++;
      else if (c.conclusion === "success") passing++;
      else neutral++;
    }
    return { failing, passing, neutral, total: checks.length };
  }, [checks]);

  useActivity(counts.failing > 0 ? "error" : undefined);

  const suites = useMemo(() => {
    const map = new Map<string, typeof checks>();
    for (const run of checks) {
      const list = map.get(run.suite) ?? [];
      list.push(run);
      map.set(run.suite, list);
    }
    return [...map.entries()];
  }, [checks]);

  const headCommit = PR_FIXTURE.commits[PR_FIXTURE.commits.length - 1]!;

  const openAnnotatedFile = (path: string) => {
    const ref = fileDiff({ repo: params.repo, number: params.number, path });
    const existing = jali.model().paneOf(ref);
    if (existing) {
      if (existing.where === "tucked") jali.actions.putBack(existing.id);
      jali.actions.focus(existing.id);
      return;
    }
    openBeside(ref);
  };

  useCommands([
    {
      id: "checks.rerun-failed",
      title: "Re-run all failed checks",
      disabled: counts.failing === 0 ? "No failing checks" : false,
      run: () => workspaceStore.rerunFailedChecks(),
    },
    {
      id: "checks.rerun-selected",
      title: selectedRun ? `Re-run ${selectedRun.name}` : "Re-run selected check",
      disabled: selectedRun ? false : "No check selected",
      run: () => {
        if (selectedRun) workspaceStore.rerunCheck(selectedRun.id);
      },
    },
  ]);

  return (
    <div className="pane-body-flush">
      <PaneHeaderActions>
        <button
          type="button"
          className="gh-btn gh-btn-sm"
          disabled={counts.failing === 0}
          onClick={() => workspaceStore.rerunFailedChecks()}
        >
          <SyncIcon size={12} />
          <span>Re-run failed ({counts.failing})</span>
        </button>
      </PaneHeaderActions>

      {/* Top commit bar matching Screenshot 4 */}
      <div className="checks-commit-bar">
        <ChecksDonut
          passing={counts.passing}
          failing={counts.failing}
          total={counts.total}
        />
        <span className="checks-commit-title">{headCommit.title}</span>
        <span className="checks-commit-sha mono">
          {headCommit.shortSha}
        </span>
      </div>

      <div className="checks-layout" data-view={showsRun ? "run" : "list"}>
        <nav ref={listRef} className="checks-sidebar" aria-label="CI checks">
          {suites.map(([suiteName, runs]) => {
            const isCollapsed = !!collapsedSuites[suiteName];
            const annotationCount = runs.reduce((sum, r) => sum + r.annotations.length, 0);
            return (
              <div key={suiteName} className="checks-suite-group">
                <button
                  type="button"
                  className="checks-suite-toggle"
                  aria-expanded={!isCollapsed}
                  onClick={() =>
                    setCollapsedSuites((prev) => ({ ...prev, [suiteName]: !prev[suiteName] }))
                  }
                >
                  <span className="checks-suite-toggle-left">
                    {isCollapsed ? (
                      <ChevronRightIcon size={14} className="gh-icon-muted" />
                    ) : (
                      <ChevronDownIcon size={14} className="gh-icon-muted" />
                    )}
                    <span className="checks-suite-meta">
                      <span className="checks-suite-name">{suiteName}</span>
                      <span className="checks-suite-event">on: pull_request</span>
                    </span>
                  </span>
                  <span className="checks-suite-badge" title={`${runs.length} check(s)`}>
                    <CommentIcon size={13} className="gh-icon-muted" />
                    <span>{annotationCount > 0 ? annotationCount : runs.length}</span>
                  </span>
                </button>
                {!isCollapsed &&
                  runs.map((run) => {
                    const isSelected = run.id === selectedRun?.id;
                    return (
                      <button
                        key={run.id}
                        type="button"
                        aria-current={isSelected ? "true" : undefined}
                        className="checks-run-btn"
                        onClick={() => showRun(run.id)}
                      >
                        <span className="checks-run-left">
                          {run.conclusion === "success" ? (
                            <CheckCircleFillIcon size={14} className="gh-icon-success" />
                          ) : run.conclusion === "failure" ? (
                            <XCircleFillIcon size={14} className="gh-icon-danger" />
                          ) : (
                            <SkipIcon size={14} className="gh-icon-muted" />
                          )}
                          <span className="checks-run-name">{run.name}</span>
                        </span>
                        <span className="meta-empty mono" style={{ flexShrink: 0, fontSize: 11 }}>
                          {run.duration}
                        </span>
                      </button>
                    );
                  })}
              </div>
            );
          })}
        </nav>

        <div className="checks-detail">
          {selectedRun ? (
            <>
              <button
                ref={backRef}
                type="button"
                className="gh-btn gh-btn-sm checks-back-btn"
                onClick={() => showRun()}
              >
                <ArrowLeftIcon size={12} />
                <span>All checks</span>
              </button>
              <div className="checks-detail-header">
                <div>
                  <div className="checks-detail-title">
                    {selectedRun.conclusion === "success" ? (
                      <CheckCircleFillIcon size={16} className="gh-icon-success" />
                    ) : selectedRun.conclusion === "failure" ? (
                      <XCircleFillIcon size={16} className="gh-icon-danger" />
                    ) : (
                      <SkipIcon size={16} className="gh-icon-muted" />
                    )}
                    <span>{selectedRun.name}</span>
                  </div>
                  <div className="meta-empty">
                    {selectedRun.suite} · {selectedRun.event} ·{" "}
                    {selectedRun.required ? "Required" : "Non-required"} · {selectedRun.duration}
                  </div>
                </div>
                <button
                  type="button"
                  className="gh-btn gh-btn-sm"
                  onClick={() => workspaceStore.rerunCheck(selectedRun.id)}
                >
                  <SyncIcon size={12} />
                  <span>Re-run job</span>
                </button>
              </div>

              {selectedRun.annotations.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <div className="meta-section-head">
                    <span>Annotations ({selectedRun.annotations.length})</span>
                  </div>
                  {selectedRun.annotations.map((ann, idx) => (
                    <div
                      key={`${selectedRun.id}-ann-${idx}`}
                      className="checks-annotation-card"
                      data-level={ann.level}
                    >
                      <div className="checks-annotation-head">
                        <strong style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                          {ann.level === "failure" ? (
                            <XCircleFillIcon size={14} className="gh-icon-danger" />
                          ) : (
                            <AlertIcon size={14} className="gh-icon-attention" />
                          )}
                          {ann.title}
                        </strong>
                        <button
                          type="button"
                          className="pr-link-btn mono"
                          onClick={() => openAnnotatedFile(ann.path)}
                        >
                          {ann.path.split("/").pop()}:{ann.line}
                        </button>
                      </div>
                      <span className="meta-empty">{ann.message}</span>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <div className="meta-section-head" style={{ marginBottom: 6 }}>
                  <span>Job logs</span>
                </div>
                <pre className="checks-log-box mono" tabIndex={0} role="region" aria-label="Job logs">{selectedRun.logs.join("\n")}</pre>
              </div>
            </>
          ) : (
            <div className="checks-empty-state">
              <span>Select a check to view from the sidebar</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export const checksKind = definePane("checks", {
  params: checksParams,
  title: "Checks",
  icon: paneIcons.checks,
  // The open run is a view of the same checks
  identity: ({ repo, number }) => `${repo}#${number}`,
  width: { min: 280, comfortable: 360 },
  height: { min: 200 },
  Component: ChecksPane,
});

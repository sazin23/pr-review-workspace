/** Overview: whether it can merge, where the checks, comments and approvals stand, and what the change is for. */
import type { ReactNode } from "react";
import { ChevronRightIcon } from "@primer/octicons-react";
import { definePane, useCommands, useJali, type PaneProps } from "jali-layout/react";
import { PR } from "../../review/pull-request";
import { act, standing, useReview } from "../../state/work";
import { OutcomeIcon } from "../../ui/atoms/outcome-icon";
import { paneIcons } from "../../workspace/icons";
import { goToChecks, goToThreads } from "../../workspace/moves";
import { KIND } from "../../workspace/refs";
import "./overview.css";

function useMerge() {
  const { failed, waiting } = standing(useReview((r) => r.checks));
  const merged = useReview((r) => r.merged);
  const refused = useReview((r) => r.verdict === "request-changes");
  if (merged) return { ready: true, merged, heading: "Merged", words: `Into ${PR.base}` };
  const why = [
    refused && "You asked for changes",
    waiting.length > 0 && `Waiting for ${waiting.map((c) => c.name.toLowerCase()).join(" and ")}`,
  ].filter(Boolean);
  const ready = why.length === 0;
  if (!ready) return { ready, merged, heading: "Not ready to merge", words: why.join(". ") };
  const words = failed.length ? "Only checks that aren't required have failed" : "Every check has passed";
  return { ready, merged, heading: "Ready to merge", words };
}

/** A part of the summary that leads to its pane. */
function Standing({ name, count, onClick, bar }: { name: string; count: string; onClick(): void; bar: ReactNode }) {
  return (
    <button type="button" className="standing" onClick={onClick}>
      <span className="standing-head">
        <strong>{name}</strong>
        <span className="soft">{count}</span>
        <ChevronRightIcon size={14} className="tone-muted" />
      </span>
      {bar}
    </button>
  );
}

/** A bar shared out between parts of a whole. */
function Bar({ parts }: { parts: { tone: "good" | "bad" | "muted"; size: number }[] }) {
  return (
    <span className="bar" aria-hidden="true">
      {parts.map(({ tone, size }) =>
        size ? <span key={tone} data-tone={tone} style={{ flexGrow: size }} /> : null,
      )}
    </span>
  );
}

/** What each decision says under Approvals. */
const DECISION = {
  comment: { words: "none yet", tone: "muted" },
  approve: { words: "1, yours", tone: "good" },
  "request-changes": { words: "you asked for changes", tone: "bad" },
  none: { words: "none yet", tone: "muted" },
} as const;

function Overview({ node }: PaneProps) {
  const jali = useJali();
  const { ready, merged, heading, words } = useMerge();
  const checks = useReview((r) => r.checks);
  const threads = useReview((r) => r.threads);
  const decision = DECISION[useReview((r) => r.verdict) ?? "none"];
  const count = (outcome: string) => checks.filter((c) => c.outcome === outcome).length;
  const open = threads.filter((t) => !t.resolved).length;

  useCommands([
    {
      id: "merge",
      title: merged ? "Undo the merge" : "Merge pull request",
      disabled: !ready && words,
      run: act.toggleMerged,
    },
  ]);

  return (
    <div className="pane-body">
      <section className="card" aria-label="Merging">
        <div className="merge">
          <OutcomeIcon outcome={ready ? "success" : "failure"} size={28} />
          <div className="merge-words">
            <h3>{heading}</h3>
            <p className="soft">{words}</p>
          </div>
          <button type="button" className="btn" disabled={!ready} onClick={act.toggleMerged}>
            {merged ? "Undo merge" : "Merge pull request"}
          </button>
        </div>
        <div className="standings">
          <Standing
            name="Checks"
            count={
              count("running")
                ? `${count("running")} running`
                : count("failure")
                  ? `${count("failure")} failed`
                  : `${count("success")} passed`
            }
            onClick={() => void goToChecks(jali)}
            bar={
              <Bar
                parts={[
                  { tone: "good", size: count("success") },
                  { tone: "muted", size: count("skipped") + count("running") },
                  { tone: "bad", size: count("failure") },
                ]}
              />
            }
          />
          <Standing
            name="Threads"
            count={open ? `${open} open` : "all resolved"}
            onClick={() => goToThreads(jali, node.id)}
            bar={
              <Bar
                parts={[
                  { tone: "good", size: threads.length - open },
                  { tone: "muted", size: open },
                ]}
              />
            }
          />
          <div className="standing">
            <span className="standing-head">
              <strong>Approvals</strong>
              <span className="soft">{decision.words}</span>
            </span>
            <Bar parts={[{ tone: decision.tone, size: 1 }]} />
          </div>
        </div>
      </section>

      <section className="about">
        <h3>What it does</h3>
        <p>{PR.about}</p>
        <ul>
          {PR.points.map(({ text, sub }) => (
            <li key={text}>
              {text}
              {sub ? (
                <ul>
                  {sub.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export const overviewPane = definePane(KIND.overview, {
  title: "Overview",
  icon: paneIcons.overview,
  width: { min: 320, comfortable: 540 },
  height: { min: 200 },
  Component: Overview,
});

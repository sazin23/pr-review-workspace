/** Details: who reviews it, who has it, its labels, and the issue it closes. */
import type { ReactNode } from "react";
import { definePane, useCommands } from "jali-layout/react";
import { PR } from "../../review/pull-request";
import { act, useReview } from "../../state/work";
import { Avatar } from "../../ui/atoms/avatar";
import { paneIcons } from "../../workspace/icons";
import { KIND } from "../../workspace/refs";
import "./details.css";

/** A set of things to have or not: each a button that says which. */
function Choices({
  name,
  options,
  chosen,
  onToggle,
  status,
  children,
}: {
  name: string;
  options: string[];
  chosen: string[];
  onToggle(option: string): void;
  /** A word on one that is chosen */
  status?(option: string): ReactNode;
  children?(option: string): ReactNode;
}) {
  return (
    <section className="detail" aria-label={name}>
      <h3>{name}</h3>
      <div className="choices">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            className="choice"
            aria-pressed={chosen.includes(option)}
            onClick={() => onToggle(option)}
          >
            {children?.(option)}
            {option}
            {chosen.includes(option) ? status?.(option) : null}
          </button>
        ))}
      </div>
    </section>
  );
}

/** Where a reviewer stands. Only you act in this story, so the others are still waited for. */
function Stands({ name }: { name: string }) {
  const verdict = useReview((r) => r.verdict);
  const reviewed = useReview((r) => r.reviewed);
  const yours = name === PR.viewer;
  if (yours && verdict === "approve") return <span className="stands tone-good">approved</span>;
  if (yours && verdict === "request-changes") return <span className="stands tone-bad">asked for changes</span>;
  return <span className="stands">{yours && reviewed ? "commented" : "to review"}</span>;
}

function Details() {
  const reviewers = useReview((r) => r.reviewers);
  const assignees = useReview((r) => r.assignees);
  const labels = useReview((r) => r.labels);
  const others = PR.people.filter((p) => p !== PR.author);
  const face = (name: string) => <Avatar name={name} />;

  useCommands([
    {
      id: "take",
      title: assignees.includes(PR.viewer) ? "Give this pull request back" : "Assign it to yourself",
      run: () => act.toggleAssignee(PR.viewer),
    },
  ]);

  return (
    <div className="pane-body details">
      <Choices name="Reviewers" options={others} chosen={reviewers} onToggle={act.toggleReviewer} status={(name) => <Stands name={name} />}>
        {face}
      </Choices>
      <Choices name="Assigned to" options={PR.people} chosen={assignees} onToggle={act.toggleAssignee}>
        {face}
      </Choices>
      <Choices name="Labels" options={PR.labels.map((l) => l.name)} chosen={labels} onToggle={act.toggleLabel}>
        {(name) => <span className="dot" data-tone={PR.labels.find((l) => l.name === name)?.tone} />}
      </Choices>
      <section className="detail" aria-label="Closes">
        <h3>Closes</h3>
        <p>{PR.issue}</p>
      </section>
    </div>
  );
}

export const detailsPane = definePane(KIND.details, {
  title: "Details",
  icon: paneIcons.details,
  width: { min: 240, comfortable: 290, max: 420 },
  height: { min: 170 },
  Component: Details,
});

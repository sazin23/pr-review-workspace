/**
 * Checks: what ran on the change and how it ended. In a narrow pane the list and the open check take turns; in a wide
 * one they sit side by side.
 */
import { useEffect, useRef } from "react";
import { ArrowLeftIcon, SyncIcon } from "@primer/octicons-react";
import { optional } from "jali-layout";
import {
  definePane,
  useActivity,
  useCommands,
  useHeaderActions,
  useJali,
  type PaneProps,
} from "jali-layout/react";
import { fileName } from "../../review/places";
import type { Annotation, Check } from "../../review/types";
import { act, failing, useReview } from "../../state/work";
import { look } from "../../state/view";
import { OutcomeIcon } from "../../ui/atoms/outcome-icon";
import { paneIcons } from "../../workspace/icons";
import { goTo, PANE, rerunFailed, selectFile } from "../../workspace/moves";
import { checksRef, diffRef, KIND } from "../../workspace/refs";
import "./checks.css";

function Note({ note, onOpen }: { note: Annotation; onOpen(): void }) {
  return (
    <div className="check-note">
      <strong>{note.title}</strong>
      <p>{note.message}</p>
      <button type="button" className="file-chip mono" onClick={onOpen}>
        {fileName(note.path)}:{note.line}
      </button>
    </div>
  );
}

function OpenCheck({ check, onNote }: { check: Check; onNote(note: Annotation): void }) {
  const { annotation } = check;
  return (
    <>
      <div className="check-head">
        <OutcomeIcon outcome={check.outcome} size={18} />
        <div>
          <h3>{check.name}</h3>
          <p className="soft">
            {check.required ? "Required" : "Not required"} · {check.duration}
          </p>
        </div>
        <button type="button" className="btn btn-sm" onClick={() => act.rerun([check.id])}>
          <SyncIcon size={12} />
          Run again
        </button>
      </div>
      {annotation ? <Note note={annotation} onOpen={() => onNote(annotation)} /> : null}
      <pre className="code-box" tabIndex={0} role="region" aria-label={`Log of ${check.name}`}>
        {check.logs.join("\n")}
      </pre>
    </>
  );
}

const params = { open: optional(String) };

function Checks({ params: { open }, node, openHere }: PaneProps<typeof params>) {
  const jali = useJali();
  const checks = useReview((r) => r.checks);
  const { failed } = failing(checks);
  const chosen = checks.find((c) => c.id === open);
  const check = chosen ?? failed[0] ?? checks[0];

  useActivity(failed.length > 0 ? "error" : undefined);
  useCommands([
    {
      id: "rerun",
      title: check ? `Run “${check.name}” again` : "Run again",
      disabled: !check && "No check is open",
      run: () => check && act.rerun([check.id]),
    },
  ]);
  useHeaderActions(
    <button type="button" className="btn btn-sm" disabled={failed.length === 0} onClick={rerunFailed}>
      <SyncIcon size={12} />
      Run failed again
    </button>,
  );

  // The control just pressed may be hidden now, so focus goes to the half that took its place
  const list = useRef<HTMLElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const pressed = useRef(false);
  const show = (id?: string) => {
    pressed.current = true;
    openHere(checksRef(id));
  };
  useEffect(() => {
    if (!pressed.current) return;
    pressed.current = false;
    if (back.current?.checkVisibility()) back.current.focus();
    else if (!open) list.current?.querySelector("button")?.focus();
  }, [open]);

  const goToNote = (note: Annotation) => {
    look.reveal({ path: note.path, side: "new", line: note.line });
    if (jali.model().pane(PANE.files)) selectFile(jali, note.path);
    else goTo(jali, diffRef(note.path), node.id);
  };

  return (
    <div className="checks" data-view={chosen ? "check" : "list"}>
      <nav ref={list} className="check-list" aria-label="Checks">
        {[...Map.groupBy(checks, (c) => c.suite)].map(([suite, runs]) => (
          <section key={suite}>
            <h3>{suite}</h3>
            {runs.map((c) => (
              <button
                key={c.id}
                type="button"
                className="check"
                aria-current={c.id === check?.id || undefined}
                onClick={() => show(c.id)}
              >
                <OutcomeIcon outcome={c.outcome} />
                <span className="check-name">{c.name}</span>
                <span className="soft mono">{c.duration}</span>
              </button>
            ))}
          </section>
        ))}
      </nav>
      <div className="check-open">
        <button ref={back} type="button" className="btn btn-sm check-back" onClick={() => show()}>
          <ArrowLeftIcon size={12} />
          All checks
        </button>
        {check ? <OpenCheck check={check} onNote={goToNote} /> : <p className="empty">Nothing ran.</p>}
      </div>
    </div>
  );
}

export const checksPane = definePane(KIND.checks, {
  params,
  title: "Checks",
  icon: paneIcons.checks,
  // The open check is a view of the same checks
  identity: () => KIND.checks,
  width: { min: 260, comfortable: 360 },
  height: { min: 190 },
  Component: Checks,
});

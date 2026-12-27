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
import { act, standing, useReview } from "../../state/work";
import { look } from "../../state/view";
import { OutcomeIcon } from "../../ui/atoms/outcome-icon";
import { paneIcons } from "../../workspace/icons";
import { goToFile, rerunFailed } from "../../workspace/moves";
import { checksRef, KIND } from "../../workspace/refs";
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

/** One line of a log. Its time stays on the left when the words wrap. */
function LogLine({ children }: { children: string }) {
  const [, time = "", words = children] = /^(\d\d:\d\d:\d\d) +(.*)$/.exec(children) ?? [];
  return (
    <div className="log-line">
      <span className="log-time">{time}</span>
      <span>{words}</span>
    </div>
  );
}

function OpenCheck({
  check,
  onNote,
  onRerun,
}: {
  check: Check;
  onNote(note: Annotation): void;
  onRerun(): void;
}) {
  const { annotation } = check;
  const running = check.outcome === "running";
  return (
    <>
      <div className="check-head">
        <OutcomeIcon outcome={check.outcome} size={18} />
        <div>
          <h3>{check.name}</h3>
          <p className="soft" role="status">
            {check.required ? "Required" : "Not required"} · {check.duration}
          </p>
        </div>
        <button type="button" className="btn btn-sm" disabled={running} onClick={onRerun}>
          <SyncIcon size={12} />
          {running ? "Running…" : "Run again"}
        </button>
      </div>
      {annotation ? <Note note={annotation} onOpen={() => onNote(annotation)} /> : null}
      <div className="code-box mono" role="group" aria-label={`Log of ${check.name}`}>
        {check.logs.map((line, i) => (
          <LogLine key={i}>{line}</LogLine>
        ))}
        {running ? <LogLine>Running again…</LogLine> : null}
      </div>
    </>
  );
}

const params = { open: optional(String) };

function Checks({ params: { open }, node, openHere }: PaneProps<typeof params>) {
  const jali = useJali();
  const checks = useReview((r) => r.checks);
  const { failed, running } = standing(checks);
  const chosen = checks.find((c) => c.id === open);
  const check = chosen ?? running[0] ?? failed[0] ?? checks[0];

  useActivity(running.length > 0 ? "working" : failed.length > 0 ? "error" : undefined);
  // The check stays open while it runs, though another may be the first that failed by then
  const rerun = (id: string) => {
    act.rerun([id]);
    if (!chosen) openHere(checksRef(id));
  };
  useCommands([
    {
      id: "rerun",
      title: check ? `Run “${check.name}” again` : "Run again",
      disabled: !check ? "No check is open" : check.outcome === "running" && "It is running",
      run: () => check && rerun(check.id),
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
    goToFile(jali, note.path, node.id);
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
        {check ? <OpenCheck check={check} onNote={goToNote} onRerun={() => rerun(check.id)} /> : <p className="empty">Nothing ran.</p>}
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

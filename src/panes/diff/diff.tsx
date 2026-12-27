/** Diff: one file's changes, unified or split, with its threads on their lines. */
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { PinIcon } from "@primer/octicons-react";
import { definePane, useCommands, useJali, useTitle, type PaneProps } from "jali-layout/react";
import { fileName, lineKey, newThreadId, nextUnviewed, placeOf } from "../../review/places";
import { PR } from "../../review/pull-request";
import type { ChangedFile, DiffLine, Thread } from "../../review/types";
import { act, review, useReview } from "../../state/work";
import { look, useView, view } from "../../state/view";
import { CopyButton } from "../../ui/atoms/copy-button";
import { Counts } from "../../ui/molecules/counts";
import { paneIcons } from "../../workspace/icons";
import { goTo, goToNextUnviewed, goToThread, PANE, toggleViewed } from "../../workspace/moves";
import { diffRef, KIND } from "../../workspace/refs";
import { DiffTable, type LineThread } from "./diff-table";
import "./diff.css";

/** The threads of a file by line, with how many of your comments on each wait for the review. */
function useLineThreads(path: string) {
  const threads = useReview((r) => r.threads);
  const pending = useReview((r) => r.pending);
  return useMemo(() => {
    const byLine = new Map<string, LineThread>();
    for (const thread of threads)
      if (thread.path === path) byLine.set(lineKey(thread), { thread, waiting: 0 });
    for (const { thread } of pending) {
      if (thread.path !== path) continue;
      const here = byLine.get(lineKey(thread)) ?? { thread, waiting: 0 };
      byLine.set(lineKey(thread), { ...here, waiting: here.waiting + 1 });
    }
    return byLine;
  }, [threads, pending, path]);
}

/** Keeps the diff where the person left it, and brings a line into view when something asks for it. */
function useScroll(path: string, paused: boolean) {
  const box = useRef<HTMLDivElement>(null);
  const mode = useView((v) => v.diffMode);
  const reveal = useView((v) => (v.reveal?.path === path ? v.reveal : null));

  useLayoutEffect(() => {
    if (box.current && !paused) box.current.scrollTop = view().scrolled[path] ?? 0;
  }, [path, mode, paused]);

  useEffect(() => {
    const el = box.current;
    if (!reveal || !el || paused) return;
    const line = el.querySelector(`[data-line="${reveal.line}"]`);
    if (line) {
      const down = line.getBoundingClientRect().top - el.getBoundingClientRect().top;
      el.scrollTop += down - el.clientHeight / 3;
      const lit = { boxShadow: "inset 0 0 0 99px var(--accent-line)" };
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        line.animate([lit, lit, { boxShadow: "inset 0 0 0 99px transparent" }], 1200);
    }
    look.revealed();
  }, [reveal, paused]);

  return box;
}

/** Puts this file beside another in the compare layout. */
function useCompare(path: string) {
  const jali = useJali();
  return () => {
    if (jali.get().presetId === "compare") {
      const other = PR.files.find((f) => !jali.model().paneOf(diffRef(f.path)));
      if (other) goTo(jali, diffRef(other.path));
      return;
    }
    if (!jali.actions.preset("compare").ok) return;
    if (!jali.model().paneOf(diffRef(path))) jali.actions.openHere(PANE.diff, diffRef(path));
  };
}

function FileBar({ file, follows }: { file: ChangedFile; follows: boolean }) {
  const jali = useJali();
  const viewed = useReview((r) => r.viewed.includes(file.path));
  const mode = useView((v) => v.diffMode);
  const compare = useCompare(file.path);
  // Only the diff that follows the file list goes on to the next file: one kept to compare stays on its own
  const toggle = () => (follows ? toggleViewed(jali, file.path) : act.toggleViewed(file.path));
  const other = mode === "unified" ? "split" : "unified";

  useCommands([
    { id: "mode", title: `Show diffs ${other}`, run: () => look.setDiffMode(other) },
    { id: "viewed", title: viewed ? "Mark as not viewed" : "Mark as viewed", run: toggle },
    {
      id: "next",
      title: "Go to the next file not viewed",
      disabled: !nextUnviewed(review().viewed, file.path) && "Every other file is viewed",
      run: () => goToNextUnviewed(jali, file.path),
    },
    { id: "compare", title: "Compare with another file", run: compare },
  ]);

  return (
    <div className="file-bar">
      <span className="file-path mono" title={file.path}>
        {file.dir ? <span className="file-dir">{file.dir}/</span> : null}
        <span className="file-base">{file.name}</span>
      </span>
      <CopyButton text={file.path} what="Copy the file's path" />
      <Counts additions={file.additions} deletions={file.deletions} withSquares />
      <div className="actions">
        <label className="btn btn-sm">
          <input type="checkbox" checked={viewed} onChange={toggle} />
          Viewed
        </label>
        <div className="segmented" role="group" aria-label="Show diffs">
          {(["unified", "split"] as const).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => look.setDiffMode(m)}>
              {m === "unified" ? "Unified" : "Split"}
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-sm" onClick={compare}>
          <PinIcon size={12} />
          Compare
        </button>
      </div>
    </div>
  );
}

const params = { path: String };

function Diff({ params: { path }, node, paused }: PaneProps<typeof params>) {
  const jali = useJali();
  const file = PR.files.find((f) => f.path === path);
  const threads = useLineThreads(path);
  const box = useScroll(path, paused);
  useTitle(fileName(path));

  if (!file) return <p className="empty">{path} isn't in this pull request.</p>;

  const openThread = (line: DiffLine) => {
    const place = placeOf(path, line);
    const thread: Thread = threads.get(lineKey(place))?.thread ?? {
      ...place,
      id: newThreadId(place),
      resolved: false,
      replies: [],
    };
    goToThread(jali, thread, node.id);
  };

  return (
    <div className="diff">
      <FileBar file={file} follows={!!node.follows} />
      <div
        ref={box}
        className="diff-scroll"
        onScroll={(e) => look.setScrolled(path, Math.round(e.currentTarget.scrollTop))}
      >
        <DiffTable file={file} threads={threads} onThread={openThread} />
      </div>
    </div>
  );
}

export const diffPane = definePane(KIND.diff, {
  params,
  title: ({ path }) => fileName(path),
  icon: paneIcons.diff,
  width: { min: 340, comfortable: 560 },
  height: { min: 220 },
  Component: Diff,
});


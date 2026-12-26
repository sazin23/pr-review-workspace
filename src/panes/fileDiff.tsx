import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  CheckIcon,
  CommentIcon,
  CopyIcon,
  KebabHorizontalIcon,
  PinIcon,
  PlusIcon,
} from "@primer/octicons-react";
import {
  definePane,
  useCommands,
  useJali,
  useTitle,
  type PaneProps,
} from "jali-layout/react";
import { PR_FIXTURE, findFileByPath, type DiffLine, type ReviewThread } from "../data/prFixture";
import { paneIcons } from "../icons/githubIcons";
import {
  diffScrollKey,
  useWorkspaceStore,
  workspaceStore,
} from "../store/workspaceStore";
import { showIn } from "../layout/paneActions";
import { goToNextUnviewed, nextUnviewed, toggleViewedAndGoOn } from "../layout/reviewFlow";
import { lineKey, linePosition, lineThreadId } from "../utils/lineThread";
import { highlightGitHubLine } from "../utils/syntaxHighlight";
import { thread } from "./thread";

export const fileDiffParams = {
  repo: String,
  number: Number,
  path: String,
};

interface SplitPair {
  left?: DiffLine;
  right?: DiffLine;
}

function pairLinesForSplit(lines: DiffLine[]): SplitPair[] {
  const rows: SplitPair[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    if (line.type === "context") {
      rows.push({ left: line, right: line });
      i++;
      continue;
    }
    const dels: DiffLine[] = [];
    const adds: DiffLine[] = [];
    while (i < lines.length && lines[i]!.type === "del") {
      dels.push(lines[i]!);
      i++;
    }
    while (i < lines.length && lines[i]!.type === "add") {
      adds.push(lines[i]!);
      i++;
    }
    const count = Math.max(dels.length, adds.length);
    for (let j = 0; j < count; j++) {
      rows.push({ left: dels[j], right: adds[j] });
    }
  }
  return rows;
}

function diffstatBlocks(additions: number, deletions: number): ("add" | "del" | "none")[] {
  const total = additions + deletions;
  if (total === 0) return ["none", "none", "none", "none", "none"];
  const addCount = Math.min(5, Math.round((additions / total) * 5));
  const delCount = Math.min(5 - addCount, Math.round((deletions / total) * 5));
  const out: ("add" | "del" | "none")[] = [];
  for (let i = 0; i < addCount; i++) out.push("add");
  for (let i = 0; i < delCount; i++) out.push("del");
  while (out.length < 5) out.push("none");
  return out;
}

function FileDiffPane({ params, node, openBeside, paused }: PaneProps<typeof fileDiffParams>) {
  const jali = useJali();
  const file = findFileByPath(params.path);
  const mode = useWorkspaceStore((s) => s.diffMode);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  const scrollKey = diffScrollKey(params.repo, params.number, params.path);
  const viewed = useWorkspaceStore((s) => !!s.work.viewedFiles[params.path]);
  const allThreads = useWorkspaceStore((s) => s.threads);
  const threads = useMemo(
    () => allThreads.filter((t) => t.path === params.path),
    [allThreads, params.path],
  );
  const pending = useWorkspaceStore((s) => s.work.pending);
  const threadsByLine = useMemo(() => {
    const byLine: ThreadsByLine = new Map(
      threads.map((t) => [lineKey(t), { ...t, waiting: 0 }]),
    );
    for (const { thread: at } of pending) {
      if (at.path !== params.path) continue;
      const here = byLine.get(lineKey(at)) ?? { ...at, waiting: 0 };
      byLine.set(lineKey(at), { ...here, waiting: here.waiting + 1 });
    }
    return byLine;
  }, [threads, pending, params.path]);

  const shortName = file?.name ?? params.path.split("/").pop() ?? params.path;
  useTitle(shortName, { short: shortName });

  useLayoutEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || paused) return;
    const savedTop = workspaceStore.getDiffScroll(scrollKey);
    if (el.scrollTop !== savedTop) {
      el.scrollTop = savedTop;
    }
  }, [scrollKey, paused, mode]);

  // A thread opened from elsewhere brings its line into view and points it out, once
  const reveal = useWorkspaceStore((s) => (s.reveal?.path === params.path ? s.reveal : null));
  useEffect(() => {
    const box = scrollContainerRef.current;
    if (!reveal || !box || paused) return;
    const line = box.querySelector<HTMLElement>(`[data-line="${reveal.line}"]`);
    if (line) {
      const top = line.getBoundingClientRect().top - box.getBoundingClientRect().top;
      box.scrollTop += top - box.clientHeight / 3;
      if (!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        const from = { boxShadow: "inset 0 0 0 99px var(--gh-accent-line)" };
        line.animate?.([from, from, { boxShadow: "inset 0 0 0 99px transparent" }], 1200);
      }
    }
    workspaceStore.clearReveal();
  }, [reveal, paused]);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1400);
    return () => clearTimeout(t);
  }, [copied]);

  const pinToCompare = () => {
    jali.actions.setKept(node.id, true);
    const otherFile =
      PR_FIXTURE.files.find((f) => {
        if (f.path === params.path) return false;
        const alreadyOpen = jali.model().paneOf(
          fileDiff({ repo: params.repo, number: params.number, path: f.path }),
        );
        return !alreadyOpen;
      }) ?? PR_FIXTURE.files.find((f) => f.path !== params.path);

    if (jali.get().presetId !== "cross-file-compare") {
      const switched = jali.actions.preset("cross-file-compare");
      if (switched.ok) {
        const primary = jali.model().pane("diff-primary");
        if (primary && primary.ref.kind === "fileDiff" && primary.ref.params.path !== params.path) {
          const existing = jali.model().paneOf(
            fileDiff({ repo: params.repo, number: params.number, path: params.path }),
          );
          if (existing) {
            jali.actions.focus(existing.id);
          } else {
            jali.actions.openHere("diff-primary", fileDiff(params));
          }
        }
      }
      return;
    }

    if (otherFile) {
      openBeside(
        fileDiff({
          repo: params.repo,
          number: params.number,
          path: otherFile.path,
        }),
      );
    }
  };

  // Only the diff that follows the file list moves on: one kept for comparing stays on its file
  const toggleViewed = () =>
    node.follows
      ? toggleViewedAndGoOn(jali, params.path)
      : workspaceStore.toggleFileViewed(params.path);

  const openThreadForLine = (line: DiffLine) => {
    const position = linePosition(line);
    if (!position) return;
    const threadId =
      threadsByLine.get(lineKey(position))?.id ?? lineThreadId(params.path, position);
    const ref = thread({ repo: params.repo, number: params.number, threadId });
    const posted = threadsByLine.get(lineKey(position));
    if (posted) workspaceStore.rememberThread(posted.id, params.path);
    showIn(jali, "thread-active", ref, node.id);
  };

  useCommands([
    {
      id: "diff.toggle-mode",
      title: mode === "unified" ? "Switch diff to Split view" : "Switch diff to Unified view",
      run: () => workspaceStore.setDiffMode(mode === "unified" ? "split" : "unified"),
    },
    {
      id: "diff.pin-compare",
      title: "Pin file to Cross-File Compare",
      run: pinToCompare,
    },
    {
      id: "diff.toggle-viewed",
      title: viewed ? "Mark file as unviewed" : "Mark file as viewed",
      run: () => toggleViewed(),
    },
    {
      id: "diff.next-unviewed",
      title: "Go to the next unviewed file",
      disabled:
        nextUnviewed(workspaceStore.getSnapshot().work.viewedFiles, params.path) === undefined &&
        "Every other file is viewed",
      run: () => goToNextUnviewed(jali, params.path),
    },
  ]);

  if (!file) {
    return (
      <div className="pane-body">
        <p className="meta-empty">File not found in this pull request: {params.path}</p>
      </div>
    );
  }

  const blocks = diffstatBlocks(file.additions, file.deletions);

  return (
    <div className="pane-body-flush">
      {/* File bar: these controls stay visible here; in the pane header Jali hides them when narrow */}
      <div className="diff-subheader">
        <div className="diff-subheader-left">
          <span className="diff-filepath mono" title={file.path}>
            {file.dir && <span className="diff-filepath-dir">{file.dir}/</span>}
            <span className="diff-filepath-name">{file.name}</span>
          </span>
          <button
            type="button"
            className="gh-inline-icon-btn"
            aria-label="Copy file path"
            title="Copy file path"
            onClick={() => {
              void navigator.clipboard?.writeText(file.path);
              setCopied(true);
            }}
          >
            {copied ? (
              <CheckIcon size={14} className="gh-icon-success" />
            ) : (
              <CopyIcon size={14} />
            )}
          </button>
        </div>
        <div className="diff-subheader-right">
          <span className="gh-diffstat mono">
            <span className="gh-diffstat-add">+{file.additions}</span>
            {file.deletions > 0 && (
              <span className="gh-diffstat-del">-{file.deletions}</span>
            )}
            <span className="gh-diffstat-blocks" aria-hidden="true">
              {blocks.map((kind, i) => (
                <span
                  key={i}
                  className="gh-diffstat-block"
                  data-kind={kind === "none" ? undefined : kind}
                />
              ))}
            </span>
          </span>
          <label
            className="diff-viewed-toggle"
            data-viewed={viewed ? "true" : undefined}
          >
            <input
              type="checkbox"
              checked={viewed}
              onChange={() => toggleViewed()}
            />
            <span>Viewed</span>
          </label>
          <button
            type="button"
            className="gh-inline-icon-btn"
            aria-label="File comments"
            title="Add file comment"
            onClick={() => {
              const firstLine = file.hunks[0]?.lines[0];
              if (firstLine) openThreadForLine(firstLine);
            }}
          >
            <CommentIcon size={14} />
          </button>
          <div className="gh-segmented" role="group" aria-label="Diff layout">
            <button
              type="button"
              className="gh-segmented-btn"
              aria-pressed={mode === "unified"}
              onClick={() => workspaceStore.setDiffMode("unified")}
            >
              Unified
            </button>
            <button
              type="button"
              className="gh-segmented-btn"
              aria-pressed={mode === "split"}
              onClick={() => workspaceStore.setDiffMode("split")}
            >
              Split
            </button>
          </div>
          <button
            type="button"
            className="gh-btn gh-btn-sm diff-pin-btn"
            aria-label="Pin to Compare"
            title="Compare this file side by side with another file"
            onClick={pinToCompare}
          >
            <PinIcon size={12} />
            <span className="diff-pin-label">Pin to Compare</span>
          </button>
        </div>
      </div>

      <div
        ref={scrollContainerRef}
        className="diff-scroll-container"
        data-diff-scroll-key={scrollKey}
        onScroll={(e) => {
          workspaceStore.setDiffScroll(scrollKey, e.currentTarget.scrollTop);
        }}
      >
        {mode === "unified" ? (
          <table className="diff-table mono" aria-label={`Unified diff of ${file.name}`}>
            {/* Fixed-layout tables size columns from the first row, and hunk rows merge cells */}
            <colgroup>
              <col className="diff-col-num" />
              <col className="diff-col-num" />
              <col className="diff-col-sign" />
              <col />
            </colgroup>
            <tbody>
              {file.hunks.map((hunk) => (
                <FragmentHunkUnified
                  key={hunk.header}
                  hunkHeader={hunk.header}
                  lines={hunk.lines}
                  language={file.language}
                  threadsByLine={threadsByLine}
                  onOpenThread={openThreadForLine}
                />
              ))}
            </tbody>
          </table>
        ) : (
          <table className="diff-split-table mono" aria-label={`Split diff of ${file.name}`}>
            <colgroup>
              <col className="diff-col-num" />
              <col className="diff-col-sign" />
              <col />
              <col className="diff-col-num" />
              <col className="diff-col-sign" />
              <col />
            </colgroup>
            <tbody>
              {file.hunks.map((hunk) => (
                <FragmentHunkSplit
                  key={hunk.header}
                  hunkHeader={hunk.header}
                  lines={hunk.lines}
                  language={file.language}
                  threadsByLine={threadsByLine}
                  onOpenThread={openThreadForLine}
                />
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

/** A line's thread, and how many of your comments on it wait for the review. */
type ThreadsByLine = Map<string, ReviewThread & { waiting: number }>;

const lineOf = (line: DiffLine) => {
  const position = linePosition(line);
  return position && lineKey(position);
};

function AddThreadButton({ line, onOpen }: { line: DiffLine; onOpen: (line: DiffLine) => void }) {
  const position = linePosition(line);
  if (!position) return null;
  const label = `Comment on ${position.side === "del" ? "deleted line" : "line"} ${position.line}`;
  return (
    <button
      type="button"
      className="diff-add-thread-btn"
      title={label}
      aria-label={label}
      onClick={() => onOpen(line)}
    >
      <PlusIcon size={12} />
    </button>
  );
}

function ThreadPill({
  line,
  threadsByLine,
  onOpen,
}: {
  line: DiffLine;
  threadsByLine: ThreadsByLine;
  onOpen: (line: DiffLine) => void;
}) {
  const position = linePosition(line);
  const lineThread = position && threadsByLine.get(lineKey(position));
  if (!lineThread) return null;
  return (
    <button type="button" className="diff-thread-pill" onClick={() => onOpen(line)}>
      <CommentIcon size={11} />
      <span>
        {[
          lineThread.replies.length > 0 &&
            `${lineThread.replies.length} comment${lineThread.replies.length === 1 ? "" : "s"}`,
          lineThread.waiting > 0 && `${lineThread.waiting} pending`,
          lineThread.resolved && "resolved",
        ]
          .filter(Boolean)
          .join(" · ")}
      </span>
    </button>
  );
}

function FragmentHunkUnified({
  hunkHeader,
  lines,
  language,
  threadsByLine,
  onOpenThread,
}: {
  hunkHeader: string;
  lines: DiffLine[];
  language: string;
  threadsByLine: ThreadsByLine;
  onOpenThread: (line: DiffLine) => void;
}) {
  return (
    <>
      <tr className="diff-hunk-row">
        <td colSpan={2} className="diff-hunk-gutter">
          <KebabHorizontalIcon size={14} />
        </td>
        <td colSpan={2} className="diff-hunk-code">
          {hunkHeader}
        </td>
      </tr>
      {lines.map((line, idx) => {
        const rowClass =
          line.type === "add"
            ? "diff-row-add"
            : line.type === "del"
              ? "diff-row-del"
              : "";
        return (
          <tr key={`${hunkHeader}-${idx}`} className={rowClass}>
            <td className="diff-line-num">{line.oldLine ?? ""}</td>
            <td className="diff-line-num">{line.newLine ?? ""}</td>
            <td className="diff-line-sign">
              <AddThreadButton line={line} onOpen={onOpenThread} />
              <span aria-hidden="true">
                {line.type === "add" ? "+" : line.type === "del" ? "-" : " "}
              </span>
            </td>
            <td className="diff-line-code" data-line={lineOf(line)}>
              {highlightGitHubLine(line.content, language)}
              <ThreadPill line={line} threadsByLine={threadsByLine} onOpen={onOpenThread} />
            </td>
          </tr>
        );
      })}
    </>
  );
}

function FragmentHunkSplit({
  hunkHeader,
  lines,
  language,
  threadsByLine,
  onOpenThread,
}: {
  hunkHeader: string;
  lines: DiffLine[];
  language: string;
  threadsByLine: ThreadsByLine;
  onOpenThread: (line: DiffLine) => void;
}) {
  const pairs = pairLinesForSplit(lines);
  return (
    <>
      <tr className="diff-hunk-row">
        <td className="diff-hunk-gutter">
          <KebabHorizontalIcon size={14} />
        </td>
        <td colSpan={5} className="diff-hunk-code">
          {hunkHeader}
        </td>
      </tr>
      {pairs.map((pair, idx) => {
        const left = pair.left;
        const right = pair.right;
        // A context line shows on both sides; comments on it go on the right
        const deleted = left?.type === "del" ? left : undefined;
        return (
          <tr key={`${hunkHeader}-split-${idx}`}>
            <td
              className={`diff-line-num ${left?.type === "del" ? "diff-row-del" : !left ? "diff-empty-cell" : ""}`}
            >
              {left?.oldLine ?? ""}
            </td>
            <td
              className={`diff-line-sign ${left?.type === "del" ? "diff-row-del" : !left ? "diff-empty-cell" : ""}`}
            >
              {deleted && <AddThreadButton line={deleted} onOpen={onOpenThread} />}
              <span aria-hidden="true">{deleted ? "-" : " "}</span>
            </td>
            <td
              data-line={deleted && lineOf(deleted)}
              className={`diff-line-code diff-split-divider ${
                left?.type === "del" ? "diff-row-del" : !left ? "diff-empty-cell" : ""
              }`}
            >
              {left ? highlightGitHubLine(left.content, language) : ""}
              {deleted && (
                <ThreadPill line={deleted} threadsByLine={threadsByLine} onOpen={onOpenThread} />
              )}
            </td>
            <td
              className={`diff-line-num ${right?.type === "add" ? "diff-row-add" : !right ? "diff-empty-cell" : ""}`}
            >
              {right?.newLine ?? ""}
            </td>
            <td
              className={`diff-line-sign ${right?.type === "add" ? "diff-row-add" : !right ? "diff-empty-cell" : ""}`}
            >
              {right && <AddThreadButton line={right} onOpen={onOpenThread} />}
              <span aria-hidden="true">{right?.type === "add" ? "+" : " "}</span>
            </td>
            <td
              data-line={right && lineOf(right)}
              className={`diff-line-code ${
                right?.type === "add" ? "diff-row-add" : !right ? "diff-empty-cell" : ""
              }`}
            >
              {right ? highlightGitHubLine(right.content, language) : ""}
              {right && (
                <ThreadPill line={right} threadsByLine={threadsByLine} onOpen={onOpenThread} />
              )}
            </td>
          </tr>
        );
      })}
    </>
  );
}

export const fileDiff = definePane("fileDiff", {
  params: fileDiffParams,
  title: ({ path }) => path.split("/").pop() ?? path,
  icon: paneIcons.fileDiff,
  identity: ({ repo, number, path }) => `${repo}#${number}:${path}`,
  width: { min: 360, comfortable: 560 },
  height: { min: 220 },
  Component: FileDiffPane,
});

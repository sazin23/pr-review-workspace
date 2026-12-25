import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  CheckIcon,
  ChevronDownIcon,
  CommentIcon,
  CopyIcon,
  KebabHorizontalIcon,
  PinIcon,
  PlusIcon,
} from "@primer/octicons-react";
import { oneOf, optional } from "jali-layout";
import {
  PaneHeaderActions,
  definePane,
  useCommands,
  useJali,
  useTitle,
  type PaneProps,
} from "jali-layout/react";
import { PR_FIXTURE, findFileByPath, type DiffLine } from "../data/prFixture";
import { paneIcons } from "../icons/githubIcons";
import {
  diffScrollKey,
  useWorkspaceStore,
  workspaceStore,
} from "../store/workspaceStore";
import { highlightGitHubLine } from "../utils/syntaxHighlight";
import { thread } from "./thread";

export const fileDiffParams = {
  repo: String,
  number: Number,
  path: String,
  mode: optional(oneOf("unified", "split")),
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

function FileDiffPane({ params, node, openHere, openBeside, paused }: PaneProps<typeof fileDiffParams>) {
  const jali = useJali();
  const file = findFileByPath(params.path);
  const mode = params.mode ?? "unified";
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  const scrollKey = diffScrollKey(params.repo, params.number, params.path);
  const viewed = useWorkspaceStore((s) => !!s.viewedFiles[params.path]);
  const allThreads = useWorkspaceStore((s) => s.threads);
  const threads = useMemo(
    () => allThreads.filter((t) => t.path === params.path),
    [allThreads, params.path],
  );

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

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1400);
    return () => clearTimeout(t);
  }, [copied]);

  const switchMode = (nextMode: "unified" | "split") => {
    if (nextMode === mode) return;
    openHere(fileDiff({ ...params, mode: nextMode }));
  };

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
            jali.actions.openHere("diff-primary", fileDiff({ ...params, mode }));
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
          mode,
        }),
      );
    }
  };

  const openThreadForLine = (lineNumber: number, content: string) => {
    const existingThread = threads.find((t) => t.line === lineNumber);
    const threadId = existingThread
      ? existingThread.id
      : workspaceStore.createThreadOnLine(params.path, lineNumber, content);
    const ref = thread({ repo: params.repo, number: params.number, threadId });
    const existingPane = jali.model().pane("thread-active");
    if (existingPane) {
      jali.actions.openHere(existingPane.id, ref);
      jali.actions.focus(existingPane.id);
    } else {
      openBeside(ref);
    }
  };

  useCommands([
    {
      id: "diff.toggle-mode",
      title: mode === "unified" ? "Switch diff to Split view" : "Switch diff to Unified view",
      run: () => switchMode(mode === "unified" ? "split" : "unified"),
    },
    {
      id: "diff.pin-compare",
      title: "Pin file to Cross-File Compare",
      run: pinToCompare,
    },
    {
      id: "diff.toggle-viewed",
      title: viewed ? "Mark file as unviewed" : "Mark file as viewed",
      run: () => workspaceStore.toggleFileViewed(params.path),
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
      <PaneHeaderActions>
        <div className="gh-segmented" role="group" aria-label="Diff layout">
          <button
            type="button"
            className="gh-segmented-btn"
            aria-pressed={mode === "unified"}
            onClick={() => switchMode("unified")}
          >
            Unified
          </button>
          <button
            type="button"
            className="gh-segmented-btn"
            aria-pressed={mode === "split"}
            onClick={() => switchMode("split")}
          >
            Split
          </button>
        </div>
        <button
          type="button"
          className="gh-btn gh-btn-sm"
          onClick={pinToCompare}
          title="Compare this file side by side with another file"
        >
          <PinIcon size={12} />
          <span>Pin to Compare</span>
        </button>
      </PaneHeaderActions>

      {/* GitHub Diff File Subheader (exact Screenshot 5 header bar) */}
      <div className="diff-subheader">
        <div className="diff-subheader-left">
          <ChevronDownIcon size={14} className="gh-icon-muted" />
          <span className="diff-filepath mono">{file.path}</span>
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
              onChange={() => workspaceStore.toggleFileViewed(params.path)}
            />
            <span>Viewed</span>
          </label>
          <button
            type="button"
            className="gh-inline-icon-btn"
            aria-label="File comments"
            title="Add file comment"
            onClick={() => openThreadForLine(1, file.hunks[0]?.lines[0]?.content ?? "")}
          >
            <CommentIcon size={14} />
          </button>
          <button type="button" className="gh-inline-icon-btn" aria-label="More file options">
            <KebabHorizontalIcon size={14} />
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
                  threadsByLine={new Map(threads.map((t) => [t.line, t]))}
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
                  threadsByLine={new Map(threads.map((t) => [t.line, t]))}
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
  threadsByLine: Map<number, { id: string; resolved: boolean; replies: { id: string }[] }>;
  onOpenThread: (line: number, content: string) => void;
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
        const lineNum = line.newLine ?? line.oldLine ?? idx + 1;
        const lineThread = line.newLine ? threadsByLine.get(line.newLine) : undefined;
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
              <button
                type="button"
                className="diff-add-thread-btn"
                title={`Comment on line ${lineNum}`}
                aria-label={`Comment on line ${lineNum}`}
                onClick={() => onOpenThread(lineNum, line.content)}
              >
                <PlusIcon size={12} />
              </button>
              <span aria-hidden="true">
                {line.type === "add" ? "+" : line.type === "del" ? "-" : " "}
              </span>
            </td>
            <td className="diff-line-code">
              {highlightGitHubLine(line.content, language)}
              {lineThread && (
                <button
                  type="button"
                  className="diff-thread-pill"
                  onClick={() => onOpenThread(lineNum, line.content)}
                >
                  <CommentIcon size={11} />
                  <span>
                    {lineThread.replies.length} comment{lineThread.replies.length === 1 ? "" : "s"}
                    {lineThread.resolved ? " · resolved" : ""}
                  </span>
                </button>
              )}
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
  threadsByLine: Map<number, { id: string; resolved: boolean; replies: { id: string }[] }>;
  onOpenThread: (line: number, content: string) => void;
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
        const rightLineNum = right?.newLine;
        const lineThread = rightLineNum ? threadsByLine.get(rightLineNum) : undefined;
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
              {left?.type === "del" ? "-" : " "}
            </td>
            <td
              className={`diff-line-code diff-split-divider ${
                left?.type === "del" ? "diff-row-del" : !left ? "diff-empty-cell" : ""
              }`}
            >
              {left ? highlightGitHubLine(left.content, language) : ""}
            </td>
            <td
              className={`diff-line-num ${right?.type === "add" ? "diff-row-add" : !right ? "diff-empty-cell" : ""}`}
            >
              {right?.newLine ?? ""}
            </td>
            <td
              className={`diff-line-sign ${right?.type === "add" ? "diff-row-add" : !right ? "diff-empty-cell" : ""}`}
            >
              {right?.type === "add" ? "+" : " "}
            </td>
            <td
              className={`diff-line-code ${
                right?.type === "add" ? "diff-row-add" : !right ? "diff-empty-cell" : ""
              }`}
            >
              {right ? highlightGitHubLine(right.content, language) : ""}
              {lineThread && rightLineNum && (
                <button
                  type="button"
                  className="diff-thread-pill"
                  onClick={() => onOpenThread(rightLineNum, right.content)}
                >
                  <CommentIcon size={11} />
                  <span>
                    {lineThread.replies.length} comment{lineThread.replies.length === 1 ? "" : "s"}
                  </span>
                </button>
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

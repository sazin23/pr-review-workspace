/** The lines of a diff, unified or split. */
import { CommentIcon, PlusIcon } from "@primer/octicons-react";
import { lineKey, placeOf } from "../../review/places";
import type { ChangedFile, DiffHunk, DiffLine, Thread } from "../../review/types";
import { useView } from "../../state/view";
import { highlight } from "../../ui/lib/highlight";

export interface LineThread {
  thread: Thread;
  waiting: number;
}

interface TableProps {
  file: ChangedFile;
  threads: ReadonlyMap<string, LineThread>;
  onThread(line: DiffLine): void;
}

const SIGN = { add: "+", del: "−", context: "" };

/** The +/− of a line, and the button that starts a thread on it. */
function Sign({ line, path, onThread }: { line: DiffLine; path: string; onThread(line: DiffLine): void }) {
  const place = placeOf(path, line);
  const label = `Comment on ${place.side === "old" ? "removed line" : "line"} ${place.line}`;
  return (
    <>
      <button type="button" className="line-add" aria-label={label} title={label} onClick={() => onThread(line)}>
        <PlusIcon size={12} />
      </button>
      <span aria-hidden="true">{SIGN[line.type]}</span>
    </>
  );
}

function threadWords({ thread, waiting }: LineThread): string {
  const many = thread.replies.length;
  return [
    many > 0 && `${many} comment${many === 1 ? "" : "s"}`,
    waiting > 0 && `${waiting} pending`,
    thread.resolved && "resolved",
  ]
    .filter(Boolean)
    .join(" · ");
}

/** A line's code, and its thread if it has one. */
function Code({ line, file, threads, onThread }: TableProps & { line: DiffLine }) {
  const here = threads.get(lineKey(placeOf(file.path, line)));
  return (
    <>
      {highlight(line.content, file.language)}
      {here ? (
        <button type="button" className="line-thread" onClick={() => onThread(line)}>
          <CommentIcon size={11} />
          {threadWords(here)}
        </button>
      ) : null}
    </>
  );
}

const keyOf = (path: string, line: DiffLine) => lineKey(placeOf(path, line));

function UnifiedLine({ line, ...table }: TableProps & { line: DiffLine }) {
  return (
    <tr data-type={line.type}>
      <td className="line-number">{line.oldLine}</td>
      <td className="line-number">{line.newLine}</td>
      <td className="line-sign">
        <Sign line={line} path={table.file.path} onThread={table.onThread} />
      </td>
      <td className="line-code" data-line={keyOf(table.file.path, line)}>
        <Code line={line} {...table} />
      </td>
    </tr>
  );
}

/** Removed lines beside the added ones that take their place. */
function pairs(lines: DiffLine[]): { left?: DiffLine; right?: DiffLine }[] {
  const out: { left?: DiffLine; right?: DiffLine }[] = [];
  let removed: DiffLine[] = [];
  let added: DiffLine[] = [];
  const flush = () => {
    for (let i = 0; i < Math.max(removed.length, added.length); i++)
      out.push({ left: removed[i], right: added[i] });
    removed = [];
    added = [];
  };
  for (const line of lines) {
    if (line.type === "del") removed.push(line);
    else if (line.type === "add") added.push(line);
    else {
      flush();
      out.push({ left: line, right: line });
    }
  }
  flush();
  return out;
}

/** One side of a split line. A line that didn't change is on both; its button and thread are on the right. */
function Half({ line, side, ...table }: TableProps & { line: DiffLine | undefined; side: "old" | "new" }) {
  if (!line)
    return (
      <>
        <td className="line-number" data-type="none" />
        <td className="line-sign" data-type="none" />
        <td className="line-code" data-type="none" />
      </>
    );
  const own = side === "new" || line.type === "del";
  return (
    <>
      <td className="line-number" data-type={line.type}>
        {side === "old" ? line.oldLine : line.newLine}
      </td>
      <td className="line-sign" data-type={line.type}>
        {own ? <Sign line={line} path={table.file.path} onThread={table.onThread} /> : null}
      </td>
      <td
        className="line-code"
        data-type={line.type}
        data-line={own ? keyOf(table.file.path, line) : undefined}
      >
        {own ? <Code line={line} {...table} /> : highlight(line.content, table.file.language)}
      </td>
    </>
  );
}

function Hunk({ hunk, split, ...table }: TableProps & { hunk: DiffHunk; split: boolean }) {
  return (
    <tbody>
      <tr className="hunk">
        <td colSpan={split ? 6 : 4}>{hunk.header}</td>
      </tr>
      {split
        ? pairs(hunk.lines).map(({ left, right }, i) => (
            <tr key={i}>
              <Half line={left} side="old" {...table} />
              <Half line={right} side="new" {...table} />
            </tr>
          ))
        : hunk.lines.map((line, i) => <UnifiedLine key={i} line={line} {...table} />)}
    </tbody>
  );
}

export function DiffTable(props: TableProps) {
  const split = useView((v) => v.diffMode) === "split";
  // A fixed table takes its widths from the first row, whose cells are merged, so the columns say theirs
  return (
    <table className="diff-table mono" data-split={split || undefined} aria-label={`Changes to ${props.file.name}`}>
      <colgroup>
        <col className="col-number" />
        {split ? null : <col className="col-number" />}
        <col className="col-sign" />
        <col />
        {split ? (
          <>
            <col className="col-number" />
            <col className="col-sign" />
            <col />
          </>
        ) : null}
      </colgroup>
      {props.file.hunks.map((hunk) => (
        <Hunk key={hunk.header} hunk={hunk} split={split} {...props} />
      ))}
    </table>
  );
}

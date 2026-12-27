/** Lines, and the threads on them. */
import { PR } from "./pull-request";
import type { DiffLine, Place, Thread } from "./types";

/** A line's place in its file. */
export function placeOf(path: string, line: DiffLine): Place {
  return line.type === "del"
    ? { path, side: "old", line: line.oldLine ?? 0 }
    : { path, side: "new", line: line.newLine ?? 0 };
}

/** Tells the lines of one file apart: old line 5 and new line 5 are different places. */
export const lineKey = ({ side, line }: Pick<Place, "side" | "line">) => `${side}:${line}`;

/**
 * The id of a thread nobody has written in yet. It names its place, so the pane that shows it survives a reload, and
 * nothing is stored until the first comment.
 */
export const newThreadId = (place: Place) => `new:${lineKey(place)}:${place.path}`;

/** The id for a file with no threads: the thread pane says so, rather than keep another file's thread. */
export const noThreadId = (path: string) => `none:${path}`;

/** What an id made here stands for: an empty thread at its place, or a file without one. */
export function readThreadId(id: string): { thread?: Thread; fileWithout?: string } {
  if (id.startsWith("none:")) return { fileWithout: id.slice(5) };
  const match = /^new:(old|new):(\d+):(.+)$/.exec(id);
  if (!match) return {};
  const place: Place = {
    side: match[1] === "old" ? "old" : "new",
    line: Number(match[2]),
    path: match[3] ?? "",
  };
  return codeAt(place).length ? { thread: { id, ...place, resolved: false, replies: [] } } : {};
}

export interface NumberedLine {
  number: number;
  content: string;
}

/** The line at a place and a few around it, as the diff has them. Empty when there is no such line. */
export function codeAt({ path, side, line }: Place): NumberedLine[] {
  const lines = PR.files.find((f) => f.path === path)?.hunks.flatMap((h) => h.lines) ?? [];
  const numbered = lines.flatMap((l) => {
    const number = side === "old" ? l.oldLine : l.newLine;
    return number === undefined ? [] : [{ number, content: l.content }];
  });
  if (!numbered.some((l) => l.number === line)) return [];
  return numbered.filter((l) => Math.abs(l.number - line) <= 2);
}

const fileIndex = (path: string) => PR.files.findIndex((f) => f.path === path);

/** Threads as a reviewer meets them: file by file, then down the file. */
export const inReadingOrder = (threads: Thread[]): Thread[] =>
  threads.toSorted((a, b) => fileIndex(a.path) - fileIndex(b.path) || a.line - b.line);

/** The unresolved thread after (1) or before (-1) the one on screen, going round at the ends. */
export function nextUnresolved(threads: Thread[], from: string, step: 1 | -1): Thread | undefined {
  // The one on screen keeps its place in the order, even once it is resolved
  const order = inReadingOrder(threads).filter((t) => !t.resolved || t.id === from);
  const at = order.findIndex((t) => t.id === from);
  if (at < 0) return order.at(step === 1 ? 0 : -1);
  const next = order[(at + step + order.length) % order.length];
  return next?.id === from ? undefined : next;
}

/** The next file not marked as viewed, going round at the end. */
export function nextUnviewed(viewed: readonly string[], from: string): string | undefined {
  const at = fileIndex(from);
  const rest = [...PR.files.slice(at + 1), ...PR.files.slice(0, Math.max(at, 0))];
  return rest.find((f) => !viewed.includes(f.path))?.path;
}

export const fileName = (path: string) => path.split("/").at(-1) ?? path;

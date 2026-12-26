import {
  findFileByPath,
  type DiffLine,
  type ReviewThread,
} from "../data/prFixture";

/** Where a diff line sits: deleted lines use the old file's numbers, all others the new file's. */
export function linePosition(line: DiffLine): { side: "add" | "del"; line: number } | undefined {
  const side = line.type === "del" ? "del" : "add";
  const number = side === "del" ? line.oldLine : line.newLine;
  return number === undefined ? undefined : { side, line: number };
}

/** Matches a thread to its diff line. Old line 5 and new line 5 are different places. */
export function lineKey({ side, line }: { side: ReviewThread["side"]; line: number }): string {
  return `${side === "del" ? "del" : "add"}:${line}`;
}

/** The id of a thread started on a line. It names the line, so an unposted thread survives a reload. */
export function lineThreadId(path: string, position: { side: "add" | "del"; line: number }): string {
  return `line:${lineKey(position)}:${path}`;
}

/** The id for a file with no threads yet: the thread pane says so instead of keeping another file's thread. */
export const fileThreadId = (path: string) => `file:${path}`;

/** The file named by an id made by `fileThreadId`. */
export const fileOfThreadId = (id: string) => (id.startsWith("file:") ? id.slice(5) : undefined);

/** An empty thread for an id made by `lineThreadId`. It is only stored once its first comment is posted. */
export function threadFromLineId(id: string): ReviewThread | undefined {
  const match = /^line:(add|del):(\d+):(.+)$/.exec(id);
  if (!match) return undefined;
  const side = match[1] as "add" | "del";
  const line = Number(match[2]);
  const path = match[3]!;
  const diffLine = findFileByPath(path)
    ?.hunks.flatMap((h) => h.lines)
    .find((l) => {
      const position = linePosition(l);
      return position?.side === side && position.line === line;
    });
  if (!diffLine) return undefined;
  return {
    id,
    path,
    line,
    side,
    codeContext: [`${line}  ${diffLine.content}`],
    resolved: false,
    replies: [],
  };
}

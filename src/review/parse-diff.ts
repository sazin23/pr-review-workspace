/** Reads what `git diff` prints, as the files it changes. */
import type { ChangedFile, DiffHunk, DiffLine } from "./types";

const LANGUAGES: Record<string, string> = { ts: "ts", tsx: "ts", json: "json", yaml: "yaml" };

/** The lines of one file's patch, with their old and new numbers. */
function parseHunks(patch: string): DiffHunk[] {
  const hunks: DiffHunk[] = [];
  let oldLine = 0;
  let newLine = 0;
  for (const text of patch.split("\n")) {
    const header = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(text);
    if (header) {
      oldLine = Number(header[1]);
      newLine = Number(header[2]);
      hunks.push({ header: text, lines: [] });
      continue;
    }
    const lines = hunks.at(-1)?.lines;
    if (!lines) continue;
    const content = text.slice(1);
    if (text[0] === "+") lines.push({ type: "add", newLine: newLine++, content });
    else if (text[0] === "-") lines.push({ type: "del", oldLine: oldLine++, content });
    else if (text[0] === " ")
      lines.push({ type: "context", oldLine: oldLine++, newLine: newLine++, content });
  }
  return hunks;
}

function parseFile(part: string): ChangedFile {
  const path = /^a\/.+ b\/(.+)$/m.exec(part)?.[1] ?? "";
  const slash = path.lastIndexOf("/");
  const name = path.slice(slash + 1);
  const hunks = parseHunks(part);
  const count = (type: DiffLine["type"]) =>
    hunks.flatMap((h) => h.lines).filter((l) => l.type === type).length;
  return {
    path,
    dir: path.slice(0, Math.max(slash, 0)),
    name,
    status: /^new file/m.test(part)
      ? "added"
      : /^deleted file/m.test(part)
        ? "removed"
        : "modified",
    additions: count("add"),
    deletions: count("del"),
    language: LANGUAGES[name.split(".").at(-1) ?? ""] ?? "text",
    hunks,
  };
}

export const parseDiff = (diff: string): ChangedFile[] =>
  diff
    .split(/^diff --git /m)
    .slice(1)
    .map(parseFile);

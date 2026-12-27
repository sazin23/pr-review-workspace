import type { ChangedFile, DiffHunk, FileStatus } from "./prFixture";

const LANGUAGES: Record<string, string> = { ts: "ts", tsx: "tsx", json: "json", yaml: "yaml" };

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
      hunks.push({ header: text, oldStart: oldLine, newStart: newLine, lines: [] });
      continue;
    }
    const lines = hunks.at(-1)?.lines;
    const content = text.slice(1);
    if (!lines || !text) continue;
    if (text[0] === "+") lines.push({ type: "add", newLine: newLine++, content });
    else if (text[0] === "-") lines.push({ type: "del", oldLine: oldLine++, content });
    else if (text[0] === " ") {
      lines.push({ type: "context", oldLine: oldLine++, newLine: newLine++, content });
    }
  }
  return hunks;
}

/** What `git diff` prints, as the files it changes. */
export function parseDiff(diff: string): ChangedFile[] {
  return diff
    .split(/^diff --git /m)
    .slice(1)
    .map((part) => {
      const path = /^a\/.+ b\/(.+)$/m.exec(part)?.[1] ?? "";
      const slash = path.lastIndexOf("/");
      const name = path.slice(slash + 1);
      const status: FileStatus = /^new file/m.test(part)
        ? "added"
        : /^deleted file/m.test(part)
          ? "removed"
          : "modified";
      const hunks = parseHunks(part);
      const count = (type: "add" | "del") =>
        hunks.flatMap((h) => h.lines).filter((l) => l.type === type).length;
      return {
        path,
        dir: path.slice(0, Math.max(slash, 0)),
        name,
        status,
        additions: count("add"),
        deletions: count("del"),
        language: LANGUAGES[name.split(".").at(-1) ?? ""] ?? "text",
        hunks,
      };
    });
}

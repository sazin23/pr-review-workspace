/** The pull request's own logic, and that its made-up parts agree with each other. */
import { describe, expect, it } from "vitest";
import { inTreeOrder, toTree } from "./file-tree";
import { parseDiff } from "./parse-diff";
import {
  codeAt,
  inReadingOrder,
  newThreadId,
  nextUnresolved,
  nextUnviewed,
  noThreadId,
  readThreadId,
} from "./places";
import { PR } from "./pull-request";

const paths = PR.files.map((f) => f.path);

describe("the made-up pull request", () => {
  it("has files, commits, checks and threads that agree", () => {
    expect(new Set(PR.commits.flatMap((c) => c.files))).toEqual(new Set(paths));
    for (const { annotation } of PR.checks)
      if (annotation) expect(codeAt({ ...annotation, side: "new" })).not.toEqual([]);
    expect(PR.threads.map((t) => codeAt(t)[2]?.trim())).toEqual([
      "31      const minutes = Number(report.minutes);",
      "21          const response = await fetch(`/api/terminals/${terminal}/delays`);",
      "36              <DepartureRow key={sailing.id} sailing={sailing} delay={delays.get(sailing.id)} />",
    ]);
    const ids = PR.threads.map((t) => t.id);
    for (const { threadId } of PR.comments) if (threadId) expect(ids).toContain(threadId);
  });

  it("is ready to merge once the required check runs again", () => {
    const required = PR.checks.filter((c) => c.required && c.outcome === "failure");
    expect(required.map((c) => c.again?.outcome)).toEqual(["success"]);
  });
});

describe("a diff", () => {
  it("is read as git prints it", () => {
    const [added, changed] = parseDiff(
      "diff --git a/x/new.ts b/x/new.ts\nnew file mode 100644\n--- /dev/null\n+++ b/x/new.ts\n@@ -0,0 +1 @@\n+one\ndiff --git a/y.md b/y.md\n--- a/y.md\n+++ b/y.md\n@@ -1,2 +1,2 @@\n same\n-old\n+new\n\\ No newline at end of file\n",
    );
    expect(added).toMatchObject({ path: "x/new.ts", dir: "x", status: "added", additions: 1 });
    expect(changed).toMatchObject({ dir: "", status: "modified", additions: 1, deletions: 1 });
    expect(changed?.hunks[0]?.lines).toEqual([
      { type: "context", oldLine: 1, newLine: 1, content: "same" },
      { type: "del", oldLine: 2, content: "old" },
      { type: "add", newLine: 2, content: "new" },
    ]);
  });

  it("lists folders before files, and joins a folder that holds only a folder", () => {
    const tree = toTree(PR.files);
    expect(tree.folders.map((f) => f.name)).toEqual(["src/board"]);
    expect(tree.folders[0]?.folders.map((f) => f.name)).toEqual(["live"]);
    expect(inTreeOrder(PR.files)).toEqual(PR.files);
  });
});

describe("threads and files, one after the other", () => {
  const [first, second, resolved] = inReadingOrder(PR.threads);

  it("goes round the open threads, from a resolved one too", () => {
    expect(nextUnresolved(PR.threads, first?.id ?? "", 1)).toBe(second);
    expect(nextUnresolved(PR.threads, second?.id ?? "", 1)).toBe(first);
    expect(nextUnresolved(PR.threads, resolved?.id ?? "", -1)).toBe(second);
    expect(nextUnresolved(PR.threads, "none:package.json", -1)).toBe(second);
  });

  it("goes round the files not viewed", () => {
    expect(nextUnviewed([paths[1] ?? ""], paths[0] ?? "")).toBe(paths[2]);
    expect(nextUnviewed([], paths.at(-1) ?? "")).toBe(paths[0]);
    expect(nextUnviewed(paths, paths[0] ?? "")).toBeUndefined();
  });

  it("reads the place of a new thread back from its id, and refuses a place that isn't there", () => {
    const place = { path: paths[0] ?? "", side: "new" as const, line: 5 };
    expect(readThreadId(newThreadId(place)).thread).toMatchObject(place);
    expect(readThreadId(newThreadId({ ...place, line: 9999 }))).toEqual({});
    expect(readThreadId(noThreadId("package.json"))).toEqual({ fileWithout: "package.json" });
    expect(readThreadId("gone")).toEqual({});
  });
});

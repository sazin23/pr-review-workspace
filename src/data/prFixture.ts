import { inTreeOrder } from "../utils/fileTree";
import ferryBoardDiff from "./ferry-board.diff?raw";
import { parseDiff } from "./parseDiff";

export type FileStatus = "added" | "modified" | "removed" | "renamed";

export interface DiffLine {
  type: "context" | "add" | "del";
  oldLine?: number;
  newLine?: number;
  content: string;
}

export interface DiffHunk {
  header: string;
  oldStart: number;
  newStart: number;
  lines: DiffLine[];
}

export interface ChangedFile {
  path: string;
  dir: string;
  name: string;
  status: FileStatus;
  additions: number;
  deletions: number;
  language: string;
  hunks: DiffHunk[];
}

export interface CommitEntry {
  sha: string;
  shortSha: string;
  title: string;
  body: string;
  author: string;
  dateGroup: string;
  dateShort: string;
  checksSummary?: { passed: number; total: number; status: "pass" | "fail" };
  files: string[];
}

export type CheckConclusion = "success" | "failure" | "neutral" | "running";

export interface CheckAnnotation {
  path: string;
  line: number;
  level: "failure" | "warning" | "notice";
  title: string;
  message: string;
}

export interface CheckRun {
  id: string;
  suite: string;
  name: string;
  event: string;
  conclusion: CheckConclusion;
  required: boolean;
  duration: string;
  logs: string[];
  annotations: CheckAnnotation[];
}

export type Role = "Author" | "Reviewer" | "Collaborator" | "Bot";

export interface TimelineComment {
  id: string;
  author: string;
  role?: Role;
  createdAt: string;
  body: string;
  mine: boolean;
  resolved: boolean;
  kind: "comment" | "review";
  threadId?: string;
  filePath?: string;
}

export interface ThreadReply {
  id: string;
  author: string;
  role?: Role;
  createdAt: string;
  body: string;
}

export interface ReviewThread {
  id: string;
  path: string;
  line: number;
  side: "add" | "del" | "context";
  codeContext: string[];
  resolved: boolean;
  outdated?: boolean;
  replies: ThreadReply[];
}

export interface PrFixture {
  /** You, in this story: a reviewer, not the author */
  viewer: string;
  owner: string;
  repo: string;
  fullRepo: string;
  number: number;
  title: string;
  state: "open" | "draft" | "closed";
  author: string;
  openedAt: string;
  editedBy: string;
  editedAt: string;
  baseBranch: string;
  headBranch: string;
  additions: number;
  deletions: number;
  descriptionIntro: string;
  descriptionBullets: { text: string; sub?: string[] }[];
  linkedIssue: string;
  participants: string[];
  files: ChangedFile[];
  commits: CommitEntry[];
  checks: CheckRun[];
  comments: TimelineComment[];
  threads: ReviewThread[];
}

/** Which pull request a pane is about. */
export interface PrContext {
  repo: string;
  number: number;
}

/**
 * A made-up pull request on a made-up project: the departure board of a ferry terminal gets live delays. The diff is
 * a real one (ferry-board.diff), from code that compiles, so its line numbers and counts are right.
 */
const files = inTreeOrder(parseDiff(ferryBoardDiff));
const sum = (of: "additions" | "deletions") => files.reduce((total, f) => total + f[of], 0);

/** A few lines around a thread's own, as the diff has them. */
function around(path: string, line: number): string[] {
  const lines = files.find((f) => f.path === path)?.hunks.flatMap((h) => h.lines) ?? [];
  return lines
    .filter((l) => l.newLine !== undefined && Math.abs(l.newLine - line) <= 2)
    .map((l) => `${l.newLine}  ${l.content}`);
}

const PARSE = "src/board/live/parseDelays.ts";
const HOOK = "src/board/live/useLiveDelays.ts";
const BADGE_TEST = "src/board/DelayBadge.test.tsx";
const BOARD = "src/board/DepartureBoard.tsx";

const run = (check: Omit<CheckRun, "event" | "annotations"> & Partial<CheckRun>): CheckRun => ({
  event: "on: pull_request",
  annotations: [],
  ...check,
});

export const PR_FIXTURE: PrFixture = {
  viewer: "sam-r",
  owner: "tidewater",
  repo: "ferry-board",
  fullRepo: "tidewater/ferry-board",
  number: 212,
  title: "Show live delays on the departure board",
  state: "open",
  author: "ines-m",
  openedAt: "yesterday",
  editedBy: "ines-m",
  editedAt: "3 hours ago",
  baseBranch: "main",
  headBranch: "live-delays",
  additions: sum("additions"),
  deletions: sum("deletions"),
  descriptionIntro:
    "The board in the terminal only knows the timetable. This adds the delays the harbour office already publishes.",
  descriptionBullets: [
    {
      text: "Asks for delays every 30 seconds, and shows them on each row.",
      sub: [
        "A sailing is late from two minutes on. Less than that, nobody runs.",
        "Reports older than 15 minutes are left out.",
      ],
    },
    {
      text: "Says each status in words, so the colour is never the only sign.",
    },
    {
      text: "Keeps the last delays when the office doesn't answer, and says so under the board.",
    },
  ],
  linkedIssue: "#198 Show delays on the board",
  participants: ["ines-m", "sam-r", "tomas-k", "harbour-bot[bot]"],
  files,
  commits: [
    {
      sha: "5c1e0b7a94d2f3866b1f0de27a4c95b8130e7f42",
      shortSha: "5c1e0b7",
      title: "Read live delays from the harbour office",
      body: "One hook that asks, and one function that turns the answer into a delay for each sailing.",
      author: "ines-m",
      dateGroup: "Commits on Dec 1, 2026",
      dateShort: "Dec 1",
      files: [PARSE, HOOK],
    },
    {
      sha: "e07d4a1f5b3c28896de1470bfa52c3d96e8b0a15",
      shortSha: "e07d4a1",
      title: "Show each sailing's delay on its row",
      body: "A badge that says the status in words, with a test for each.",
      author: "ines-m",
      dateGroup: "Commits on Dec 1, 2026",
      dateShort: "Dec 1",
      files: [
        "src/board/DelayBadge.tsx",
        BADGE_TEST,
        "src/board/DepartureRow.tsx",
        "package.json",
        "pnpm-lock.yaml",
      ],
    },
    {
      sha: "91ba6f3d0e8c4725a7d61b9f4e2308cc57f1da60",
      shortSha: "91ba6f3",
      title: "Put live delays on the departure board",
      body: "Rows are keyed by sailing now, so a badge stays with its sailing as the list moves up.",
      author: "ines-m",
      dateGroup: "Commits on Dec 2, 2026",
      dateShort: "Dec 2",
      checksSummary: { passed: 6, total: 9, status: "fail" },
      files: [BOARD],
    },
  ],
  checks: [
    run({
      id: "unit-tests",
      suite: "Build and test",
      name: "Unit tests",
      conclusion: "failure",
      required: true,
      duration: "52s",
      logs: [
        "09:12:06  vitest run",
        "09:12:51  FAIL  src/board/DelayBadge.test.tsx > says how late a sailing is",
        "09:12:51  Unable to find an element with the text: 12 mins late",
        "09:12:51  The page has: 12 min late",
        "09:12:52  Tests  1 failed | 2 passed (3)",
      ],
      annotations: [
        {
          path: BADGE_TEST,
          line: 13,
          level: "failure",
          title: "Expected \"12 mins late\"",
          message: "The badge says \"12 min late\". Change the test or the badge, so the two agree.",
        },
      ],
    }),
    run({
      id: "typecheck",
      suite: "Build and test",
      name: "Typecheck",
      conclusion: "success",
      required: true,
      duration: "21s",
      logs: ["09:12:05  tsc --noEmit", "09:12:26  No errors"],
    }),
    run({
      id: "build",
      suite: "Build and test",
      name: "Build",
      conclusion: "success",
      required: true,
      duration: "34s",
      logs: ["09:12:05  vite build", "09:12:39  Built in 8.1 s"],
    }),
    run({
      id: "lint",
      suite: "Build and test",
      name: "Lint",
      conclusion: "success",
      required: false,
      duration: "12s",
      logs: ["09:12:05  Checked 8 files", "09:12:17  No problems"],
    }),
    run({
      id: "bundle-size",
      suite: "Board quality",
      name: "Bundle size",
      conclusion: "failure",
      required: false,
      duration: "40s",
      logs: [
        "09:12:41  Board: 48.2 kB, was 46.9 kB",
        "09:12:41  Grew by 1.3 kB. The limit for one change is 1 kB.",
      ],
      annotations: [
        {
          path: BOARD,
          line: 5,
          level: "warning",
          title: "The board grew by 1.3 kB",
          message: "Most of it is the live delays. The tablets in the terminals are on a slow network.",
        },
      ],
    }),
    run({
      id: "contrast",
      suite: "Board quality",
      name: "Contrast from 10 metres",
      conclusion: "success",
      required: false,
      duration: "18s",
      logs: ["09:12:58  All 4 statuses can be told apart, in colour and in grey"],
    }),
    run({
      id: "screen-reader",
      suite: "Board quality",
      name: "Screen reader names",
      conclusion: "success",
      required: false,
      duration: "25s",
      logs: ["09:13:05  8 rows read in order, each with its status"],
    }),
    run({
      id: "preview",
      suite: "Preview",
      name: "Deploy preview",
      conclusion: "success",
      required: false,
      duration: "1m 6s",
      logs: ["09:13:11  The preview is ready"],
    }),
    run({
      id: "tablet",
      suite: "Preview",
      name: "Run on the terminal's tablet",
      conclusion: "neutral",
      required: false,
      duration: "skipped",
      logs: ["Skipped: the tablet at Pier 2 is not connected"],
    }),
  ],
  comments: [
    {
      id: "c-1",
      author: "tomas-k",
      role: "Collaborator",
      createdAt: "2 hours ago",
      body: "Tried the preview on the tablet at Pier 2. The status is easy to read from the queue.",
      mine: false,
      resolved: false,
      kind: "comment",
    },
    {
      id: "c-2",
      author: "sam-r",
      role: "Reviewer",
      createdAt: "4 hours ago",
      body: "One question about sailings the office says nothing about: `minutes` can be `null`.",
      mine: true,
      resolved: false,
      kind: "review",
      threadId: "thread-unknown-delay",
    },
    {
      id: "c-3",
      author: "harbour-bot[bot]",
      role: "Bot",
      createdAt: "yesterday",
      body: "The preview is ready. The board is on screen in **0.8 s**, as before.",
      mine: false,
      resolved: true,
      kind: "comment",
    },
  ],
  threads: [
    {
      id: "thread-unknown-delay",
      path: PARSE,
      line: 31,
      side: "add",
      codeContext: around(PARSE, 31),
      resolved: false,
      replies: [
        {
          id: "tr-1",
          author: "sam-r",
          role: "Reviewer",
          createdAt: "4 hours ago",
          body: "`Number(null)` is `0`, so a sailing the office knows nothing about would say **On time**. Can we skip those, so the row stays on **Scheduled**?",
        },
        {
          id: "tr-2",
          author: "ines-m",
          role: "Author",
          createdAt: "2 hours ago",
          body: "Good catch. I'll leave out reports where `minutes` is `null`, and add a test for it.",
        },
      ],
    },
    {
      id: "thread-late-answer",
      path: HOOK,
      line: 21,
      side: "add",
      codeContext: around(HOOK, 21),
      resolved: false,
      replies: [
        {
          id: "tr-3",
          author: "tomas-k",
          role: "Collaborator",
          createdAt: "3 hours ago",
          body: "If someone changes terminal while this is on its way, the old terminal's delays can arrive last and win. An `AbortController` in the cleanup would stop that.",
        },
      ],
    },
    {
      id: "thread-row-key",
      path: BOARD,
      line: 36,
      side: "add",
      codeContext: around(BOARD, 36),
      resolved: true,
      replies: [
        {
          id: "tr-4",
          author: "tomas-k",
          role: "Collaborator",
          createdAt: "yesterday",
          body: "Nice that this is keyed by `sailing.id` now. With the index, a badge would jump to the next row when a ferry leaves.",
        },
        {
          id: "tr-5",
          author: "ines-m",
          role: "Author",
          createdAt: "yesterday",
          body: "Yes, that's how I found it.",
        },
      ],
    },
  ],
};

export const DEFAULT_PR: PrContext = { repo: PR_FIXTURE.fullRepo, number: PR_FIXTURE.number };

export function findFileByPath(path: string): ChangedFile | undefined {
  return PR_FIXTURE.files.find((f) => f.path === path);
}

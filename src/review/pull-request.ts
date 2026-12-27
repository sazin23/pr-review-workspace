/**
 * The pull request: made up, on a made-up project. The departure board of a ferry terminal gets live delays. Its diff
 * is a real one (ferry-board.diff), from code that compiles, so its lines and counts are right; review.test.ts checks
 * that the commits, checks and threads agree with it.
 */
import ferryBoardDiff from "./ferry-board.diff?raw";
import { inTreeOrder } from "./file-tree";
import { parseDiff } from "./parse-diff";
import type { PullRequest } from "./types";

const PARSE = "src/board/live/parseDelays.ts";
const HOOK = "src/board/live/useLiveDelays.ts";
const BOARD = "src/board/DepartureBoard.tsx";

/** When something happened: this many hours before your first visit. */
const ago = (hours: number) => -hours * 3_600_000;

export const PR: PullRequest = {
  viewer: "sam-r",
  owner: "tidewater",
  repo: "ferry-board",
  number: 212,
  title: "Show live delays on the departure board",
  author: "ines-m",
  opened: ago(26),
  base: "main",
  head: "live-delays",
  about:
    "The board in the terminal only knows the timetable. This adds the delays the harbour office already publishes.",
  points: [
    {
      text: "Asks for delays every 30 seconds, and shows them on each row.",
      sub: [
        "A sailing is late from two minutes on. Less than that, nobody runs.",
        "Reports older than 15 minutes are left out.",
      ],
    },
    { text: "Says each status in words, so the colour is never the only sign." },
    { text: "Keeps the last delays when the office doesn't answer, and says so under the board." },
  ],
  issue: "#198 Show delays on the board",
  people: ["ines-m", "sam-r", "tomas-k", "lena-v"],
  labels: [
    { name: "live data", tone: "blue" },
    { name: "accessibility", tone: "purple" },
    { name: "terminal tablets", tone: "green" },
  ],
  files: inTreeOrder(parseDiff(ferryBoardDiff)),
  commits: [
    {
      sha: "91ba6f3d0e8c4725a7d61b9f4e2308cc57f1da60",
      title: "Put live delays on the departure board",
      body: "Rows are keyed by sailing now, so a badge stays with its sailing as the list moves up.",
      author: "ines-m",
      at: ago(27),
      files: [BOARD],
    },
    {
      sha: "e07d4a1f5b3c28896de1470bfa52c3d96e8b0a15",
      title: "Show each sailing's delay on its row",
      body: "A badge that says the status in words, with its tests.",
      author: "ines-m",
      at: ago(50),
      files: [
        "src/board/DelayBadge.tsx",
        "src/board/DelayBadge.test.tsx",
        "src/board/DepartureRow.tsx",
        "package.json",
        "pnpm-lock.yaml",
      ],
    },
    {
      sha: "5c1e0b7a94d2f3866b1f0de27a4c95b8130e7f42",
      title: "Read live delays from the harbour office",
      body: "One hook that asks, and one function that turns the answer into a delay for each sailing.",
      author: "ines-m",
      at: ago(52),
      files: [PARSE, HOOK],
    },
  ],
  checks: [
    {
      id: "tablet",
      suite: "On the real thing",
      name: "Terminal tablet",
      outcome: "failure",
      required: true,
      duration: "2m 0s",
      logs: [
        "09:13:10  Calling the tablet at Pier 2",
        "09:15:10  No answer after 2 minutes. It may have been asleep.",
      ],
      again: {
        outcome: "success",
        duration: "38s",
        logs: [
          "09:31:02  Calling the tablet at Pier 2",
          "09:31:09  It answered",
          "09:31:40  8 rows on screen, each with its status",
        ],
      },
    },
    {
      id: "preview",
      suite: "On the real thing",
      name: "Deploy preview",
      outcome: "success",
      required: false,
      duration: "1m 6s",
      logs: ["09:13:11  The preview is ready"],
    },
    {
      id: "size",
      suite: "Board quality",
      name: "Bundle size",
      outcome: "failure",
      required: false,
      duration: "40s",
      logs: [
        "09:12:41  Board: 48.2 kB, was 46.9 kB",
        "09:12:41  Grew by 1.3 kB. The limit for one change is 1 kB.",
      ],
      annotation: {
        path: BOARD,
        line: 5,
        title: "The board grew by 1.3 kB",
        message: "Most of it is the live delays. The tablets are on a slow network.",
      },
    },
    {
      id: "contrast",
      suite: "Board quality",
      name: "Contrast from 10 metres",
      outcome: "success",
      required: false,
      duration: "18s",
      logs: ["09:12:58  All 4 statuses can be told apart, in colour and in grey"],
    },
    {
      id: "screen-reader",
      suite: "Board quality",
      name: "Screen reader names",
      outcome: "success",
      required: false,
      duration: "25s",
      logs: ["09:13:05  8 rows read in order, each with its status"],
    },
    {
      id: "tests",
      suite: "Build and test",
      name: "Unit tests",
      outcome: "success",
      required: true,
      duration: "52s",
      logs: ["09:12:06  vitest run", "09:12:52  Tests  3 passed (3)"],
    },
    {
      id: "typecheck",
      suite: "Build and test",
      name: "Typecheck",
      outcome: "success",
      required: true,
      duration: "21s",
      logs: ["09:12:05  tsc --noEmit", "09:12:26  No errors"],
    },
    {
      id: "build",
      suite: "Build and test",
      name: "Build",
      outcome: "success",
      required: true,
      duration: "34s",
      logs: ["09:12:05  vite build", "09:12:39  Built in 8.1 s"],
    },
    {
      id: "translations",
      suite: "Build and test",
      name: "Translations",
      outcome: "skipped",
      required: false,
      duration: "skipped",
      logs: ["Skipped: no words changed in the translation files"],
    },
  ],
  comments: [
    {
      id: "c-1",
      author: "tomas-k",
      role: "Collaborator",
      at: ago(2),
      body: "Tried the preview on the tablet at Pier 2. The status is easy to read from the queue.",
    },
    {
      id: "c-2",
      author: "sam-r",
      role: "Reviewer",
      at: ago(4),
      body: "One question about sailings the office says nothing about: `minutes` can be `null`.",
      threadId: "unknown-delay",
    },
    {
      id: "c-3",
      author: "harbour-bot",
      role: "Bot",
      at: ago(25.5),
      body: "The preview is ready. The board is on screen in **0.8 s**, as before.",
    },
  ],
  threads: [
    {
      id: "unknown-delay",
      path: PARSE,
      side: "new",
      line: 31,
      resolved: false,
      replies: [
        {
          id: "r-1",
          author: "sam-r",
          role: "Reviewer",
          at: ago(4),
          body: "`Number(null)` is `0`, so a sailing the office knows nothing about would say **On time**. Can we skip those, so the row stays on **Scheduled**?",
        },
        {
          id: "r-2",
          author: "ines-m",
          role: "Author",
          at: ago(2),
          body: "Good catch. I'll leave out reports where `minutes` is `null`, and add a test for it.",
        },
      ],
    },
    {
      id: "late-answer",
      path: HOOK,
      side: "new",
      line: 21,
      resolved: false,
      replies: [
        {
          id: "r-3",
          author: "tomas-k",
          role: "Collaborator",
          at: ago(3),
          body: "If someone changes terminal while this is on its way, the old terminal's delays can arrive last and win. An `AbortController` in the cleanup would stop that.",
        },
      ],
    },
    {
      id: "row-key",
      path: BOARD,
      side: "new",
      line: 36,
      resolved: true,
      replies: [
        {
          id: "r-4",
          author: "tomas-k",
          role: "Collaborator",
          at: ago(25),
          body: "Nice that this is keyed by `sailing.id` now. With the index, a badge would jump to the next row when a ferry leaves.",
        },
        {
          id: "r-5",
          author: "ines-m",
          role: "Author",
          at: ago(24.5),
          body: "Yes, that's how I found it.",
        },
      ],
    },
  ],
};

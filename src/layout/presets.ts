import { column, pane, row, tabs, type PresetOptions } from "jali-layout";
import { DEFAULT_PR, PR_FIXTURE, type PrContext } from "../data/prFixture";
import { checksKind } from "../panes/checks";
import { commentsFeed } from "../panes/commentsFeed";
import { commitList } from "../panes/commitList";
import { fileDiff } from "../panes/fileDiff";
import { fileTree } from "../panes/fileTree";
import { prMeta } from "../panes/prMeta";
import { prOverview } from "../panes/prOverview";
import { thread } from "../panes/thread";

export const prPanes = [
  prOverview,
  prMeta,
  commentsFeed,
  fileTree,
  fileDiff,
  thread,
  checksKind,
  commitList,
] as const;

export const FIRST_FILE_PATH = PR_FIXTURE.files[0]!.path;
/** The board itself: it uses what the first file makes. */
export const SECOND_FILE_PATH = "src/board/DepartureBoard.tsx";
export const DEFAULT_THREAD_ID = PR_FIXTURE.threads[0]!.id;

export type PrPresetId = "triage" | "deep-audit" | "cross-file-compare";

export function buildPrPresets(pr: PrContext = DEFAULT_PR): PresetOptions[] {
  return [
    {
      id: "triage",
      label: "Triage (Overview)",
      focus: "overview",
      layout: () =>
        row(
          column(
            { weight: 2.15 },
            pane(prOverview(pr), { id: "overview", weight: 1.15 }),
            pane(commentsFeed(pr), { id: "comments", weight: 1 }),
          ),
          column(
            { weight: 1 },
            pane(checksKind(pr), {
              id: "checks",
              weight: 1,
            }),
            // Folds first on narrow screens in Triage
            pane(prMeta(pr), { id: "meta", priority: "supporting", weight: 1 }),
          ),
        ),
    },
    {
      id: "deep-audit",
      label: "Deep Audit (Files changed)",
      focus: "diff-primary",
      layout: () =>
        row(
          // Fixed narrow width; folds first on narrow screens in Deep Audit
          pane(fileTree({ ...pr }), {
            id: "files",
            px: 256,
            priority: "supporting",
          }),
          // Linked to fileTree with follows: true
          pane(
            fileDiff({ ...pr, path: FIRST_FILE_PATH }),
            {
              id: "diff-primary",
              weight: 2.2,
              linkedTo: "files",
              follows: true,
            },
          ),
          column(
            // Fixed, so spare room goes to the diff
            { px: 340 },
            // Follows the file list too: each file brings its own thread
            pane(thread({ ...pr, threadId: DEFAULT_THREAD_ID }), {
              id: "thread-active",
              linkedTo: "files",
              follows: true,
              weight: 1.2,
            }),
            tabs(
              { id: "audit-shelf", weight: 0.9 },
              pane(checksKind(pr), { id: "checks" }),
              pane(commitList({ ...pr }), { id: "commits" }),
            ),
          ),
        ),
    },
    {
      id: "cross-file-compare",
      label: "Cross-File Compare",
      focus: "diff-primary",
      layout: () =>
        row(
          column(
            { weight: 3.1 },
            row(
              { weight: 1.45 },
              pane(fileDiff({ ...pr, path: FIRST_FILE_PATH }), {
                id: "diff-primary",
                kept: true,
              }),
              pane(fileDiff({ ...pr, path: SECOND_FILE_PATH }), {
                id: "diff-secondary",
                kept: true,
              }),
            ),
            row(
              { weight: 1 },
              pane(commitList({ ...pr }), { id: "commits" }),
              pane(commentsFeed(pr), { id: "comments" }),
            ),
          ),
          tabs(
            { id: "compare-rail", px: 270 },
            pane(prOverview(pr), { id: "overview", priority: "supporting" }),
            pane(checksKind(pr), {
              id: "checks",
              priority: "supporting",
            }),
            pane(prMeta(pr), { id: "meta", priority: "supporting" }),
          ),
        ),
    },
  ];
}

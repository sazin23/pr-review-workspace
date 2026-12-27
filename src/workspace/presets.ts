/** The three layouts. The first opens by default. */
import { column, pane, row, tabs, type PresetOptions } from "jali-layout";
import { PR } from "../review/pull-request";
import { PANE, threadFor } from "./moves";
import {
  checksRef,
  commentsRef,
  commitsRef,
  detailsRef,
  diffRef,
  filesRef,
  overviewRef,
  threadRef,
} from "./refs";

const FIRST = PR.files[0]?.path ?? "";
/** The board itself, which uses what the first file makes. */
const OTHER = "src/board/DepartureBoard.tsx";

export const presets: PresetOptions[] = [
  {
    id: "triage",
    label: "Triage (Overview)",
    focus: PANE.overview,
    layout: () =>
      row(
        column(
          { weight: 2.15 },
          pane(overviewRef(), { id: PANE.overview, weight: 1.15 }),
          pane(commentsRef(), { id: PANE.comments }),
        ),
        column(
          pane(checksRef(), { id: PANE.checks }),
          pane(detailsRef(), { id: PANE.details, priority: "supporting" }),
        ),
      ),
  },
  {
    id: "deep-audit",
    label: "Deep Audit (Files changed)",
    focus: PANE.diff,
    layout: () =>
      row(
        pane(filesRef(), { id: PANE.files, px: 256, priority: "supporting" }),
        pane(diffRef(FIRST), { id: PANE.diff, linkedTo: PANE.files, follows: true }),
        // A fixed width, so spare room goes to the diff
        column(
          { px: 340 },
          pane(threadRef(threadFor(FIRST)), {
            id: PANE.thread,
            linkedTo: PANE.files,
            follows: true,
            weight: 1.3,
          }),
          tabs(
            pane(checksRef(), { id: PANE.checks }),
            pane(commitsRef(), { id: PANE.commits }),
          ),
        ),
      ),
  },
  {
    id: "compare",
    label: "Cross-File Compare",
    focus: PANE.diff,
    layout: () =>
      row(
        column(
          { weight: 3 },
          row(
            { weight: 1.45 },
            pane(diffRef(FIRST), { id: PANE.diff, kept: true }),
            pane(diffRef(OTHER), { id: PANE.otherDiff, kept: true }),
          ),
          row(
            pane(commitsRef(), { id: PANE.commits }),
            pane(commentsRef(), { id: PANE.comments }),
          ),
        ),
        tabs(
          { px: 340 },
          pane(overviewRef(), { id: PANE.overview, priority: "supporting" }),
          pane(checksRef(), { id: PANE.checks, priority: "supporting" }),
          pane(detailsRef(), { id: PANE.details, priority: "supporting" }),
        ),
      ),
  },
];

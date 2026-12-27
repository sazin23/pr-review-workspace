/** The app's own commands in ⌘K. Each pane adds its own while it has focus (`useCommands`). */
import type { Command, Jali } from "jali-layout";
import { PR } from "../review/pull-request";
import { look } from "../state/view";
import { act, review, standing } from "../state/work";
import { goToChecks, goToComments, goToCommits, goToFile, goToThreads, rerunFailed } from "./moves";

const group = "Pull request";

export const commands: Command[] = [
  { id: "margin.checks", title: "Go to checks", group, run: (jali) => void goToChecks(jali) },
  { id: "margin.commits", title: "Go to commits", group, run: (jali) => void goToCommits(jali) },
  { id: "margin.comments", title: "Go to comments", group, run: (jali) => void goToComments(jali) },
  { id: "margin.threads", title: "Go to the first open thread", group, run: (jali) => goToThreads(jali) },
  { id: "margin.review", title: "Finish your review", group, run: () => look.finish(true) },
  // Found by name, like any command
  ...PR.files.map((f) => ({
    id: `margin.file.${f.path}`,
    title: `Open ${f.name}`,
    group: "Files",
    run: (jali: Jali) => goToFile(jali, f.path),
  })),
  {
    id: "margin.rerun",
    title: "Run the failed checks again",
    group,
    disabled: () => standing(review().checks).failed.length === 0 && "No check has failed",
    run: rerunFailed,
  },
  {
    id: "margin.start-over",
    title: "Start over: forget your review, comments and drafts",
    group,
    run: () => {
      act.startOver();
      look.startOver();
    },
  },
];

/** The app's own commands in ⌘K. Each pane adds its own while it has focus (`useCommands`). */
import type { Command } from "jali-layout";
import { act, failing, review } from "../state/work";
import { goToChecks, goToComments, goToCommits, rerunFailed } from "./moves";

const group = "Pull request";

export const commands: Command[] = [
  { id: "margin.checks", title: "Go to checks", group, run: (jali) => void goToChecks(jali) },
  { id: "margin.commits", title: "Go to commits", group, run: (jali) => void goToCommits(jali) },
  { id: "margin.comments", title: "Go to comments", group, run: (jali) => void goToComments(jali) },
  {
    id: "margin.rerun",
    title: "Run the failed checks again",
    group,
    disabled: () => failing(review().checks).failed.length === 0 && "No check has failed",
    run: rerunFailed,
  },
  {
    id: "margin.start-over",
    title: "Start over: forget everything you did here",
    group,
    run: act.startOver,
  },
];

/**
 * The workspace: the eight pane kinds, the three layouts (workspace/presets.ts) and the app's commands. A test passes
 * its own size, storage and address.
 */
import { createJali, type Jali, type JaliOptions } from "jali-layout";
import { defaultFeatures } from "jali-layout/features";
import { persistLayout } from "jali-layout/persist";
import { checksPane } from "./panes/checks/checks";
import { commentsPane } from "./panes/comments/comments";
import { commitsPane } from "./panes/commits/commits";
import { detailsPane } from "./panes/details/details";
import { diffPane } from "./panes/diff/diff";
import { filesPane } from "./panes/files/files";
import { overviewPane } from "./panes/overview/overview";
import { threadPane } from "./panes/thread/thread";
import { commands } from "./workspace/commands";
import { presets } from "./workspace/presets";

export const kinds = [
  overviewPane,
  detailsPane,
  commentsPane,
  filesPane,
  diffPane,
  threadPane,
  checksPane,
  commitsPane,
];

type Options = Pick<
  JaliOptions,
  "features" | "storage" | "size" | "moveFocus" | "preset" | "keyboard"
>;

export function createMarginJali(options: Options = {}): Jali {
  return createJali({
    panes: kinds,
    presets,
    commands,
    id: "margin",
    name: "Pull request",
    ...options,
    // Each layout comes back as the person left it; Reset goes back to its design
    features: [...defaultFeatures(), persistLayout(), ...(options.features ?? [])],
  });
}

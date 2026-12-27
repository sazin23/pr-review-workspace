/** The app: Jali's root, with Margin's bars round the panes. */
import type { Jali } from "jali-layout";
import { JaliRoot, JaliToasts, JaliView } from "jali-layout/react";
import { useDropPatch } from "../workspace/drop-patch";
import { jaliIcons } from "../workspace/icons";
import { LayoutBar } from "./layout-bar";
import { PullRequestBar } from "./pull-request-bar";
import { Stage } from "./stage";
import { StatusLine } from "./status-line";
import { TopBar } from "./top-bar";
import "./shell.css";

export function App({ jali }: { jali: Jali }) {
  useDropPatch(jali);
  return (
    <JaliRoot jali={jali} icons={jaliIcons} className="app" overlays={<JaliToasts />}>
      <header className="bars" data-jali-chrome>
        <TopBar />
        <PullRequestBar />
        <LayoutBar />
      </header>
      <Stage>
        <JaliView />
      </Stage>
      <StatusLine />
    </JaliRoot>
  );
}

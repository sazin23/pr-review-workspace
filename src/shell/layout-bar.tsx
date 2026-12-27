/** The four ways into the pull request, and the layouts. */
import type { ComponentType } from "react";
import {
  ChecklistIcon,
  FileDiffIcon,
  GitCommitIcon,
  NoteIcon,
  type IconProps,
} from "@primer/octicons-react";
import type { Jali } from "jali-layout";
import { useJali, useJaliModel, useJaliState } from "jali-layout/react";
import { PR } from "../review/pull-request";
import { DEFAULT_WIDTH, look, useView } from "../state/view";
import { goToChecks, goToCommits } from "../workspace/moves";
import { KIND } from "../workspace/refs";

interface Tab {
  id: "overview" | "commits" | "checks" | "files";
  name: string;
  Icon: ComponentType<IconProps>;
  count?: number;
  go(jali: Jali): void;
}

const TABS: Tab[] = [
  { id: "overview", name: "Overview", Icon: NoteIcon, go: (jali) => void jali.actions.preset("triage") },
  { id: "commits", name: "Commits", Icon: GitCommitIcon, count: PR.commits.length, go: (jali) => void goToCommits(jali) },
  { id: "checks", name: "Checks", Icon: ChecklistIcon, count: PR.checks.length, go: (jali) => void goToChecks(jali) },
  { id: "files", name: "Files changed", Icon: FileDiffIcon, count: PR.files.length, go: (jali) => void jali.actions.preset("deep-audit") },
];

/** The tab the person is in: the commits or checks they are looking at, else the layout. None fits comparing files. */
export function tabFor(preset: string | undefined, focused: string | undefined): Tab["id"] | undefined {
  if (focused === KIND.commits || focused === KIND.checks) return focused;
  return preset === "triage" ? "overview" : preset === "deep-audit" ? "files" : undefined;
}

export function LayoutBar() {
  const jali = useJali();
  const preset = useJaliState((s) => s.presetId);
  const focused = useJaliModel((m) => m.panes.find((p) => p.focused)?.ref.kind);
  const width = useView((v) => v.width);
  const current = tabFor(preset, focused);
  return (
    <div className="layout-bar">
      <nav className="tabs" aria-label="Pull request">
        {TABS.map(({ id, name, Icon, count, go }) => (
          <button
            key={id}
            type="button"
            className="tab"
            aria-current={current === id ? "page" : undefined}
            onClick={() => go(jali)}
          >
            <Icon size={15} className="wide-only" />
            {name}
            {count === undefined ? null : <span className="counter wide-only">{count}</span>}
          </button>
        ))}
      </nav>
      <div className="layout-tools actions">
        <select
          className="btn btn-sm"
          aria-label="Layout"
          value={preset ?? ""}
          onChange={(e) => jali.actions.preset(e.target.value)}
        >
          {jali.presets.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn btn-sm"
          title={`Switch between ${DEFAULT_WIDTH} pixels and the whole window. You can also drag the edges.`}
          onClick={() => look.setWidth(width === "full" ? DEFAULT_WIDTH : "full")}
        >
          {width === "full" ? "Full width" : `${width}px`}
        </button>
        <button type="button" className="btn btn-sm" title="Arrange the open panes again" onClick={() => jali.actions.autoLayout()}>
          Tidy
        </button>
        <button type="button" className="btn btn-sm" title="Put this layout back as it was designed" onClick={() => jali.actions.resetLayout()}>
          Reset
        </button>
      </div>
    </div>
  );
}

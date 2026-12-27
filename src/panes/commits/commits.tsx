/** Commits: the steps the change was made in, and the files each touched. */
import { useMemo } from "react";
import { definePane, useJali, type PaneProps } from "jali-layout/react";
import { fileName } from "../../review/places";
import { PR } from "../../review/pull-request";
import type { Commit } from "../../review/types";
import { useReview } from "../../state/work";
import { Avatar } from "../../ui/atoms/avatar";
import { CopyButton } from "../../ui/atoms/copy-button";
import { dayOf } from "../../ui/lib/time";
import { paneIcons } from "../../workspace/icons";
import { goToFile } from "../../workspace/moves";
import { KIND } from "../../workspace/refs";
import "./commits.css";

function CommitCard({ commit, onOpen }: { commit: Commit; onOpen(path: string): void }) {
  const short = commit.sha.slice(0, 7);
  return (
    <li className="commit">
      <div className="spread">
        <strong>{commit.title}</strong>
        <span className="commit-sha mono">
          {short}
          <CopyButton text={commit.sha} what={`Copy the id of ${short}`} />
        </span>
      </div>
      <p className="soft">{commit.body}</p>
      <div className="commit-files">
        {commit.files.map((path) => (
          <button key={path} type="button" className="file-chip mono" title={path} onClick={() => onOpen(path)}>
            {fileName(path)}
          </button>
        ))}
      </div>
      <span className="commit-by soft">
        <Avatar name={commit.author} />
        {commit.author}
      </span>
    </li>
  );
}

function Commits({ node }: PaneProps) {
  const jali = useJali();
  const since = useReview((r) => r.since);
  const byDay = useMemo(
    () => Map.groupBy(PR.commits, (c) => dayOf(since + c.at)),
    [since],
  );
  return (
    <div className="pane-body">
      {[...byDay].map(([day, commits]) => (
        <section key={day}>
          <h3 className="commit-day">{day}</h3>
          <ul className="card commit-list">
            {commits.map((c) => (
              <CommitCard key={c.sha} commit={c} onOpen={(path) => goToFile(jali, path, node.id)} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export const commitsPane = definePane(KIND.commits, {
  title: "Commits",
  icon: paneIcons.commits,
  width: { min: 280, comfortable: 380 },
  height: { min: 180 },
  Component: Commits,
});

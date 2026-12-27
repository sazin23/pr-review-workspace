/** Commits: the steps the change was made in, and the files each touched. */
import { definePane, useJali, type PaneProps } from "jali-layout/react";
import { fileName } from "../../review/places";
import { PR } from "../../review/pull-request";
import type { Commit } from "../../review/types";
import { Avatar } from "../../ui/atoms/avatar";
import { CopyButton } from "../../ui/atoms/copy-button";
import { paneIcons } from "../../workspace/icons";
import { goTo, PANE, selectFile } from "../../workspace/moves";
import { diffRef, KIND } from "../../workspace/refs";
import "./commits.css";

const byDay = Map.groupBy(PR.commits, (c) => c.day);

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
  // Beside the file list, the list moves and the diff follows; elsewhere the file opens beside this pane
  const open = (path: string) =>
    jali.model().pane(PANE.files)
      ? selectFile(jali, path)
      : void goTo(jali, diffRef(path), node.id);
  return (
    <div className="pane-body">
      {[...byDay].map(([day, commits]) => (
        <section key={day}>
          <h3 className="commit-day">{day}</h3>
          <ul className="card commit-list">
            {commits.map((c) => (
              <CommitCard key={c.sha} commit={c} onOpen={open} />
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

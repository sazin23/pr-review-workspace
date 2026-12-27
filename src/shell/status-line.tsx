/** The status line: the shelf of tucked panes, a word while a pane is maximised, and a note that it is all made up. */
import { Shelf, useJaliState } from "jali-layout/react";

export function StatusLine() {
  const maximised = useJaliState((s) => !!s.view.zoomed);
  return (
    <footer className="status-line" data-jali-chrome>
      <span>This pull request and everyone in it are made up</span>
      <Shelf />
      {maximised ? <span>Maximised. Esc to restore.</span> : null}
    </footer>
  );
}

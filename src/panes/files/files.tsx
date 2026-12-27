/** Files: the list the diff and the thread follow. J and K move through it, V marks a file as viewed. */
import { useEffect, type KeyboardEvent, type ReactNode } from "react";
import {
  CheckIcon,
  DiffAddedIcon,
  DiffModifiedIcon,
  DiffRemovedIcon,
  FileDirectoryOpenFillIcon,
  SearchIcon,
} from "@primer/octicons-react";
import { definePane, useJali, useJaliState, usePaneState, type PaneProps } from "jali-layout/react";
import { toTree, type Folder } from "../../review/file-tree";
import { PR } from "../../review/pull-request";
import type { ChangedFile } from "../../review/types";
import { act, useReview } from "../../state/work";
import { look } from "../../state/view";
import { Counts } from "../../ui/molecules/counts";
import { paneIcons } from "../../workspace/icons";
import { goTo, toggleViewed } from "../../workspace/moves";
import { diffRef, KIND, pathOf } from "../../workspace/refs";
import "./files.css";

const STATUS = {
  added: { Icon: DiffAddedIcon, tone: "good" },
  removed: { Icon: DiffRemovedIcon, tone: "bad" },
  modified: { Icon: DiffModifiedIcon, tone: "muted" },
};

function FileRow({
  file,
  id,
  depth,
  selected,
  onSelect,
  onOpen,
}: {
  file: ChangedFile;
  id: string;
  depth: number;
  selected: boolean;
  onSelect(): void;
  onOpen(): void;
}) {
  const viewed = useReview((r) => r.viewed.includes(file.path));
  const { Icon, tone } = STATUS[file.status];
  return (
    <li
      id={id}
      role="option"
      aria-selected={selected}
      className="file"
      style={{ paddingInlineStart: 10 + depth * 14 }}
      title={file.path}
      onClick={onSelect}
      onDoubleClick={onOpen}
    >
      <Icon size={15} className={`tone-${tone}`} aria-label={file.status} />
      <span className="file-name">{file.name}</span>
      <Counts additions={file.additions} deletions={file.deletions} />
      {/* For the pointer: an option can't hold a button. From the keyboard, V does the same. */}
      <span
        className="file-tick"
        data-on={viewed || undefined}
        title={viewed ? "Viewed (V)" : "Mark as viewed (V)"}
        onClick={(e) => {
          e.stopPropagation();
          act.toggleViewed(file.path);
        }}
      >
        <CheckIcon size={12} aria-label={viewed ? "viewed" : "not viewed"} />
      </span>
    </li>
  );
}

function Files({ node, select, peek }: PaneProps) {
  const jali = useJali();
  const [query, setQuery] = usePaneState("query", "");
  const viewed = useReview((r) => r.viewed.length);
  const toSend = useReview((r) => !r.reviewed || r.pending.length > 0);
  const done = viewed === PR.files.length;
  const selection = useJaliState((s) => s.selection[node.id]);
  const matches = (f: ChangedFile) => f.path.toLowerCase().includes(query.trim().toLowerCase());
  const files = PR.files.filter(matches);

  const path = pathOf(selection?.ref);
  const at = files.findIndex((f) => f.path === path);
  const idOf = (file: ChangedFile) => `${node.id}-${PR.files.indexOf(file)}`;
  const current = files[at];
  const currentId = current && idOf(current);
  // Keys, a thread or the next unviewed file can all move the selection
  useEffect(() => {
    if (currentId) document.getElementById(currentId)?.scrollIntoView({ block: "nearest" });
  }, [currentId]);

  const move = (to: number) => {
    const file = files[Math.max(0, Math.min(files.length - 1, to))];
    if (file) select(diffRef(file.path));
  };
  const open = (file: ChangedFile) => {
    select(diffRef(file.path));
    goTo(jali, diffRef(file.path), node.id);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; // Jali's keys bubble on
    if (e.key === "j" || e.key === "ArrowDown") move(at + 1);
    else if (e.key === "k" || e.key === "ArrowUp") move(at - 1);
    else if (e.key === " " && current) peek(diffRef(current.path));
    else if (e.key === "Enter" && current) open(current);
    else if (e.key === "v" && current) toggleViewed(jali, current.path);
    else return;
    e.preventDefault();
  };

  const filter = (next: string) => {
    setQuery(next);
    // The diff keeps its file, and says it isn't in the list any more
    const gone = path && !path.toLowerCase().includes(next.trim().toLowerCase());
    if (gone) select(diffRef(path), { inResults: false });
    else if (path) select(diffRef(path));
  };

  const folder = ({ folders, files: inside }: Folder, depth: number): ReactNode => (
    <>
      {folders.map((f) => (
        <li key={f.path} role="presentation">
          <div className="folder" title={f.path} style={{ paddingInlineStart: 8 + depth * 14 }}>
            <FileDirectoryOpenFillIcon size={15} className="tone-folder" />
            {f.name}
          </div>
          <ul role="presentation">{folder(f, depth + 1)}</ul>
        </li>
      ))}
      {inside.map((file) => (
        <FileRow
          key={file.path}
          file={file}
          id={idOf(file)}
          depth={depth}
          selected={file.path === path}
          onSelect={() => select(diffRef(file.path))}
          onOpen={() => open(file)}
        />
      ))}
    </>
  );

  return (
    <div className="files">
      <div className="files-top">
        <label className="files-search">
          <SearchIcon size={14} className="tone-muted" />
          <input
            type="search"
            aria-label="Filter files"
            placeholder="Filter files"
            value={query}
            onChange={(e) => filter(e.target.value)}
          />
        </label>
        <div className="files-progress">
          {done && toSend ? null : <progress aria-label="Files viewed" value={viewed} max={PR.files.length} />}
          <span className="soft">{done ? "All viewed" : `${viewed} of ${PR.files.length} viewed`}</span>
          {done && toSend ? (
            <button type="button" className="btn btn-sm" onClick={() => look.finish(true)}>
              Finish review
            </button>
          ) : null}
        </div>
      </div>
      {files.length ? (
        <ul
          role="listbox"
          aria-label="Changed files"
          tabIndex={0}
          aria-activedescendant={currentId}
          className="file-list"
          onKeyDown={onKeyDown}
        >
          {folder(toTree(files), 0)}
        </ul>
      ) : (
        <p className="empty">No file matches “{query}”.</p>
      )}
    </div>
  );
}

export const filesPane = definePane(KIND.files, {
  title: "Files",
  icon: paneIcons.files,
  selects: KIND.diff,
  width: { min: 220, comfortable: 260, max: 360 },
  height: { min: 200 },
  Component: Files,
});

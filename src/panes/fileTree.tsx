import { useEffect, useMemo, type KeyboardEvent } from "react";
import {
  CheckIcon,
  ChevronDownIcon,
  DiffAddedIcon,
  DiffModifiedIcon,
  FileDirectoryOpenFillIcon,
  FilterIcon,
  SearchIcon,
} from "@primer/octicons-react";
import { optional } from "jali-layout";
import {
  definePane,
  useJali,
  useJaliState,
  usePaneState,
  type PaneProps,
} from "jali-layout/react";
import { PR_FIXTURE, type ChangedFile } from "../data/prFixture";
import { paneIcons } from "../icons/githubIcons";
import { goTo } from "../layout/paneActions";
import { toggleViewedAndGoOn } from "../layout/reviewFlow";
import { useWorkspaceStore, workspaceStore } from "../store/workspaceStore";
import { fileDiff } from "./fileDiff";

export const fileTreeParams = {
  repo: String,
  number: Number,
  filter: optional(String),
};

function FileTreePane({
  params,
  node,
  select,
  peek,
}: PaneProps<typeof fileTreeParams>) {
  const jali = useJali();
  const [query, setQuery] = usePaneState("filter", params.filter ?? "");
  const [hideViewed, setHideViewed] = usePaneState("hideViewed", false);
  const viewedFiles = useWorkspaceStore((s) => s.work.viewedFiles);
  const selection = useJaliState((s) => s.selection[node.id]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PR_FIXTURE.files.filter((f) => {
      if (hideViewed && viewedFiles[f.path]) return false;
      if (!q) return true;
      return f.path.toLowerCase().includes(q);
    });
  }, [query, hideViewed, viewedFiles]);

  const selectedPath =
    selection?.ref.kind === "fileDiff"
      ? (selection.ref.params.path as string)
      : filtered[0]?.path;

  const selectedIndex = filtered.findIndex((f) => f.path === selectedPath);
  const viewedCount = PR_FIXTURE.files.filter((f) => viewedFiles[f.path]).length;

  const optionId = (file: ChangedFile) => `${node.id}-file-${PR_FIXTURE.files.indexOf(file)}`;

  // Keys, a thread or the next unviewed file can all move the selection
  const selectedId = selectedIndex >= 0 ? optionId(filtered[selectedIndex]!) : undefined;
  useEffect(() => {
    if (selectedId) document.getElementById(selectedId)?.scrollIntoView?.({ block: "nearest" });
  }, [selectedId]);

  const makeRef = (file: ChangedFile) =>
    fileDiff({ repo: params.repo, number: params.number, path: file.path });

  const selectFile = (file: ChangedFile) => {
    const ref = makeRef(file);
    select(ref);
  };

  const openFileCanonically = (file: ChangedFile) => {
    const ref = makeRef(file);
    select(ref);
    goTo(jali, node.id, ref);
  };

  const onFilterChange = (next: string) => {
    setQuery(next);
    if (selectedPath) {
      const q = next.trim().toLowerCase();
      const stillVisible = PR_FIXTURE.files.some(
        (f) => f.path === selectedPath && (!q || f.path.toLowerCase().includes(q)),
      );
      if (!stillVisible) {
        select(
          fileDiff({ repo: params.repo, number: params.number, path: selectedPath }),
          { inResults: false },
        );
      }
    }
  };

  const onListKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    if (e.metaKey || e.ctrlKey) return;
    if (filtered.length === 0) return;

    if ((e.key === "j" || e.key === "ArrowDown") && !e.altKey) {
      e.preventDefault();
      const next = filtered[Math.min(filtered.length - 1, Math.max(0, selectedIndex + 1))]!;
      selectFile(next);
    } else if ((e.key === "k" || e.key === "ArrowUp") && !e.altKey) {
      e.preventDefault();
      const prev = filtered[Math.max(0, selectedIndex - 1)]!;
      selectFile(prev);
    } else if (e.key === " " && selectedIndex >= 0) {
      e.preventDefault();
      peek(makeRef(filtered[selectedIndex]!));
    } else if (e.key === "Enter" && selectedIndex >= 0) {
      e.preventDefault();
      openFileCanonically(filtered[selectedIndex]!);
    } else if (e.key === "v" && !e.altKey && selectedIndex >= 0) {
      e.preventDefault();
      toggleViewedAndGoOn(jali, filtered[selectedIndex]!.path);
    }
  };

  const echartFiles = filtered.filter((f) => f.dir.endsWith("/EChart"));
  const pageFiles = filtered.filter(
    (f) => f.dir === "src/components/pages/AppointmentAnalyticsPage",
  );
  const rootFiles = filtered.filter((f) => f.dir === "");

  const renderFileRow = (file: ChangedFile, depth: number) => {
    const isSelected = file.path === selectedPath;
    const isViewed = !!viewedFiles[file.path];
    return (
      <div
        key={file.path}
        id={optionId(file)}
        role="option"
        aria-selected={isSelected}
        aria-label={`${file.name}, ${file.status}, ${isViewed ? "viewed" : "not viewed"}`}
        className="filetree-item"
        style={{ paddingLeft: `${10 + depth * 16}px` }}
        onClick={() => selectFile(file)}
        onDoubleClick={() => openFileCanonically(file)}
      >
        {file.status === "added" ? (
          <DiffAddedIcon size={15} className="gh-icon-success" />
        ) : (
          <DiffModifiedIcon size={15} className="gh-icon-muted" />
        )}
        <span className="filetree-item-name" title={file.path}>
          {file.name}
        </span>
        <span className="filetree-counts mono">
          <span className="gh-diffstat-add">+{file.additions}</span>
          {file.deletions > 0 && (
            <span className="gh-diffstat-del">-{file.deletions}</span>
          )}
        </span>
        {/* For the pointer: an option can't hold a button. From the keyboard, V does the same. */}
        <span
          className="filetree-viewed-btn"
          aria-hidden="true"
          data-viewed={isViewed ? "true" : undefined}
          title={isViewed ? "Viewed (V)" : "Mark viewed (V)"}
          onClick={(e) => {
            e.stopPropagation();
            workspaceStore.toggleFileViewed(file.path);
          }}
        >
          <CheckIcon size={11} />
        </span>
      </div>
    );
  };

  return (
    <div className="pane-body-flush">
      {/* Exact Screenshot 5 top bar: [Search Filter files...] [Filter icon btn] */}
      <div className="filetree-top">
        <div className="filetree-search-row">
          <div className="filetree-search-wrap">
            <SearchIcon size={14} className="filetree-search-icon" />
            <input
              type="search"
              className="filetree-input"
              aria-label="Filter changed files"
              placeholder="Filter files..."
              value={query}
              onChange={(e) => onFilterChange(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="gh-square-btn"
            aria-pressed={hideViewed}
            title={hideViewed ? "Showing unviewed files only" : "Hide viewed files"}
            aria-label="Toggle hide viewed files"
            onClick={() => setHideViewed((v) => !v)}
          >
            <FilterIcon size={14} />
          </button>
        </div>
        <div className="filetree-progress-row">
          <span>
            {viewedCount === PR_FIXTURE.files.length
              ? "All files viewed"
              : `${viewedCount} / ${PR_FIXTURE.files.length} viewed`}
          </span>
          <div className="filetree-progress-bar" aria-hidden="true">
            <div
              className="filetree-progress-fill"
              style={{ width: `${(viewedCount / PR_FIXTURE.files.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      <ul
        role="listbox"
        aria-label="Changed files"
        tabIndex={0}
        aria-activedescendant={selectedId}
        className="filetree-list"
        onKeyDown={onListKeyDown}
      >
        {(echartFiles.length > 0 || pageFiles.length > 0) && (
          <li role="presentation">
            <div className="filetree-dir-label" title="src/components/pages/AppointmentAnalyticsPage">
              <ChevronDownIcon size={13} className="gh-icon-muted" />
              <FileDirectoryOpenFillIcon size={15} className="gh-icon-folder" />
              <span className="filetree-dir-text">
                src/components/pages/AppointmentAnalyticsPage
              </span>
            </div>
            {echartFiles.length > 0 && (
              <div className="filetree-nested-group">
                <div className="filetree-dir-label" style={{ paddingLeft: 20 }}>
                  <ChevronDownIcon size={13} className="gh-icon-muted" />
                  <FileDirectoryOpenFillIcon size={15} className="gh-icon-folder" />
                  <span className="filetree-dir-text">EChart</span>
                </div>
                {echartFiles.map((f) => renderFileRow(f, 2))}
              </div>
            )}
            {pageFiles.map((f) => renderFileRow(f, 1))}
          </li>
        )}
        {rootFiles.length > 0 && (
          <li role="presentation">{rootFiles.map((f) => renderFileRow(f, 0))}</li>
        )}
        {filtered.length === 0 && (
          <li className="meta-empty" style={{ padding: 12 }}>
            No files match "{query}".
          </li>
        )}
      </ul>
    </div>
  );
}

export const fileTree = definePane("fileTree", {
  params: fileTreeParams,
  title: "Files changed",
  icon: paneIcons.fileTree,
  selects: "fileDiff",
  width: { min: 220, comfortable: 260, max: 360 },
  height: { min: 200 },
  Component: FileTreePane,
});

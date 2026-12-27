import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import {
  JaliRoot,
  JaliToasts,
  JaliView,
  Shelf,
  useCreateJali,
} from "jali-layout/react";
import { Header } from "./components/Header";
import { githubJaliIcons } from "./icons/githubIcons";
import { createPrJali } from "./layout/createPrJali";
import { useDropPatch } from "./layout/useDropPatch";
import {
  DEFAULT_WORKSPACE_WIDTH,
  MIN_WORKSPACE_WIDTH,
  useWorkspaceStore,
  workspaceStore,
} from "./store/workspaceStore";

export function App() {
  const jali = useCreateJali(() => createPrJali());
  useDropPatch(jali);
  const workspaceWidth = useWorkspaceStore((s) => s.workspaceWidth);
  const frameRef = useRef<HTMLDivElement>(null);
  const [draggingSide, setDraggingSide] = useState<"left" | "right" | null>(null);

  const startResize = (side: "left" | "right") => (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    setDraggingSide(side);

    const startX = e.clientX;
    const measuredFrame = frameRef.current?.getBoundingClientRect().width ?? DEFAULT_WORKSPACE_WIDTH - 36;
    const startContainerWidth =
      workspaceWidth === "full" ? window.innerWidth : Math.round(measuredFrame + 36);

    const onMove = (ev: globalThis.PointerEvent) => {
      // Multiply by 2 so symmetric centering keeps the dragged edge glued 1:1 to the pointer
      const dx = side === "right" ? ev.clientX - startX : startX - ev.clientX;
      const raw = startContainerWidth + dx * 2;
      const maxViewport = window.innerWidth;

      if (raw >= maxViewport - 20) {
        workspaceStore.setWorkspaceWidth("full");
      } else if (Math.abs(raw - DEFAULT_WORKSPACE_WIDTH) <= 14) {
        workspaceStore.setWorkspaceWidth(DEFAULT_WORKSPACE_WIDTH);
      } else {
        workspaceStore.setWorkspaceWidth(Math.max(MIN_WORKSPACE_WIDTH, Math.min(maxViewport, raw)));
      }
    };

    const onUp = () => {
      setDraggingSide(null);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const rootStyle = {
    "--gh-container-width": workspaceWidth === "full" ? "100vw" : `${workspaceWidth}px`,
  } as CSSProperties;

  return (
    <JaliRoot
      jali={jali}
      icons={githubJaliIcons}
      className="pr-app-root"
      style={rootStyle}
      data-resizing-width={draggingSide ? "true" : undefined}
      overlays={<JaliToasts />}
    >
      <Header />

      <div className="gh-workspace-stage">
        <div ref={frameRef} className="gh-workspace-stage-frame">
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize workspace width from left edge"
            title="Drag to resize workspace width · Double-click to reset to 1280px"
            className="gh-width-handle gh-width-handle-left"
            data-dragging={draggingSide === "left" ? "true" : undefined}
            data-jali-chrome=""
            onPointerDown={startResize("left")}
            onDoubleClick={() => workspaceStore.resetWorkspaceWidth()}
          >
            <span className="gh-width-handle-pill" aria-hidden="true" />
          </div>

          <JaliView />

          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize workspace width from right edge"
            title="Drag to resize workspace width · Double-click to reset to 1280px"
            className="gh-width-handle gh-width-handle-right"
            data-dragging={draggingSide === "right" ? "true" : undefined}
            data-jali-chrome=""
            onPointerDown={startResize("right")}
            onDoubleClick={() => workspaceStore.resetWorkspaceWidth()}
          >
            <span className="gh-width-handle-pill" aria-hidden="true" />
          </div>

          {draggingSide && (
            <div className="gh-width-readout mono" aria-live="polite">
              {workspaceWidth === "full"
                ? "Full width"
                : `${workspaceWidth}px${workspaceWidth === DEFAULT_WORKSPACE_WIDTH ? " (default)" : ""}`}
            </div>
          )}
        </div>
      </div>

      <footer className="gh-footer-shelf" data-jali-chrome="">
        <Shelf />
        <span className="made-up">This pull request and everyone in it are made up.</span>
        <div className="gh-footer-hints">
          <span>Drag outer edges to resize width</span>
          <span>·</span>
          <span>F6 switch panes</span>
          <span>·</span>
          <span>⌘K / Ctrl+K commands</span>
        </div>
      </footer>
    </JaliRoot>
  );
}

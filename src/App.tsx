import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { XIcon } from "@primer/octicons-react";
import type { Toast } from "jali-layout";
import {
  JaliRoot,
  JaliView,
  Shelf,
  useCreateJali,
  useJali,
  useJaliEvent,
} from "jali-layout/react";
import { GitHubOuterShell } from "./components/GitHubOuterShell";
import { githubJaliIcons } from "./icons/githubIcons";
import { createPrJali } from "./layout/createPrJali";
import { useInstantDrop } from "./layout/useInstantDrop";
import {
  DEFAULT_WORKSPACE_WIDTH,
  MIN_WORKSPACE_WIDTH,
  useWorkspaceStore,
  workspaceStore,
} from "./store/workspaceStore";

interface ToastEntry extends Toast {
  id: number;
}

function ToastOverlay() {
  const jali = useJali();
  const [toasts, setToasts] = useState<ToastEntry[]>([]);

  useJaliEvent("toast", (toast) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  });

  if (toasts.length === 0) return null;

  return (
    <div className="gh-toast-stack" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="gh-toast" data-error={t.error ? "true" : undefined}>
          <span>{t.title}</span>
          {t.undo && (
            <button
              type="button"
              className="gh-btn gh-btn-sm"
              onClick={() => {
                jali.actions.undo();
                setToasts((prev) => prev.filter((x) => x.id !== t.id));
              }}
            >
              Undo
            </button>
          )}
          <button
            type="button"
            className="gh-btn gh-btn-sm gh-btn-ghost"
            aria-label="Dismiss notification"
            onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
          >
            <XIcon size={13} />
          </button>
        </div>
      ))}
    </div>
  );
}

export function App() {
  const jali = useCreateJali(() => createPrJali());
  useInstantDrop(jali);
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
      overlays={<ToastOverlay />}
    >
      <GitHubOuterShell />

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
                : `${workspaceWidth}px${workspaceWidth === DEFAULT_WORKSPACE_WIDTH ? " (GitHub default)" : ""}`}
            </div>
          )}
        </div>
      </div>

      <footer className="gh-footer-shelf" data-jali-chrome="">
        <Shelf />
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

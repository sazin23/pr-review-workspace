/** Where the panes sit: centred, as wide as the person likes. Either edge can be dragged, or moved with the arrows. */
import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { DEFAULT_WIDTH, look, MIN_WIDTH, useView } from "../state/view";

const STEP = 40;
/** Near the default, a drag settles on it; near the window's edge, on the whole window. */
const SNAP = 14;

export function Stage({ children }: { children: ReactNode }) {
  const width = useView((v) => v.width);
  const [dragging, setDragging] = useState<"left" | "right" | null>(null);
  const start = useRef({ x: 0, width: 0 });

  const set = (next: number) => {
    if (next >= window.innerWidth - SNAP) look.setWidth("full");
    else look.setWidth(Math.abs(next - DEFAULT_WIDTH) <= SNAP ? DEFAULT_WIDTH : next);
  };
  const now = () => (width === "full" ? window.innerWidth : Math.min(width, window.innerWidth));

  const handle = (side: "left" | "right") => {
    const out = side === "left" ? -1 : 1;
    return (
      <div
        role="separator"
        tabIndex={0}
        aria-orientation="vertical"
        aria-label={`Page width, ${side} edge`}
        aria-valuemin={MIN_WIDTH}
        aria-valuemax={Math.max(MIN_WIDTH, window.innerWidth)}
        aria-valuenow={now()}
        aria-valuetext={width === "full" ? "Full width" : `${width} pixels`}
        className="edge"
        data-side={side}
        data-dragging={dragging === side || undefined}
        onPointerDown={(e: PointerEvent<HTMLElement>) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          start.current = { x: e.clientX, width: now() };
          setDragging(side);
        }}
        // Both edges move, so the page stays centred and the edge stays under the pointer
        onPointerMove={(e) => {
          if (dragging) set(start.current.width + (e.clientX - start.current.x) * out * 2);
        }}
        onLostPointerCapture={() => setDragging(null)}
        onDoubleClick={() => look.setWidth(DEFAULT_WIDTH)}
        onKeyDown={(e: KeyboardEvent) => {
          const by = e.key === "ArrowRight" ? out : e.key === "ArrowLeft" ? -out : 0;
          if (by) set(now() + by * STEP);
          else if (e.key === "Enter") look.setWidth(DEFAULT_WIDTH);
          else return;
          e.preventDefault();
        }}
      />
    );
  };

  const style = { "--page": width === "full" ? "100vw" : `${width}px` } as CSSProperties;
  return (
    <main className="stage" style={style} data-dragging={dragging ? "" : undefined}>
      <div className="stage-frame">
        {handle("left")}
        {children}
        {handle("right")}
        {dragging ? (
          <output className="stage-width mono">{width === "full" ? "Full width" : `${width}px`}</output>
        ) : null}
      </div>
    </main>
  );
}

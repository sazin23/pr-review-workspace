/** A temporary patch: panes keep their scroll, and don't fade, when another is dropped. */
import { useEffect } from "react";
import type { Jali } from "jali-layout";

/** Jali's own slide: its default --jali-duration and --jali-ease. */
const SLIDE = { duration: 160, easing: "cubic-bezier(0.23, 1, 0.32, 1)" };
/** Longer than Jali's own reshape (220ms), so its slide can't start again once ours has played. */
const HOLD_MS = 300;

const LOOK = ["left", "top", "width", "height", "opacity"] as const;
type Look = Record<(typeof LOOK)[number], string>;

const lookOf = (el: HTMLElement): Look => {
  const { left, top, width, height, opacity } = getComputedStyle(el);
  return { left, top, width, height, opacity };
};

/** Everything scrolled inside the panes, and a way to put it back. */
function keepScroll(layout: HTMLElement) {
  const scrolled = [...layout.querySelectorAll<HTMLElement>(".jali-pane *")]
    .filter((el) => el.scrollTop !== 0 || el.scrollLeft !== 0)
    .map((el) => ({ el, top: el.scrollTop, left: el.scrollLeft }));
  return () => {
    for (const { el, top, left } of scrolled) {
      if (el.scrollTop !== top) el.scrollTop = top;
      if (el.scrollLeft !== left) el.scrollLeft = left;
    }
  };
}

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Temporary, for a bug in jali-layout 0.4.0: https://github.com/ramiz-rahman/jali/issues/231. Delete this file, its
 * call in shell/app.tsx and "Drop patch" in styles/jali.css once a release has the fix (pull request 232).
 *
 * A drop changes the order of the panes, so React takes some out of the page and puts them back. The browser forgets
 * how far they were scrolled, and takes them for new ones, which fade in. This puts the scroll back before the next
 * paint, and plays Jali's slide itself, so every pane slides from where it was and none fades. Only for a drop:
 * keyboard moves and layout switches still have the bug.
 */
export function useDropPatch(jali: Jali) {
  useEffect(() => {
    let isDrop = false;
    let frame = 0;
    let hold: ReturnType<typeof setTimeout> | undefined;
    let layout: HTMLElement | null = null;

    const release = () => {
      clearTimeout(hold);
      layout?.removeAttribute("data-drop-patch");
    };

    // In the capture phase, so the panes are read before Jali's own listener makes the drop
    const onPointerUp = () => {
      const dragged = document.querySelector<HTMLElement>(".jali-pane[data-dragged]");
      if (!dragged) return;
      release();
      cancelAnimationFrame(frame);
      layout = dragged.closest<HTMLElement>(".jali-layout");
      if (!layout) return;

      isDrop = false;
      const restoreScroll = keepScroll(layout);
      const before = new Map<HTMLElement, Look>();
      for (const pane of layout.querySelectorAll<HTMLElement>(".jali-pane")) {
        if (pane.offsetWidth > 0) before.set(pane, lookOf(pane));
      }
      layout.setAttribute("data-drop-patch", "");

      // Runs after React has placed the panes and before the browser paints them
      frame = requestAnimationFrame(() => {
        if (!isDrop) return release();
        restoreScroll();
        if (reducedMotion()) return release();
        for (const [pane, from] of before) {
          if (!pane.isConnected || pane.offsetWidth === 0) continue;
          const to = lookOf(pane);
          const changed = LOOK.some((k) => to[k] !== from[k]);
          if (changed) pane.animate([from, to], SLIDE);
        }
        hold = setTimeout(release, HOLD_MS);
      });
    };

    // Jali doesn't name a drop in its event. One that comes between the release and the next frame is the drop.
    const off = jali.on("layout", () => {
      isDrop = true;
    });
    window.addEventListener("pointerup", onPointerUp, true);
    return () => {
      off();
      window.removeEventListener("pointerup", onPointerUp, true);
      cancelAnimationFrame(frame);
      release();
    };
  }, [jali]);
}

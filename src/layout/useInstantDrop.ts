import { useEffect } from "react";
import type { Jali } from "jali-layout";

/** How long the other panes take to slide out of the way. */
const SLIDE_MS = 50;
/** How long the blue tint takes to fade from the pane that was dropped. */
const GLOW_MS = 80;
/** Longer than Jali's own reshape (220ms), so its slide can't start again once ours has played. */
const HOLD_MS = 300;
/** Jali's default --jali-ease: quick to start, soft to stop. */
const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";

type Box = { left: string; top: string; width: string; height: string };

const boxOf = (el: HTMLElement): Box => {
  const { left, top, width, height } = getComputedStyle(el);
  return { left, top, width, height };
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
 * Makes a dragged pane land the moment it is let go. Jali slides every pane for 160ms after a drop; here the dropped
 * pane is in place in the next frame with a tint that fades, and only the others slide, quickly.
 *
 * It also keeps every pane's scroll position. A drop changes the order of the panes, so React takes some out of the
 * page and puts them back, and the browser forgets how far they were scrolled.
 *
 * An experiment for Jali itself: it touches drops alone, so opening and closing panes keep Jali's animation. The
 * matching styles are under "Instant drop" in app.css.
 */
export function useInstantDrop(jali: Jali<any, any>) {
  useEffect(() => {
    let isDrop = false;
    let frame = 0;
    let hold: ReturnType<typeof setTimeout> | undefined;
    let layout: HTMLElement | null = null;
    let dropped: HTMLElement | null = null;

    const release = () => {
      clearTimeout(hold);
      layout?.removeAttribute("data-instant-drop");
      dropped?.removeAttribute("data-just-dropped");
      dropped = null;
    };

    // In the capture phase, so the boxes are read before Jali's own listener makes the drop
    const onPointerUp = () => {
      const dragged = document.querySelector<HTMLElement>(".jali-pane[data-dragged]");
      if (!dragged) return;
      release();
      cancelAnimationFrame(frame);
      layout = dragged.closest<HTMLElement>(".jali-layout");
      if (!layout) return;

      isDrop = false;
      const restoreScroll = keepScroll(layout);
      const animate = !reducedMotion();
      const before = new Map<HTMLElement, Box>();
      for (const pane of layout.querySelectorAll<HTMLElement>(".jali-pane")) {
        if (pane.offsetWidth > 0) before.set(pane, boxOf(pane));
      }
      layout.setAttribute("data-instant-drop", "");

      // Runs after React has placed the panes and before the browser paints them
      frame = requestAnimationFrame(() => {
        if (!isDrop) return release();
        restoreScroll();
        if (!animate) return release();
        for (const [pane, from] of before) {
          if (pane === dragged || !pane.isConnected || pane.offsetWidth === 0) continue;
          const to = boxOf(pane);
          const moved = (Object.keys(to) as (keyof Box)[]).some((k) => to[k] !== from[k]);
          if (moved) pane.animate([from, to], { duration: SLIDE_MS, easing: EASE });
        }
        dropped = dragged;
        dragged.setAttribute("data-just-dropped", "");
        dragged.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: GLOW_MS,
          easing: "ease-out",
          pseudoElement: "::after",
        });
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

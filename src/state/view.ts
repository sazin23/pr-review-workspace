/** How you like to look at it: the width of the page, unified or split diffs, and where you were in each file. */
import type { Place } from "../review/types";
import { lineKey } from "../review/places";
import { createStore, keep, readKept } from "./store";

export type Width = number | "full";
export type DiffMode = "unified" | "split";

export const DEFAULT_WIDTH = 1280;
export const MIN_WIDTH = 760;

interface View {
  width: Width;
  diffMode: DiffMode;
  /** How far down each file's diff is */
  scrolled: Record<string, number>;
  /** The thread last open in each file, so coming back to a file brings it back */
  lastThread: Record<string, string>;
  /** A line the diff should bring into view and point out, once */
  reveal: { path: string; line: string } | null;
  /** The review box is open */
  finishing: boolean;
}

const isWidth = (v: unknown): v is Width =>
  v === "full" || (typeof v === "number" && v >= MIN_WIDTH);
const isMode = (v: unknown): v is DiffMode => v === "unified" || v === "split";

const store = createStore<View>({
  width: readKept("margin:width", isWidth) ?? DEFAULT_WIDTH,
  diffMode: readKept("margin:diff", isMode) ?? "unified",
  scrolled: {},
  lastThread: {},
  reveal: null,
  finishing: false,
});

const change = (patch: Partial<View>) => store.set({ ...store.get(), ...patch });

export const view = store.get;
export const useView = store.use;

export const look = {
  setWidth(width: Width) {
    const next = width === "full" ? width : Math.max(MIN_WIDTH, Math.round(width));
    keep("margin:width", next);
    change({ width: next });
  },
  setDiffMode(diffMode: DiffMode) {
    keep("margin:diff", diffMode);
    change({ diffMode });
  },
  setScrolled(path: string, top: number) {
    if (store.get().scrolled[path] !== top)
      change({ scrolled: { ...store.get().scrolled, [path]: top } });
  },
  rememberThread: (path: string, id: string) =>
    change({ lastThread: { ...store.get().lastThread, [path]: id } }),
  reveal: (place: Place) => change({ reveal: { path: place.path, line: lineKey(place) } }),
  revealed: () => change({ reveal: null }),
  finish: (finishing: boolean) => change({ finishing }),
  /** Forgets where you were, not how you like to look at it. */
  startOver: () => change({ scrolled: {}, lastThread: {}, reveal: null, finishing: false }),
};

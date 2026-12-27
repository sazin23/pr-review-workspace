/** A small store outside React, and reading and writing what is kept on this device. */
import { useSyncExternalStore } from "react";

export interface Store<T> {
  get(): T;
  set(next: T): void;
  /** Read a part of it in a component, which renders again when that part changes. */
  use<S>(select: (state: T) => S): S;
}

export function createStore<T>(initial: T): Store<T> {
  let state = initial;
  const listeners = new Set<() => void>();
  const get = () => state;
  const subscribe = (fn: () => void) => {
    listeners.add(fn);
    return () => void listeners.delete(fn);
  };
  return {
    get,
    set(next) {
      if (Object.is(next, state)) return;
      state = next;
      for (const fn of listeners) fn();
    },
    use: (select) =>
      useSyncExternalStore(
        subscribe,
        () => select(state),
        () => select(state),
      ),
  };
}

/** What is kept under `key`, when it can be read and `check` accepts it. */
export function readKept<T>(key: string, check: (value: unknown) => value is T): T | undefined {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
    return check(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

/** Keeps a value on this device. Where storage is off or full, it lasts until the page closes. */
export function keep(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Nothing to do: the app goes on with what it has in memory
  }
}

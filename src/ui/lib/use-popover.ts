/** What a box under a button needs: open, close, and where focus goes. */
import { useEffect, useRef, type KeyboardEvent } from "react";

/** A box under a button; the caller keeps whether it is open. Esc closes it and gives focus back to the button; a press outside closes it. */
export function usePopover(open: boolean, setOpen: (open: boolean) => void) {
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  const close = () => {
    setOpen(false);
    button.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (e.target instanceof Node && !box.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, setOpen]);

  return {
    close,
    button,
    /** For the element around the button and the box. */
    around: {
      ref: box,
      className: "popover-around",
      onKeyDown: (e: KeyboardEvent) => {
        if (e.key !== "Escape" || !open) return;
        e.preventDefault(); // claimed: Jali leaves this Esc alone
        close();
      },
    },
  };
}

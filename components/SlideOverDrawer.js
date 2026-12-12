"use client";

import { useEffect, useRef } from "react";

/**
 * A panel that slides in from the right. It is a native <dialog>, so the browser handles
 * Escape-to-close and keeps keyboard focus inside while it is open.
 */
export function SlideOverDrawer({ open, onClose, title, children, footer }) {
  const ref = useRef(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()} // a click on the scrim closes it
      className="drawer m-0 ml-auto h-dvh max-h-dvh w-full max-w-md border-l border-ink/10 bg-card/95 p-0 text-ink shadow-lift backdrop:bg-ink/40 backdrop:backdrop-blur-sm"
    >
      {open && (
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <h2 className="font-display text-[22px] leading-tight">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md px-2 py-1 text-sm text-ink-3 hover:bg-paper-2 hover:text-ink"
            >
              Close
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
          {footer && (
            <div className="flex justify-between gap-2 border-t border-line px-5 py-3">{footer}</div>
          )}
        </div>
      )}
    </dialog>
  );
}

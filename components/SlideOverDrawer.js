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
      data-lenis-prevent
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()} // a click on the scrim closes it
      className="drawer glass glass-sheet fixed inset-y-2.5 left-auto right-2.5 m-0 h-auto max-h-none w-[calc(100%-20px)] max-w-md rounded-[28px] p-0 text-ink"
    >
      {open && (
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-ink/10 px-6 py-4">
            <h2 className="font-display text-[22px] leading-tight">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              className="press rounded-full bg-ink/5 px-3 py-1 text-sm text-ink-3 transition-colors hover:bg-ink/10 hover:text-ink"
            >
              Close
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
          {footer && (
            <div className="flex justify-between gap-2 border-t border-ink/10 px-6 py-3.5">{footer}</div>
          )}
        </div>
      )}
    </dialog>
  );
}

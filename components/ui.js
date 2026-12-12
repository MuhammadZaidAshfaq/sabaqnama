"use client";

import { useEffect, useRef, useState } from "react";
import { EmptyIllo } from "@/components/Illustrations";

const cx = (...c) => c.filter(Boolean).join(" ");

export function Button({ variant = "primary", size = "md", loading = false, className, children, ...props }) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-[color,background-color,transform] active:scale-[0.97] motion-reduce:active:scale-100 disabled:cursor-not-allowed disabled:opacity-55 select-none";
  const sizes = { sm: "h-8 px-3 text-[14px]", md: "h-10 px-4 text-sm", lg: "h-12 px-6 text-[16px]" };
  const variants = {
    primary: "bg-brand text-white hover:bg-brand-dark active:bg-[#06352a]",
    pen: "bg-pen-dark text-white hover:bg-[#9c2b14]",
    secondary: "border border-line-2 bg-card text-ink hover:bg-paper-2",
    ghost: "text-ink-2 hover:bg-paper-2 hover:text-ink",
    danger: "border border-pen/30 bg-card text-pen-dark hover:bg-pen-soft",
  };
  return (
    <button
      className={cx(base, sizes[size], variants[variant], className)}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && <Spinner className="h-4 w-4" />}
      {children}
    </button>
  );
}

export function Spinner({ className = "h-5 w-5" }) {
  return (
    <svg className={cx("animate-spin", className)} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Field({ label, hint, error, htmlFor, children, className }) {
  return (
    <div className={cx("space-y-1.5", className)}>
      {label && (
        <label htmlFor={htmlFor} className="block text-[14px] font-medium text-ink">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-[14px] text-pen-dark" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[14px] text-ink-3">{hint}</p>
      ) : null}
    </div>
  );
}

const control =
  "w-full rounded-lg border border-line-2 bg-card px-3 text-[16px] text-ink placeholder:text-ink-3 transition-colors focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/10 disabled:opacity-60";

export function Input({ className, ...props }) {
  return <input className={cx(control, "h-10", className)} {...props} />;
}

export function Select({ className, children, ...props }) {
  return (
    <select
      className={cx(
        control,
        "h-10 appearance-none bg-[length:16px] bg-[right_10px_center] bg-no-repeat pr-9",
        className,
      )}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='%233f5a4e'%3E%3Cpath d='M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4z'/%3E%3C/svg%3E\")",
      }}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({ className, ...props }) {
  return <textarea className={cx(control, "min-h-28 py-2.5 leading-relaxed", className)} {...props} />;
}

export function Card({ className, children, ...props }) {
  return (
    <div className={cx("glass rounded-xl", className)} {...props}>
      {children}
    </div>
  );
}

export function Badge({ tone = "neutral", className, children }) {
  const tones = {
    neutral: "bg-paper-2 text-ink-2",
    ink: "bg-ink text-paper",
    hot: "bg-pen-soft text-pen-dark",
    warm: "bg-warm-soft text-pen-dark",
    cold: "bg-paper-2 text-ink-2",
    good: "bg-moss-soft text-moss",
    outline: "border border-line-2 text-ink-2",
  };
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[13px] font-medium",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Alert({ tone = "error", children, className }) {
  const tones = {
    error: "border-pen/25 bg-pen-soft text-pen-dark",
    info: "border-line-2 bg-paper-2 text-ink-2",
    success: "border-moss/25 bg-moss-soft text-moss",
    warn: "border-warm bg-warm-soft text-[#8a2a14]",
  };
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cx("rounded-lg border px-3.5 py-2.5 text-sm", tones[tone], className)}
    >
      {children}
    </div>
  );
}

export function EmptyState({ icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-line-2 bg-card/60 px-6 py-12 text-center">
      <EmptyIllo className="mb-2 w-40" />
      {icon && <div className="sr-only">{icon}</div>}
      <h3 className="font-display text-xl">{title}</h3>
      {children && <div className="mt-1.5 max-w-md text-sm text-ink-2">{children}</div>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }) {
  return <div className={cx("animate-pulse rounded-lg bg-[#eae4d7]", className)} />;
}

export function LoadingBlock({ label = "Loading…" }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-ink-2" role="status">
      <Spinner className="h-4 w-4" /> {label}
    </div>
  );
}

export function ErrorBlock({ error, onRetry }) {
  return (
    <div className="rounded-xl border border-pen/25 bg-pen-soft/60 px-5 py-6 text-center">
      <p className="text-sm text-pen-dark">{error || "Something went wrong."}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-3" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer, wide = false }) {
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
      onClick={(e) => e.target === ref.current && onClose()}
      className={cx(
        "modal-pop m-auto w-[calc(100%-24px)] rounded-2xl border border-ink/10 bg-card/95 p-0 text-ink shadow-lift backdrop:bg-ink/40 backdrop:backdrop-blur-sm",
        wide ? "max-w-2xl" : "max-w-md",
      )}
    >
      {open && (
        <div className="flex max-h-[85dvh] flex-col">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <h2 className="font-display text-[22px] leading-tight">{title}</h2>
            <button
              onClick={onClose}
              className="rounded-md p-1 text-ink-3 hover:bg-paper-2 hover:text-ink"
              aria-label="Close"
            >
              <svg viewBox="0 0 20 20" className="h-5 w-5" fill="currentColor">
                <path d="M5.3 5.3a1 1 0 0 1 1.4 0L10 8.6l3.3-3.3a1 1 0 1 1 1.4 1.4L11.4 10l3.3 3.3a1 1 0 0 1-1.4 1.4L10 11.4l-3.3 3.3a1 1 0 0 1-1.4-1.4L8.6 10 5.3 6.7a1 1 0 0 1 0-1.4z" />
              </svg>
            </button>
          </div>
          <div className="overflow-y-auto px-5 py-4">{children}</div>
          {footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}

/** A delete button that asks "are you sure?" inline instead of a browser alert. */
export function ConfirmButton({
  onConfirm,
  label = "Delete",
  confirmLabel = "Yes, delete",
  size = "sm",
  className,
}) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  if (error)
    return (
      <span className="inline-flex items-center gap-1 text-[13.5px] text-pen-dark" role="alert">
        {error}
        <Button variant="ghost" size={size} onClick={() => setError(null)}>
          OK
        </Button>
      </span>
    );
  if (!asking)
    return (
      <Button
        variant="ghost"
        size={size}
        className={cx("text-pen-dark hover:bg-pen-soft hover:text-pen-dark", className)}
        onClick={() => setAsking(true)}
      >
        {label}
      </Button>
    );
  return (
    <span className="inline-flex items-center gap-1">
      <Button
        variant="pen"
        size={size}
        loading={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await onConfirm();
          } catch (err) {
            setError(err.message || "Could not delete. Try again.");
          } finally {
            setBusy(false);
            setAsking(false);
          }
        }}
      >
        {confirmLabel}
      </Button>
      <Button variant="ghost" size={size} onClick={() => setAsking(false)} disabled={busy}>
        Cancel
      </Button>
    </span>
  );
}

export function Tabs({ tabs, value, onChange }) {
  const barRef = useRef(null);
  const buttons = useRef({});

  // One underline slides to whichever tab is selected. It is moved by writing straight to the
  // element's style, so a tab change costs no React re-render.
  useEffect(() => {
    const bar = barRef.current;
    const btn = buttons.current[value];
    if (!bar || !btn) return;
    bar.style.width = `${btn.offsetWidth - 16}px`;
    bar.style.transform = `translateX(${btn.offsetLeft + 8}px)`;
  }, [value, tabs]);

  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="tablist">
      <div className="relative flex min-w-max gap-1 border-b border-ink/10">
        {tabs.map((t) => (
          <button
            key={t.value}
            ref={(el) => {
              buttons.current[t.value] = el;
            }}
            role="tab"
            aria-selected={value === t.value}
            onClick={() => onChange(t.value)}
            className={cx(
              "relative px-3.5 pb-2.5 pt-1.5 text-sm font-medium transition-colors",
              value === t.value ? "text-ink" : "text-ink-3 hover:text-ink-2",
            )}
          >
            {t.label}
            {t.count != null && <span className="ml-1.5 font-mono text-[12px] text-ink-3">{t.count}</span>}
          </button>
        ))}
        <span
          ref={barRef}
          aria-hidden="true"
          className="absolute -bottom-px left-0 h-[2px] rounded-full bg-pen transition-[transform,width] duration-300 ease-out motion-reduce:transition-none"
        />
      </div>
    </div>
  );
}

export function PageHeader({ eyebrow, title, children, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-[14px] font-medium text-ink-3">{eyebrow}</div>}
        <h1 className="page-title font-display">{title}</h1>
        {children && <div className="mt-1.5 text-[16px] text-ink-2">{children}</div>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** Reassures the user when an AI call is slow: appears after a few seconds of waiting. */
export function SlowHint({ active, after = 8000, children }) {
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!active) return undefined;
    const t = setTimeout(() => setLate(true), after);
    return () => {
      clearTimeout(t);
      setLate(false);
    };
  }, [active, after]);
  if (!active || !late) return null;
  return (
    <p role="status" className="text-[13px] text-ink-3">
      {children ?? "Still working. The AI is a little slow right now; this can take up to a minute."}
    </p>
  );
}

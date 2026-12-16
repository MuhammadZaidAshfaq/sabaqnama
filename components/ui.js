"use client";

import { GlassLens } from "@/components/GlassLens";

import { useEffect, useRef, useState } from "react";
import { EmptyIllo } from "@/components/Illustrations";
import { useT } from "@/components/I18n";

const cx = (...c) => c.filter(Boolean).join(" ");

export function Button({ variant = "primary", size = "md", loading = false, className, children, ...props }) {
  // Every button is a capsule of liquid glass: tinted for the main action, clear otherwise.
  const base =
    "inline-flex items-center justify-center gap-2 rounded-full font-medium disabled:cursor-not-allowed disabled:opacity-55 select-none";
  const sizes = { sm: "h-8 px-3.5 text-[14px]", md: "h-10 px-5 text-sm", lg: "h-12 px-7 text-[16px]" };
  const variants = {
    primary: "glass-btn is-tinted",
    pen: "glass-btn is-coral",
    secondary: "glass-btn is-clear",
    ghost: "text-ink-2 transition-colors hover:bg-white/45 hover:text-ink active:bg-white/60",
    danger: "glass-btn is-danger",
  };
  return (
    <button
      type="button"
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
  "glass-field w-full rounded-xl px-3.5 text-[16px] text-ink placeholder:text-ink-3 disabled:opacity-60";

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
    neutral: "bg-paper-2/70 text-ink-2",
    ink: "bg-ink/90 text-paper",
    hot: "bg-pen-soft/80 text-pen-dark",
    warm: "bg-warm-soft/80 text-pen-dark",
    cold: "bg-paper-2/70 text-ink-2",
    good: "bg-moss-soft/80 text-moss",
    outline: "border border-line-2 text-ink-2",
  };
  return (
    <span
      className={cx(
        "glass-chip inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[13px] font-medium",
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
    <div className="glass flex flex-col items-center rounded-[24px] px-6 py-12 text-center">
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

const RULED_WIDTHS = ["72%", "94%", "58%", "86%", "64%"];

/** Loading state drawn as ruled exam-paper lines with a shimmer, not a spinner. */
export function LoadingBlock({ label = "Loading…" }) {
  return (
    <div className="mx-auto w-full max-w-md py-14" role="status">
      <div className="ruled-skeleton space-y-3.5" aria-hidden="true">
        {RULED_WIDTHS.map((w) => (
          <span key={w} style={{ width: w }} />
        ))}
      </div>
      <p className="mt-5 text-center text-sm text-ink-2">{label}</p>
    </div>
  );
}

/** A number that counts up from zero when it first appears. The real value is in the HTML. */
export function CountUp({ value, decimals = 0, duration = 900, className }) {
  const ref = useRef(null);
  const text = (v) => (decimals ? v.toFixed(decimals) : String(Math.round(v)));
  useEffect(() => {
    const el = ref.current;
    if (!el || !Number.isFinite(value) || value === 0) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    let raf = 0;
    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / duration);
      el.textContent = text(value * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    el.textContent = text(0);
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- text() only depends on decimals
  }, [value, decimals, duration]);
  return (
    <span ref={ref} className={className}>
      {Number.isFinite(value) ? text(value) : value}
    </span>
  );
}

const BURST_COLORS = ["#ff5a36", "#a7f3d0", "#ffb49e", "#0d5c46", "#ffb020"];

/** A short confetti burst (full marks, first scan). Purely decorative. */
export function Burst({ pieces = 22 }) {
  return (
    <div className="burst pointer-events-none absolute inset-0 overflow-visible" aria-hidden="true">
      {Array.from({ length: pieces }, (_, i) => {
        const angle = (i / pieces) * Math.PI * 2 + (i % 3) * 0.21;
        const dist = 70 + ((i * 37) % 70);
        return (
          <i
            key={i}
            style={{
              background: BURST_COLORS[i % BURST_COLORS.length],
              "--x": `${Math.round(Math.cos(angle) * dist)}px`,
              "--y": `${Math.round(Math.sin(angle) * dist - 30)}px`,
              "--rot": `${(i * 97) % 360}deg`,
              animationDelay: `${(i % 5) * 18}ms`,
            }}
          />
        );
      })}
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
      data-lenis-prevent
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={cx(
        "glass glass-sheet modal-pop fixed m-auto w-[calc(100%-24px)] rounded-[28px] p-0 text-ink",
        wide ? "max-w-2xl" : "max-w-md",
      )}
    >
      {open && (
        <div className="flex max-h-[85dvh] flex-col">
          <div className="flex items-center justify-between border-b border-ink/10 px-6 py-4">
            <h2 className="font-display text-[22px] leading-tight">{title}</h2>
            <button
              onClick={onClose}
              className="press grid h-8 w-8 place-items-center rounded-full bg-ink/5 text-ink-3 transition-colors hover:bg-ink/10 hover:text-ink"
              aria-label="Close"
            >
              <svg viewBox="0 0 20 20" className="h-5 w-5" fill="currentColor">
                <path d="M5.3 5.3a1 1 0 0 1 1.4 0L10 8.6l3.3-3.3a1 1 0 1 1 1.4 1.4L11.4 10l3.3 3.3a1 1 0 0 1-1.4 1.4L10 11.4l-3.3 3.3a1 1 0 0 1-1.4-1.4L8.6 10 5.3 6.7a1 1 0 0 1 0-1.4z" />
              </svg>
            </button>
          </div>
          <div className="overflow-y-auto px-6 py-5">{children}</div>
          {footer && (
            <div className="flex justify-end gap-2 border-t border-ink/10 px-6 py-3.5">{footer}</div>
          )}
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
  const buttons = useRef({});
  const scroller = useRef(null);
  // When the bar is wider than its space it scrolls sideways without a scrollbar: the cut edge
  // fades out to show there is more, and the chosen tab is brought into view.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      el.dataset.fade =
        max < 2 ? "none" : el.scrollLeft < 2 ? "end" : el.scrollLeft > max - 2 ? "start" : "both";
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const sizes = new ResizeObserver(update);
    sizes.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      sizes.disconnect();
    };
  }, []);
  useEffect(() => {
    const el = scroller.current;
    const btn = buttons.current[value];
    if (!el || !btn || el.scrollWidth <= el.clientWidth) return;
    const left = btn.offsetLeft - el.clientWidth / 2 + btn.offsetWidth / 2;
    el.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [value]);
  return (
    <div
      ref={scroller}
      className="tab-scroller -mx-4 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-0"
      role="tablist"
    >
      {/* A segmented bar of glass; the selected tab sits under a sliding drop of clearer glass. */}
      <div className="chip-glass tab-capsule relative flex w-max min-w-max gap-0.5 rounded-full p-1">
        <GlassLens
          getTarget={() => buttons.current[value]}
          deps={[value, tabs.length]}
          className="tab-lens rounded-full"
        />
        {tabs.map((t) => (
          <button
            key={t.value}
            ref={(el) => {
              buttons.current[t.value] = el;
            }}
            type="button"
            role="tab"
            aria-selected={value === t.value}
            onClick={() => onChange(t.value)}
            className={cx(
              "relative z-10 rounded-full px-4 py-2 text-sm font-medium transition-colors",
              value === t.value ? "text-ink" : "text-ink-3 hover:text-ink-2",
            )}
          >
            {t.label}
            {t.count != null && <span className="ml-1.5 font-mono text-[12px] text-ink-3">{t.count}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

/** A page title with a coral pen line drawn underneath it when the page opens. */
export function PenTitle({ children, className = "page-title", as: Tag = "h1" }) {
  return (
    <Tag className={cx("font-display", className)}>
      <span className="relative inline-block">
        {children}
        <svg
          aria-hidden="true"
          viewBox="0 0 200 12"
          preserveAspectRatio="none"
          className="pen-line pointer-events-none absolute -bottom-1 left-0 h-2.5 w-full text-pen"
        >
          <path
            pathLength="1"
            d="M2 8C40 3 90 3 130 6s55 3 68-2"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      </span>
    </Tag>
  );
}

export function PageHeader({ eyebrow, title, children, actions }) {
  // Plain-string titles ("Courses", "Past papers") are translated for the Urdu interface.
  const t = useT();
  if (typeof title === "string") title = t(title);
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-[14px] font-medium text-ink-3">{eyebrow}</div>}
        <PenTitle>{title}</PenTitle>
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

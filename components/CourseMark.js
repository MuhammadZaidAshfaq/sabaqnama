/** A course's colour as a small glowing dot, set beside its code. */
export function CourseDot({ color, className = "" }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${className}`}
      style={{
        background: color,
        boxShadow: `0 0 0 3px color-mix(in oklab, ${color} 18%, transparent), 0 0 10px color-mix(in oklab, ${color} 45%, transparent)`,
      }}
    />
  );
}

/** The same colour as light caught in the glass: a soft wash from the card's top-left corner. */
export function CourseWash({ color }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-[inherit]"
      style={{
        background: `radial-gradient(120% 90% at 0% 0%, color-mix(in oklab, ${color} 16%, transparent), transparent 55%)`,
      }}
    />
  );
}

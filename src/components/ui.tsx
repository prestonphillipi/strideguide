import { AlertTriangle, ChevronDown, Info, OctagonAlert } from "lucide-react";
import type { RecItem, Warning } from "@/lib/engine/common";

export function PageHeader({
  title,
  subtitle,
  icon,
  actions,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 animate-rise">
      <div className="flex items-center gap-3">
        {icon && <div className="grid h-11 w-11 place-items-center rounded-2xl bg-accent-soft text-accent">{icon}</div>}
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  children,
  className = "",
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="label">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

type Opt = { value: string; label: string };

export function Select({
  name,
  id,
  options,
  defaultValue,
  value,
  onChange,
  placeholder = "Select…",
  required,
}: {
  name?: string;
  id?: string;
  options: readonly Opt[];
  defaultValue?: string | null;
  value?: string;
  onChange?: (v: string) => void;
  placeholder?: string | false;
  required?: boolean;
}) {
  return (
    <div className="relative">
    <select
      name={name}
      id={id ?? name}
      className="input appearance-none pr-9"
      defaultValue={value === undefined ? (defaultValue ?? "") : undefined}
      value={value}
      onChange={onChange ? (e) => onChange(e.target.value) : undefined}
      required={required}
    >
      {placeholder !== false && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
    </div>
  );
}

/** Radio buttons styled as chips (works in plain HTML forms). */
export function ChipRadio({
  name,
  options,
  defaultValue,
  value,
  onChange,
}: {
  name: string;
  options: readonly Opt[];
  defaultValue?: string | null;
  value?: string | null;
  onChange?: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup">
      {options.map((o) => (
        <label key={o.value} className="chip">
          <input
            type="radio"
            name={name}
            value={o.value}
            className="sr-only"
            defaultChecked={value === undefined ? defaultValue === o.value : undefined}
            checked={value === undefined ? undefined : value === o.value}
            onChange={onChange ? () => onChange(o.value) : undefined}
          />
          {o.label}
        </label>
      ))}
    </div>
  );
}

/** Checkboxes styled as chips. */
export function ChipCheckbox({
  name,
  options,
  defaultValues = [],
  values,
  onChange,
}: {
  name: string;
  options: readonly Opt[];
  defaultValues?: string[];
  values?: string[];
  onChange?: (v: string[]) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <label key={o.value} className="chip">
          <input
            type="checkbox"
            name={name}
            value={o.value}
            className="sr-only"
            defaultChecked={values === undefined ? defaultValues.includes(o.value) : undefined}
            checked={values === undefined ? undefined : values.includes(o.value)}
            onChange={
              onChange && values
                ? (e) => onChange(e.target.checked ? [...values, o.value] : values.filter((v) => v !== o.value))
                : undefined
            }
          />
          {o.label}
        </label>
      ))}
    </div>
  );
}

export function ProgressBar({
  pct,
  tone = "accent",
  label,
}: {
  pct: number;
  tone?: "accent" | "good" | "warn" | "bad";
  label?: string;
}) {
  const color = { accent: "bg-accent", good: "bg-good", warn: "bg-warn", bad: "bg-bad" }[tone];
  return (
    <div
      className="h-2.5 w-full overflow-hidden rounded-full bg-surface-2"
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div className={`h-full rounded-full ${color} animate-grow`} style={{ width: `${Math.min(100, Math.max(2, pct))}%` }} />
    </div>
  );
}

export function Why({ children, label = "Why?" }: { children: React.ReactNode; label?: string }) {
  return (
    <details className="group mt-1.5">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-xs font-semibold text-accent [&::-webkit-details-marker]:hidden">
        {label}
        <ChevronDown className="h-3.5 w-3.5 transition group-open:rotate-180" />
      </summary>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">{children}</p>
    </details>
  );
}

export function WarningList({ warnings }: { warnings: Warning[] }) {
  if (!warnings.length) return null;
  return (
    <div className="space-y-2">
      {warnings.map((w, i) => {
        const styles = {
          danger: "border-bad/40 bg-bad/10 text-ink",
          caution: "border-warn/40 bg-warn/10 text-ink",
          info: "border-info/30 bg-info/10 text-ink",
        }[w.level];
        const Icon = w.level === "danger" ? OctagonAlert : w.level === "caution" ? AlertTriangle : Info;
        const iconColor = w.level === "danger" ? "text-bad" : w.level === "caution" ? "text-warn" : "text-info";
        return (
          <div key={i} className={`flex gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm ${styles}`} role={w.level === "danger" ? "alert" : undefined}>
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
            <span>{w.text}</span>
          </div>
        );
      })}
    </div>
  );
}

export function RecList({ items }: { items: RecItem[] }) {
  return (
    <ul className="space-y-3">
      {items.map((it, i) => (
        <li key={i} className="flex gap-3">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
          <div className="min-w-0">
            <p className="font-semibold leading-snug">{it.title}</p>
            {it.detail && <p className="mt-0.5 text-sm text-muted">{it.detail}</p>}
            {it.why && <Why>{it.why}</Why>}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center px-6 py-10 text-center">
      <div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-accent-soft text-accent">{icon}</div>
      <p className="font-display text-lg font-bold">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Badge({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "accent" | "good" | "warn" | "bad" }) {
  const cls = {
    neutral: "bg-surface-2 text-muted",
    accent: "bg-accent-soft text-accent",
    good: "bg-good/15 text-good",
    warn: "bg-warn/15 text-warn",
    bad: "bg-bad/15 text-bad",
  }[tone];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>{children}</span>;
}

export function FormMessage({ state }: { state: { error?: string; ok?: string } | null | undefined }) {
  if (!state) return null;
  if (state.error) return <p className="rounded-xl bg-bad/10 px-3.5 py-2.5 text-sm text-bad" role="alert">{state.error}</p>;
  if (state.ok) return <p className="rounded-xl bg-good/10 px-3.5 py-2.5 text-sm text-good" role="status">{state.ok}</p>;
  return null;
}

import { clsx } from "clsx";
import type { ReactNode, ButtonHTMLAttributes, InputHTMLAttributes, TextareaHTMLAttributes, SelectHTMLAttributes } from "react";

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={clsx("rounded-xl border border-zinc-800 bg-zinc-900/60 backdrop-blur-sm p-5 shadow-lg shadow-black/20", className)}>
      {children}
    </div>
  );
}

export function CardTitle({ children }: { children: ReactNode }) {
  return <h3 className="text-sm font-semibold tracking-wide text-zinc-100 uppercase">{children}</h3>;
}

export function Button({ className, variant = "primary", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" | "outline" }) {
  const base = "inline-flex items-center justify-center gap-1.5 rounded-md text-sm font-medium px-3 py-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed";
  const variants = {
    primary: "bg-indigo-600 hover:bg-indigo-500 text-white",
    ghost: "text-zinc-300 hover:bg-zinc-800",
    danger: "bg-red-600 hover:bg-red-500 text-white",
    outline: "border border-zinc-700 hover:bg-zinc-800 text-zinc-200",
  };
  return <button {...rest} className={clsx(base, variants[variant], className)} />;
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={clsx(
        "w-full rounded-md bg-zinc-950 border border-zinc-800 text-zinc-100 px-3 py-1.5 text-sm",
        "focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500/60",
        props.className,
      )}
    />
  );
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={clsx(
        "w-full rounded-md bg-zinc-950 border border-zinc-800 text-zinc-100 px-3 py-2 text-sm",
        "focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500/60",
        props.className,
      )}
    />
  );
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={clsx(
        "w-full rounded-md bg-zinc-950 border border-zinc-800 text-zinc-100 px-2 py-1.5 text-sm",
        "focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500/60",
        props.className,
      )}
    />
  );
}

const HEALTH_COLORS: Record<string, string> = {
  healthy: "bg-emerald-600/20 text-emerald-400 border-emerald-700/40",
  warming_up: "bg-amber-600/20 text-amber-300 border-amber-700/40",
  rate_limited: "bg-orange-600/20 text-orange-300 border-orange-700/40",
  token_expired: "bg-red-600/20 text-red-300 border-red-700/40",
  banned: "bg-red-700/30 text-red-200 border-red-800/40",
  unknown: "bg-zinc-700/30 text-zinc-300 border-zinc-700/40",
};

export function HealthBadge({ status }: { status: string }) {
  const cls = HEALTH_COLORS[status] ?? HEALTH_COLORS.unknown;
  return (
    <span className={clsx("inline-flex items-center text-[11px] font-medium px-1.5 py-0.5 rounded border", cls)}>
      {status}
    </span>
  );
}

export function Badge({ children, color = "zinc" }: { children: ReactNode; color?: "zinc" | "indigo" | "emerald" | "red" | "amber" }) {
  const colors = {
    zinc: "bg-zinc-700/30 text-zinc-300 border-zinc-700/40",
    indigo: "bg-indigo-600/20 text-indigo-300 border-indigo-700/40",
    emerald: "bg-emerald-600/20 text-emerald-300 border-emerald-700/40",
    red: "bg-red-600/20 text-red-300 border-red-700/40",
    amber: "bg-amber-600/20 text-amber-300 border-amber-700/40",
  };
  return (
    <span className={clsx("inline-flex items-center text-[11px] font-medium px-1.5 py-0.5 rounded border", colors[color])}>
      {children}
    </span>
  );
}

import { Fragment } from "react";
import Link from "next/link";
import { ArrowUpRight, Inbox } from "lucide-react";
import { statusName } from "@/lib/names";
import { SortTable } from "./app/sort-table";
import { HeaderIcon } from "./app/header-icon";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <header className="hero mb-3 flex flex-col gap-3 rounded-xl p-3 sm:mb-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-3.5">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <HeaderIcon />
      <div className="min-w-0">
        <h1 className="display text-lg !font-semibold text-ink sm:text-xl">{title}</h1>
        {description && <p className="mt-0.5 max-w-3xl text-sm text-muted">{description}</p>}
      </div>
      </div>
      {actions && <div className="no-print flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

const TONES: Record<string, string> = {
  green: "bg-green-50 text-green-700 ring-green-600/20", red: "bg-red-50 text-red-700 ring-red-600/20",
  amber: "bg-amber-50 text-amber-800 ring-amber-600/25", grey: "bg-gray-100 text-gray-700 ring-gray-500/20",
};
const STATUS_TONE: Record<string, keyof typeof TONES> = {
  OK: "green", CHECK: "amber", IN_REVIEW: "amber", CHANGES_REQUESTED: "red", ACTIVE: "green", PRESENT: "green", PAID: "green", PUBLISHED: "green", APPROVED: "green", SELECTED: "green", ENROLLED: "green", SENT: "green", CONVERTED: "green",
  ABSENT: "red", REJECTED: "red", DUE: "red", FAILED: "red", WITHDRAWN: "red", OVERDUE: "red",
  PARTIAL: "amber", LATE: "amber", PENDING: "amber", SCHEDULED: "amber", WAITLISTED: "amber", INTERVIEW: "amber", NEW: "amber", SUBMITTED: "amber", FOLLOW_UP: "amber",
};
export function Badge({ value, text }: { value: string; text?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset ${TONES[STATUS_TONE[value] ?? "grey"]}`}>
      <span aria-hidden className="size-1.5 rounded-full bg-current opacity-70" />{text ?? (value.length > 2 ? statusName(value) : value)}
    </span>
  );
}

export function Stat({ label, value, hint, href, icon }: { label: string; value: React.ReactNode; hint?: string; href?: string; icon?: React.ReactNode }) {
  const body = (
    <div className={`panel h-full p-4 transition ${href ? "group-hover:border-muted/60 group-hover:shadow-md" : ""}`}>
      <p className="flex items-center justify-between gap-2 text-xs font-medium text-muted"><span className="flex items-center gap-2">{icon}{label}</span>{href && <ArrowUpRight size={14} aria-hidden className="opacity-0 group-hover:opacity-100" />}</p>
      <p className="mt-2 text-2xl font-medium tabular-nums text-gray-900 sm:text-3xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
  return href ? <Link href={href} className="group block">{body}</Link> : body;
}

export function Panel({ title, actions, children, flush }: { title?: string; actions?: React.ReactNode; children: React.ReactNode; flush?: boolean }) {
  return (
    <section className="panel mb-6 overflow-hidden">
      {title && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
          <h2 className="text-sm font-semibold">{title}</h2>
          {actions}
        </div>
      )}
      <div className={flush ? "overflow-x-auto" : "p-4"}>{children}</div>
    </section>
  );
}

export function Empty({ text, children }: { text: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-10 text-center text-sm text-muted">
      <span className="grid size-10 place-items-center rounded-full bg-paper"><Inbox size={18} aria-hidden /></span>
      <p>{text}</p>{children}
    </div>
  );
}

export function Table({ head, rows, empty = "Nothing to show yet." }: { head: string[]; rows: React.ReactNode[][]; empty?: string }) {
  // Cells are keyed here because pages written on the server hand them over as plain lists.
  return rows.length ? <SortTable head={head} rows={rows.map((row) => row.map((cell, i) => <Fragment key={i}>{cell}</Fragment>))} /> : <Empty text={empty} />;
}

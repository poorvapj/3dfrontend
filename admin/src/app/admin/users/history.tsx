import { Table } from "@/components/ui";
import type { HistoryRow } from "@/lib/access";
import { fmtDateTime } from "@nws/shared/lib/format";

/** The permission history, newest first. It can only be read. */
export function History({ rows }: { rows: HistoryRow[] }) {
  return (
    <Table head={["When", "By", "Change", "On", "Details", "From"]} empty="No permission changes yet."
      rows={rows.map((r) => [
        fmtDateTime(r.at), r.actorName, r.action.replaceAll("_", " ").toLowerCase(), `${r.targetType.toLowerCase()}: ${r.targetName}`,
        <details key="d"><summary className="cursor-pointer text-xs font-semibold underline">Show</summary>
          <pre className="mt-1 max-h-60 max-w-md overflow-auto whitespace-pre-wrap rounded-sm bg-paper p-2 text-xs">{JSON.stringify({ before: r.before, after: r.after }, null, 1)}</pre>
        </details>,
        <span key="f" title={r.userAgent ?? ""}>{r.ip ?? ""}</span>,
      ])} />
  );
}

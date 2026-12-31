"use client";
import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
/** Dates as they are shown ("24 Dec 2026, 1:05 pm") and numbers sort by value, anything else by text. */
function key(text: string): number | string {
  const d = text.match(/^(\d{1,2}) ([A-Za-z]{3})[a-z]* (\d{4})(?:, (\d{1,2}):(\d{2})\s*([ap])m)?/i);
  if (d) return Date.UTC(+d[3], MONTHS.indexOf(d[2].toLowerCase()), +d[1], d[4] ? (+d[4] % 12) + (d[6].toLowerCase() === "p" ? 12 : 0) : 0, +(d[5] ?? 0));
  const n = text.match(/^v?(\d+(?:\.\d+)?)\b/);
  return n ? +n[1] : text.toLowerCase();
}

/** A table whose columns sort the rows on screen. */
export function SortTable({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  const body = useRef<HTMLTableSectionElement>(null);
  const [sort, setSort] = useState<{ rows: React.ReactNode[][]; column: number; down: boolean; order: number[] }>();
  const active = sort?.rows === rows ? sort : undefined; // new data starts in the server's order
  const order = active?.order ?? rows.map((_, i) => i);

  const by = (column: number) => {
    const down = active?.column === column && !active.down;
    const values = new Map([...body.current!.rows].map((tr) => [Number(tr.dataset.row), key(tr.cells[column].innerText.trim())]));
    const sorted = [...order].sort((a, b) => {
      const x = values.get(a)!, y = values.get(b)!;
      return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y))) * (down ? -1 : 1);
    });
    setSort({ rows, column, down, order: sorted });
  };

  return (
    <div className="overflow-x-auto">
      <table className="table">
        <thead><tr>{head.map((h, i) => (
          <th key={i} scope="col" className="relative" aria-sort={active?.column === i ? (active.down ? "descending" : "ascending") : undefined}>
            {h ? <button type="button" className="group inline-flex cursor-pointer items-center gap-1 uppercase" onClick={() => by(i)}>{h}{active?.column === i ? (active.down ? <ArrowDown size={12} aria-hidden /> : <ArrowUp size={12} aria-hidden />) : <ArrowUpDown size={12} aria-hidden className="opacity-30 group-hover:opacity-100" />}</button> : <span className="sr-only">Actions</span>}
          </th>
        ))}</tr></thead>
        <tbody ref={body}>{order.map((i) => <tr key={i} data-row={i}>{rows[i].map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

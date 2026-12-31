/** Placeholder shown while a screen's data is loading. */
export function Skeleton() {
  return (
    <div role="status" aria-label="Loading" className="animate-pulse space-y-4">
      <div className="h-9 w-64 rounded bg-line" />
      <div className="grid gap-4 sm:grid-cols-3">{[1, 2, 3].map((i) => <div key={i} className="h-24 rounded-md bg-line/70" />)}</div>
      <div className="h-72 rounded-md bg-line/60" />
    </div>
  );
}

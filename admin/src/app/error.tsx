"use client";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="shell py-32 text-center">
      <h1 className="display text-4xl">Something went wrong</h1>
      <p className="mt-3 text-muted">The problem has been logged.</p>
      <button type="button" className="btn-primary mt-6" onClick={reset}>Try again</button>
    </div>
  );
}

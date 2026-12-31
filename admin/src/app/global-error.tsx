"use client";
import "./globals.css";

/** Last resort: the root layout itself failed. */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en-IN" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        <title>Something went wrong</title>
        <div className="shell py-32 text-center">
          <h1 className="display text-4xl">Something went wrong</h1>
          <p className="mt-3 text-muted">Please try again in a moment.</p>
          <button type="button" className="btn-primary mt-6" onClick={reset}>Try again</button>
        </div>
      </body>
    </html>
  );
}

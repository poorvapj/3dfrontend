import Link from "next/link";

export default function NotFound() {
  return (
    <main className="shell py-32 text-center">
      <h1 className="display text-4xl">Page not found</h1>
      <p className="mt-4"><Link className="underline" href="/admin">Back to the admin panel</Link></p>
    </main>
  );
}

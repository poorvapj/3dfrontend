import Image from "next/image";

export function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-paper p-5">
      <div className="w-full max-w-sm">
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- "/" is the website, a different app */}
        <a href="/" className="mb-6 flex justify-center"><Image src="/logo.png" alt="Neoteric World School" width={96} height={96} priority /></a>
        <div className="panel p-6">
          <h1 className="display mb-4 text-2xl">{title}</h1>
          {children}
        </div>
      </div>
    </main>
  );
}

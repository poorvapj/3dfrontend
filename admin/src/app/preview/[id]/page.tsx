import { Blocks } from "@nws/shared/components/blocks";
import { api, getLayout, requireUser } from "@nws/shared/lib/server-api";
import type { EditorView } from "@nws/shared/lib/types";

export const metadata = { title: "Draft preview", robots: { index: false, follow: false } };

export default async function Preview({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("pages.view");
  const [{ page, preview }, { settings }] = await Promise.all([api<EditorView>(`/admin/pages/${encodeURIComponent((await params).id)}`), getLayout()]);
  return (
    <main data-site>
      <p className="bg-amber-100 p-2 text-center text-sm font-semibold">Draft preview: {page.title}. Visitors cannot see this.</p>
      <Blocks content={preview} settings={settings} />
    </main>
  );
}

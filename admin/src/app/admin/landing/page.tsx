import { redirect } from "next/navigation";
import { api, requireUser } from "@nws/shared/lib/server-api";
import EditPage from "../pages/[id]/page";

/** The homepage editor under its own menu entry, without knowing the page's id. */
export default async function Landing() {
  await requireUser("pages.view");
  const home = (await api<{ id: string; slug: string }[]>("/admin/pages")).find((p) => p.slug === "home");
  if (!home) redirect("/admin/pages");
  return <EditPage params={Promise.resolve({ id: home.id })} />;
}

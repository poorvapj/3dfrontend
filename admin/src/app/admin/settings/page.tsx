import { ApiForm, Submit } from "@nws/shared/components/form";
import { PageHeader } from "@/components/ui";
import { api, requireUser } from "@nws/shared/lib/server-api";
import type { Layout, SiteSettings } from "@nws/shared/lib/types";
import { SitePreview } from "./site-preview";

export default async function Settings() {
  const user = await requireUser("settings.edit");
  const [s, { nav }] = await Promise.all([api<SiteSettings>("/admin/settings"), api<Layout>("/public/layout")]);
  return (
    <>
      <PageHeader title="Header & footer" description="This is the top and bottom of your website. Type in any dashed box, then Save. Drag the dotted handle to move a menu link or a footer column; that saves by itself." />
      <ApiForm path="/admin/settings" success="Settings saved." className="grid w-full gap-4">
        <SitePreview s={s} nav={nav} menus={user.permissions.includes("navigation.edit")} />
        <label className="flex gap-2 text-sm"><input type="checkbox" name="admissionsOpen" defaultChecked={s.admissionsOpen} />Online applications are open</label>
        <div><Submit>Save settings</Submit></div>
      </ApiForm>
    </>
  );
}

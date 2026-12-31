import { ApiForm, Submit } from "@nws/shared/components/form";
import { PageHeader } from "@/components/ui";
import { PhotoField } from "@/components/app/photo-field";
import { allPhotos } from "@/lib/photos";
import { api, requireUser } from "@nws/shared/lib/server-api";
import type { SiteSettings } from "@nws/shared/lib/types";

export default async function Banners() {
  await requireUser("settings.edit");
  const [s, photos] = await Promise.all([api<SiteSettings>("/admin/settings"), allPhotos()]);
  return (
    <>
      <PageHeader title="Popup & top strip" description="The thin line at the very top of the website, and the admission box that opens for visitors. The big homepage photo is changed under Homepage." />
      <ApiForm path="/admin/settings" success="Saved." className="panel grid w-full gap-4 p-5 sm:grid-cols-2">
        <label className="col-span-full"><span className="label">Text in the top strip (leave empty to hide)</span><input className="input" name="announcementBar" defaultValue={s.announcementBar} /></label>
        <h2 className="col-span-full mt-2 border-t border-line pt-4 font-semibold">Admission popup</h2>
        <label className="col-span-full flex gap-2 text-sm"><input type="checkbox" name="popupEnabled" defaultChecked={s.popupEnabled} />Show the popup to visitors (only while applications are open)</label>
        <PhotoField name="popupImage" label="Photo beside the form" help="Use a photograph without writing on it." photos={photos} defaultValue={s.popupImage} />
        <label><span className="label">Big heading</span><input className="input" name="popupTitle" defaultValue={s.popupTitle} /></label>
        <label><span className="label">Classes open (small line)</span><input className="input" name="popupNote" defaultValue={s.popupNote} /></label>
        <div><Submit>Save</Submit></div>
      </ApiForm>
    </>
  );
}

import Link from "next/link";
import { PhotoField } from "@/components/app/photo-field";
import { allPhotos } from "@/lib/photos";
import { ApiButton, ApiForm, Submit } from "@nws/shared/components/form";
import { Badge, PageHeader, Panel, Table } from "@/components/ui";
import { fmtDateTime } from "@nws/shared/lib/format";
import { api, getLayout, requireUser } from "@nws/shared/lib/server-api";
import type { EditorView } from "@nws/shared/lib/types";
import { PageStudio } from "./editor";

const SCHOOL = [["schoolName", "School name"], ["tagline", "Tagline"], ["announcementBar", "Top strip message"], ["officeHours", "School hours"], ["phone", "Phone"], ["email", "Email"], ["address", "Address"], ["footerNote", "Footer note"]] as const;

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("pages.view");
  const id = encodeURIComponent((await params).id);
  const [{ page, review, preview }, photos, { settings }] = await Promise.all([api<EditorView>(`/admin/pages/${id}`), allPhotos(), getLayout()]);
  const can = (p: string) => user.permissions.includes(p);
  const path = `/admin/pages/${page.id}`;
  return (
    <>
      <PageHeader title={page.title} description={page.slug === "home" ? "The homepage of the website" : `Address on the website: /${page.slug}`}
        actions={<><Badge value={page.status} text={page.status === "PUBLISHED" ? "On the website" : undefined} />{review !== "NONE" && <Badge value={review} />}<Link className="btn-outline" href={`/admin/builder/${page.id}`}>Visual builder</Link><Link className="btn-outline" href={`/preview/${page.id}`} target="_blank">Open preview in new tab</Link></>} />
      {page.status === "SCHEDULED" && <p className="mb-4 text-sm">Scheduled for {fmtDateTime(page.publishAt)}.</p>}
      {review === "CHANGES_REQUESTED" && <p className="mb-4 rounded-sm border border-amber-200 bg-amber-50 p-3 text-sm">{page.revisions[0].note}</p>}
      {review === "IN_REVIEW" && can("pages.approve") && (
        <div className="panel mb-4 flex flex-wrap items-start gap-4 p-4">
          <ApiForm path={`${path}/review`}><input type="hidden" name="decision" value="approve" /><Submit>Approve draft</Submit></ApiForm>
          <ApiForm path={`${path}/review`} className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="decision" value="changes" />
            <label><span className="label">What needs to change</span><input className="input w-80" name="comment" required maxLength={300} /></label>
            <Submit className="btn-outline">Request changes</Submit>
          </ApiForm>
        </div>
      )}
      {/* The key remounts the editor after a restore so it shows the restored draft. */}
      <PageStudio key={page.revisions.find((r) => r.note === "Earlier version restored")?.id ?? "draft"}
        path={path} initial={preview} settings={settings} photos={photos} title={page.title} photo={page.ogImage} version={String(page.updatedAt)}
        canEdit={can("pages.edit")} canPublish={can("pages.publish")} inReview={review === "IN_REVIEW"} published={page.status !== "DRAFT"} canUnpublish={page.slug !== "home"}>
        <label><span className="label">Page title</span><input className="input" name="title" defaultValue={page.title} required /></label>
        <label><span className="label">Web address (cannot change after publishing)</span><input className="input" name="slug" defaultValue={page.slug} readOnly={page.status !== "DRAFT"} required /></label>
        <label><span className="label">Menu section</span><input className="input" name="section" defaultValue={page.section ?? ""} /></label>
        {preview.blocks[0]?.type === "hero"
          // A page with its own banner never shows this photo on screen, only when its link is shared.
          ? <PhotoField name="ogImage" label="Photo for WhatsApp and Facebook sharing (not shown on the page)" help="To change the big photos you see on this page, use “Top banner photos” further down." photos={photos} defaultValue={page.ogImage ?? ""} />
          : <PhotoField name="ogImage" label="Big photo at the top of the page" photos={photos} defaultValue={page.ogImage ?? ""} />}
        <label><span className="label">Title for Google (optional)</span><input className="input" name="seoTitle" defaultValue={page.seoTitle ?? ""} maxLength={150} /></label>
        <label><span className="label">Description for Google (optional)</span><input className="input" name="seoDescription" defaultValue={page.seoDescription ?? ""} maxLength={300} /></label>
      </PageStudio>
      {page.slug === "home" && can("settings.edit") && (
        // A form of its own: these are shared by every page and take effect as soon as they are saved.
        <ApiForm path="/admin/settings" success="Saved. The website is updated." className="panel mt-6 grid gap-4 p-5 sm:grid-cols-2">
          <div className="col-span-full border-b border-line pb-3">
            <h2 className="text-sm font-semibold">School details and footer</h2>
            <p className="text-xs text-muted">Shown on every page of the website. Saving here changes the website straight away.</p>
          </div>
          {SCHOOL.map(([name, label]) => <label key={name}><span className="label">{label}</span><input className="input" name={name} defaultValue={settings[name]} /></label>)}
          <div><Submit>Save school details</Submit></div>
        </ApiForm>
      )}
      <div className="mt-6">
        <Panel title="Older versions" flush>
          <Table head={["When", "Change", "By", ""]} empty="No revisions yet." rows={page.revisions.map((r) => [fmtDateTime(r.createdAt), r.note, r.createdBy, can("versions.restore") && <ApiButton key="r" path={`/admin/pages/revisions/${r.id}/restore`} label="Restore" confirm="Replace the current draft with this version?" />])} />
        </Panel>
      </div>
    </>
  );
}

import Link from "next/link";
import { ApiButton, ApiForm, Submit } from "@nws/shared/components/form";
import { PageHeader } from "@/components/ui";
import { PhotoField } from "@/components/app/photo-field";
import { allPhotos } from "@/lib/photos";
import { fmtDateTime } from "@nws/shared/lib/format";
import { api, requireUser } from "@nws/shared/lib/server-api";
import type { Field, Options, ResourceMeta, Row } from "@nws/shared/lib/types";

/** Dates are stored in UTC and edited in India time. */
const ist = (v: string) => new Date(new Date(v).getTime() + 330 * 60_000).toISOString().slice(0, 16);
function inputValue(f: Field, v: unknown) {
  if (v === null || v === undefined) return "";
  if (f.type === "date") return String(v).slice(0, 10);
  if (f.type === "datetime") return ist(v as string);
  return String(v);
}

function Control({ f, value, options }: { f: Field; value: unknown; options: Options }) {
  const common = { name: f.name, required: f.required && f.type !== "checkbox", className: "input" };
  const def = inputValue(f, value);
  if (f.type === "textarea") return <textarea {...common} rows={f.name === "body" ? 10 : 3} defaultValue={def} />;
  if (f.type === "checkbox") return <input type="checkbox" name={f.name} defaultChecked={value === undefined ? f.name === "visible" || f.name === "active" : Boolean(value)} className="h-5 w-5" />;
  if (f.type === "select" || f.type === "relation")
    return (
      <select {...common} defaultValue={def}>
        <option value="">{f.required ? "Select…" : "None"}</option>
        {f.type === "select" ? f.options!.map((o) => <option key={o}>{o}</option>) : options[f.name].map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
    );
  const type = { number: "number", money: "number", date: "date", datetime: "datetime-local", email: "email", month: "month", text: "text" }[f.type];
  return <input {...common} type={type} step={f.type === "money" ? "0.01" : undefined} defaultValue={def} />;
}

export default async function ResourceForm({ params, searchParams }: { params: Promise<{ resource: string; id: string }>; searchParams: Promise<{ date?: string }> }) {
  const user = await requireUser();
  const { resource, id } = await params;
  const key = encodeURIComponent(resource);
  const { meta, options, row, assignees } = await api<{ meta: ResourceMeta; options: Options; row: Row | null; assignees?: { id: string; name: string }[] }>(`/admin/resources/${key}/${encodeURIComponent(id)}`);
  const locked = !!row && !meta.canEdit;
  // Opened from a day on the calendar: start the event on that day, and go back there after saving.
  const { date } = await searchParams;
  const day = !row && resource === "events" && /^\d{4}-\d{2}-\d{2}$/.test(date ?? "") ? date! : null;
  const list = day ? `/admin/versions/calendar?date=${day}` : `/admin/r/${key}`;
  // Picture fields get a "Choose photo" button. A gallery item may also be a YouTube link, typed in the same box.
  const picture = (f: Field) => ["image", "photo"].includes(f.name) || (resource === "gallery" && f.name === "url");
  const photos = meta.fields.some(picture) ? await allPhotos() : [];
  return (
    <>
      <PageHeader title={`${locked ? "View" : row ? "Edit" : "Add"} ${meta.singular}`} actions={<Link className="btn-outline" href={list}>{day ? "Back to calendar" : "Back to list"}</Link>} />
      {resource === "enquiries" && row && (
        <div className="panel mb-4 flex w-full flex-wrap items-center gap-x-6 gap-y-2 p-4 text-sm">
          <span><span className="label">Received</span>{fmtDateTime(row.createdAt as string)}</span>
          {!!row.phone && <a className="btn-outline" href={`tel:${String(row.phone).replace(/[^\d+]/g, "")}`}>Call {String(row.phone)}</a>}
          {!!row.email && <a className="btn-outline" href={`mailto:${String(row.email)}`}>Send email</a>}
          {user.permissions.includes("audit.view") && <Link className="ml-auto text-xs font-semibold underline" href="/admin/audit?entity=enquiry">Change history in the audit log</Link>}
        </div>
      )}
      {row && assignees && (
        <ApiForm path={`/admin/resources/${key}/${row.id}/assign`} success="Assignment saved." className="panel mb-4 flex w-full flex-wrap items-end gap-3 p-4">
          <label><span className="label">Assigned to</span><select className="input w-64" name="userId" defaultValue={String(row.assignedToId ?? "")}><option value="">Nobody</option>{assignees.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
          <Submit>Assign</Submit>
        </ApiForm>
      )}
      <ApiForm path={row ? `/admin/resources/${key}/${row.id}` : `/admin/resources/${key}`} method={row ? "PUT" : "POST"} redirectTo={list} className="panel grid w-full gap-4 p-5 sm:grid-cols-2">
        <p className="col-span-full text-sm text-muted">{locked ? "You can read this, but not change it." : "Boxes marked * must be filled. Press Save when you are done."}</p>
        {meta.fields.map((f) => picture(f) && !locked && !f.readOnly ? (
          <PhotoField key={f.name} name={f.name} label={f.label} required={f.required} help={f.help} photos={photos} defaultValue={inputValue(f, row?.[f.name])} />
        ) : (
          <label key={f.name} className={f.type === "textarea" ? "col-span-full" : ""}>
            <span className="label">{f.label}{f.required && f.type !== "checkbox" && " *"}</span>
            <fieldset disabled={locked || f.readOnly} className="min-w-0"><Control f={f} value={day && f.name === "startsAt" ? `${day}T09:00+05:30` : row?.[f.name]} options={options} /></fieldset>
            {f.help && <span className="mt-1 block text-xs text-muted">{f.help}</span>}
          </label>
        ))}
        {!locked && <div className="col-span-full"><Submit>Save</Submit></div>}
      </ApiForm>
      {row && meta.canRemove && (
        <div className="mt-4">
          <ApiButton method="DELETE" path={`/admin/resources/${key}/${row.id}`} redirectTo={list} label={`Delete ${meta.singular}`} confirm={`Delete this ${meta.singular}?`} className="btn-danger" />
        </div>
      )}
    </>
  );
}

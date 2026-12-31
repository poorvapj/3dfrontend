import { Breadcrumbs } from "@/lib/breadcrumbs";
import { ApiForm, Submit } from "@nws/shared/components/form";
import { Consent, Honeypot } from "@nws/shared/components/public-form";
import { getLayout, publicApi } from "@nws/shared/lib/server-api";

export const metadata = { description: "Apply online for admission to Neoteric World School, Gwalior.", title: "Online Admission Application", alternates: { canonical: "/apply" } };

export default async function Apply({ searchParams }: { searchParams: Promise<{ received?: string }> }) {
  const { received } = await searchParams;
  const [{ classes, session }, { settings: s }] = await Promise.all([
    publicApi<{ classes: { id: string; name: string }[]; session: string | null }>("/public/apply-options"),
    getLayout(),
  ]);
  const input = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label><span className="label">{label}{props.required && " *"}</span><input className="input" name={name} {...props} /></label>
  );
  return (
    <div className="mx-auto max-w-3xl px-5 py-16">
      <Breadcrumbs title="Online Admission Application" path="/apply" />
      <p className="eyebrow">Admissions {session}</p>
      <h1 className="display mt-2 text-4xl sm:text-5xl">Online application</h1>
      {received ? (
        <div role="status" className="panel mt-8 p-6">
          <p className="display text-2xl">Application received</p>
          <p className="mt-2">Your application number is <strong>{received.slice(0, 30)}</strong>. Keep it for reference. The admissions office will contact you.</p>
        </div>
      ) : !s.admissionsOpen || !session ? (
        <p className="mt-6">Online applications are currently closed. Please use the admission enquiry form.</p>
      ) : (
        <ApiForm path="/public/applications" redirectTo="/apply?received=:applicationNo" className="mt-8 grid gap-4 sm:grid-cols-2">
          <Honeypot />
          {input("firstName", "Child's first name", { required: true, maxLength: 60 })}
          {input("lastName", "Child's last name", { required: true, maxLength: 60 })}
          {input("dob", "Date of birth", { type: "date", required: true })}
          <label><span className="label">Gender *</span><select className="input" name="gender" required><option value="">Select</option><option>Female</option><option>Male</option><option>Other</option></select></label>
          <label><span className="label">Class applying for *</span><select className="input" name="classId" required><option value="">Select</option>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          {input("previousSchool", "Previous school", { maxLength: 150 })}
          {input("guardianName", "Parent / guardian name", { required: true, maxLength: 100 })}
          {input("guardianPhone", "Mobile number", { type: "tel", required: true })}
          {input("guardianEmail", "Email", { type: "email" })}
          <label className="col-span-full"><span className="label">Address</span><textarea className="input" name="address" rows={3} maxLength={300} /></label>
          <Consent text="I am the parent or lawful guardian of this child and consent to the school processing these details for admission." />
          <div className="col-span-full"><Submit>Submit application</Submit></div>
        </ApiForm>
      )}
    </div>
  );
}

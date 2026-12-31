import Link from "./site-link";
import { ApiForm, Submit } from "./form";

export const Honeypot = () => <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />;
export const Consent = ({ text }: { text: string }) => (
  <label className="col-span-full flex gap-2 text-sm text-ink-soft">
    <input type="checkbox" name="consent" required className="mt-1" />
    <span>{text} See the <Link href="/privacy-policy" className="underline">Privacy Policy</Link>.</span>
  </label>
);

export function PublicForm({ kind }: { kind: "admission" | "contact" | "career" }) {
  return (
    <ApiForm path="/public/enquiries" success="Thank you. The school office will contact you." resetOnOk className="grid gap-4 rounded-md border border-line bg-white p-6 text-ink sm:grid-cols-2">
      <input type="hidden" name="type" value={kind.toUpperCase()} />
      <Honeypot />
      <label><span className="label">{kind === "admission" ? "Parent / guardian name" : "Your name"} *</span><input className="input" name="name" required maxLength={100} autoComplete="name" /></label>
      <label><span className="label">Mobile number *</span><input className="input" name="phone" type="tel" required autoComplete="tel" /></label>
      <label><span className="label">Email</span><input className="input" name="email" type="email" autoComplete="email" /></label>
      <label><span className="label">{kind === "admission" ? "Class sought" : kind === "career" ? "Position of interest" : "Subject"}</span><input className="input" name="grade" maxLength={40} /></label>
      <label className="col-span-full"><span className="label">Message</span><textarea className="input" name="message" rows={4} maxLength={2000} /></label>
      <Consent text="I agree that the school may use these details to respond to me." />
      <div className="col-span-full"><Submit>Send {kind === "admission" ? "enquiry" : kind === "career" ? "interest" : "message"}</Submit></div>
    </ApiForm>
  );
}

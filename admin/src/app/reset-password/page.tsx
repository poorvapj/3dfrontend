import { AuthCard } from "@/components/app/auth-card";
import { ApiForm, Submit } from "@nws/shared/components/form";

export const metadata = { title: "Set a new password", referrer: "no-referrer" };

export default async function Reset({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  return (
    <AuthCard title="Set a new password">
      <ApiForm path="/auth/reset" auth="signedOut" className="space-y-3">
        <input type="hidden" name="token" value={(await searchParams).token ?? ""} />
        <label className="block"><span className="label">New password</span><input className="input" name="password" type="password" required autoComplete="new-password" /></label>
        <label className="block"><span className="label">Repeat password</span><input className="input" name="confirm" type="password" required autoComplete="new-password" /></label>
        <Submit className="btn-primary w-full">Save password</Submit>
      </ApiForm>
    </AuthCard>
  );
}

import { redirect } from "next/navigation";
import { AuthCard } from "@/components/app/auth-card";
import { ApiForm, Submit } from "@nws/shared/components/form";
import { getMe } from "@nws/shared/lib/server-api";

export const metadata = { title: "Change password" };

export default async function ChangePassword() {
  if (!(await getMe()).user) redirect("/login");
  return (
    <AuthCard title="Change password">
      <ApiForm path="/auth/password" auth="signedOut" className="space-y-3">
        {[["current", "Current password", "current-password"], ["password", "New password", "new-password"], ["confirm", "Repeat new password", "new-password"]].map(([n, l, a]) => (
          <label key={n} className="block"><span className="label">{l}</span><input className="input" name={n} type="password" required autoComplete={a} /></label>
        ))}
        <Submit className="btn-primary w-full">Update password</Submit>
      </ApiForm>
    </AuthCard>
  );
}

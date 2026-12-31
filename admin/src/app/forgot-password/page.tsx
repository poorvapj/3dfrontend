import { AuthCard } from "@/components/app/auth-card";
import { ApiForm, Submit } from "@nws/shared/components/form";

export const metadata = { title: "Reset password" };

export default function Forgot() {
  return (
    <AuthCard title="Reset password">
      <ApiForm path="/auth/forgot" className="space-y-3">
        <label className="block"><span className="label">Email</span><input className="input" name="email" type="email" required /></label>
        <Submit className="btn-primary w-full">Send reset link</Submit>
      </ApiForm>
    </AuthCard>
  );
}

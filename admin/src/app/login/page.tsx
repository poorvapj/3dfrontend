import Link from "next/link";
import { AuthCard } from "@/components/app/auth-card";
import { DemoSwitcher } from "@/components/app/demo-switcher";
import { ApiForm, Submit } from "@nws/shared/components/form";
import { getMe } from "@nws/shared/lib/server-api";

export const metadata = { title: "Sign in" };

export default async function Login({ searchParams }: { searchParams: Promise<{ changed?: string; expired?: string }> }) {
  const [{ changed, expired }, { demo }] = await Promise.all([searchParams, getMe()]);
  return (
    <AuthCard title="Sign in">
      {changed && <p role="status" className="mb-3 text-sm text-emerald-800">Password updated. Sign in with your new password.</p>}
      {expired && <p role="status" className="mb-3 text-sm text-amber-800">Your session has expired. Please sign in again.</p>}
      <ApiForm path="/auth/login" auth="signIn" className="space-y-3">
        <label className="block"><span className="label">Email</span><input className="input" name="email" type="email" required autoComplete="username" /></label>
        <label className="block"><span className="label">Password</span><input className="input" name="password" type="password" required autoComplete="current-password" /></label>
        <Submit className="btn-primary w-full">Sign in</Submit>
      </ApiForm>
      <p className="mt-4 text-sm"><Link href="/forgot-password" className="underline">Forgot your password?</Link></p>
      <DemoSwitcher accounts={demo} />
    </AuthCard>
  );
}

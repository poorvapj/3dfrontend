import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/app/auth-card";
import { MyActivity, type MyEvent, type MySession } from "@/components/app/my-activity";
import { TwoStep, type TwoStepStatus } from "@/components/app/two-step";
import { api, getMe } from "@nws/shared/lib/server-api";

export const metadata = { title: "Security & devices" };

export default async function Security() {
  const { user } = await getMe();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/account/password");
  const [status, sessions, events] = await Promise.all([api<TwoStepStatus>("/auth/mfa"), api<MySession[]>("/auth/sessions"), api<MyEvent[]>("/auth/history")]);
  return (
    <AuthCard title="Security & devices">
      <TwoStep status={status} />
      <MyActivity sessions={sessions} events={events} />
      {!user.mustEnrolMfa && <p className="mt-4 text-sm"><Link href="/admin" className="underline">Back to the admin panel</Link></p>}
    </AuthCard>
  );
}

import { ApiButton } from "@nws/shared/components/form";
import { fmtDateTime } from "@nws/shared/lib/format";

export type MySession = { id: string; ip: string | null; device: string; since: string; lastSeenAt: string | null; current: boolean };
export type MyEvent = { id: string; action: string; at: string; ip: string | null; device: string | null };

const LABELS: Record<string, string> = {
  LOGIN: "Signed in", LOGIN_FAILED: "Wrong password or code", LOCKED: "Account locked", LOGOUT: "Signed out", LOGOUT_ALL: "Signed out everywhere",
  PASSWORD_CHANGE: "Password changed", PASSWORD_RESET_REQUEST: "Password reset asked for", PASSWORD_RESET: "Password reset",
  MFA_ENABLE: "Two-step sign-in turned on", MFA_DISABLE: "Two-step sign-in turned off", MFA_RECOVERY_CODES: "New recovery codes",
};

/** One column, so it reads well on a phone. */
export function MyActivity({ sessions, events }: { sessions: MySession[]; events: MyEvent[] }) {
  return (
    <>
      <section className="mt-6 border-t border-line pt-4">
        <h2 className="font-semibold">Your devices</h2>
        <ul className="mt-2 divide-y divide-line text-sm">
          {sessions.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 py-2">
              <span className="min-w-0"><span className="block font-medium">{s.device}{s.current && " (this one)"}</span><span className="block text-xs text-muted">{s.ip ?? "Address unknown"} · {fmtDateTime(s.lastSeenAt ?? s.since)}</span></span>
              {!s.current && <ApiButton method="DELETE" path={`/auth/sessions/${s.id}`} label="Sign out" ariaLabel={`Sign out ${s.device}`} />}
            </li>
          ))}
        </ul>
        <ApiButton path="/auth/logout-all" reload="login" confirm="Sign out on every device, including this one?" label="Sign out of all devices" className="btn-outline mt-3 w-full justify-center" />
      </section>
      <section className="mt-6 border-t border-line pt-4">
        <h2 className="font-semibold">Recent activity</h2>
        <ul className="mt-2 divide-y divide-line text-sm">
          {events.map((e) => (
            <li key={e.id} className="py-2"><span className="block font-medium">{LABELS[e.action] ?? e.action}</span><span className="block text-xs text-muted">{[fmtDateTime(e.at), e.device, e.ip].filter(Boolean).join(" · ")}</span></li>
          ))}
        </ul>
      </section>
    </>
  );
}

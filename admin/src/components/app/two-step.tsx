"use client";
import { useState } from "react";
import { send } from "@nws/shared/lib/client-api";

export type TwoStepStatus = { enabled: boolean; since: string | null; recoveryLeft: number; required: boolean };

const Field = ({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) => (
  <label className="block"><span className="label">{label}</span><input className="input" required {...props} /></label>
);
const CodeField = () => <Field label="6-digit code from the app" name="code" autoComplete="one-time-code" inputMode="numeric" />;

export function TwoStep({ status }: { status: TwoStepStatus }) {
  const [setup, setSetup] = useState<{ secret: string; uri: string }>();
  const [codes, setCodes] = useState<string[]>();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function run(path: string, body: Record<string, unknown> = {}) {
    setPending(true);
    setError("");
    try {
      return await send<Record<string, unknown>>("POST", `/auth/mfa/${path}`, body);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPending(false);
    }
  }
  const fields = (form: HTMLFormElement) => Object.fromEntries(new FormData(form)) as Record<string, string>;

  if (codes)
    return (
      <div className="space-y-3">
        <p className="text-sm font-semibold">Save these recovery codes now. They are shown only once.</p>
        <p className="text-sm text-muted">Each one works once, if you do not have your phone. Keep them somewhere safe, not only on that phone.</p>
        <ul className="grid grid-cols-2 gap-1 rounded-sm border border-line bg-paper p-3 font-mono text-sm">{codes.map((c) => <li key={c}>{c}</li>)}</ul>
        <button type="button" className="btn-primary w-full" onClick={() => window.location.assign("/admin")}>I have saved them</button>
      </div>
    );

  return (
    <div className="space-y-3">
      {error && <p role="alert" className="rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
      {!status.enabled && !setup && (
        <>
          <p className="text-sm">{status.required ? "Your account can change who has access, so it needs a second step: " : "Add a second step to protect your account: "}a code from an authenticator app on your phone, asked for after your password.</p>
          <button type="button" className="btn-primary w-full" disabled={pending} onClick={async () => { const data = await run("setup"); if (data) setSetup(data as { secret: string; uri: string }); }}>Set it up</button>
        </>
      )}
      {!status.enabled && setup && (
        <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); const data = await run("enable", fields(e.currentTarget)); if (data) setCodes(data.recoveryCodes as string[]); }}>
          <ol className="list-decimal space-y-2 pl-5 text-sm">
            <li>Open Google Authenticator, Microsoft Authenticator or a similar app.</li>
            <li>Choose <b>Enter a setup key</b> and type this key (time based):
              <span className="mt-1 block break-all rounded-sm border border-line bg-paper p-2 font-mono">{setup.secret.replace(/(.{4})/g, "$1 ").trim()}</span>
              <a href={setup.uri} className="underline">On the phone itself? Open the app directly</a>
            </li>
            <li>Type the code the app now shows.</li>
          </ol>
          <CodeField />
          <button type="submit" className="btn-primary w-full" disabled={pending}>Turn on two-step sign-in</button>
        </form>
      )}
      {status.enabled && (
        <form className="space-y-3" onSubmit={async (e) => {
          e.preventDefault();
          const action = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") ?? "recovery";
          const data = await run(action, fields(e.currentTarget));
          if (!data) return;
          if (action === "disable") window.location.reload();
          else setCodes(data.recoveryCodes as string[]);
        }}>
          <p className="text-sm">Two-step sign-in is <b>on</b>. Recovery codes left: <b>{status.recoveryLeft}</b>.</p>
          <Field label="Your password" name="password" type="password" autoComplete="current-password" />
          <CodeField />
          <button type="submit" value="recovery" className="btn-primary w-full" disabled={pending}>Make new recovery codes</button>
          {!status.required && <button type="submit" value="disable" className="btn-outline w-full" disabled={pending}>Turn off two-step sign-in</button>}
        </form>
      )}
    </div>
  );
}

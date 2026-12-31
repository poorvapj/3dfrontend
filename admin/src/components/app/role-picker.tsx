"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { send } from "@nws/shared/lib/client-api";

/** Which roles one person has, each optionally only until a date. */
export function RolePicker({ userId, roles, held, readOnly }: { userId: string; roles: { key: string; name: string }[]; held: Record<string, string>; readOnly?: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState(held);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(value) !== JSON.stringify(held);

  async function save() {
    setBusy(true);
    setError("");
    try {
      await send("POST", `/admin/users/${userId}/roles`, { roles: Object.entries(value).map(([key, expiresAt]) => ({ key, expiresAt })) });
      window.dispatchEvent(new CustomEvent("nws:toast", { detail: "Roles saved." }));
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {roles.map((r) => (
          <li key={r.key} className="flex flex-wrap items-center gap-2 text-sm">
            <label className="flex min-w-48 gap-2">
              <input type="checkbox" disabled={readOnly} checked={r.key in value} onChange={(e) => {
                const next = { ...value };
                if (e.target.checked) next[r.key] = "";
                else delete next[r.key];
                setValue(next);
              }} />{r.name}
            </label>
            {r.key in value && r.key !== "SUPER_ADMIN" && (
              <label className="flex items-center gap-1 text-xs text-muted">until<input type="date" aria-label={`${r.name} until`} className="rounded-sm border border-line px-1" disabled={readOnly} value={value[r.key]} onChange={(e) => setValue({ ...value, [r.key]: e.target.value })} /></label>
            )}
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="mt-2 text-sm text-red-800">{error}</p>}
      {!readOnly && dirty && (
        <div className="mt-3 flex items-center gap-2">
          <button type="button" className="btn-primary" disabled={busy} onClick={save}>{busy ? "Please wait…" : "Save roles"}</button>
          <button type="button" className="btn-outline" onClick={() => setValue(held)}>Cancel</button>
          <span className="text-xs font-semibold text-amber-800">Unsaved changes</span>
        </div>
      )}
    </div>
  );
}

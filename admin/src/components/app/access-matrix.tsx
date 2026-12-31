"use client";

// One access level for each module, for a role or for one person. Single actions, record scope and
// fields are behind "Detailed options". It only edits; the server checks every change again.
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { send } from "@nws/shared/lib/client-api";
import { day, permissionLabel, type Catalogue, type Grant, type Role, type Rule } from "@/lib/access";

const NONE = "No access", VIEW = "View only", EDIT = "Edit, no publishing", FULL = "Full access";
const LEVELS = [NONE, VIEW, EDIT, FULL];
/** Everyday work: everything short of publishing, approving, exporting and managing accounts. */
const EDITING = ["view", "create", "edit", "delete", "upload", "submit", "restore", "assign"];
/** The choices offered for one module. Levels that would give the same thing appear once, under the truest name. */
function levelsOf(actions: string[]): [string, string[]][] {
  const view = actions.filter((a) => a === "view");
  const edit = actions.filter((a) => EDITING.includes(a));
  const levels: [string, string[]][] = [[NONE, []]];
  if (view.length) levels.push([VIEW, view]);
  if (edit.length > view.length && edit.length < actions.length) levels.push([EDIT, edit]);
  if (actions.length > view.length) levels.push([FULL, actions]);
  return levels;
}
const levelName = (module: string, actions: string[], has: string[]) => {
  const held = actions.filter((a) => has.includes(`${module}.${a}`)).join();
  return levelsOf(actions).find(([, list]) => list.join() === held)?.[0] ?? "Custom";
};

type Effect = { effect: "ALLOW" | "DENY"; expiresAt: string; reason: string };
type Value = { allowed: string[]; grants: Record<string, Effect>; rules: Record<string, { scope: string; fields: Record<string, string> }> };

const toRules = (rules: Rule[]) => Object.fromEntries(rules.map((r) => [r.module, { scope: r.scope ?? "", fields: r.fields ?? {} }]));
const fromRules = (rules: Value["rules"]) => Object.entries(rules)
  .map(([module, r]) => ({ module, scope: r.scope || null, fields: Object.keys(r.fields).length ? r.fields : null }))
  .filter((r) => r.scope || r.fields);

type Props = {
  catalogue: Catalogue;
  readOnly?: boolean;
} & (
  | { mode: "role"; role: Role; roles: Role[]; groups: { id: string; name: string }[] }
  | { mode: "user"; userId: string; grants: Grant[]; rules: Rule[]; effective: string[] }
);

export function AccessMatrix(props: Props) {
  const { catalogue, readOnly, mode } = props;
  const router = useRouter();
  const initial = (): Value => mode === "role"
    ? { allowed: props.role.permissions, grants: {}, rules: toRules(props.role.rules) }
    : { allowed: [], grants: Object.fromEntries(props.grants.map((g) => [g.key, { effect: g.effect, expiresAt: day(g.expiresAt), reason: g.reason }])), rules: toRules(props.rules) };
  const [saved, setSaved] = useState<Value>(initial);
  const [value, setValue] = useState<Value>(saved);
  const [meta, setMeta] = useState(() => (mode === "role" ? { name: props.role.name, description: props.role.description, parentId: props.role.parentId ?? "", groupIds: props.role.groupIds } : null));
  const [savedMeta, setSavedMeta] = useState(meta);
  const [search, setSearch] = useState("");
  const [until, setUntil] = useState("");
  const [detailed, setDetailed] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const dirty = JSON.stringify([value, meta]) !== JSON.stringify([saved, savedMeta]);
  const modules = catalogue.modules.filter((m) => `${m.label} ${m.category}`.toLowerCase().includes(search.trim().toLowerCase()));
  const categories = [...new Set(modules.map((m) => m.category))];

  const changes = useMemo(() => {
    const label = (k: string) => permissionLabel(catalogue, k);
    const out: string[] = [];
    if (mode === "role") {
      for (const k of value.allowed) if (!saved.allowed.includes(k)) out.push(`Add ${label(k)}`);
      for (const k of saved.allowed) if (!value.allowed.includes(k)) out.push(`Remove ${label(k)}`);
    } else {
      for (const k of new Set([...Object.keys(value.grants), ...Object.keys(saved.grants)])) {
        const now = value.grants[k], was = saved.grants[k];
        if (JSON.stringify(now) !== JSON.stringify(was)) out.push(now ? `${now.effect === "ALLOW" ? "Allow" : "Deny"} ${label(k)}${now.expiresAt ? ` until ${now.expiresAt}` : ""}` : `Back to role: ${label(k)}`);
      }
    }
    for (const m of catalogue.modules) if (JSON.stringify(value.rules[m.key]) !== JSON.stringify(saved.rules[m.key])) out.push(`Change records or fields: ${m.label}`);
    if (JSON.stringify(meta) !== JSON.stringify(savedMeta)) out.push("Change role details, inheritance or groups");
    return out;
  }, [value, saved, meta, savedMeta, catalogue, mode]);

  const change = (next: Partial<Value>) => { setValue((v) => ({ ...v, ...next })); setReviewing(false); };
  const setAllowed = (keys: string[], on: boolean) => change({ allowed: on ? [...new Set([...value.allowed, ...keys])] : value.allowed.filter((k) => !keys.includes(k)) });
  const setEffect = (keys: string[], effect: string) => {
    const grants = { ...value.grants };
    for (const k of keys) {
      if (!effect) delete grants[k];
      else grants[k] = { effect: effect as Effect["effect"], expiresAt: until, reason: grants[k]?.reason ?? "" };
    }
    change({ grants });
  };
  const rule = (module: string) => value.rules[module] ?? { scope: "", fields: {} };
  const setRule = (module: string, next: { scope: string; fields: Record<string, string> }) => {
    const rules = { ...value.rules };
    if (!next.scope && !Object.keys(next.fields).length) delete rules[module];
    else rules[module] = next;
    change({ rules });
  };
  /** Sets whole modules to one level. For a person, "" means: whatever their roles give. */
  const setLevel = (list: Catalogue["modules"], level: string) => {
    const wanted = (m: Catalogue["modules"][number]) => {
      const levels = levelsOf(m.actions);
      // A module without the chosen level gets the nearest one below it.
      return [...levels].reverse().find(([name]) => LEVELS.indexOf(name) <= LEVELS.indexOf(level))?.[1] ?? [];
    };
    if (mode === "role") {
      const keys = list.flatMap((m) => m.actions.map((a) => `${m.key}.${a}`));
      change({ allowed: [...value.allowed.filter((k) => !keys.includes(k)), ...list.flatMap((m) => wanted(m).map((a) => `${m.key}.${a}`))] });
      return;
    }
    const grants = { ...value.grants };
    for (const m of list) for (const a of m.actions) {
      const key = `${m.key}.${a}`;
      if (!level) delete grants[key];
      else grants[key] = { effect: wanted(m).includes(a) ? "ALLOW" : "DENY", expiresAt: until, reason: grants[key]?.reason ?? "" };
    }
    change({ grants });
  };
  /** What the level box shows for a module. */
  const chosen = (m: Catalogue["modules"][number]) => {
    if (mode === "role") return levelName(m.key, m.actions, value.allowed);
    const set = m.actions.map((a) => value.grants[`${m.key}.${a}`]);
    if (set.every((g) => !g)) return "";
    if (set.some((g) => !g)) return "Custom";
    return levelName(m.key, m.actions, m.actions.filter((a) => value.grants[`${m.key}.${a}`].effect === "ALLOW").map((a) => `${m.key}.${a}`));
  };
  const inherit = mode === "user" ? "Same as role" : null;

  async function save() {
    setBusy(true);
    setError("");
    try {
      if (props.mode === "role") {
        await send("POST", `/admin/roles/${props.role.id}`, {
          ...(props.role.custom ? { name: meta!.name } : {}), description: meta!.description, parentId: meta!.parentId || null, groupIds: meta!.groupIds,
          permissions: value.allowed, rules: fromRules(value.rules),
        });
      } else {
        await send("POST", `/admin/users/${props.userId}/access`, {
          grants: Object.entries(value.grants).map(([key, g]) => ({ key, ...g })), rules: fromRules(value.rules),
        });
      }
      setSaved(value);
      setSavedMeta(meta);
      setReviewing(false);
      window.dispatchEvent(new CustomEvent("nws:toast", { detail: "Permissions saved." }));
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  const setAll = (list: Catalogue["modules"], what: string) => !readOnly && (
    <select aria-label={`Set all: ${what}`} className="rounded-md border border-line bg-white px-2 py-1 text-xs" value="-" onChange={(e) => setLevel(list, e.target.value === "same" ? "" : e.target.value)}>
      <option value="-" disabled>Set all…</option>
      {inherit && <option value="same">{inherit}</option>}
      {LEVELS.map((n) => <option key={n} value={n}>{n}</option>)}
    </select>
  );

  return (
    <div>
      {props.mode === "role" && meta && (
        <fieldset disabled={readOnly} className="panel mb-4 grid gap-3 p-4 sm:grid-cols-3">
          <label><span className="label">Role name</span><input className="input" value={meta.name} disabled={!props.role.custom} onChange={(e) => setMeta({ ...meta, name: e.target.value })} /></label>
          <label><span className="label">Description</span><input className="input" value={meta.description} maxLength={200} onChange={(e) => setMeta({ ...meta, description: e.target.value })} /></label>
          <label><span className="label">Also has everything of</span>
            <select className="input" value={meta.parentId} onChange={(e) => setMeta({ ...meta, parentId: e.target.value })}>
              <option value="">No other role</option>
              {props.roles.filter((r) => r.id !== props.role.id && r.key !== "SUPER_ADMIN").map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </label>
          {props.groups.length > 0 && (
            <div className="col-span-full flex flex-wrap gap-4 text-sm"><span className="label mb-0">Permission groups</span>
              {props.groups.map((g) => <label key={g.id} className="flex gap-2"><input type="checkbox" checked={meta.groupIds.includes(g.id)} onChange={(e) => setMeta({ ...meta, groupIds: e.target.checked ? [...meta.groupIds, g.id] : meta.groupIds.filter((x) => x !== g.id) })} />{g.name}</label>)}
            </div>
          )}
        </fieldset>
      )}

      <div className="mb-3 flex flex-wrap items-end gap-3">
        <label><span className="label">Find</span><input className="input w-56" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="News, enquiries…" /></label>
        {props.mode === "role" && !readOnly && (
          <label><span className="label">Copy permissions from</span>
            <select className="input w-56" value="" onChange={(e) => {
              const from = props.roles.find((r) => r.id === e.target.value);
              if (from) change({ allowed: from.permissions, rules: toRules(from.rules) });
            }}>
              <option value="">Choose a role…</option>
              {props.roles.filter((r) => r.id !== props.role.id && r.key !== "SUPER_ADMIN").map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </label>
        )}
        <label className="mb-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={detailed} onChange={(e) => setDetailed(e.target.checked)} />Detailed options</label>
        {detailed && mode === "user" && !readOnly && <label><span className="label">New changes end on (optional)</span><input className="input w-48" type="date" value={until} onChange={(e) => setUntil(e.target.value)} /></label>}
      </div>

      {categories.map((category) => {
        const list = modules.filter((m) => m.category === category);
        return (
          <section key={category} className="panel mb-4 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-paper px-4 py-2"><h2 className="text-sm font-semibold">{category}</h2>{setAll(list, category)}</div>
            <ul className="divide-y divide-line">
              {list.map((m) => (
                <li key={m.key} className="px-4 py-2.5" data-module={m.key}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium">{m.label}{value.rules[m.key] && <span className="ml-2 text-xs text-amber-800">limited records or fields</span>}</p>
                    <span className="flex items-center gap-2">
                      {mode === "user" && chosen(m) === "" && <span className="text-xs text-muted">now: {levelName(m.key, m.actions, props.mode === "user" ? props.effective : [])}</span>}
                      <select aria-label={`${m.label}: access`} disabled={readOnly} className="w-44 rounded-md border border-line bg-white px-2 py-1.5 text-sm" value={chosen(m)} onChange={(e) => setLevel([m], e.target.value)}>
                        {inherit && <option value="">{inherit}</option>}
                        {levelsOf(m.actions).map(([name]) => <option key={name}>{name}</option>)}
                        {chosen(m) === "Custom" && <option disabled>Custom</option>}
                      </select>
                    </span>
                  </div>
                  {detailed && <div className="mt-2 space-y-2 rounded-lg bg-paper p-3">
                    <div className="flex flex-wrap gap-2">
                      {m.actions.map((a) => {
                        const key = `${m.key}.${a}`, name = catalogue.actions[a] ?? a;
                        if (props.mode === "role") {
                          const on = value.allowed.includes(key);
                          return (
                            <label key={a} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${on ? "border-brand bg-brand-soft" : "border-line"}`}>
                              <input type="checkbox" disabled={readOnly} checked={on} onChange={(e) => setAllowed([key], e.target.checked)} />{name}
                            </label>
                          );
                        }
                        const effect = value.grants[key]?.effect ?? "";
                        const has = props.effective.includes(key);
                        return (
                          <label key={a} className={`flex items-center gap-2 rounded-lg border px-2.5 py-1 text-xs font-medium ${effect === "DENY" ? "border-red-300 bg-red-50" : effect ? "border-emerald-300 bg-emerald-50" : "border-line"}`}>
                            <span title={has ? "Has this now" : "Does not have this now"}>{has ? "✓" : "–"} {name}</span>
                            <select aria-label={`${m.label}: ${name}`} disabled={readOnly} className="rounded-sm border border-line bg-white py-0.5 text-xs" value={effect} onChange={(e) => setEffect([key], e.target.value)}>
                              <option value="">By role</option><option value="ALLOW">Allow</option><option value="DENY">Deny</option>
                            </select>
                          </label>
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {m.scopes && <label className="flex items-center gap-1.5">Records
                        <select className="rounded-sm border border-line bg-white py-0.5" disabled={readOnly} value={rule(m.key).scope} onChange={(e) => setRule(m.key, { ...rule(m.key), scope: e.target.value })}>
                          <option value="">{mode === "role" ? "All records" : "By role"}</option>
                          {[...m.scopes.filter((s) => mode === "user" || s !== "ALL"), "READ_ONLY", "RESTRICTED"].map((s) => <option key={s} value={s}>{catalogue.scopes[s]}</option>)}
                        </select>
                      </label>}
                      {m.fields?.map((f) => (
                        <label key={f.name} className="flex items-center gap-1.5">{f.label}
                          <select className="rounded-sm border border-line bg-white py-0.5" disabled={readOnly} value={rule(m.key).fields[f.name] ?? ""}
                            onChange={(e) => {
                              const fields = { ...rule(m.key).fields };
                              if (e.target.value) fields[f.name] = e.target.value;
                              else delete fields[f.name];
                              setRule(m.key, { ...rule(m.key), fields });
                            }}>
                            <option value="">{mode === "role" ? "Editable" : "By role"}</option>
                            {Object.entries(catalogue.fieldLevels).filter(([k]) => mode === "user" || k !== "EDIT").map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                          </select>
                        </label>
                      ))}
                    </div>
                  </div>}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {!modules.length && <p className="p-6 text-center text-sm text-muted">No module matches “{search}”.</p>}

      {!readOnly && dirty && (
        <div className="sticky bottom-3 z-20 rounded-xl border border-amber-300 bg-amber-50 p-3 shadow-lg" role="region" aria-label="Unsaved changes">
          {reviewing && <ul className="mb-3 max-h-48 list-disc overflow-y-auto pl-5 text-sm">{changes.map((c) => <li key={c}>{c}</li>)}</ul>}
          {error && <p role="alert" className="mb-2 text-sm text-red-800">{error}</p>}
          <div className="flex flex-wrap items-center gap-2">
            <p className="mr-auto text-sm font-semibold">You have unsaved changes ({changes.length})</p>
            <button type="button" className="btn-outline" onClick={() => { setValue(saved); setMeta(savedMeta); setReviewing(false); setError(""); }}>Cancel</button>
            {reviewing
              ? <button type="button" className="btn-primary" disabled={busy} onClick={save}>{busy ? "Please wait…" : "Confirm and save"}</button>
              : <button type="button" className="btn-primary" onClick={() => setReviewing(true)}>Review changes</button>}
          </div>
        </div>
      )}
    </div>
  );
}

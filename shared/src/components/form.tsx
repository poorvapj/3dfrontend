"use client";
import { createContext, useContext, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { send } from "../lib/client-api";
import { homeFor } from "../lib/home";

const Pending = createContext(false);
const never = () => () => {};
/** False on the server and until the page is interactive, so nothing can be submitted half-loaded. */
const useReady = () => useSyncExternalStore(never, () => true, () => false);

// An app may show its own boxes: the admin panel listens for these events. Without it, the browser's are used.
export function confirmed(message: string) {
  return new Promise<boolean>((answer) => {
    const event = new CustomEvent("nws:confirm", { cancelable: true, detail: { message, answer } });
    if (window.dispatchEvent(event)) answer(window.confirm(message));
  });
}
const toast = (text: string) => window.dispatchEvent(new CustomEvent("nws:toast", { detail: text }));

type Buttonish = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "type"> & { confirm?: string };

export function Submit({ children, className = "btn-primary", confirm, ...props }: Buttonish) {
  const pending = useContext(Pending);
  const ready = useReady();
  return (
    <button {...props} type="submit" className={className} disabled={!ready || pending || props.disabled}
      onClick={(e) => {
        props.onClick?.(e);
        const button = e.currentTarget;
        // Stop this click, ask, and send the form again if the answer is yes.
        if (!confirm || button.dataset.confirmed) return;
        e.preventDefault();
        void confirmed(confirm).then((yes) => {
          if (!yes || !button.form) return;
          button.dataset.confirmed = "1";
          button.form.requestSubmit(button);
          delete button.dataset.confirmed;
        });
      }}>
      {pending ? "Please wait…" : children}
    </button>
  );
}

/** Unticked boxes are sent as false, so clearing a setting works. */
function values(form: HTMLFormElement, lists: string[]) {
  const out: Record<string, unknown> = Object.fromEntries(lists.map((name) => [name, [] as string[]]));
  for (const el of Array.from(form.elements) as HTMLInputElement[]) {
    if (!el.name || el.type === "submit" || el.type === "button" || el.tagName === "FIELDSET") continue;
    if (lists.includes(el.name)) {
      if (el.checked) (out[el.name] as string[]).push(el.value);
    } else if (el.type === "checkbox") out[el.name] = el.checked ? el.value : false;
    else out[el.name] = el.value;
  }
  // Structured fields (the page builder) travel as JSON text in a hidden input.
  if (typeof out.content === "string") out.content = JSON.parse(out.content);
  return out;
}

type Props = {
  path: string;
  method?: "POST" | "PUT";
  children: React.ReactNode;
  className?: string;
  /** Shown after success; the API's own message wins. */
  success?: string;
  /** Where to go afterwards. `:name` is filled from the response. */
  redirectTo?: string;
  /** After signing in or changing a password: reload from a clean state. */
  auth?: "signIn" | "signedOut";
  resetOnOk?: boolean;
  /** Names of checkbox groups to send as arrays. */
  lists?: string[];
};

/** A form that sends itself to the API, with inline success and error messages. */
export function ApiForm({ path, method = "POST", children, className, success, redirectTo, auth, resetOnOk, lists = [] }: Props) {
  const router = useRouter();
  const [state, setState] = useState<{ error?: string; ok?: string }>({});
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  // Signing in to an account with two-step sign-in: the password was right and a code is now needed.
  const [needsCode, setNeedsCode] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy.current) return; // a double click must not send twice
    const form = e.currentTarget;
    const button = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    busy.current = true;
    setState({});
    try {
      let body: unknown;
      if (form.querySelector('input[type="file"]')) body = new FormData(form);
      else {
        body = { ...values(form, lists), ...(button?.name ? { [button.name]: button.value } : {}) };
      }
      setPending(true);
      const data = (await send<Record<string, unknown> | null>(method, path, body)) ?? {};
      if (auth === "signIn" && data.mfaRequired) return setNeedsCode(true);
      if (auth === "signIn") return window.location.assign(homeFor(data as Parameters<typeof homeFor>[0]));
      if (auth === "signedOut") return window.location.assign("/login?changed=1");
      if (redirectTo) {
        toast(String(data.message ?? success ?? "Saved."));
        router.push(redirectTo.replace(/:(\w+)/g, (_, k: string) => encodeURIComponent(String(data[k] ?? ""))));
      } else {
        setState({ ok: String(data.message ?? success ?? "Saved.") });
        if (resetOnOk) form.reset();
      }
      router.refresh();
    } catch (error) {
      setState({ error: (error as Error).message });
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return (
    <form method="post" onSubmit={onSubmit} className={className}>
      {state.error && <p role="alert" className="col-span-full rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{state.error}</p>}
      {state.ok && <p role="status" className="col-span-full rounded-sm border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{state.ok}</p>}
      {needsCode && (
        <label className="col-span-full block">
          <span className="label">Code from your authenticator app</span>
          <input className="input" name="code" required autoFocus autoComplete="one-time-code" />
          <span className="mt-1 block text-xs text-muted">No phone? Type one of your recovery codes instead.</span>
        </label>
      )}
      <Pending.Provider value={pending}>{children}</Pending.Provider>
    </form>
  );
}

/** A single action such as delete, disable or sign out. */
export function ApiButton({ path, method = "POST", body, label, confirm, className = "btn-outline", redirectTo, reload, ariaLabel }: {
  path: string; method?: "POST" | "DELETE"; body?: Record<string, unknown>; label: React.ReactNode; confirm?: string;
  className?: string; redirectTo?: string; reload?: "home" | "login"; ariaLabel?: string;
}) {
  const router = useRouter();
  const ready = useReady();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function run() {
    if (confirm && !(await confirmed(confirm))) return;
    setPending(true);
    setError("");
    try {
      const data = await send<{ permissions: string[] }>(method, path, body);
      if (reload === "home") return window.location.assign(homeFor(data));
      if (reload === "login") return window.location.assign("/login");
      if (redirectTo) router.push(redirectTo);
      router.refresh();
      toast((data as { message?: string } | null)?.message ?? "Done.");
    } catch (e) {
      setError((e as Error).message);
    }
    setPending(false);
  }

  return (
    <span className="inline-block">
      <button type="button" className={className} disabled={!ready || pending} onClick={run} aria-label={ariaLabel}>{pending ? "Please wait…" : label}</button>
      {error && <span role="alert" className="mt-1 block text-xs text-red-800">{error}</span>}
    </span>
  );
}

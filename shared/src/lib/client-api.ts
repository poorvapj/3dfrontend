// Browser-side writes. JSON bodies are encrypted with the server's public key before
// they are sent, and encrypted answers (deployment) are decrypted here.
import { decryptJson, newKey, PAYLOAD_HEADER, PAYLOAD_VERSION, REPLY_KEY_HEADER, seal, type PublicKeyInfo, type Reply } from "@nws/shared/envelope";

// Logging in can legitimately answer 401 (wrong password) — that must stay an inline form
// error, never a redirect. Anything else answering 401 means the session itself is gone.
const isLoginRequest = (path: string) => path === "/auth/login";
// Several writes can be in flight together (e.g. autosave + a button click); if the session
// has expired they will all see 401 around the same time, but only one redirect should fire.
let expiredSessionRedirect = false;

let key: Promise<PublicKeyInfo> | undefined;
const publicKey = () => (key ??= fetch("/api/v1/crypto/key", { cache: "no-store" })
  .then(async (r) => {
    if (!r.ok) throw new Error("The server is not reachable. Please try again.");
    return ((await r.json()) as { data: PublicKeyInfo }).data;
  })
  .catch((e) => { key = undefined; throw e; }));

export async function send<T = unknown>(method: "POST" | "PUT" | "DELETE", path: string, body?: unknown, retried = false): Promise<T> {
  const init: RequestInit = { method };
  let replyKey: CryptoKey | undefined;
  // Encrypted on the live site. While developing, payloads stay readable in the browser's network tab.
  if (process.env.NODE_ENV !== "production") {
    if (body instanceof FormData) init.body = body;
    else if (method !== "DELETE") {
      init.body = JSON.stringify(body ?? {});
      init.headers = { "Content-Type": "application/json" };
    }
  } else if (body instanceof FormData || method === "DELETE") {
    const server = await publicKey();
    const { key, wrapped } = await newKey(server);
    replyKey = key;
    init.headers = { [REPLY_KEY_HEADER]: `${server.kid}:${wrapped}` };
    if (body instanceof FormData) init.body = body;
  } else {
    const { envelope, key } = await seal(body ?? {}, await publicKey());
    replyKey = key;
    init.body = JSON.stringify(envelope);
    init.headers = { "Content-Type": "application/json", [PAYLOAD_HEADER]: PAYLOAD_VERSION };
  }
  const res = await fetch(`/api/v1${path}`, init).catch(() => null);
  if (!res) throw new Error("You appear to be offline. Please try again.");
  let json = (await res.json().catch(() => null)) as { data: T; error: string | null } | null;
  if (json && res.headers.get(PAYLOAD_HEADER) === PAYLOAD_VERSION) json = (await decryptJson(replyKey!, json as unknown as Reply)) as typeof json;
  if (res.ok && json) return json.data;
  if (res.status === 409 && !retried && json?.error?.startsWith("The security key")) {
    key = undefined;
    return send(method, path, body, true);
  }
  if (res.status === 401 && !isLoginRequest(path)) {
    if (!expiredSessionRedirect) {
      expiredSessionRedirect = true;
      window.location.assign("/login?expired=1");
    }
    throw new Error("Your session has expired. Redirecting you to sign in…");
  }
  throw new Error(json?.error ?? "Something went wrong. Please try again.");
}

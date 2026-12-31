// Hybrid payload encryption used by the browser, by tests and by the API. Web Crypto only, so one
// implementation runs everywhere: a fresh AES-256-GCM key per request, wrapped with the server's RSA key.
// In deployment the API's answer to a write is encrypted with that same AES key.
// This protects bodies beyond HTTPS (proxies, request logs). It does not replace authentication.

export const PAYLOAD_HEADER = "x-payload";
export const PAYLOAD_VERSION = "enc-v1";
/** Carries the wrapped reply key for writes that have no encrypted body (uploads, deletes). */
export const REPLY_KEY_HEADER = "x-reply-key";

export type Envelope = { kid: string; key: string; iv: string; data: string };
export type Sealed = { body: unknown; ts: number; nonce: string };
export type PublicKeyInfo = { kid: string; spki: string };
export type Reply = { iv: string; data: string };

export const toBase64 = (bytes: ArrayBuffer | Uint8Array) => {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let text = "";
  for (let i = 0; i < view.length; i += 0x8000) text += String.fromCharCode(...view.subarray(i, i + 0x8000));
  return btoa(text);
};
export const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

const RSA = { name: "RSA-OAEP", hash: "SHA-256" } as const;

/** A fresh AES key, plus that key encrypted so only the server can read it. */
export async function newKey(server: PublicKeyInfo) {
  if (!globalThis.crypto?.subtle) throw new Error("Secure connection required: open the site over HTTPS or on localhost.");
  const publicKey = await crypto.subtle.importKey("spki", fromBase64(server.spki), RSA, false, ["encrypt"]);
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
  const wrapped = toBase64(await crypto.subtle.encrypt(RSA, publicKey, await crypto.subtle.exportKey("raw", key)));
  return { key, wrapped };
}

export async function encryptJson(key: CryptoKey, value: unknown): Promise<Reply> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(value)));
  return { iv: toBase64(iv), data: toBase64(data) };
}

export async function decryptJson(key: CryptoKey, reply: Reply): Promise<unknown> {
  const data = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(reply.iv) }, key, fromBase64(reply.data));
  return JSON.parse(new TextDecoder().decode(data));
}

/** Encrypts a request body. Keep `key` to read an encrypted reply. */
export async function seal(body: unknown, server: PublicKeyInfo): Promise<{ envelope: Envelope; key: CryptoKey }> {
  const { key, wrapped } = await newKey(server);
  const sealed: Sealed = { body, ts: Date.now(), nonce: toBase64(crypto.getRandomValues(new Uint8Array(16))) };
  return { envelope: { kid: server.kid, key: wrapped, ...(await encryptJson(key, sealed)) }, key };
}

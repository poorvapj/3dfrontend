// The staging copy (APP_ENV=staging) is closed to the public: a password in front of everything, and no
// search engine indexing. Used by the website, the admin panel and the API. Server side only.
export const isStaging = () => process.env.APP_ENV === "staging";

const expected = () => `Basic ${btoa(`staging:${process.env.STAGING_PASSWORD}`)}`;

/** For server-to-server requests inside staging. Empty everywhere else. */
export const stagingHeaders = (): Record<string, string> => (isStaging() && process.env.STAGING_PASSWORD ? { authorization: expected() } : {});

/** Whether a request may pass. Staging without a password lets nobody in. */
export function stagingAllows(authorization: string | null | undefined) {
  if (!isStaging()) return true;
  if (!process.env.STAGING_PASSWORD) return false;
  const want = expected(), got = authorization ?? "";
  let different = want.length ^ got.length;
  for (let i = 0; i < want.length; i++) different |= want.charCodeAt(i) ^ got.charCodeAt(i);
  return different === 0;
}

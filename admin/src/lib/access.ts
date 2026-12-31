// Shapes of the access API. The modules and actions themselves come from the server.
export type Catalogue = {
  modules: { key: string; label: string; category: string; actions: string[]; scopes?: string[]; fields?: { name: string; label: string }[] }[];
  actions: Record<string, string>;
  scopes: Record<string, string>;
  fieldLevels: Record<string, string>;
};
export type Rule = { module: string; scope: string | null; fields: Record<string, string> | null };
export type Role = { id: string; key: string; name: string; description: string; custom: boolean; parentId: string | null; users: number; permissions: string[]; rules: Rule[]; groupIds: string[] };
export type Group = { id: string; name: string; description: string; permissions: string[]; roles: { role: { id: string; name: string } }[] };
export type Grant = { key: string; effect: "ALLOW" | "DENY"; expiresAt: string | null; reason: string; createdBy: string };
export type Person = {
  id: string; name: string; email: string; active: boolean; suspendedUntil: string | null; department: string | null; lastLoginAt: string | null;
  roles: { expiresAt: string | null; role: { key: string; name: string } }[]; sessions: number; overrides: number;
};
export type HistoryRow = { id: string; at: string; actorName: string; targetType: string; targetName: string; action: string; before: unknown; after: unknown; ip: string | null; userAgent: string | null };

/** The date part, in India, of a stored end time: what a date box shows. */
export const day = (at: string | null) => (at ? new Date(new Date(at).getTime() + 330 * 60_000).toISOString().slice(0, 10) : "");
export const state = (u: { active: boolean; suspendedUntil: string | null }) =>
  !u.active ? "DISABLED" : u.suspendedUntil && new Date(u.suspendedUntil) > new Date() ? "SUSPENDED" : "ACTIVE";
export const permissionLabel = (c: Catalogue, key: string) => {
  const [module, action] = key.split(".");
  return `${c.modules.find((m) => m.key === module)?.label ?? module}: ${c.actions[action] ?? action}`;
};

/** Roles worth offering in the website admin: those that open something here, and the ones made here. */
export const isWebsiteRole = (r: { key: string; custom: boolean; permissions: string[] }) => r.custom || r.permissions.length > 0;

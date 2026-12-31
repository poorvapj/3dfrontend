import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { AccessMatrix } from "@/components/app/access-matrix";
import type { Catalogue, Group, Role } from "@/lib/access";
import { api, requireUser } from "@nws/shared/lib/server-api";

export default async function RolePage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser("roles.view");
  const { id } = await params;
  const [roles, groups, catalogue] = await Promise.all([api<Role[]>("/admin/roles"), api<Group[]>("/admin/permission-groups"), api<Catalogue>("/admin/access/catalogue")]);
  const role = roles.find((r) => r.id === id);
  if (!role || role.key === "SUPER_ADMIN") notFound();
  return (
    <>
      <PageHeader title={role.name} description={`${role.users} ${role.users === 1 ? "person has" : "people have"} this role. Choose what this role can do in each part of the website.`}
        actions={<Link className="btn-outline" href="/admin/users?tab=roles">Back to roles</Link>} />
      <AccessMatrix key={role.id} mode="role" role={role} roles={roles} groups={groups} catalogue={catalogue} readOnly={!me.permissions.includes("roles.edit")} />
    </>
  );
}

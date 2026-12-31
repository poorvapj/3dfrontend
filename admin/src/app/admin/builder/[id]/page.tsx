import { allPhotos } from "@/lib/photos";
import { api, getLayout, requireUser } from "@nws/shared/lib/server-api";
import type { BuilderView } from "@nws/shared/lib/types";
import { BuilderStudio } from "./studio";

export const metadata = { title: "Visual builder" };

export default async function Builder({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("builder.view");
  const id = encodeURIComponent((await params).id);
  const [view, photos, { settings }] = await Promise.all([api<BuilderView>(`/admin/builder/pages/${id}`), allPhotos(), getLayout()]);
  return <BuilderStudio view={view} photos={photos} settings={settings}
    canEdit={user.permissions.includes("builder.edit")} canPublish={user.permissions.includes("pages.publish")} />;
}

import Link from "next/link";
import { Video } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { MediaLibrary } from "@/components/app/media-library";
import { websitePhotos, type Media } from "@/lib/photos";
import { api, requireUser } from "@nws/shared/lib/server-api";

export default async function Page() {
  await requireUser("media.view");
  const [{ assets, canUpload, canDelete }, website] = await Promise.all([api<Media>("/admin/media"), websitePhotos()]);
  return (
    <>
      <PageHeader title="Media library" description="Upload photos, then copy a photo's address into a page. Images are resized, converted to WebP and stripped of location data." />
      <div className="panel mb-3 flex flex-wrap items-center justify-between gap-3 p-3">
        <p className="text-sm"><b>Adding a video?</b> <span className="text-muted">Upload it to YouTube, then add its link. Video files cannot be uploaded here.</span></p>
        <Link href="/admin/r/gallery/new" className="btn-primary text-sm"><Video size={16} aria-hidden />Add a video</Link>
      </div>
      <MediaLibrary uploads={assets} website={website} canUpload={canUpload} canDelete={canDelete} />
    </>
  );
}

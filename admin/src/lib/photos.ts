import { api } from "@nws/shared/lib/server-api";

export type Photo = { id?: string; url: string; alt: string; fileName: string; mimeType: string };
export type Media = { assets: Photo[]; canUpload: boolean; canDelete: boolean };

/** The photographs that ship with the website. They are listed for reuse and cannot be deleted here. */
export async function websitePhotos(): Promise<Photo[]> {
  // The list is made while building; see next.config.ts.
  const names = (process.env.WEBSITE_PHOTOS ?? "").split("|").filter(Boolean);
  return names.map((n) => ({
    url: `/school/${n}`, fileName: n, alt: n.replace(/\.\w+$/, "").replace(/-/g, " "), mimeType: "image/webp",
  }));
}

/** Everything a "Choose photo" button can offer: uploads first. */
export async function allPhotos(): Promise<Photo[]> {
  const [{ assets }, website] = await Promise.all([api<Media>("/admin/media"), websitePhotos()]);
  return [...assets.filter((a) => a.mimeType.startsWith("image/")), ...website];
}

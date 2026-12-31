import Image from "next/image";

/**
 * School photos shipped with the website are resized by Next for each screen. Uploads and outside
 * addresses (and everything in the admin preview) are plain lazy images.
 */
export function Img({ src, alt, className, eager, sizes = "100vw" }: { src: string; alt: string; className?: string; eager?: boolean; sizes?: string }) {
  if (src.startsWith("/school/") && !process.env.PREVIEW_SITE)
    return <Image src={src} alt={alt} width={1600} height={1067} sizes={sizes} className={className} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={className} loading={eager ? "eager" : "lazy"} />;
}

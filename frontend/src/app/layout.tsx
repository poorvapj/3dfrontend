import type { Metadata } from "next";
import { Josefin_Sans, Poppins } from "next/font/google";
import "./globals.css";
import { fontClasses } from "@/lib/fonts";

// Downloaded at build time and served from this site.
const heading = Josefin_Sans({ subsets: ["latin"], variable: "--font-serif", display: "swap" });
const body = Poppins({ subsets: ["latin"], weight: ["300", "400", "500", "600", "700"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
  title: { default: "Neoteric World School", template: "%s · Neoteric World School" },
  description: "Neoteric World School, Gwalior: an ICSE and ISC school from Playgroup to Grade XII.",
  icons: { icon: "/logo.png" },
  openGraph: { type: "website", siteName: "Neoteric World School", images: ["/school/assembly.webp"] },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${heading.variable} ${body.variable} ${fontClasses}`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}

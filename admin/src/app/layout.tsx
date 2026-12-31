import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import { fontClasses } from "@/lib/fonts";

const ui = Manrope({ subsets: ["latin"], variable: "--f-ui", display: "swap" });

// Light unless someone chose dark here. Set before the first paint, so they never see a white flash.
const THEME = `try{if(localStorage.getItem("nws-admin-theme")==="dark")document.documentElement.classList.add("dark")}catch{}`;

export const metadata: Metadata = {
  title: { default: "School admin", template: "%s · School admin" },
  icons: { icon: "/logo.png" },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${fontClasses} ${ui.variable}`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME }} /></head>
      <body>{children}</body>
    </html>
  );
}

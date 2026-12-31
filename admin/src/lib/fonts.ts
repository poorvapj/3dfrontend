// The extra fonts an administrator may choose. Downloaded at build time and served from this site;
// a visitor's browser only fetches the ones a page actually uses.
import { Lora, Merriweather, Montserrat, Nunito, Playfair_Display } from "next/font/google";

export const playfair = Playfair_Display({ subsets: ["latin"], variable: "--f-playfair", display: "swap", preload: false });
export const lora = Lora({ subsets: ["latin"], variable: "--f-lora", display: "swap", preload: false });
export const merriweather = Merriweather({ subsets: ["latin"], variable: "--f-merriweather", display: "swap", preload: false });
export const montserrat = Montserrat({ subsets: ["latin"], variable: "--f-montserrat", display: "swap", preload: false });
export const nunito = Nunito({ subsets: ["latin"], variable: "--f-nunito", display: "swap", preload: false });

export const EXTRA_FONTS = { playfair, lora, merriweather, montserrat, nunito };
/** Put on <html> so the website's styles can refer to them. */
export const fontClasses = Object.values(EXTRA_FONTS).map((f) => f.variable).join(" ");

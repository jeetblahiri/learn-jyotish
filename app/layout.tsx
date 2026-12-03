import type { Metadata } from "next";
import { DM_Sans, Newsreader } from "next/font/google";
import "./globals.css";

const sans = DM_Sans({ variable: "--font-sans", subsets: ["latin"] });
const serif = Newsreader({ variable: "--font-serif", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Drishti — First-Principles Vedic Jyotish Academy",
  description:
    "Master Vedic Jyotish without rote memorization: interactive Lagna & Bhāva geometry, Solar-Lunar orbital lordships, planetary & sign aspects, Yogakāraka logic, stereo D1–D12 divisional chart reading, and an unlimited procedural Practice Dojo.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body className={`${sans.variable} ${serif.variable}`}>{children}</body></html>;
}

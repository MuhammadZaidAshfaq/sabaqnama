import { RegisterServiceWorker } from "@/components/RegisterServiceWorker";
import { ScrollMemory } from "@/components/ScrollMemory";
import { GlassScene } from "@/components/GlassScene";
import { preload } from "react-dom";
import localFont from "next/font/local";
import "./globals.css";

const serif = localFont({
  src: [
    { path: "./fonts/InstrumentSerif-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/InstrumentSerif-Italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-serif",
  display: "swap",
});
// Body text: Atkinson Hyperlegible Next (Braille Institute), designed so similar letters and
// numbers (l, I, 1 · 0, O) are easy to tell apart — easier reading for every student.
const sans = localFont({
  src: [
    { path: "./fonts/AtkinsonHyperlegibleNext-400.woff2", weight: "400" },
    { path: "./fonts/AtkinsonHyperlegibleNext-500.woff2", weight: "500" },
    { path: "./fonts/AtkinsonHyperlegibleNext-600.woff2", weight: "600" },
  ],
  variable: "--font-plex-sans",
  display: "swap",
});
const mono = localFont({
  src: [
    { path: "./fonts/ibm-plex-mono-latin-400-normal.woff2", weight: "400" },
    { path: "./fonts/ibm-plex-mono-latin-500-normal.woff2", weight: "500" },
  ],
  variable: "--font-plex-mono",
  display: "swap",
  preload: false,
});
// Nastaliq, for the سبق نامہ wordmark only — not preloaded, since most pages never render Urdu.
const nastaliq = localFont({
  src: "./fonts/NotoNastaliqUrdu-400.woff2",
  variable: "--font-nastaliq",
  display: "swap",
  preload: false,
});

export const metadata = {
  title: { default: "Sabaqnama — find the questions that come back", template: "%s · Sabaqnama" },
  description:
    "Sabaqnama reads your past papers, finds the topics your exams keep repeating, and turns them into a study plan with practice questions and marking.",
  applicationName: "Sabaqnama",
};

export const viewport = {
  themeColor: "#f6f5f0",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  // The wallpaper is the largest thing on every page; ask for it with the HTML.
  preload("/art/study-day.webp", { as: "image", fetchPriority: "high" });
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${mono.variable} ${nastaliq.variable}`}>
      <body className="min-h-dvh antialiased">
        <div className="ambient" aria-hidden="true" />
        <RegisterServiceWorker />
        <GlassScene />
        <ScrollMemory />
        {children}
      </body>
    </html>
  );
}

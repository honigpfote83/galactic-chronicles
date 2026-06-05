import type { Metadata } from "next";
import { Rajdhani, Exo_2 } from "next/font/google";
import "./globals.css";
import Starfield from "@/components/Starfield";
import Nav from "@/components/Nav";
import ConfigBanner from "@/components/ConfigBanner";

const rajdhani = Rajdhani({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-rajdhani",
});

const exo = Exo_2({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-exo",
});

export const metadata: Metadata = {
  title: "Galactic Chronicles — TI4 Game Tracker",
  description:
    "Twilight Imperium 4 game logging, statistics, Milty draft & live VP tracking for the friend group.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${rajdhani.variable} ${exo.variable}`}>
      <body className="min-h-screen">
        <Starfield />
        <Nav />
        <ConfigBanner />
        <main className="mx-auto max-w-6xl px-4 py-6 sm:py-8">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 py-10 text-center text-xs text-nebula-soft/40">
          Galactic Chronicles · For the glory of the Imperium ·{" "}
          {new Date().getFullYear()}
        </footer>
      </body>
    </html>
  );
}

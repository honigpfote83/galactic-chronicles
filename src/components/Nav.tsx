"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const LINKS = [
  { href: "/", label: "Hall of Fame" },
  { href: "/games", label: "Games" },
  { href: "/games/new", label: "Log Game" },
  { href: "/players", label: "Players" },
  { href: "/stats", label: "Flavour Stats" },
  { href: "/draft", label: "Milty Draft" },
  { href: "/live", label: "Live Tracker" },
];

export default function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-30 border-b border-nebula-deep/40 bg-abyss/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="group flex items-center gap-2">
          <span className="text-2xl">🌌</span>
          <span className="heading text-lg leading-none text-gold sm:text-xl">
            GALACTIC <span className="text-nebula-soft">CHRONICLES</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`heading rounded-md px-3 py-1.5 text-sm tracking-wide transition ${
                isActive(l.href)
                  ? "bg-nebula/20 text-gold"
                  : "text-nebula-soft/80 hover:bg-white/5 hover:text-white"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <button
          className="btn-ghost md:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle menu"
        >
          ☰
        </button>
      </div>

      {open && (
        <nav className="flex flex-col gap-1 border-t border-nebula-deep/40 px-4 py-2 md:hidden">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className={`heading rounded-md px-3 py-2 text-sm ${
                isActive(l.href) ? "bg-nebula/20 text-gold" : "text-nebula-soft/80"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

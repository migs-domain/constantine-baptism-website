"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";

const NAV_LINKS = [
  { href: "/#invitation", label: "Invitation" },
  { href: "/#gallery", label: "Gallery" },
  { href: "/#details", label: "Details" },
  { href: "/#rsvp", label: "RSVP" },
  { href: "/#guestbook", label: "Guestbook" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-ivory-50/90 backdrop-blur-md border-b border-champagne-300/40">
      <nav
        aria-label="Primary navigation"
        className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between"
      >
        <Link
          href="/"
          className="font-serif text-xl sm:text-2xl tracking-wide text-charcoal-900"
        >
          {SITE_CONFIG.projectTitle}
        </Link>

        <div className="hidden md:flex items-center gap-6 text-sm text-charcoal-700">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="hover:text-champagne-700 transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          className="md:hidden p-2 rounded-lg text-charcoal-700 hover:bg-ivory-200"
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </nav>

      {open && (
        <div className="md:hidden border-t border-champagne-300/40 bg-ivory-50 px-4 py-3 space-y-2">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block py-2 text-sm text-charcoal-700 hover:text-champagne-700"
            >
              {item.label}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}

"use client";

import { motion } from "framer-motion";
import { Navbar } from "@/components/Navbar";
import { EnvelopeReveal } from "@/components/EnvelopeReveal";
import { Countdown } from "@/components/Countdown";
import { EventDetailsSection } from "@/components/EventDetailsSection";
import { RsvpSection } from "@/components/RsvpSection";
import { GuestbookSection } from "@/components/GuestbookSection";
import { GallerySection } from "@/components/GallerySection";
import { SITE_CONFIG } from "@/config/site";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <EnvelopeReveal />
      <Navbar />

      <main className="flex-1">
        {/* Hero / Baby Portrait & Baptism Invitation */}
        <section
          id="invitation"
          className="py-16 sm:py-24 px-4 sm:px-6 max-w-5xl mx-auto text-center space-y-10"
        >
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="space-y-4"
          >
            <p className="text-xs uppercase tracking-[0.3em] text-champagne-700">
              In Celebration of the Holy Baptism of
            </p>
            <h1 className="font-serif text-5xl sm:text-6xl md:text-7xl text-charcoal-900 tracking-tight">
              {SITE_CONFIG.baby.fullName}
            </h1>
            <p className="text-base sm:text-lg text-charcoal-700 italic">
              {SITE_CONFIG.tagline}
            </p>
          </motion.div>

          {/* Baby Portrait */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className="max-w-sm mx-auto"
          >
            <div className="luxury-card p-3 sm:p-4">
              <img
                src={SITE_CONFIG.baby.portraitUrl}
                alt={`${SITE_CONFIG.baby.fullName} portrait`}
                className="w-full h-auto rounded-xl object-cover"
              />
            </div>
          </motion.div>

          {/* Save the Date & Live Countdown */}
          <div className="space-y-6">
            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-champagne-700 mb-1">
                Save the Date
              </p>
              <p className="font-serif text-2xl sm:text-3xl text-charcoal-900">
                {SITE_CONFIG.saveTheDateDisplay}
              </p>
            </div>
            <Countdown />
          </div>

          {/* Personal Message from Parents */}
          <div className="luxury-card p-8 sm:p-10 max-w-3xl mx-auto space-y-5">
            <p className="text-xs uppercase tracking-[0.25em] text-champagne-700">
              A Message from {SITE_CONFIG.parents.names}
            </p>
            <p className="text-base sm:text-lg text-charcoal-700 leading-relaxed">
              {SITE_CONFIG.parents.personalMessage}
            </p>
            <div className="gold-divider" />
            <blockquote className="space-y-2 pt-2">
              <p className="font-serif text-xl sm:text-2xl italic text-charcoal-900">
                &ldquo;{SITE_CONFIG.bibleVerse.text}&rdquo;
              </p>
              <footer className="text-xs uppercase tracking-[0.2em] text-champagne-700">
                — {SITE_CONFIG.bibleVerse.reference}
              </footer>
            </blockquote>
          </div>
        </section>

        <GallerySection />
        <EventDetailsSection />
        <RsvpSection />
        <GuestbookSection />
      </main>

      <footer className="border-t border-champagne-300/40 py-10 px-4 text-center text-xs text-charcoal-700 bg-ivory-100/50">
        <p className="font-serif text-lg text-charcoal-900 mb-1">
          {SITE_CONFIG.projectTitle}
        </p>
        <p>{SITE_CONFIG.tagline}</p>
        <br />
        <p>© 2026 All Rights Reserved.</p>
      </footer>
    </div>
  );
}

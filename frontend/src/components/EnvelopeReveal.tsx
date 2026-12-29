"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MailOpen, Sparkles } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";

export function EnvelopeReveal({
  onOpened,
}: {
  onOpened?: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);

  const handleOpen = () => {
    setIsOpen(true);
    onOpened?.();
  };

  return (
    <AnimatePresence>
      {!isOpen && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.7, ease: "easeInOut" } }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-b from-ivory-50 via-ivory-100 to-champagne-100/40 px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Baptism Invitation Envelope"
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.7 }}
            className="max-w-md w-full text-center luxury-card p-8 sm:p-10 shadow-xl border-champagne-300"
          >
            <motion.div
              animate={{ y: [0, -4, 0] }}
              transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
              className="w-16 h-16 mx-auto mb-6 rounded-full bg-champagne-100 border border-champagne-300 flex items-center justify-center text-champagne-700"
            >
              <MailOpen className="w-7 h-7" />
            </motion.div>

            <p className="text-xs uppercase tracking-[0.25em] text-champagne-700 mb-2">
              You Are Cordially Invited
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl text-charcoal-900 mb-3">
              {SITE_CONFIG.projectTitle}
            </h1>
            <p className="text-sm text-charcoal-700 italic mb-6">
              {SITE_CONFIG.tagline}
            </p>
            <div className="gold-divider mb-6" />
            <p className="text-sm text-charcoal-700 mb-8">
              Celebrating the Holy Baptism of{" "}
              <span className="font-semibold text-charcoal-900">
                {SITE_CONFIG.baby.fullName}
              </span>
            </p>

            <button
              type="button"
              onClick={handleOpen}
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-champagne-600 text-white text-sm tracking-wider uppercase hover:bg-champagne-700 transition-colors shadow-md"
            >
              <Sparkles className="w-4 h-4" />
              Open Invitation
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

"use client";

import { MapPin, Clock, Heart } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { SITE_CONFIG } from "@/config/site";

export function EventDetailsSection() {
  const venues = [SITE_CONFIG.ceremony, SITE_CONFIG.reception];
  const ninongs = SITE_CONFIG.godparents.filter((g) => g.role === "Ninong");
  const ninangs = SITE_CONFIG.godparents.filter((g) => g.role === "Ninang");

  return (
    <section id="details" className="py-16 sm:py-24 px-4 sm:px-6 max-w-6xl mx-auto space-y-20">
      {/* Ceremony & Reception */}
      <div>
        <div className="text-center mb-12">
          <p className="text-xs uppercase tracking-[0.25em] text-champagne-700 mb-2">
            Ceremony & Celebration
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-charcoal-900">
            Save the Date & Locations
          </h2>
          <p className="text-sm text-charcoal-700 mt-2">
            {SITE_CONFIG.saveTheDateDisplay}
          </p>
          <div className="gold-divider mt-4" />
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {venues.map((v) => (
            <div key={v.title} className="luxury-card p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-champagne-700 mb-1">
                  {v.title}
                </p>
                <h3 className="font-serif text-2xl text-charcoal-900 mb-2">
                  {v.venue}
                </h3>
                <p className="text-sm text-charcoal-700 flex items-start gap-2 mb-2">
                  <MapPin className="w-4 h-4 text-champagne-600 shrink-0 mt-0.5" />
                  <span>{v.address}</span>
                </p>
                <p className="text-sm text-charcoal-700 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-champagne-600 shrink-0" />
                  <span>{v.time}</span>
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-champagne-300/40">
                <a
                  href={v.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-champagne-600 text-white text-xs uppercase tracking-wider hover:bg-champagne-700 transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  Open in Google Maps
                </a>

                <div className="flex flex-col items-center gap-1">
                  <div className="p-2 bg-white rounded-xl border border-champagne-300/60">
                    <QRCodeSVG
                      value={v.mapsUrl}
                      size={76}
                      level="M"
                      aria-label={`QR code for ${v.venue}`}
                    />
                  </div>
                  <span className="text-[11px] text-charcoal-700">Scan for directions</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Event Timeline */}
      <div>
        <div className="text-center mb-10">
          <p className="text-xs uppercase tracking-[0.25em] text-champagne-700 mb-2">
            Order of the Day
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-charcoal-900">
            Event Timeline
          </h2>
          <div className="gold-divider mt-4" />
        </div>

        <div className="max-w-2xl mx-auto space-y-4">
          {SITE_CONFIG.timeline.map((item) => (
            <div
              key={item.time}
              className="luxury-card p-5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6"
            >
              <span className="text-xs font-semibold uppercase tracking-widest text-champagne-700 sm:w-24 shrink-0">
                {item.time}
              </span>
              <div>
                <h3 className="font-serif text-xl text-charcoal-900">{item.title}</h3>
                <p className="text-sm text-charcoal-700">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Godparents List */}
      <div>
        <div className="text-center mb-10">
          <p className="text-xs uppercase tracking-[0.25em] text-champagne-700 mb-2">
            With Deepest Gratitude
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-charcoal-900">
            Godparents — Ninongs &amp; Ninangs
          </h2>
          <div className="gold-divider mt-4" />
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          <div className="luxury-card p-6 sm:p-8">
            <h3 className="font-serif text-2xl text-charcoal-900 mb-4 flex items-center gap-2">
              <Heart className="w-4 h-4 text-champagne-600" />
              Ninongs (Godfathers)
            </h3>
            <ul className="space-y-3">
              {ninongs.map((g) => (
                <li
                  key={g.name}
                  className="flex items-center justify-between border-b border-champagne-300/30 pb-2 last:border-none"
                >
                  <span className="font-medium text-charcoal-900">{g.name}</span>
                  {g.note && (
                    <span className="text-xs text-champagne-700 italic">{g.note}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div className="luxury-card p-6 sm:p-8">
            <h3 className="font-serif text-2xl text-charcoal-900 mb-4 flex items-center gap-2">
              <Heart className="w-4 h-4 text-champagne-600" />
              Ninangs (Godmothers)
            </h3>
            <ul className="space-y-3">
              {ninangs.map((g) => (
                <li
                  key={g.name}
                  className="flex items-center justify-between border-b border-champagne-300/30 pb-2 last:border-none"
                >
                  <span className="font-medium text-charcoal-900">{g.name}</span>
                  {g.note && (
                    <span className="text-xs text-champagne-700 italic">{g.note}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

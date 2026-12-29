"use client";

import { useEffect, useState } from "react";
import { BookHeart, Send, Sparkles } from "lucide-react";
import { apiClient, GuestbookEntry } from "@/lib/api";
import { SITE_CONFIG } from "@/config/site";

const CATEGORY_LABELS: Record<GuestbookEntry["category"], string> = {
  MESSAGE: "Guest Message",
  PRAYER: "Prayer & Blessing",
  BLESSING: "Godparent's Blessing",
  THANK_YOU: "Thank-You Note",
};

export function GuestbookSection() {
  const [entries, setEntries] = useState<GuestbookEntry[]>([]);
  const [filter, setFilter] = useState<string>("ALL");
  const [authorName, setAuthorName] = useState("");
  const [relationship, setRelationship] =
    useState<GuestbookEntry["relationship"]>("GUEST");
  const [category, setCategory] =
    useState<GuestbookEntry["category"]>("PRAYER");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!SITE_CONFIG.apiBaseUrl) return;
    apiClient
      .getPublicGuestbook()
      .then((res) => setEntries(res.entries))
      .catch(() => {
        // Keep empty gracefully when API is not yet deployed
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setFeedback("");
    if (authorName.trim().length < 2 || message.trim().length < 5) {
      setError("Please enter your name and a heartfelt message.");
      return;
    }
    setSubmitting(true);
    try {
      await apiClient.submitGuestbook({
        authorName: authorName.trim(),
        relationship,
        category,
        message: message.trim(),
      });
      setAuthorName("");
      setMessage("");
      setFeedback(
        "Thank you! Your blessing has been received and will appear once approved by the parents."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit message.");
    } finally {
      setSubmitting(false);
    }
  };

  const filtered =
    filter === "ALL"
      ? entries
      : entries.filter((e) => e.category === filter || e.relationship === filter);

  return (
    <section id="guestbook" className="py-16 sm:py-24 px-4 sm:px-6 max-w-6xl mx-auto">
      <div className="text-center mb-12">
        <p className="text-xs uppercase tracking-[0.25em] text-champagne-700 mb-2">
          Prayers, Blessings &amp; Wishes
        </p>
        <h2 className="font-serif text-3xl sm:text-4xl text-charcoal-900">
          Guestbook &amp; Godparents&apos; Messages
        </h2>
        <div className="gold-divider mt-4" />
      </div>

      {/* Thank-You Note from Parents */}
      <div className="luxury-card p-6 sm:p-8 max-w-3xl mx-auto mb-12 text-center bg-champagne-100/25">
        <Sparkles className="w-5 h-5 text-champagne-600 mx-auto mb-2" />
        <h3 className="font-serif text-2xl text-charcoal-900 mb-2">
          A Note of Gratitude
        </h3>
        <p className="text-sm text-charcoal-700 leading-relaxed">
          To our dear family, friends, and {SITE_CONFIG.baby.firstName}&apos;s
          Ninongs and Ninangs — thank you for surrounding our little one with
          faith, love, and prayers that he will carry for a lifetime.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8">
        {/* Submission Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 luxury-card p-6 sm:p-8 space-y-4 h-fit"
        >
          <h3 className="font-serif text-2xl text-charcoal-900 flex items-center gap-2">
            <BookHeart className="w-5 h-5 text-champagne-600" />
            Leave a Blessing
          </h3>

          <div>
            <label className="block text-xs uppercase tracking-wider text-charcoal-700 mb-1">
              Your Name *
            </label>
            <input
              type="text"
              required
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="e.g., Ninang Isabella"
              className="w-full rounded-xl border border-champagne-300 px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-champagne-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs uppercase tracking-wider text-charcoal-700 mb-1">
                Role
              </label>
              <select
                value={relationship}
                onChange={(e) =>
                  setRelationship(e.target.value as GuestbookEntry["relationship"])
                }
                className="w-full rounded-xl border border-champagne-300 px-3 py-2.5 text-sm bg-white"
              >
                <option value="GUEST">Friend / Guest</option>
                <option value="GODPARENT">Godparent</option>
                <option value="FAMILY">Family</option>
              </select>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-charcoal-700 mb-1">
                Type
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as GuestbookEntry["category"])
                }
                className="w-full rounded-xl border border-champagne-300 px-3 py-2.5 text-sm bg-white"
              >
                <option value="PRAYER">Prayer</option>
                <option value="BLESSING">Godparent Blessing</option>
                <option value="MESSAGE">Message</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-charcoal-700 mb-1">
              Your Message *
            </label>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={`Write a prayer or wish for ${SITE_CONFIG.baby.firstName}...`}
              className="w-full rounded-xl border border-champagne-300 px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-champagne-500"
            />
          </div>

          {error && <p className="text-xs text-red-700">{error}</p>}
          {feedback && <p className="text-xs text-emerald-800">{feedback}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-champagne-600 text-white text-xs uppercase tracking-wider hover:bg-champagne-700 disabled:opacity-50 transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            {submitting ? "Submitting..." : "Send Blessing"}
          </button>
        </form>

        {/* Approved Entries */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "ALL", label: "All" },
              { id: "GODPARENT", label: "Godparents" },
              { id: "PRAYER", label: "Prayers" },
              { id: "MESSAGE", label: "Messages" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs uppercase tracking-wider border ${
                  filter === tab.id
                    ? "bg-champagne-600 text-white border-champagne-600"
                    : "bg-white text-charcoal-700 border-champagne-300"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="luxury-card p-8 text-center text-sm text-charcoal-700">
              Approved prayers and guestbook messages will appear here. Be the
              first to leave a blessing!
            </div>
          ) : (
            <div className="space-y-4">
              {filtered.map((entry) => (
                <article key={entry.entryId} className="luxury-card p-6">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h4 className="font-serif text-xl text-charcoal-900">
                      {entry.authorName}
                    </h4>
                    <span className="text-[11px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-champagne-100 text-champagne-700">
                      {CATEGORY_LABELS[entry.category]}
                    </span>
                  </div>
                  <p className="text-sm text-charcoal-700 leading-relaxed whitespace-pre-line">
                    {entry.message}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

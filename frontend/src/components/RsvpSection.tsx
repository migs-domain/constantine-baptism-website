"use client";

import { useState } from "react";
import { CheckCircle2, Search, UserCheck } from "lucide-react";
import { apiClient, AttendanceStatus, RsvpRecord } from "@/lib/api";

export function RsvpSection() {
  const [mode, setMode] = useState<"create" | "update">("create");
  const [lookupName, setLookupName] = useState("");
  const [existingRsvp, setExistingRsvp] = useState<RsvpRecord | null>(null);

  const [guestName, setGuestName] = useState("");
  const [attendanceStatus, setAttendanceStatus] =
    useState<AttendanceStatus>("ATTENDING");
  const [attendeeCount, setAttendeeCount] = useState(1);
  const [companionsText, setCompanionsText] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successRecord, setSuccessRecord] = useState<RsvpRecord | null>(null);

  const parseCompanions = (raw: string): string[] =>
    raw
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessRecord(null);
    if (!lookupName.trim()) {
      setError("Please enter your full name to find your RSVP.");
      return;
    }
    setSubmitting(true);
    try {
      const { rsvp } = await apiClient.lookupRsvp(lookupName.trim());
      if (!rsvp) {
        setError("No existing RSVP found under that name. You can submit a new RSVP.");
        setExistingRsvp(null);
      } else {
        setExistingRsvp(rsvp);
        setGuestName(rsvp.guestName);
        setAttendanceStatus(rsvp.attendanceStatus);
        setAttendeeCount(rsvp.attendeeCount);
        setCompanionsText(rsvp.companions.join(", "));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not look up RSVP.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessRecord(null);

    const trimmedName = guestName.trim();
    if (trimmedName.length < 2) {
      setError("Please enter your full name.");
      return;
    }

    const effectiveCount =
      attendanceStatus === "UNABLE_TO_ATTEND" ? 0 : Math.max(1, attendeeCount);
    const companions =
      attendanceStatus === "UNABLE_TO_ATTEND"
        ? []
        : parseCompanions(companionsText);

    if (
      attendanceStatus === "ATTENDING" &&
      effectiveCount > 1 &&
      companions.length === 0
    ) {
      setError(
        "Please list the names of your companions when attendee count is greater than 1."
      );
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        guestName: trimmedName,
        attendanceStatus,
        attendeeCount: effectiveCount,
        companions,
      };
      const res = existingRsvp
        ? await apiClient.updateRsvp(existingRsvp.rsvpId, payload)
        : await apiClient.submitRsvp(payload);
      setSuccessRecord(res.rsvp);
      setExistingRsvp(res.rsvp);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save RSVP.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="rsvp" className="py-16 sm:py-24 px-4 sm:px-6 bg-ivory-100/70">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-10">
          <p className="text-xs uppercase tracking-[0.25em] text-champagne-700 mb-2">
            Kindly Respond
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-charcoal-900">
            RSVP
          </h2>
          <p className="text-sm text-charcoal-700 mt-2">
            Please let us know if you will join us. Your details are kept private.
          </p>
          <div className="gold-divider mt-4" />
        </div>

        <div className="flex justify-center gap-3 mb-6">
          <button
            type="button"
            onClick={() => {
              setMode("create");
              setExistingRsvp(null);
              setError("");
              setSuccessRecord(null);
            }}
            className={`px-4 py-2 rounded-full text-xs uppercase tracking-wider border transition-colors ${
              mode === "create"
                ? "bg-champagne-600 text-white border-champagne-600"
                : "bg-white text-charcoal-700 border-champagne-300"
            }`}
          >
            New RSVP
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("update");
              setError("");
              setSuccessRecord(null);
            }}
            className={`px-4 py-2 rounded-full text-xs uppercase tracking-wider border transition-colors ${
              mode === "update"
                ? "bg-champagne-600 text-white border-champagne-600"
                : "bg-white text-charcoal-700 border-champagne-300"
            }`}
          >
            Update Existing RSVP
          </button>
        </div>

        {mode === "update" && !existingRsvp && (
          <form onSubmit={handleLookup} className="luxury-card p-6 mb-6 space-y-4">
            <label className="block text-sm font-medium text-charcoal-900">
              Find Your RSVP by Full Name
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={lookupName}
                onChange={(e) => setLookupName(e.target.value)}
                placeholder="e.g., Maria Santos"
                className="flex-1 rounded-xl border border-champagne-300 px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-champagne-500"
              />
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-champagne-600 text-white text-sm hover:bg-champagne-700 disabled:opacity-50"
              >
                <Search className="w-4 h-4" />
                Find
              </button>
            </div>
          </form>
        )}

        {(mode === "create" || existingRsvp) && (
          <form onSubmit={handleSubmit} className="luxury-card p-6 sm:p-8 space-y-5">
            {existingRsvp && (
              <div className="flex items-center gap-2 text-xs text-champagne-700 bg-champagne-100/60 px-3 py-2 rounded-lg">
                <UserCheck className="w-4 h-4" />
                Updating RSVP submitted on{" "}
                {new Date(existingRsvp.createdAt).toLocaleDateString()}
              </div>
            )}

            <div>
              <label
                htmlFor="rsvp-guest-name"
                className="block text-sm font-medium text-charcoal-900 mb-1"
              >
                Guest Name *
              </label>
              <input
                id="rsvp-guest-name"
                type="text"
                required
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Your full name"
                className="w-full rounded-xl border border-champagne-300 px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-champagne-500"
              />
            </div>

            <div>
              <span className="block text-sm font-medium text-charcoal-900 mb-2">
                Attendance Status *
              </span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setAttendanceStatus("ATTENDING");
                    if (attendeeCount < 1) setAttendeeCount(1);
                  }}
                  className={`py-2.5 px-4 rounded-xl border text-sm font-medium transition-colors ${
                    attendanceStatus === "ATTENDING"
                      ? "bg-champagne-600 text-white border-champagne-600"
                      : "bg-white text-charcoal-700 border-champagne-300"
                  }`}
                >
                  Attending
                </button>
                <button
                  type="button"
                  onClick={() => setAttendanceStatus("UNABLE_TO_ATTEND")}
                  className={`py-2.5 px-4 rounded-xl border text-sm font-medium transition-colors ${
                    attendanceStatus === "UNABLE_TO_ATTEND"
                      ? "bg-charcoal-900 text-white border-charcoal-900"
                      : "bg-white text-charcoal-700 border-champagne-300"
                  }`}
                >
                  Unable to attend
                </button>
              </div>
            </div>

            {attendanceStatus === "ATTENDING" && (
              <>
                <div>
                  <label
                    htmlFor="rsvp-count"
                    className="block text-sm font-medium text-charcoal-900 mb-1"
                  >
                    Number of Attendees (including yourself) *
                  </label>
                  <input
                    id="rsvp-count"
                    type="number"
                    min={1}
                    max={15}
                    value={attendeeCount}
                    onChange={(e) =>
                      setAttendeeCount(Math.max(1, Number(e.target.value) || 1))
                    }
                    className="w-full rounded-xl border border-champagne-300 px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-champagne-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="rsvp-companions"
                    className="block text-sm font-medium text-charcoal-900 mb-1"
                  >
                    Names of Companions{" "}
                    {attendeeCount > 1 ? "*" : "(Optional if attending solo)"}
                  </label>
                  <textarea
                    id="rsvp-companions"
                    rows={2}
                    value={companionsText}
                    onChange={(e) => setCompanionsText(e.target.value)}
                    placeholder="Comma-separated names, e.g., Juan Santos, Elena Santos"
                    className="w-full rounded-xl border border-champagne-300 px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-champagne-500"
                  />
                </div>
              </>
            )}

            {error && (
              <p role="alert" className="text-sm text-red-700 bg-red-50 px-3 py-2 rounded-lg">
                {error}
              </p>
            )}

            {successRecord && (
              <div
                role="status"
                className="flex items-start gap-2 text-sm text-emerald-800 bg-emerald-50 px-4 py-3 rounded-xl"
              >
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium">
                    Thank you, {successRecord.guestName}! Your RSVP has been recorded.
                  </p>
                  <p className="text-xs mt-0.5">
                    Status:{" "}
                    {successRecord.attendanceStatus === "ATTENDING"
                      ? `Attending (${successRecord.attendeeCount})`
                      : "Unable to attend"}
                  </p>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-full bg-champagne-600 text-white text-sm uppercase tracking-wider hover:bg-champagne-700 disabled:opacity-50 transition-colors"
            >
              {submitting
                ? "Saving..."
                : existingRsvp
                ? "Update RSVP"
                : "Confirm RSVP"}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

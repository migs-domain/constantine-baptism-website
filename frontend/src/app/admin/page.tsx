"use client";

import { useEffect, useState } from "react";
import {
  Check,
  FileSpreadsheet,
  LogOut,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import {
  apiClient,
  GuestbookEntry,
  MediaItem,
  RsvpRecord,
} from "@/lib/api";
import { getCurrentSession, signInAdmin, signOutAdmin } from "@/lib/auth";

type Tab = "rsvps" | "guestbook" | "media";

export default function AdminDashboardPage() {
  const [token, setToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  const [tab, setTab] = useState<Tab>("rsvps");
  const [search, setSearch] = useState("");
  const [rsvpFilter, setRsvpFilter] = useState<"ALL" | "ATTENDING" | "UNABLE_TO_ATTEND">("ALL");

  const [rsvps, setRsvps] = useState<RsvpRecord[]>([]);
  const [summary, setSummary] = useState({
    totalSubmissions: 0,
    confirmedCount: 0,
    declinedCount: 0,
    totalConfirmedHeadcount: 0,
  });
  const [guestbook, setGuestbook] = useState<GuestbookEntry[]>([]);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [statusMessage, setStatusMessage] = useState("");

  const loadAll = async (idToken: string) => {
    const [rsvpRes, gbRes, mediaRes] = await Promise.all([
      apiClient.adminGetRsvps(idToken),
      apiClient.adminGetGuestbook(idToken),
      apiClient.adminGetMedia(idToken),
    ]);
    setRsvps(rsvpRes.rsvps);
    setSummary(rsvpRes.summary);
    setGuestbook(gbRes.entries);
    setMedia(mediaRes.items);
  };

  useEffect(() => {
    getCurrentSession().then((session) => {
      if (session) {
        setToken(session.idToken);
        setAdminEmail(session.email);
        loadAll(session.idToken).catch(() => {});
      }
    });
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    try {
      const session = await signInAdmin(email, password);
      if (!session.groups.includes("admins")) {
        setAuthError("Your account does not have administrator permissions.");
        return;
      }
      setToken(session.idToken);
      setAdminEmail(session.email);
      await loadAll(session.idToken);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Sign-in failed.");
    }
  };

  const handleExcelExport = async () => {
    if (!token) return;
    setStatusMessage("Generating Excel export...");
    const res = await apiClient.adminExportRsvpsExcel(token);
    window.open(res.downloadUrl, "_blank", "noopener,noreferrer");
    setStatusMessage(`Exported ${res.fileName}`);
  };

  const filteredRsvps = rsvps.filter((r) => {
    const matchesStatus = rsvpFilter === "ALL" || r.attendanceStatus === rsvpFilter;
    const matchesSearch =
      !search.trim() ||
      r.guestName.toLowerCase().includes(search.toLowerCase()) ||
      r.companions.some((c) => c.toLowerCase().includes(search.toLowerCase()));
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-champagne-700">
              Organizer Dashboard
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl text-charcoal-900">
              Administration &amp; Moderation
            </h1>
          </div>
          {token && (
            <div className="flex items-center gap-4 text-xs text-charcoal-700">
              <span>{adminEmail}</span>
              <button
                type="button"
                onClick={() => {
                  signOutAdmin();
                  setToken(null);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-champagne-300 hover:bg-ivory-200"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </div>

        {!token ? (
          <form
            onSubmit={handleLogin}
            className="luxury-card p-6 sm:p-8 max-w-md mx-auto space-y-4 mt-12"
          >
            <h2 className="font-serif text-2xl text-charcoal-900 text-center">
              Administrator Sign-In
            </h2>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Admin Email"
              className="w-full rounded-xl border border-champagne-300 px-4 py-2.5 text-sm bg-white"
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full rounded-xl border border-champagne-300 px-4 py-2.5 text-sm bg-white"
            />
            {authError && <p className="text-xs text-red-700">{authError}</p>}
            <button
              type="submit"
              className="w-full py-2.5 rounded-full bg-champagne-600 text-white text-xs uppercase tracking-wider hover:bg-champagne-700"
            >
              Sign In
            </button>
          </form>
        ) : (
          <div className="space-y-8">
            {statusMessage && (
              <div className="text-xs text-emerald-800 bg-emerald-50 px-4 py-2.5 rounded-xl">
                {statusMessage}
              </div>
            )}

            {/* Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-champagne-300/40 pb-3">
              {(
                [
                  { id: "rsvps", label: "RSVPs" },
                  { id: "guestbook", label: "Guestbook Moderation" },
                  { id: "media", label: "Photo & Video Moderation" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`px-4 py-2 rounded-full text-xs uppercase tracking-wider ${
                    tab === t.id
                      ? "bg-champagne-600 text-white"
                      : "bg-white text-charcoal-700 border border-champagne-300"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* RSVPs Tab */}
            {tab === "rsvps" && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="luxury-card p-4">
                    <p className="text-xs text-charcoal-700">Total Submissions</p>
                    <p className="font-serif text-3xl text-charcoal-900">
                      {summary.totalSubmissions}
                    </p>
                  </div>
                  <div className="luxury-card p-4">
                    <p className="text-xs text-charcoal-700">Confirmed</p>
                    <p className="font-serif text-3xl text-emerald-700">
                      {summary.confirmedCount}
                    </p>
                  </div>
                  <div className="luxury-card p-4">
                    <p className="text-xs text-charcoal-700">Declined</p>
                    <p className="font-serif text-3xl text-charcoal-700">
                      {summary.declinedCount}
                    </p>
                  </div>
                  <div className="luxury-card p-4">
                    <p className="text-xs text-charcoal-700">Total Headcount</p>
                    <p className="font-serif text-3xl text-champagne-700">
                      {summary.totalConfirmedHeadcount}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                    <Search className="w-4 h-4 text-charcoal-700" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search guest or companion name..."
                      className="flex-1 rounded-xl border border-champagne-300 px-3 py-2 text-sm bg-white"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={rsvpFilter}
                      onChange={(e) =>
                        setRsvpFilter(e.target.value as typeof rsvpFilter)
                      }
                      className="rounded-xl border border-champagne-300 px-3 py-2 text-sm bg-white"
                    >
                      <option value="ALL">All Statuses</option>
                      <option value="ATTENDING">Attending</option>
                      <option value="UNABLE_TO_ATTEND">Unable to attend</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleExcelExport}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-charcoal-900 text-white text-xs uppercase tracking-wider hover:bg-charcoal-700"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      Export .xlsx
                    </button>
                  </div>
                </div>

                <div className="luxury-card overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-champagne-300/40 text-xs uppercase text-charcoal-700">
                      <tr>
                        <th className="p-4">Guest Name</th>
                        <th className="p-4">Status</th>
                        <th className="p-4">Headcount</th>
                        <th className="p-4">Companions</th>
                        <th className="p-4">Submitted</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRsvps.map((r) => (
                        <tr
                          key={r.rsvpId}
                          className="border-b border-champagne-300/20 last:border-none"
                        >
                          <td className="p-4 font-medium">{r.guestName}</td>
                          <td className="p-4">
                            {r.attendanceStatus === "ATTENDING"
                              ? "Attending"
                              : "Unable to attend"}
                          </td>
                          <td className="p-4">{r.attendeeCount}</td>
                          <td className="p-4 text-xs text-charcoal-700">
                            {r.companions.join(", ") || "—"}
                          </td>
                          <td className="p-4 text-xs text-charcoal-700">
                            {new Date(r.createdAt).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Guestbook Moderation Tab */}
            {tab === "guestbook" && (
              <div className="space-y-4">
                {guestbook.map((entry) => (
                  <div
                    key={entry.entryId}
                    className="luxury-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs uppercase tracking-wider text-champagne-700">
                        {entry.status} · {entry.category}
                      </p>
                      <h3 className="font-serif text-xl text-charcoal-900">
                        {entry.authorName}
                      </h3>
                      <p className="text-sm text-charcoal-700 mt-1">{entry.message}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiClient.adminModerateGuestbook(
                            token,
                            entry.entryId,
                            "APPROVED"
                          );
                          await loadAll(token);
                        }}
                        className="p-2 rounded-full bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        title="Approve"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiClient.adminModerateGuestbook(
                            token,
                            entry.entryId,
                            "REJECTED"
                          );
                          await loadAll(token);
                        }}
                        className="p-2 rounded-full bg-amber-50 text-amber-700 hover:bg-amber-100"
                        title="Reject"
                      >
                        <X className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiClient.adminDeleteGuestbook(token, entry.entryId);
                          await loadAll(token);
                        }}
                        className="p-2 rounded-full bg-red-50 text-red-700 hover:bg-red-100"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Media Moderation Tab */}
            {tab === "media" && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {media.map((item) => (
                  <div key={item.mediaId} className="luxury-card p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="uppercase tracking-wider text-champagne-700">
                        {item.status}
                      </span>
                      <span>{item.mediaType}</span>
                    </div>
                    <h3 className="font-serif text-lg">{item.title}</h3>
                    {item.contributorName && (
                      <p className="text-xs text-charcoal-700">
                        By {item.contributorName}
                      </p>
                    )}
                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiClient.adminModerateMedia(token, item.mediaId, {
                            status: "APPROVED",
                          });
                          await loadAll(token);
                        }}
                        className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white text-xs"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiClient.adminModerateMedia(token, item.mediaId, {
                            status: "REJECTED",
                          });
                          await loadAll(token);
                        }}
                        className="flex-1 py-1.5 rounded-lg bg-amber-600 text-white text-xs"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiClient.adminDeleteMedia(token, item.mediaId);
                          await loadAll(token);
                        }}
                        className="p-1.5 rounded-lg bg-red-50 text-red-700"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

          </div>
        )}
      </main>
    </div>
  );
}

import { SITE_CONFIG } from "@/config/site";

export type AttendanceStatus = "ATTENDING" | "UNABLE_TO_ATTEND";

export interface RsvpPayload {
  guestName: string;
  attendanceStatus: AttendanceStatus;
  attendeeCount: number;
  companions: string[];
  turnstileToken?: string;
}

export interface RsvpRecord {
  rsvpId: string;
  guestName: string;
  attendanceStatus: AttendanceStatus;
  attendeeCount: number;
  companions: string[];
  createdAt: string;
  updatedAt: string;
}

export interface GuestbookEntry {
  entryId: string;
  authorName: string;
  relationship: "GUEST" | "GODPARENT" | "FAMILY";
  category: "MESSAGE" | "PRAYER" | "BLESSING" | "THANK_YOU";
  message: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
}

export type MediaCategory =
  | "NEWBORN"
  | "MILESTONES"
  | "FAVORITE_MOMENTS"
  | "BAPTISM_CEREMONY"
  | "FAMILY"
  | "PARENTS_GRANDPARENTS"
  | "GODPARENTS_RELATIVES"
  | "HIGHLIGHTS_VIDEO"
  | "GUEST_CONTRIBUTION";

export interface MediaItem {
  mediaId: string;
  category: MediaCategory;
  mediaType: "IMAGE" | "VIDEO";
  title: string;
  caption?: string;
  contributorName?: string;
  publicUrl?: string;
  thumbnailUrl?: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
}

async function request<T>(
  path: string,
  options: RequestInit & { token?: string } = {}
): Promise<T> {
  if (!SITE_CONFIG.apiBaseUrl) {
    throw new Error("API base URL is not configured (NEXT_PUBLIC_API_BASE_URL).");
  }
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (options.token) {
    headers["Authorization"] = `Bearer ${options.token}`;
  }
  const res = await fetch(`${SITE_CONFIG.apiBaseUrl}${path}`, {
    ...options,
    headers,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || data.message || `Request failed (${res.status})`);
  }
  return data as T;
}

export const apiClient = {
  // RSVP
  submitRsvp: (payload: RsvpPayload) =>
    request<{ rsvp: RsvpRecord }>("/rsvp", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  lookupRsvp: (guestName: string) =>
    request<{ rsvp: RsvpRecord | null }>(
      `/rsvp/lookup?guestName=${encodeURIComponent(guestName)}`
    ),
  updateRsvp: (id: string, payload: RsvpPayload) =>
    request<{ rsvp: RsvpRecord }>(`/rsvp/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  // Guestbook
  getPublicGuestbook: () =>
    request<{ entries: GuestbookEntry[] }>("/guestbook"),
  submitGuestbook: (payload: {
    authorName: string;
    relationship: GuestbookEntry["relationship"];
    category: GuestbookEntry["category"];
    message: string;
    turnstileToken?: string;
  }) =>
    request<{ entry: GuestbookEntry }>("/guestbook", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // Media
  getPublicMedia: (category?: MediaCategory) =>
    request<{ items: MediaItem[] }>(
      category ? `/media?category=${encodeURIComponent(category)}` : "/media"
    ),
  requestMediaPresign: (payload: {
    fileName: string;
    contentType: string;
    fileSizeBytes: number;
    category: MediaCategory;
    mediaType: "IMAGE" | "VIDEO";
    title: string;
    caption?: string;
    contributorName?: string;
    turnstileToken?: string;
  }) =>
    request<{ uploadUrl: string; mediaId: string; objectKey: string }>(
      "/media/presign",
      { method: "POST", body: JSON.stringify(payload) }
    ),
  completeMediaUpload: (mediaId: string) =>
    request<{ media: MediaItem }>("/media/complete", {
      method: "POST",
      body: JSON.stringify({ mediaId }),
    }),

  // Admin
  adminGetRsvps: (token: string, search?: string) =>
    request<{
      rsvps: RsvpRecord[];
      summary: {
        totalSubmissions: number;
        confirmedCount: number;
        declinedCount: number;
        totalConfirmedHeadcount: number;
      };
    }>(search ? `/admin/rsvps?search=${encodeURIComponent(search)}` : "/admin/rsvps", {
      token,
    }),
  adminUpdateRsvp: (token: string, id: string, payload: Partial<RsvpPayload>) =>
    request<{ rsvp: RsvpRecord }>(`/admin/rsvps/${encodeURIComponent(id)}`, {
      method: "PUT",
      token,
      body: JSON.stringify(payload),
    }),
  adminExportRsvpsExcel: (token: string) =>
    request<{ downloadUrl: string; fileName: string }>("/admin/rsvps/export", {
      token,
    }),
  adminGetGuestbook: (token: string) =>
    request<{ entries: GuestbookEntry[] }>("/admin/guestbook", { token }),
  adminModerateGuestbook: (
    token: string,
    id: string,
    status: "APPROVED" | "REJECTED"
  ) =>
    request<{ entry: GuestbookEntry }>(`/admin/guestbook/${encodeURIComponent(id)}`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ status }),
    }),
  adminDeleteGuestbook: (token: string, id: string) =>
    request<{ deleted: boolean }>(`/admin/guestbook/${encodeURIComponent(id)}`, {
      method: "DELETE",
      token,
    }),
  adminGetMedia: (token: string) =>
    request<{ items: MediaItem[] }>("/admin/media", { token }),
  adminModerateMedia: (
    token: string,
    id: string,
    payload: { status?: "APPROVED" | "REJECTED"; title?: string; caption?: string }
  ) =>
    request<{ media: MediaItem }>(`/admin/media/${encodeURIComponent(id)}`, {
      method: "PATCH",
      token,
      body: JSON.stringify(payload),
    }),
  adminDeleteMedia: (token: string, id: string) =>
    request<{ deleted: boolean }>(`/admin/media/${encodeURIComponent(id)}`, {
      method: "DELETE",
      token,
    }),
};

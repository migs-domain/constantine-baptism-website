import { z } from "zod";

export function sanitizeText(input: string): string {
  return input
    .replace(/[<>]/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .trim();
}

export function normalizeGuestName(name: string): string {
  return sanitizeText(name).toLowerCase().replace(/\s+/g, " ");
}

export const rsvpSchema = z
  .object({
    guestName: z.string().min(2).max(120).transform(sanitizeText),
    attendanceStatus: z.enum(["ATTENDING", "UNABLE_TO_ATTEND"]),
    attendeeCount: z.number().int().min(0).max(20),
    companions: z.array(z.string().min(1).max(120).transform(sanitizeText)).max(19),
    turnstileToken: z.string().optional(),
  })
  .superRefine((val, ctx) => {
    if (val.attendanceStatus === "ATTENDING" && val.attendeeCount < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Attending guests must have an attendee count of at least 1.",
      });
    }
    if (
      val.attendanceStatus === "ATTENDING" &&
      val.attendeeCount > 1 &&
      val.companions.length === 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please provide companion names when attendee count is greater than 1.",
      });
    }
  });

export const guestbookSchema = z.object({
  authorName: z.string().min(2).max(100).transform(sanitizeText),
  relationship: z.enum(["GUEST", "GODPARENT", "FAMILY"]),
  category: z.enum(["MESSAGE", "PRAYER", "BLESSING", "THANK_YOU"]),
  message: z.string().min(5).max(1500).transform(sanitizeText),
  turnstileToken: z.string().optional(),
});

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/quicktime"];
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

export const mediaPresignSchema = z
  .object({
    fileName: z.string().min(1).max(180).transform(sanitizeText),
    contentType: z.string().min(3).max(80),
    fileSizeBytes: z.number().int().positive(),
    category: z.enum([
      "NEWBORN",
      "MILESTONES",
      "FAVORITE_MOMENTS",
      "BAPTISM_CEREMONY",
      "FAMILY",
      "PARENTS_GRANDPARENTS",
      "GODPARENTS_RELATIVES",
      "HIGHLIGHTS_VIDEO",
      "GUEST_CONTRIBUTION",
    ]),
    mediaType: z.enum(["IMAGE", "VIDEO"]),
    title: z.string().min(2).max(120).transform(sanitizeText),
    caption: z.string().max(400).transform(sanitizeText).optional(),
    contributorName: z.string().max(100).transform(sanitizeText).optional(),
    turnstileToken: z.string().optional(),
  })
  .superRefine((val, ctx) => {
    if (val.mediaType === "IMAGE") {
      if (!ALLOWED_IMAGE_TYPES.includes(val.contentType)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Unsupported image type. Allowed: JPEG, PNG, WebP.",
        });
      }
      if (val.fileSizeBytes > MAX_IMAGE_BYTES) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Image exceeds 10 MB limit.",
        });
      }
    } else {
      if (!ALLOWED_VIDEO_TYPES.includes(val.contentType)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Unsupported video type. Allowed: MP4, MOV.",
        });
      }
      if (val.fileSizeBytes > MAX_VIDEO_BYTES) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Video exceeds 100 MB limit.",
        });
      }
    }
  });

export const memorySchema = z.object({
  year: z.string().regex(/^\d{4}$/),
  memoryType: z.enum(["BAPTISM", "MILESTONE", "ANNUAL"]),
  title: z.string().min(2).max(140).transform(sanitizeText),
  content: z.string().min(5).max(5000).transform(sanitizeText),
  milestoneTag: z.string().max(60).transform(sanitizeText).optional(),
});

export const familyLetterSchema = z.object({
  title: z.string().min(2).max(140).transform(sanitizeText),
  content: z.string().min(5).max(10000).transform(sanitizeText),
  targetAge: z.number().int().refine((n) => [1, 5, 10, 18].includes(n), {
    message: "Target age must be 1, 5, 10, or 18.",
  }),
  authorName: z.string().min(2).max(100).transform(sanitizeText),
});

export async function verifyTurnstileToken(token?: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    // Turnstile not configured in local/dev environment
    return true;
  }
  if (!token) {
    return false;
  }
  const form = new URLSearchParams();
  form.append("secret", secret);
  form.append("response", token);
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: form,
  });
  const data = (await res.json()) as { success?: boolean };
  return Boolean(data.success);
}

import { describe, it, expect, vi, beforeEach } from "vitest";
import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { docClient } from "../shared/db";
import { handler as rsvpHandler } from "../handlers/rsvp";
import { handler as guestbookHandler } from "../handlers/guestbook";
import { handler as adminHandler } from "../handlers/admin";
import {
  mediaPresignSchema,
  rsvpSchema,
  sanitizeText,
} from "../shared/validation";

function makeEvent(overrides: Partial<APIGatewayProxyEventV2> & { claims?: Record<string, unknown> }): APIGatewayProxyEventV2 {
  const { claims, ...rest } = overrides;
  return {
    version: "2.0",
    routeKey: "GET /",
    rawPath: "/",
    rawQueryString: "",
    headers: {},
    requestContext: {
      accountId: "123",
      apiId: "api",
      domainName: "example.com",
      domainPrefix: "api",
      http: {
        method: "GET",
        path: "/",
        protocol: "HTTP/1.1",
        sourceIp: "127.0.0.1",
        userAgent: "vitest",
      },
      requestId: "req-1",
      routeKey: overrides.routeKey || "GET /",
      stage: "$default",
      time: "",
      timeEpoch: 0,
      ...(claims ? { authorizer: { jwt: { claims } } } : {}),
    } as unknown as APIGatewayProxyEventV2["requestContext"],
    isBase64Encoded: false,
    ...rest,
  };
}

describe("Validation & Sanitization", () => {
  it("strips HTML angle brackets and control characters", () => {
    expect(sanitizeText("  <script>Maria</script>\n ")).toBe("scriptMaria/script");
  });

  it("rejects attending RSVP with attendeeCount > 1 and no companions", () => {
    const res = rsvpSchema.safeParse({
      guestName: "Maria Santos",
      attendanceStatus: "ATTENDING",
      attendeeCount: 3,
      companions: [],
    });
    expect(res.success).toBe(false);
  });

  it("rejects oversized image upload (>10MB)", () => {
    const res = mediaPresignSchema.safeParse({
      fileName: "huge.jpg",
      contentType: "image/jpeg",
      fileSizeBytes: 11 * 1024 * 1024,
      category: "GUEST_CONTRIBUTION",
      mediaType: "IMAGE",
      title: "Too large",
    });
    expect(res.success).toBe(false);
  });
});

describe("RSVP Handler", () => {
  beforeEach(() => {
    process.env.TABLE_NAME = "test-table";
    delete process.env.TURNSTILE_SECRET_KEY;
    vi.restoreAllMocks();
  });

  it("prevents accidental duplicate RSVPs with 409 Conflict", async () => {
    vi.spyOn(docClient, "send").mockResolvedValueOnce({
      Items: [{ rsvpId: "existing-123" }],
    } as never);

    const res = await rsvpHandler(
      makeEvent({
        routeKey: "POST /rsvp",
        body: JSON.stringify({
          guestName: "Maria Santos",
          attendanceStatus: "ATTENDING",
          attendeeCount: 1,
          companions: [],
        }),
      })
    );
    expect(res.statusCode).toBe(409);
  });

  it("creates a new RSVP with timestamps", async () => {
    vi.spyOn(docClient, "send")
      .mockResolvedValueOnce({ Items: [] } as never)
      .mockResolvedValueOnce({} as never);

    const res = await rsvpHandler(
      makeEvent({
        routeKey: "POST /rsvp",
        body: JSON.stringify({
          guestName: "Juan Dela Cruz",
          attendanceStatus: "ATTENDING",
          attendeeCount: 2,
          companions: ["Elena Dela Cruz"],
        }),
      })
    );
    expect(res.statusCode).toBe(201);
    const body = JSON.parse(res.body || "{}");
    expect(body.rsvp.guestName).toBe("Juan Dela Cruz");
    expect(body.rsvp.attendeeCount).toBe(2);
    expect(body.rsvp.createdAt).toBeTruthy();
  });
});

describe("Security & Authorization Boundaries", () => {
  beforeEach(() => {
    process.env.TABLE_NAME = "test-table";
    vi.restoreAllMocks();
  });

  it("denies public/non-admin access to admin endpoints", async () => {
    const res = await adminHandler(
      makeEvent({
        routeKey: "GET /admin/rsvps",
      })
    );
    expect(res.statusCode).toBe(403);
  });

  it("denies non-admin Cognito user access to admin endpoints", async () => {
    const res = await adminHandler(
      makeEvent({
        routeKey: "GET /admin/rsvps/export",
        claims: { sub: "user-1", "cognito:groups": ["family"] },
      })
    );
    expect(res.statusCode).toBe(403);
  });

  it("queries only APPROVED entries on public GET /guestbook", async () => {
    const spy = vi.spyOn(docClient, "send").mockResolvedValueOnce({
      Items: [],
    } as never);

    const res = await guestbookHandler(
      makeEvent({ routeKey: "GET /guestbook" })
    );
    expect(res.statusCode).toBe(200);
    const cmd = spy.mock.calls[0][0] as { input: { ExpressionAttributeValues: Record<string, string> } };
    expect(cmd.input.ExpressionAttributeValues[":pk"]).toBe("GUESTBOOK_STATUS#APPROVED");
  });
});

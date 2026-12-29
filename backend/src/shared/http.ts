import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from "aws-lambda";

export function jsonResponse(
  statusCode: number,
  body: unknown
): APIGatewayProxyStructuredResultV2 {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
    body: JSON.stringify(body),
  };
}

export interface AuthContext {
  sub: string;
  groups: string[];
  isAdmin: boolean;
  isFamily: boolean;
}

export function getAuthContext(event: APIGatewayProxyEventV2): AuthContext | null {
  const claims = (
    event.requestContext as unknown as {
      authorizer?: { jwt?: { claims?: Record<string, unknown> } };
    }
  )?.authorizer?.jwt?.claims;

  if (!claims || typeof claims.sub !== "string") {
    return null;
  }

  const rawGroups = claims["cognito:groups"];
  let groups: string[] = [];
  if (Array.isArray(rawGroups)) {
    groups = rawGroups.map(String);
  } else if (typeof rawGroups === "string") {
    groups = rawGroups
      .replace(/^\[|\]$/g, "")
      .split(/[\s,]+/)
      .filter(Boolean);
  }

  return {
    sub: claims.sub,
    groups,
    isAdmin: groups.includes("admins"),
    isFamily: groups.includes("family") || groups.includes("admins"),
  };
}

export function parseJsonBody<T = unknown>(event: APIGatewayProxyEventV2): T | null {
  if (!event.body) return null;
  try {
    const raw = event.isBase64Encoded
      ? Buffer.from(event.body, "base64").toString("utf8")
      : event.body;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

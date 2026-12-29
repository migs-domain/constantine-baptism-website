import { randomUUID } from "crypto";
import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from "aws-lambda";
import { GetCommand, PutCommand, QueryCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { docClient, getTableName } from "../shared/db";
import { jsonResponse, parseJsonBody } from "../shared/http";
import {
  normalizeGuestName,
  rsvpSchema,
  verifyTurnstileToken,
} from "../shared/validation";

export async function handler(
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyStructuredResultV2> {
  try {
    const routeKey = event.routeKey;
    const tableName = getTableName();

    if (routeKey === "GET /rsvp/lookup") {
      const guestName = event.queryStringParameters?.guestName;
      if (!guestName || guestName.trim().length < 2) {
        return jsonResponse(400, { error: "guestName query parameter is required." });
      }
      const normalized = normalizeGuestName(guestName);
      const res = await docClient.send(
        new QueryCommand({
          TableName: tableName,
          IndexName: "GSI2",
          KeyConditionExpression: "GSI2PK = :pk",
          ExpressionAttributeValues: { ":pk": `RSVP_NAME#${normalized}` },
          Limit: 1,
        })
      );
      const item = res.Items?.[0] || null;
      return jsonResponse(200, {
        rsvp: item
          ? {
              rsvpId: item.rsvpId,
              guestName: item.guestName,
              attendanceStatus: item.attendanceStatus,
              attendeeCount: item.attendeeCount,
              companions: item.companions || [],
              createdAt: item.createdAt,
              updatedAt: item.updatedAt,
            }
          : null,
      });
    }

    if (routeKey === "POST /rsvp") {
      const body = parseJsonBody(event);
      const parsed = rsvpSchema.safeParse(body);
      if (!parsed.success) {
        return jsonResponse(400, {
          error: parsed.error.issues[0]?.message || "Invalid RSVP payload.",
        });
      }

      const turnstileOk = await verifyTurnstileToken(parsed.data.turnstileToken);
      if (!turnstileOk) {
        return jsonResponse(403, { error: "Bot verification failed." });
      }

      const normalized = normalizeGuestName(parsed.data.guestName);
      const existing = await docClient.send(
        new QueryCommand({
          TableName: tableName,
          IndexName: "GSI2",
          KeyConditionExpression: "GSI2PK = :pk",
          ExpressionAttributeValues: { ":pk": `RSVP_NAME#${normalized}` },
          Limit: 1,
        })
      );

      if (existing.Items && existing.Items.length > 0) {
        return jsonResponse(409, {
          error:
            "An RSVP under this name already exists. Please use 'Update Existing RSVP' to make changes.",
          existingRsvpId: existing.Items[0].rsvpId,
        });
      }

      const now = new Date().toISOString();
      const rsvpId = randomUUID();
      const attendeeCount =
        parsed.data.attendanceStatus === "UNABLE_TO_ATTEND"
          ? 0
          : parsed.data.attendeeCount;
      const companions =
        parsed.data.attendanceStatus === "UNABLE_TO_ATTEND"
          ? []
          : parsed.data.companions;

      const record = {
        PK: `RSVP#${rsvpId}`,
        SK: "METADATA",
        GSI1PK: `RSVP_STATUS#${parsed.data.attendanceStatus}`,
        GSI1SK: now,
        GSI2PK: `RSVP_NAME#${normalized}`,
        GSI2SK: rsvpId,
        rsvpId,
        guestName: parsed.data.guestName,
        normalizedName: normalized,
        attendanceStatus: parsed.data.attendanceStatus,
        attendeeCount,
        companions,
        createdAt: now,
        updatedAt: now,
      };

      await docClient.send(
        new PutCommand({
          TableName: tableName,
          Item: record,
        })
      );

      return jsonResponse(201, {
        rsvp: {
          rsvpId,
          guestName: record.guestName,
          attendanceStatus: record.attendanceStatus,
          attendeeCount: record.attendeeCount,
          companions: record.companions,
          createdAt: record.createdAt,
          updatedAt: record.updatedAt,
        },
      });
    }

    if (routeKey === "PUT /rsvp/{id}") {
      const id = event.pathParameters?.id;
      if (!id) {
        return jsonResponse(400, { error: "RSVP id is required." });
      }
      const body = parseJsonBody(event);
      const parsed = rsvpSchema.safeParse(body);
      if (!parsed.success) {
        return jsonResponse(400, {
          error: parsed.error.issues[0]?.message || "Invalid RSVP payload.",
        });
      }

      const existing = await docClient.send(
        new GetCommand({
          TableName: tableName,
          Key: { PK: `RSVP#${id}`, SK: "METADATA" },
        })
      );
      if (!existing.Item) {
        return jsonResponse(404, { error: "RSVP not found." });
      }

      const now = new Date().toISOString();
      const normalized = normalizeGuestName(parsed.data.guestName);
      const attendeeCount =
        parsed.data.attendanceStatus === "UNABLE_TO_ATTEND"
          ? 0
          : parsed.data.attendeeCount;
      const companions =
        parsed.data.attendanceStatus === "UNABLE_TO_ATTEND"
          ? []
          : parsed.data.companions;

      const updated = await docClient.send(
        new UpdateCommand({
          TableName: tableName,
          Key: { PK: `RSVP#${id}`, SK: "METADATA" },
          UpdateExpression:
            "SET guestName = :gn, normalizedName = :nn, attendanceStatus = :st, attendeeCount = :ac, companions = :cp, GSI1PK = :g1pk, GSI2PK = :g2pk, updatedAt = :ua",
          ExpressionAttributeValues: {
            ":gn": parsed.data.guestName,
            ":nn": normalized,
            ":st": parsed.data.attendanceStatus,
            ":ac": attendeeCount,
            ":cp": companions,
            ":g1pk": `RSVP_STATUS#${parsed.data.attendanceStatus}`,
            ":g2pk": `RSVP_NAME#${normalized}`,
            ":ua": now,
          },
          ReturnValues: "ALL_NEW",
        })
      );

      const item = updated.Attributes!;
      return jsonResponse(200, {
        rsvp: {
          rsvpId: item.rsvpId,
          guestName: item.guestName,
          attendanceStatus: item.attendanceStatus,
          attendeeCount: item.attendeeCount,
          companions: item.companions,
          createdAt: item.createdAt,
          updatedAt: item.updatedAt,
        },
      });
    }

    return jsonResponse(404, { error: "Route not found." });
  } catch (err) {
    console.error("RSVP handler error", err);
    return jsonResponse(500, { error: "Internal server error." });
  }
}

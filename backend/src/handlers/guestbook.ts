import { randomUUID } from "crypto";
import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from "aws-lambda";
import { PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { docClient, getTableName } from "../shared/db";
import { jsonResponse, parseJsonBody } from "../shared/http";
import { guestbookSchema, verifyTurnstileToken } from "../shared/validation";

export async function handler(
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyStructuredResultV2> {
  try {
    const routeKey = event.routeKey;
    const tableName = getTableName();

    if (routeKey === "GET /guestbook") {
      const res = await docClient.send(
        new QueryCommand({
          TableName: tableName,
          IndexName: "GSI1",
          KeyConditionExpression: "GSI1PK = :pk",
          ExpressionAttributeValues: { ":pk": "GUESTBOOK_STATUS#APPROVED" },
          ScanIndexForward: false,
        })
      );

      const entries = (res.Items || []).map((item) => ({
        entryId: item.entryId,
        authorName: item.authorName,
        relationship: item.relationship,
        category: item.category,
        message: item.message,
        status: item.status,
        createdAt: item.createdAt,
      }));

      return jsonResponse(200, { entries });
    }

    if (routeKey === "POST /guestbook") {
      const body = parseJsonBody(event);
      const parsed = guestbookSchema.safeParse(body);
      if (!parsed.success) {
        return jsonResponse(400, {
          error: parsed.error.issues[0]?.message || "Invalid guestbook submission.",
        });
      }

      const turnstileOk = await verifyTurnstileToken(parsed.data.turnstileToken);
      if (!turnstileOk) {
        return jsonResponse(403, { error: "Bot verification failed." });
      }

      const now = new Date().toISOString();
      const entryId = randomUUID();
      const record = {
        PK: `GUESTBOOK#${entryId}`,
        SK: "METADATA",
        GSI1PK: "GUESTBOOK_STATUS#PENDING",
        GSI1SK: now,
        entryId,
        authorName: parsed.data.authorName,
        relationship: parsed.data.relationship,
        category: parsed.data.category,
        message: parsed.data.message,
        status: "PENDING",
        createdAt: now,
      };

      await docClient.send(
        new PutCommand({
          TableName: tableName,
          Item: record,
        })
      );

      return jsonResponse(201, {
        entry: {
          entryId,
          authorName: record.authorName,
          relationship: record.relationship,
          category: record.category,
          message: record.message,
          status: record.status,
          createdAt: record.createdAt,
        },
      });
    }

    return jsonResponse(404, { error: "Route not found." });
  } catch (err) {
    console.error("Guestbook handler error", err);
    return jsonResponse(500, { error: "Internal server error." });
  }
}

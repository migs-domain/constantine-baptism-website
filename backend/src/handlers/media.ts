import { randomUUID } from "crypto";
import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from "aws-lambda";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { GetCommand, PutCommand, QueryCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { docClient, getTableName } from "../shared/db";
import { jsonResponse, parseJsonBody } from "../shared/http";
import { mediaPresignSchema, verifyTurnstileToken } from "../shared/validation";

const s3 = new S3Client({});

export async function handler(
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyStructuredResultV2> {
  try {
    const routeKey = event.routeKey;
    const tableName = getTableName();

    if (routeKey === "GET /media") {
      const category = event.queryStringParameters?.category;
      const res = await docClient.send(
        new QueryCommand({
          TableName: tableName,
          IndexName: category ? "GSI1" : "GSI2",
          KeyConditionExpression: category ? "GSI1PK = :pk" : "GSI2PK = :pk",
          ExpressionAttributeValues: {
            ":pk": category
              ? `MEDIA_STATUS#APPROVED#${category}`
              : "MEDIA_ALL#APPROVED",
          },
          ScanIndexForward: false,
        })
      );

      const items = (res.Items || []).map((item) => ({
        mediaId: item.mediaId,
        category: item.category,
        mediaType: item.mediaType,
        title: item.title,
        caption: item.caption,
        contributorName: item.contributorName,
        publicUrl: item.publicUrl,
        thumbnailUrl: item.thumbnailUrl,
        status: item.status,
        createdAt: item.createdAt,
      }));

      return jsonResponse(200, { items });
    }

    if (routeKey === "POST /media/presign") {
      const body = parseJsonBody(event);
      const parsed = mediaPresignSchema.safeParse(body);
      if (!parsed.success) {
        return jsonResponse(400, {
          error: parsed.error.issues[0]?.message || "Invalid media upload request.",
        });
      }

      const turnstileOk = await verifyTurnstileToken(parsed.data.turnstileToken);
      if (!turnstileOk) {
        return jsonResponse(403, { error: "Bot verification failed." });
      }

      const privateBucket = process.env.PRIVATE_UPLOADS_BUCKET;
      if (!privateBucket) {
        return jsonResponse(500, { error: "Upload storage is not configured." });
      }

      const mediaId = randomUUID();
      const now = new Date().toISOString();
      const safeName = parsed.data.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
      const objectKey = `pending/${mediaId}/${safeName}`;

      const putCmd = new PutObjectCommand({
        Bucket: privateBucket,
        Key: objectKey,
        ContentType: parsed.data.contentType,
      });
      const uploadUrl = await getSignedUrl(s3, putCmd, { expiresIn: 300 });

      await docClient.send(
        new PutCommand({
          TableName: tableName,
          Item: {
            PK: `MEDIA#${mediaId}`,
            SK: "METADATA",
            GSI1PK: `MEDIA_STATUS#PENDING#${parsed.data.category}`,
            GSI1SK: now,
            GSI2PK: "MEDIA_ALL#PENDING",
            GSI2SK: now,
            mediaId,
            category: parsed.data.category,
            mediaType: parsed.data.mediaType,
            title: parsed.data.title,
            caption: parsed.data.caption,
            contributorName: parsed.data.contributorName,
            contentType: parsed.data.contentType,
            fileSizeBytes: parsed.data.fileSizeBytes,
            privateObjectKey: objectKey,
            status: "PENDING",
            uploadCompleted: false,
            createdAt: now,
          },
        })
      );

      return jsonResponse(200, { uploadUrl, mediaId, objectKey });
    }

    if (routeKey === "POST /media/complete") {
      const body = parseJsonBody<{ mediaId?: string }>(event);
      if (!body?.mediaId) {
        return jsonResponse(400, { error: "mediaId is required." });
      }

      const existing = await docClient.send(
        new GetCommand({
          TableName: tableName,
          Key: { PK: `MEDIA#${body.mediaId}`, SK: "METADATA" },
        })
      );
      if (!existing.Item) {
        return jsonResponse(404, { error: "Media record not found." });
      }

      const updated = await docClient.send(
        new UpdateCommand({
          TableName: tableName,
          Key: { PK: `MEDIA#${body.mediaId}`, SK: "METADATA" },
          UpdateExpression: "SET uploadCompleted = :uc",
          ExpressionAttributeValues: { ":uc": true },
          ReturnValues: "ALL_NEW",
        })
      );

      return jsonResponse(200, { media: updated.Attributes });
    }

    return jsonResponse(404, { error: "Route not found." });
  } catch (err) {
    console.error("Media handler error", err);
    return jsonResponse(500, { error: "Internal server error." });
  }
}

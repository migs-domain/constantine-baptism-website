import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from "aws-lambda";
import {
  CopyObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import {
  DeleteCommand,
  GetCommand,
  QueryCommand,
  ScanCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import ExcelJS from "exceljs";
import { docClient, getTableName } from "../shared/db";
import { getAuthContext, jsonResponse, parseJsonBody } from "../shared/http";
import { normalizeGuestName, rsvpSchema, sanitizeText } from "../shared/validation";
import { recordAuditEvent } from "../shared/audit";

const s3 = new S3Client({});

export async function handler(
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyStructuredResultV2> {
  try {
    const auth = getAuthContext(event);
    if (!auth?.isAdmin) {
      return jsonResponse(403, { error: "Administrator authorization required." });
    }

    const routeKey = event.routeKey;
    const tableName = getTableName();

    if (routeKey === "GET /admin/rsvps") {
      const search = event.queryStringParameters?.search?.toLowerCase().trim() || "";
      const res = await docClient.send(
        new ScanCommand({
          TableName: tableName,
          FilterExpression: "begins_with(PK, :prefix)",
          ExpressionAttributeValues: { ":prefix": "RSVP#" },
        })
      );

      const all = (res.Items || []).map((item) => ({
        rsvpId: item.rsvpId,
        guestName: item.guestName,
        attendanceStatus: item.attendanceStatus,
        attendeeCount: Number(item.attendeeCount || 0),
        companions: item.companions || [],
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      }));

      const filtered = search
        ? all.filter(
            (r) =>
              r.guestName.toLowerCase().includes(search) ||
              r.companions.some((c: string) => c.toLowerCase().includes(search))
          )
        : all;

      const confirmed = all.filter((r) => r.attendanceStatus === "ATTENDING");
      const declined = all.filter((r) => r.attendanceStatus === "UNABLE_TO_ATTEND");
      const totalConfirmedHeadcount = confirmed.reduce(
        (sum, r) => sum + r.attendeeCount,
        0
      );

      return jsonResponse(200, {
        rsvps: filtered,
        summary: {
          totalSubmissions: all.length,
          confirmedCount: confirmed.length,
          declinedCount: declined.length,
          totalConfirmedHeadcount,
        },
      });
    }

    if (routeKey === "PUT /admin/rsvps/{id}") {
      const id = event.pathParameters?.id;
      const body = parseJsonBody(event);
      const parsed = rsvpSchema.safeParse(body);
      if (!id || !parsed.success) {
        return jsonResponse(400, { error: "Valid RSVP id and payload are required." });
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

      await recordAuditEvent({
        actorSub: auth.sub,
        action: "ADMIN_UPDATE_RSVP",
        targetType: "RSVP",
        targetId: id,
      });

      return jsonResponse(200, { rsvp: updated.Attributes });
    }

    if (routeKey === "GET /admin/rsvps/export") {
      const archiveBucket = process.env.FAMILY_ARCHIVE_BUCKET;
      if (!archiveBucket) {
        return jsonResponse(500, { error: "Archive bucket not configured." });
      }

      const res = await docClient.send(
        new ScanCommand({
          TableName: tableName,
          FilterExpression: "begins_with(PK, :prefix)",
          ExpressionAttributeValues: { ":prefix": "RSVP#" },
        })
      );

      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet("RSVPs");
      sheet.columns = [
        { header: "Guest Name", key: "guestName", width: 28 },
        { header: "Status", key: "attendanceStatus", width: 20 },
        { header: "Attendee Count", key: "attendeeCount", width: 16 },
        { header: "Companions", key: "companions", width: 36 },
        { header: "Submitted At", key: "createdAt", width: 26 },
        { header: "Updated At", key: "updatedAt", width: 26 },
      ];

      for (const item of res.Items || []) {
        sheet.addRow({
          guestName: item.guestName,
          attendanceStatus: item.attendanceStatus,
          attendeeCount: item.attendeeCount,
          companions: Array.isArray(item.companions) ? item.companions.join(", ") : "",
          createdAt: item.createdAt,
          updatedAt: item.updatedAt,
        });
      }

      const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
      const fileName = `rsvps-${Date.now()}.xlsx`;
      const key = `exports/${fileName}`;

      await s3.send(
        new PutObjectCommand({
          Bucket: archiveBucket,
          Key: key,
          Body: buffer,
          ContentType:
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        })
      );

      const downloadUrl = await getSignedUrl(
        s3,
        new GetObjectCommand({ Bucket: archiveBucket, Key: key }),
        { expiresIn: 300 }
      );

      await recordAuditEvent({
        actorSub: auth.sub,
        action: "EXPORT_RSVPS_XLSX",
        targetType: "EXPORT",
        targetId: fileName,
      });

      return jsonResponse(200, { downloadUrl, fileName });
    }

    if (routeKey === "GET /admin/guestbook") {
      const res = await docClient.send(
        new ScanCommand({
          TableName: tableName,
          FilterExpression: "begins_with(PK, :prefix)",
          ExpressionAttributeValues: { ":prefix": "GUESTBOOK#" },
        })
      );
      return jsonResponse(200, { entries: res.Items || [] });
    }

    if (routeKey === "PATCH /admin/guestbook/{id}") {
      const id = event.pathParameters?.id;
      const body = parseJsonBody<{ status?: "APPROVED" | "REJECTED" }>(event);
      if (!id || !body?.status || !["APPROVED", "REJECTED"].includes(body.status)) {
        return jsonResponse(400, { error: "Valid id and status (APPROVED|REJECTED) required." });
      }
      const updated = await docClient.send(
        new UpdateCommand({
          TableName: tableName,
          Key: { PK: `GUESTBOOK#${id}`, SK: "METADATA" },
          UpdateExpression: "SET #st = :st, GSI1PK = :g1pk",
          ExpressionAttributeNames: { "#st": "status" },
          ExpressionAttributeValues: {
            ":st": body.status,
            ":g1pk": `GUESTBOOK_STATUS#${body.status}`,
          },
          ReturnValues: "ALL_NEW",
        })
      );
      await recordAuditEvent({
        actorSub: auth.sub,
        action: `MODERATE_GUESTBOOK_${body.status}`,
        targetType: "GUESTBOOK",
        targetId: id,
      });
      return jsonResponse(200, { entry: updated.Attributes });
    }

    if (routeKey === "DELETE /admin/guestbook/{id}") {
      const id = event.pathParameters?.id;
      if (!id) return jsonResponse(400, { error: "id is required." });
      await docClient.send(
        new DeleteCommand({ TableName: tableName, Key: { PK: `GUESTBOOK#${id}`, SK: "METADATA" } })
      );
      await recordAuditEvent({
        actorSub: auth.sub,
        action: "DELETE_GUESTBOOK",
        targetType: "GUESTBOOK",
        targetId: id,
      });
      return jsonResponse(200, { deleted: true });
    }

    if (routeKey === "GET /admin/media") {
      const res = await docClient.send(
        new ScanCommand({
          TableName: tableName,
          FilterExpression: "begins_with(PK, :prefix)",
          ExpressionAttributeValues: { ":prefix": "MEDIA#" },
        })
      );
      return jsonResponse(200, { items: res.Items || [] });
    }

    if (routeKey === "PATCH /admin/media/{id}") {
      const id = event.pathParameters?.id;
      const body = parseJsonBody<{
        status?: "APPROVED" | "REJECTED";
        title?: string;
        caption?: string;
      }>(event);
      if (!id || !body) {
        return jsonResponse(400, { error: "id and body are required." });
      }

      const existing = await docClient.send(
        new GetCommand({ TableName: tableName, Key: { PK: `MEDIA#${id}`, SK: "METADATA" } })
      );
      if (!existing.Item) {
        return jsonResponse(404, { error: "Media item not found." });
      }

      const nextStatus = body.status || existing.Item.status;
      let publicUrl = existing.Item.publicUrl;

      if (body.status === "APPROVED" && existing.Item.privateObjectKey) {
        const privateBucket = process.env.PRIVATE_UPLOADS_BUCKET!;
        const publicBucket = process.env.PUBLIC_MEDIA_BUCKET!;
        const cfDomain = process.env.CLOUDFRONT_DOMAIN || "";
        const fileName = String(existing.Item.privateObjectKey).split("/").pop() || `${id}.bin`;
        const destKey = `media/${id}/${fileName}`;

        await s3.send(
          new CopyObjectCommand({
            Bucket: publicBucket,
            CopySource: `${privateBucket}/${existing.Item.privateObjectKey}`,
            Key: destKey,
          })
        );
        publicUrl = cfDomain ? `https://${cfDomain}/${destKey}` : `/${destKey}`;
      }

      const updated = await docClient.send(
        new UpdateCommand({
          TableName: tableName,
          Key: { PK: `MEDIA#${id}`, SK: "METADATA" },
          UpdateExpression:
            "SET #st = :st, GSI1PK = :g1pk, GSI2PK = :g2pk, title = :t, caption = :c, publicUrl = :pu",
          ExpressionAttributeNames: { "#st": "status" },
          ExpressionAttributeValues: {
            ":st": nextStatus,
            ":g1pk": `MEDIA_STATUS#${nextStatus}#${existing.Item.category}`,
            ":g2pk": `MEDIA_ALL#${nextStatus}`,
            ":t": body.title ? sanitizeText(body.title) : existing.Item.title,
            ":c": body.caption !== undefined ? sanitizeText(body.caption) : existing.Item.caption || "",
            ":pu": publicUrl || "",
          },
          ReturnValues: "ALL_NEW",
        })
      );

      await recordAuditEvent({
        actorSub: auth.sub,
        action: `MODERATE_MEDIA_${nextStatus}`,
        targetType: "MEDIA",
        targetId: id,
      });

      return jsonResponse(200, { media: updated.Attributes });
    }

    if (routeKey === "DELETE /admin/media/{id}") {
      const id = event.pathParameters?.id;
      if (!id) return jsonResponse(400, { error: "id is required." });
      const existing = await docClient.send(
        new GetCommand({ TableName: tableName, Key: { PK: `MEDIA#${id}`, SK: "METADATA" } })
      );
      if (existing.Item?.publicUrl && process.env.PUBLIC_MEDIA_BUCKET) {
        const fileName = String(existing.Item.publicUrl).split("/").pop();
        if (fileName) {
          await s3.send(
            new DeleteObjectCommand({
              Bucket: process.env.PUBLIC_MEDIA_BUCKET,
              Key: `media/${id}/${fileName}`,
            })
          );
        }
      }
      await docClient.send(
        new DeleteCommand({ TableName: tableName, Key: { PK: `MEDIA#${id}`, SK: "METADATA" } })
      );
      await recordAuditEvent({
        actorSub: auth.sub,
        action: "DELETE_MEDIA",
        targetType: "MEDIA",
        targetId: id,
      });
      return jsonResponse(200, { deleted: true });
    }

    if (routeKey === "GET /admin/audit") {
      const month = event.queryStringParameters?.month || new Date().toISOString().slice(0, 7);
      const res = await docClient.send(
        new QueryCommand({
          TableName: tableName,
          KeyConditionExpression: "PK = :pk",
          ExpressionAttributeValues: { ":pk": `AUDIT#${month}` },
          ScanIndexForward: false,
          Limit: 50,
        })
      );
      return jsonResponse(200, { events: res.Items || [] });
    }

    return jsonResponse(404, { error: "Route not found." });
  } catch (err) {
    console.error("Admin handler error", err);
    return jsonResponse(500, { error: "Internal server error." });
  }
}

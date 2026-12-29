import { randomUUID } from "crypto";
import { PutCommand } from "@aws-sdk/lib-dynamodb";
import { docClient, getTableName } from "./db";

export async function recordAuditEvent(params: {
  actorSub: string;
  action: string;
  targetType: string;
  targetId: string;
  details?: string;
}): Promise<void> {
  const now = new Date().toISOString();
  const monthKey = now.slice(0, 7); // YYYY-MM
  const auditId = randomUUID();

  await docClient.send(
    new PutCommand({
      TableName: getTableName(),
      Item: {
        PK: `AUDIT#${monthKey}`,
        SK: `${now}#${auditId}`,
        GSI1PK: `AUDIT_ACTOR#${params.actorSub}`,
        GSI1SK: now,
        auditId,
        actorSub: params.actorSub,
        action: params.action,
        targetType: params.targetType,
        targetId: params.targetId,
        details: params.details,
        createdAt: now,
      },
    })
  );
}

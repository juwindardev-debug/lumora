import { db } from "@/lib/db";
import { auditLogs } from "@/lib/db/schema";

/** Append an audit-log entry. Best-effort: never throws into the caller. */
export async function logAudit(entry: {
  actorId?: string | null;
  action: string;
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    await db.insert(auditLogs).values({
      actorId: entry.actorId ?? null,
      action: entry.action,
      entityType: entry.entityType ?? null,
      entityId: entry.entityId ?? null,
      metadata: entry.metadata ?? null,
    });
  } catch (err) {
    console.error("audit log failed", err);
  }
}

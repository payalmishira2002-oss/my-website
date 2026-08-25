import { db } from "@/lib/db";

export async function audit(
  userId: string,
  action: string,
  targetType?: string,
  targetId?: string,
  metadata?: Record<string, unknown>
) {
  try {
    await db.auditLog.create({
      data: {
        userId,
        action,
        targetType,
        targetId,
        metadata: metadata ? JSON.stringify(metadata) : null,
      },
    });
  } catch (e) {
    // never let audit failure break the main operation
    console.error("audit log failed:", e);
  }
}

export async function notify(
  userId: string,
  type: string,
  title: string,
  message: string,
  link?: string
) {
  try {
    await db.notification.create({
      data: { userId, type, title, message, link },
    });
  } catch (e) {
    console.error("notification failed:", e);
  }
}

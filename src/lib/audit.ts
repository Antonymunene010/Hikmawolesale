import { db } from "@/lib/db";

export async function createAuditLog(
  userId: string,
  userName: string,
  userRole: string,
  action: string,
  details: string
) {
  try {
    await db.auditLog.create({
      data: {
        userId,
        userName,
        userRole,
        action,
        details,
      },
    });
  } catch (error) {
    console.error("Failed to create audit log:", error);
  }
}

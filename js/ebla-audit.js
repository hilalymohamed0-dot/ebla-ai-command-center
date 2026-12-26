import {
  getAll,
  saveRecord
} from "./ebla-db.js";

// تسجيل عملية جديدة
export async function logAuditEvent({
  action,
  category = "general",
  description = "",
  entityId = null,
  details = {}
}) {
  if (!action) {
    throw new Error("نوع العملية مطلوب");
  }

  return await saveRecord("audit", {
    action,
    category,
    description,
    entityId,
    details,
    createdAt: new Date().toISOString()
  });
}

// جلب جميع عمليات التدقيق
export async function listAuditEvents() {
  const events = await getAll("audit");

  return events.sort((a, b) =>
    new Date(b.createdAt) - new Date(a.createdAt)
  );
}

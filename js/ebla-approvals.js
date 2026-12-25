
import {
  getAll,
  getRecord,
  saveRecord
} from "./ebla-db.js";

// إنشاء طلب جديد بانتظار موافقة المؤسس
export async function createApprovalRequest({
  title,
  description = "",
  actionType = "general",
  payload = {}
}) {
  if (!title || !title.trim()) {
    throw new Error("عنوان الطلب مطلوب");
  }

  return await saveRecord("approvals", {
    title: title.trim(),
    description,
    actionType,
    payload,
    status: "pending",
    decidedAt: null,
    decisionNote: "",
    executedAt: null
  });
}

// قبول أو رفض الطلب
export async function decideApproval(id, decision, note = "") {
  if (!["approved", "rejected"].includes(decision)) {
    throw new Error("قرار غير صالح");
  }

  const request = await getRecord("approvals", id);

  if (!request) {
    throw new Error("طلب الموافقة غير موجود");
  }

  if (request.status !== "pending") {
    throw new Error("تم اتخاذ قرار بشأن هذا الطلب مسبقاً");
  }

  return await saveRecord("approvals", {
    ...request,
    status: decision,
    decidedAt: new Date().toISOString(),
    decisionNote: note
  });
}

// عرض طلبات الموافقة
export async function listApprovalRequests(status = null) {
  const requests = await getAll("approvals");

  if (!status) return requests;

  return requests.filter(request => request.status === status);
}

// جلب طلب محدد
export async function getApprovalRequest(id) {
  return await getRecord("approvals", id);
}

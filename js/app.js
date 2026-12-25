
import {
  getAll,
  saveRecord,
  migrateLegacyData
} from "./ebla-db.js";

import {
  createApprovalRequest,
  decideApproval,
  listApprovalRequests
} from "./ebla-approvals.js";

// =====================================
// EBLA AI — Main Application Controller
// =====================================

const getData = (key) => getAll(key);

// =====================================
// Navigation
// =====================================

function showPage(id, btn) {
  document.querySelectorAll(".page").forEach(p =>
    p.classList.remove("active")
  );

  const page = document.getElementById(id);
  if (!page) return;

  page.classList.add("active");

  document.querySelectorAll(".nav button").forEach(b =>
    b.classList.remove("active")
  );

  if (btn) btn.classList.add("active");

  const titles = {
    home: "لوحة القيادة الرئيسية",
    projects: "إدارة المشاريع",
    tasks: "إدارة المهام",
    decisions: "سجل القرارات",
    approvals: "الموافقات",
    departmentPage: "الإدارات"
  };

  document.getElementById("pageTitle").textContent =
    titles[id] || id;

  document.getElementById("sidebar").classList.remove("open");

  render();
}

// =====================================
// Departments
// =====================================

function department(name, btn) {
  const info = {
    CEO: [
      "الإدارة التنفيذية CEO",
      "قيادة المؤسسة ومتابعة تنفيذ الرؤية والأهداف.",
      "تحديد الأولويات، اعتماد القرارات، متابعة الأداء وتوزيع المسؤوليات."
    ],
    CTO: [
      "التطوير التقني CTO",
      "الإشراف على المنتجات والأنظمة التقنية.",
      "تطوير البرمجيات، مراجعة الأكواد، البنية التقنية وإدارة الإصدارات."
    ],
    QA: [
      "الجودة والاختبار QA",
      "ضمان جودة المنتجات قبل اعتمادها.",
      "اختبار الوظائف، توثيق الأخطاء، إعادة الاختبار والتحقق من الأمان."
    ],
    Marketing: [
      "التسويق والمبيعات",
      "بناء العلامة التجارية وتحقيق النمو.",
      "خطط التسويق، المحتوى، العملاء، المبيعات وتحليل السوق."
    ],
    Finance: [
      "الإدارة المالية",
      "إدارة الموارد والتكاليف.",
      "الميزانيات، المصاريف، الإيرادات والتقارير المالية."
    ],
    Strategy: [
      "الاستراتيجية",
      "رسم مسار النمو والتوسع.",
      "دراسة الفرص، التخطيط طويل الأمد وتحليل المخاطر."
    ]
  };

  const x = info[name];
  if (!x) return;

  document.getElementById("deptTitle").textContent = x[0];
  document.getElementById("deptDesc").textContent = x[1];
  document.getElementById("deptDetails").textContent = x[2];

  showPage("departmentPage", btn);
}

// =====================================
// Projects
// =====================================

async function addProject() {
  const name = document.getElementById("projectName").value.trim();
  const desc = document.getElementById("projectDesc").value.trim();

  if (!name) return alert("اكتب اسم المشروع");

  try {
    await saveRecord("projects", {
      name,
      desc,
      date: new Date().toLocaleDateString("ar")
    });

    document.getElementById("projectName").value = "";
    document.getElementById("projectDesc").value = "";
    document.getElementById("projectForm").style.display = "none";

    await render();
  } catch (error) {
    alert("تعذر حفظ المشروع: " + error.message);
  }
}

// =====================================
// Tasks
// =====================================

async function addTask() {
  const name = document.getElementById("taskName").value.trim();
  const dept = document.getElementById("taskDept").value.trim();

  if (!name) return alert("اكتب عنوان المهمة");

  try {
    await saveRecord("tasks", {
      name,
      dept,
      done: false
    });

    document.getElementById("taskName").value = "";
    document.getElementById("taskDept").value = "";
    document.getElementById("taskForm").style.display = "none";

    await render();
  } catch (error) {
    alert("تعذر حفظ المهمة: " + error.message);
  }
}

async function toggleTask(id) {
  try {
    const tasks = await getData("tasks");
    const task = tasks.find(t => t.id === id);

    if (!task) return;

    await saveRecord("tasks", {
      ...task,
      done: !task.done
    });

    await render();
  } catch (error) {
    alert("تعذر تحديث المهمة: " + error.message);
  }
}

// =====================================
// Decisions
// =====================================

async function addDecision() {
  const text = document.getElementById("decisionText").value.trim();

  if (!text) return alert("اكتب القرار أولاً");

  try {
    await saveRecord("decisions", {
      text,
      date: new Date().toLocaleString("ar")
    });

    document.getElementById("decisionText").value = "";

    await render();
  } catch (error) {
    alert("تعذر حفظ القرار: " + error.message);
  }
}

// =====================================
// Approvals — Request Management
// =====================================

async function addApproval() {
  const title =
    document.getElementById("approvalTitle").value.trim();

  const description =
    document.getElementById("approvalDescription").value.trim();

  if (!title) {
    return alert("اكتب عنوان الطلب أولاً");
  }

  try {
    await createApprovalRequest({
      title,
      description,
      actionType: "general"
    });

    document.getElementById("approvalTitle").value = "";
    document.getElementById("approvalDescription").value = "";

    await render();

    alert("تم إرسال الطلب وبانتظار موافقتك.");
  } catch (error) {
    alert("تعذر إنشاء الطلب: " + error.message);
  }
}

async function approveRequest(id) {
  if (!confirm("هل توافق على هذا الطلب؟")) return;

  try {
    await decideApproval(id, "approved");

    await render();

    alert("تم تسجيل الموافقة. لم يتم تنفيذ الإجراء.");
  } catch (error) {
    alert("تعذر تسجيل الموافقة: " + error.message);
  }
}

async function rejectRequest(id) {
  if (!confirm("هل تريد رفض هذا الطلب؟")) return;

  try {
    await decideApproval(id, "rejected");

    await render();

    alert("تم تسجيل رفض الطلب.");
  } catch (error) {
    alert("تعذر رفض الطلب: " + error.message);
  }
}

async function renderApprovals() {
  const container = document.getElementById("approvalList");

  if (!container) return;

  try {
    const requests = await listApprovalRequests();

    if (!requests.length) {
      container.innerHTML =
        '<div class="empty">لا توجد طلبات موافقة حالياً.</div>';
      return;
    }

    container.innerHTML = requests.map(request => {
      const statusText = {
        pending: "بانتظار الموافقة",
        approved: "تمت الموافقة",
        rejected: "مرفوض"
      };

      return `
        <div class="project-item">
          <b>${escapeHTML(request.title)}</b>

          <p style="color:#81918a">
            ${escapeHTML(request.description || "بدون تفاصيل")}
          </p>

          <p>
            الحالة:
            <span class="status">
              ${statusText[request.status] || "غير معروف"}
            </span>
          </p>

          ${request.status === "pending" ? `
            <button class="btn"
              onclick="approveRequest('${escapeHTML(request.id)}')">
              موافقة
            </button>

            <button class="btn"
              onclick="rejectRequest('${escapeHTML(request.id)}')">
              رفض
            </button>
          ` : ""}

          <p>
            <small>
              ${escapeHTML(request.createdAt || "")}
            </small>
          </p>
        </div>
      `;
    }).join("");

  } catch (error) {
    console.error("Approval loading error:", error);

    container.innerHTML =
      '<div class="empty">تعذر تحميل طلبات الموافقة.</div>';
  }
}

// =====================================
// Render All Application Data
// =====================================

async function render() {
  try {
    const [projects, tasks, decisions] = await Promise.all([
      getData("projects"),
      getData("tasks"),
      getData("decisions")
    ]);

    document.getElementById("projectCount").textContent =
      projects.length;

    document.getElementById("taskCount").textContent =
      tasks.length;

    document.getElementById("doneCount").textContent =
      tasks.filter(t => t.done).length;

    document.getElementById("projectList").innerHTML =
      projects.length
        ? projects.map(p => `
          <div class="project-item">
            <b>${escapeHTML(p.name)}</b>
            <p style="color:#81918a">
              ${escapeHTML(p.desc || "بدون وصف")}
            </p>
            <small>${escapeHTML(p.date || "")}</small>
          </div>
        `).join("")
        : '<div class="empty">لا توجد مشاريع مسجلة حالياً.</div>';

    document.getElementById("taskList").innerHTML =
      tasks.length
        ? tasks.map(t => `
          <div class="task">
            <input type="checkbox"
              ${t.done ? "checked" : ""}
              onchange="toggleTask('${escapeHTML(t.id)}')">

            <span style="${
              t.done
                ? "text-decoration:line-through;color:#9aa"
                : ""
            }">${escapeHTML(t.name)}</span>

            <span class="status">
              ${escapeHTML(t.dept || "عام")}
            </span>
          </div>
        `).join("")
        : '<div class="empty">لا توجد مهام حالياً.</div>';

    document.getElementById("homeTasks").innerHTML =
      tasks.length
        ? tasks.slice(-4).reverse().map(t => `
          <div class="task">
            <span>${t.done ? "✓" : "○"}</span>
            ${escapeHTML(t.name)}
            <span class="status">
              ${t.done ? "منجزة" : "مفتوحة"}
            </span>
          </div>
        `).join("")
        : '<div class="empty">لا توجد مهام بعد.</div>';

    document.getElementById("decisionList").innerHTML =
      decisions.length
        ? decisions.map(d => `
          <div class="project-item">
            ${escapeHTML(d.text)}
            <p><small>${escapeHTML(d.date || "")}</small></p>
          </div>
        `).join("")
        : '<div class="empty">لا توجد قرارات موثقة.</div>';

    await renderApprovals();

  } catch (error) {
    console.error("EBLA render error:", error);
    alert("حدث خطأ أثناء تحميل البيانات المحلية.");
  }
}

// =====================================
// Security Helper
// =====================================

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

// =====================================
// Connect HTML Buttons
// =====================================

window.showPage = showPage;
window.department = department;
window.addProject = addProject;
window.addTask = addTask;
window.toggleTask = toggleTask;
window.addDecision = addDecision;

window.addApproval = addApproval;
window.approveRequest = approveRequest;
window.rejectRequest = rejectRequest;

window.render = render;

// =====================================
// Start EBLA AI
// =====================================

async function startEBLA() {
  try {
    await migrateLegacyData();

    await render();

    console.log("EBLA AI started successfully.");
  } catch (error) {
    console.error("EBLA startup error:", error);

    alert(
      "تعذر تشغيل قاعدة البيانات المحلية: " + error.message
    );
  }
}

startEBLA();

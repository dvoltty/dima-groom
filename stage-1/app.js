const navToggle = document.getElementById("navToggle");
const mainNav = document.getElementById("mainNav");
if (navToggle && mainNav) {
  navToggle.addEventListener("click", () => {
    const open = mainNav.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(open));
  });
}

// Course search & category filter
const courseSearch = document.getElementById("courseSearch");
const courseCategory = document.getElementById("courseCategory");
const courseItems = Array.from(document.querySelectorAll(".course-item"));

function filterCourses() {
  const q = (courseSearch?.value || "").trim().toLowerCase();
  const cat = courseCategory?.value || "all";
  courseItems.forEach((item) => {
    const title = (item.dataset.title || "").toLowerCase();
    const itemCat = item.dataset.category || "";
    const matchText = !q || title.includes(q);
    const matchCat = cat === "all" || itemCat === cat;
    item.style.display = matchText && matchCat ? "" : "none";
  });
}
courseSearch?.addEventListener("input", filterCourses);
courseCategory?.addEventListener("change", filterCourses);

// Dashboard shell switcher (no fabricated numbers)
const dashShell = document.getElementById("dashShell");
const tabBtns = Array.from(document.querySelectorAll(".tab-btn"));

const dashboardModules = {
  student: {
    title: "Student Dashboard Shell",
    modules: ["Profile", "Enrolled Courses", "My Classrooms", "Upcoming Live Classes", "Assignments & Homework", "CBT & Results", "Certificates", "Study Planner & Calendar", "AI Tutor", "Messages & Billing"]
  },
  teacher: {
    title: "Teacher & Tutor Dashboard Shell",
    modules: ["Teacher Profile", "Create & Manage Courses", "Classrooms & Students", "Live Lessons & Video", "Recorded Lessons", "Assignments, Quizzes & Question Banks", "Attendance & Grading", "Announcements, Earnings & Timetable"]
  },
  school: {
    title: "School Dashboard Shell",
    modules: ["School Overview", "Students & Teachers", "Departments, Classes & Subjects", "Timetables & Live Classrooms", "Attendance & Assignments", "Examinations & Reports", "Authorized Parent Access", "Subscription & Invoices"]
  },
  admin: {
    title: "Administrator Dashboard Shell",
    modules: ["Platform Overview", "Users & Roles", "Course Moderation & School Verification", "Meetings & Content CMS", "Payments & Revenue Reports", "Support Requests & Notifications", "Platform Settings & Audit Logs"]
  }
};

function renderDashboardShell(roleKey) {
  const info = dashboardModules[roleKey] || dashboardModules.student;
  if (!dashShell) return;
  dashShell.innerHTML = `
    <h3>${info.title}</h3>
    <p class="muted small">Structural modules ready for Stage 2–7 backend &amp; data wiring:</p>
    <ul>${info.modules.map((m) => `<li>${m}</li>`).join("")}</ul>
  `;
}

tabBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    tabBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderDashboardShell(btn.dataset.dash);
  });
});
renderDashboardShell("student");

// Auth Modal & Dynamic Registration Fields
const authModal = document.getElementById("authModal");
const closeModal = document.getElementById("closeModal");
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const switchToLogin = document.getElementById("switchToLogin");
const switchToRegister = document.getElementById("switchToRegister");
const accountTypeSelect = document.getElementById("accountTypeSelect");
const dynamicRoleFields = document.getElementById("dynamicRoleFields");

function showAuthMode(mode) {
  const isRegister = mode === "register";
  loginForm.hidden = isRegister;
  registerForm.hidden = !isRegister;
  document.getElementById("authModalTitle").textContent = isRegister
    ? "Create Your RIPPLE Account"
    : "Sign In to RIPPLE";
}

function renderRoleFields(role) {
  if (!dynamicRoleFields) return;
  if (role === "Student") {
    dynamicRoleFields.innerHTML = `
      <label>Country <input type="text" name="country" required /></label>
      <label>Learning Level <input type="text" name="learningLevel" placeholder="e.g., Secondary, Undergraduate" required /></label>
      <label>Educational Interests <input type="text" name="interests" placeholder="Subjects or exam goals" /></label>
      <label>School Name (optional) <input type="text" name="schoolName" /></label>
    `;
  } else if (role === "Teacher" || role === "Tutor" || role === "Course Creator") {
    dynamicRoleFields.innerHTML = `
      <label>Teaching Subjects <input type="text" name="subjects" required /></label>
      <label>Qualifications <input type="text" name="qualifications" required /></label>
      <label>Teaching Experience <input type="text" name="experience" required /></label>
      <label>Profile Summary <textarea name="bio" rows="2"></textarea></label>
      <label>Profile Photograph <input type="file" name="avatar" accept="image/*" /></label>
    `;
  } else if (role === "School" || role === "Institution Administrator") {
    dynamicRoleFields.innerHTML = `
      <label>School / Institution Name <input type="text" name="orgName" required /></label>
      <label>Official Email <input type="email" name="orgEmail" required /></label>
      <label>Address <input type="text" name="address" required /></label>
      <label>School Category <input type="text" name="category" placeholder="Primary, Secondary, College, University" required /></label>
      <label>Administrator Details <input type="text" name="adminDetails" required /></label>
      <label>Verification Documents <input type="file" name="verificationDocs" multiple /></label>
    `;
  } else {
    dynamicRoleFields.innerHTML = `
      <label>Relationship / Ward Details <input type="text" name="wardInfo" placeholder="Student name or linked account info" /></label>
    `;
  }
}

document.querySelectorAll("[data-open-modal]").forEach((el) => {
  el.addEventListener("click", () => {
    const target = el.dataset.openModal;
    showAuthMode(target === "auth-register" ? "register" : "login");
    if (el.dataset.role && accountTypeSelect) {
      accountTypeSelect.value = el.dataset.role;
      renderRoleFields(el.dataset.role);
    }
    authModal.hidden = false;
  });
});

closeModal?.addEventListener("click", () => { authModal.hidden = true; });
authModal?.addEventListener("click", (e) => {
  if (e.target === authModal) authModal.hidden = true;
});

switchToLogin?.addEventListener("click", () => showAuthMode("login"));
switchToRegister?.addEventListener("click", () => showAuthMode("register"));
accountTypeSelect?.addEventListener("change", (e) => renderRoleFields(e.target.value));
renderRoleFields(accountTypeSelect?.value || "Student");

const togglePw = document.getElementById("togglePw");
const loginPassword = document.getElementById("loginPassword");
togglePw?.addEventListener("click", () => {
  if (!loginPassword) return;
  const hidden = loginPassword.type === "password";
  loginPassword.type = hidden ? "text" : "password";
  togglePw.textContent = hidden ? "Hide" : "Show";
});

loginForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  document.getElementById("loginStatus").textContent =
    "Stage 1 UI only: connect /api/auth/login in Stage 2 for real authentication and role routing.";
});

registerForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  const pw = registerForm.elements.password.value;
  const cpw = registerForm.elements.confirmPassword.value;
  const statusEl = document.getElementById("registerStatus");
  if (pw !== cpw) {
    statusEl.textContent = "Passwords do not match.";
    return;
  }
  statusEl.textContent =
    "Stage 1 UI only: connect /api/auth/register in Stage 2 to persist accounts securely.";
});

document.getElementById("contactForm")?.addEventListener("submit", (e) => {
  e.preventDefault();
  document.getElementById("contactStatus").textContent =
    "Inquiry captured locally in Stage 1. Wire to your backend API or support endpoint for delivery.";
});

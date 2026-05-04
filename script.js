const API_BASE = "http://localhost:5000/api";
const USERS_KEY = "ludhiana_water_users";
const COMPLAINTS_KEY = "ludhiana_water_complaints";
const CURRENT_USER_KEY = "ludhiana_water_current_user";
const THEME_KEY = "ludhiana_water_theme";

const adminUser = {
  name: "Portal Admin",
  email: "admin@ludhianawater.in",
  password: "Admin@123",
  phone: "9999999999",
  isAdmin: true
};

const state = {
  filter: "All"
};

const siteHeader = document.getElementById("siteHeader");
const navToggle = document.getElementById("navToggle");
const navMenu = document.getElementById("navMenu");
const themeToggle = document.getElementById("themeToggle");
const backToTop = document.getElementById("backToTop");
const toast = document.getElementById("toast");
const successModal = document.getElementById("successModal");
const successComplaintId = document.getElementById("successComplaintId");
const closeModalBtn = document.getElementById("closeModalBtn");

const signupForm = document.getElementById("signupForm");
const loginForm = document.getElementById("loginForm");
const complaintForm = document.getElementById("complaintForm");
const trackForm = document.getElementById("trackForm");
const logoutBtn = document.getElementById("logoutBtn");

const welcomeUser = document.getElementById("welcomeUser");
const userMeta = document.getElementById("userMeta");
const profileMeta = document.getElementById("profileMeta");
const historyList = document.getElementById("historyList");
const trackResults = document.getElementById("trackResults");
const adminSection = document.getElementById("adminSection");
const adminComplaints = document.getElementById("adminComplaints");

document.addEventListener("DOMContentLoaded", () => {
  seedAdmin();
  loadTheme();
  bindEvents();
  prefillComplaintForm();
  renderDashboard();
  setupRevealAnimations();
  handleScroll();
});

function bindEvents() {
  navToggle.addEventListener("click", () => navMenu.classList.toggle("open"));

  document.querySelectorAll(".menu-list a").forEach((link) => {
    link.addEventListener("click", () => navMenu.classList.remove("open"));
  });

  themeToggle.addEventListener("click", toggleTheme);
  backToTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  closeModalBtn.addEventListener("click", closeSuccessModal);
  successModal.addEventListener("click", (event) => {
    if (event.target === successModal) {
      closeSuccessModal();
    }
  });

  window.addEventListener("scroll", handleScroll, { passive: true });

  signupForm.addEventListener("submit", handleSignup);
  loginForm.addEventListener("submit", handleLogin);
  complaintForm.addEventListener("submit", handleComplaintSubmit);
  trackForm.addEventListener("submit", handleTrack);
  logoutBtn.addEventListener("click", handleLogout);

  document.querySelectorAll(".filter-button").forEach((button) => {
    button.addEventListener("click", () => {
      state.filter = button.dataset.filter;
      document.querySelectorAll(".filter-button").forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      renderDashboard();
    });
  });
}

function setupRevealAnimations() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));
}

function handleScroll() {
  siteHeader.classList.toggle("scrolled", window.scrollY > 20);
  backToTop.classList.toggle("show", window.scrollY > 360);
}

function loadTheme() {
  const theme = localStorage.getItem(THEME_KEY) || "light";
  document.body.classList.toggle("dark-mode", theme === "dark");
  themeToggle.innerHTML = theme === "dark"
    ? '<i class="fa-solid fa-sun"></i>'
    : '<i class="fa-solid fa-moon"></i>';
}

function toggleTheme() {
  const dark = document.body.classList.toggle("dark-mode");
  const theme = dark ? "dark" : "light";
  localStorage.setItem(THEME_KEY, theme);
  loadTheme();
}

function seedAdmin() {
  const users = getUsers();
  if (!users.some((user) => user.email === adminUser.email)) {
    users.push(adminUser);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }
}
function getUsers() {
  return JSON.parse(localStorage.getItem(USERS_KEY)) || [];
}

function getComplaints() {
  return JSON.parse(localStorage.getItem(COMPLAINTS_KEY)) || [];
}

function getCurrentUser() {
  return JSON.parse(localStorage.getItem(CURRENT_USER_KEY)) || null;
}

function saveCurrentUser(user) {
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
}

function getToken() {
  return localStorage.getItem("lwc_token") || null;
}

// ── API helper functions ──────────────────────────────────────────
async function apiSignup(name, email, password, phone) {
  const res = await fetch(`${API_BASE}/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password, phone })
  });
  return res.json();
}

async function apiLogin(email, password) {
  const res = await fetch(`${API_BASE}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  return res.json();
}

async function apiSubmitComplaint(data) {
  const res = await fetch(`${API_BASE}/complaints`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${getToken()}`
    },
    body: JSON.stringify(data)
  });
  return res.json();
}

async function apiGetMyComplaints() {
  const res = await fetch(`${API_BASE}/complaints/mine`, {
    headers: { "Authorization": `Bearer ${getToken()}` }
  });
  return res.json();
}

async function apiTrackComplaint(query) {
  const res = await fetch(`${API_BASE}/complaints/track/${query}`);
  return res.json();
}

async function apiGetAllComplaints() {
  const res = await fetch(`${API_BASE}/complaints/all`, {
    headers: { "Authorization": `Bearer ${getToken()}` }
  });
  return res.json();
}

async function apiUpdateStatus(id, status) {
  const res = await fetch(`${API_BASE}/complaints/${id}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${getToken()}`
    },
    body: JSON.stringify({ status })
  });
  return res.json();
}

function sanitize(value) {
  return value.trim();
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validatePhone(phone) {
  return /^\d{10}$/.test(phone);
}

function showToast(message, type = "success") {
  toast.textContent = message;
  toast.className = `toast show ${type}`;

  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.className = "toast";
  }, 2800);
}

function showFieldError(id, message) {
  const element = document.getElementById(`${id}Error`);
  if (!element) {
    return;
  }
  element.textContent = message;
  element.classList.toggle("show", Boolean(message));
}

function clearErrors(form) {
  form.querySelectorAll(".field-error").forEach((element) => {
    element.textContent = "";
    element.classList.remove("show");
  });
}

function setButtonLoading(button, loading) {
  button.classList.toggle("loading", loading);
  button.disabled = loading;
}

function handleSignup(event) {
  event.preventDefault();
  clearErrors(signupForm);

  const button = signupForm.querySelector(".btn-submit");
  const name = sanitize(document.getElementById("signupName").value);
  const email = sanitize(document.getElementById("signupEmail").value.toLowerCase());
  const password = sanitize(document.getElementById("signupPassword").value);
  const phone = sanitize(document.getElementById("signupPhone").value);

  let valid = true;

  if (!name) {
    showFieldError("signupName", "Name is required.");
    valid = false;
  }
  if (!validateEmail(email)) {
    showFieldError("signupEmail", "Enter a valid email address.");
    valid = false;
  }
  if (password.length < 6) {
    showFieldError("signupPassword", "Password must be at least 6 characters.");
    valid = false;
  }
  if (!validatePhone(phone)) {
    showFieldError("signupPhone", "Phone number must be exactly 10 digits.");
    valid = false;
  }

  const users = getUsers();
  if (users.some((user) => user.email === email || user.phone === phone)) {
    showFieldError("signupEmail", "This email or phone is already registered.");
    valid = false;
  }

  if (!valid) {
    showToast("Please fix the signup form errors.", "error");
    return;
  }

  setButtonLoading(button, true);

  setTimeout(() => {
    const user = { name, email, password, phone, isAdmin: false };
    users.push(user);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    saveCurrentUser(user);

    signupForm.reset();
    prefillComplaintForm();
    renderDashboard();
    setButtonLoading(button, false);
    showToast("Signup successful. You are now logged in.");
  }, 700);
}

function handleLogin(event) {
  event.preventDefault();
  clearErrors(loginForm);

  const button = loginForm.querySelector(".btn-submit");
  const email = sanitize(document.getElementById("loginEmail").value.toLowerCase());
  const password = sanitize(document.getElementById("loginPassword").value);

  let valid = true;

  if (!validateEmail(email)) {
    showFieldError("loginEmail", "Enter a valid email address.");
    valid = false;
  }
  if (!password) {
    showFieldError("loginPassword", "Password is required.");
    valid = false;
  }

  if (!valid) {
    showToast("Please fix the login form errors.", "error");
    return;
  }

  setButtonLoading(button, true);

  setTimeout(() => {
    const user = getUsers().find((entry) => entry.email === email && entry.password === password);
    if (!user) {
      setButtonLoading(button, false);
      showFieldError("loginPassword", "Invalid email or password.");
      showToast("Login failed. Please check your credentials.", "error");
      return;
    }

    saveCurrentUser(user);
    loginForm.reset();
    prefillComplaintForm();
    renderDashboard();
    setButtonLoading(button, false);
    showToast(`Welcome back, ${user.name}.`);
  }, 650);
}

function handleLogout() {
  localStorage.removeItem(CURRENT_USER_KEY);
  state.filter = "All";
  document.querySelectorAll(".filter-button").forEach((button) => {
    button.classList.toggle("active", button.dataset.filter === "All");
  });
  prefillComplaintForm();
  renderDashboard();
  showToast("You have been logged out.");
}

function handleComplaintSubmit(event) {
  event.preventDefault();
  clearErrors(complaintForm);

  const button = complaintForm.querySelector(".btn-submit");
  const values = {
    name: sanitize(document.getElementById("complaintName").value),
    area: sanitize(document.getElementById("complaintArea").value),
    address: sanitize(document.getElementById("complaintAddress").value),
    issueType: sanitize(document.getElementById("complaintType").value),
    email: sanitize(document.getElementById("complaintEmail").value.toLowerCase()),
    phone: sanitize(document.getElementById("complaintPhone").value),
    description: sanitize(document.getElementById("complaintDescription").value)
  };

  const fieldMap = {
    name: "complaintName",
    area: "complaintArea",
    address: "complaintAddress",
    issueType: "complaintType",
    email: "complaintEmail",
    phone: "complaintPhone",
    description: "complaintDescription"
  };

  let valid = true;

  Object.entries(values).forEach(([key, value]) => {
    if (!value) {
      showFieldError(fieldMap[key], "This field is required.");
      valid = false;
    }
  });

  if (values.email && !validateEmail(values.email)) {
    showFieldError("complaintEmail", "Enter a valid email address.");
    valid = false;
  }

  if (values.phone && !validatePhone(values.phone)) {
    showFieldError("complaintPhone", "Phone number must be exactly 10 digits.");
    valid = false;
  }

  if (!valid) {
    showToast("Please fix the complaint form errors.", "error");
    return;
  }

  setButtonLoading(button, true);

  setTimeout(() => {
    const complaints = getComplaints();
    const currentUser = getCurrentUser();
    const complaint = {
      id: generateComplaintId(),
      ...values,
      status: "Pending",
      createdAt: new Date().toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short"
      }),
      userEmail: currentUser?.email || values.email
    };

    complaints.unshift(complaint);
    localStorage.setItem(COMPLAINTS_KEY, JSON.stringify(complaints));

    complaintForm.reset();
    prefillComplaintForm();
    renderDashboard();
    setButtonLoading(button, false);
    openSuccessModal(complaint.id);
    showToast(`Complaint ${complaint.id} submitted successfully.`);
  }, 850);
}

function handleTrack(event) {
  event.preventDefault();
  const query = sanitize(document.getElementById("trackQuery").value.toLowerCase());

  if (!query) {
    showToast("Enter complaint ID, phone, or email to search.", "error");
    return;
  }

  const matches = getComplaints().filter((complaint) =>
    complaint.id.toLowerCase() === query ||
    complaint.phone === query ||
    complaint.email.toLowerCase() === query
  );

  trackResults.innerHTML = matches.length
    ? matches.map((complaint) => renderComplaintCard(complaint, false)).join("")
    : '<div class="empty-state">No complaint found for the entered details.</div>';
}

function renderDashboard() {
  const user = getCurrentUser();
  const complaints = getComplaints();

  updateNavMenu(user);

  if (!user) {
    welcomeUser.textContent = "No user logged in";
    userMeta.textContent = "Login to view your profile and complaint history.";
    profileMeta.innerHTML = '<div class="empty-state">Profile details will appear here after login.</div>';
    historyList.innerHTML = '<div class="empty-state">Your complaint cards will appear here after login.</div>';
    adminSection.style.display = "none";
    return;
  }

  welcomeUser.textContent = user.name;
  userMeta.textContent = user.isAdmin ? "Logged in as portal administrator" : user.email;

  profileMeta.innerHTML = `
    <div class="profile-meta-card">
      <span>Name</span>
      <strong>${user.name}</strong>
    </div>
    <div class="profile-meta-card">
      <span>Email</span>
      <strong>${user.email}</strong>
    </div>
    <div class="profile-meta-card">
      <span>Phone</span>
      <strong>${user.phone}</strong>
    </div>
    <div class="profile-meta-card">
      <span>Role</span>
      <strong>${user.isAdmin ? "Admin" : "Citizen"}</strong>
    </div>
  `;

  const owned = user.isAdmin
    ? complaints
    : complaints.filter((complaint) => complaint.userEmail === user.email);

  const filtered = state.filter === "All"
    ? owned
    : owned.filter((complaint) => complaint.status === state.filter);

  historyList.innerHTML = filtered.length
    ? filtered.map((complaint) => renderComplaintCard(complaint, true)).join("")
    : `<div class="empty-state">${state.filter === "All" ? "No complaints submitted yet." : `No ${state.filter.toLowerCase()} complaints found.`}</div>`;

  if (user.isAdmin) {
    adminSection.style.display = "block";
    renderAdminComplaints(complaints);
  } else {
    adminSection.style.display = "none";
  }
}

function renderAdminComplaints(complaints) {
  adminComplaints.innerHTML = complaints.length
    ? complaints.map((complaint) => `
      <article class="result-card">
        <div class="card-head">
          <h3>${complaint.id}</h3>
          <span class="status-label ${statusClass(complaint.status)}">${complaint.status}</span>
        </div>
        <p><strong>${complaint.issueType}</strong> in ${complaint.area}</p>
        <p>${complaint.description}</p>
        <div class="result-meta">
          <span class="tag"><i class="fa-regular fa-user"></i> ${complaint.name}</span>
          <span class="tag"><i class="fa-solid fa-phone"></i> ${complaint.phone}</span>
        </div>
        <select class="status-select" data-id="${complaint.id}">
          ${["Pending", "In Progress", "Resolved"].map((status) => `
            <option value="${status}" ${complaint.status === status ? "selected" : ""}>${status}</option>
          `).join("")}
        </select>
      </article>
    `).join("")
    : '<div class="empty-state">No complaints available for admin review.</div>';

  document.querySelectorAll(".status-select").forEach((select) => {
    select.addEventListener("change", (event) => {
      updateComplaintStatus(event.target.dataset.id, event.target.value);
    });
  });
}

function updateComplaintStatus(id, status) {
  const updated = getComplaints().map((complaint) =>
    complaint.id === id ? { ...complaint, status } : complaint
  );
  localStorage.setItem(COMPLAINTS_KEY, JSON.stringify(updated));
  renderDashboard();
  showToast(`Complaint ${id} updated to ${status}.`);
}

function statusClass(status) {
  const map = {
    "Pending": "pending",
    "In Progress": "in-progress",
    "Resolved": "resolved"
  };
  return map[status] || "pending";
}

function renderComplaintCard(complaint, includePhone) {
  return `
    <article class="result-card">
      <div class="card-head">
        <h3>${complaint.issueType}</h3>
        <span class="status-label ${statusClass(complaint.status)}">${complaint.status}</span>
      </div>
      <p><strong>Complaint ID:</strong> ${complaint.id}</p>
      <p><strong>Area:</strong> ${complaint.area}</p>
      <p><strong>Address:</strong> ${complaint.address}</p>
      <p>${complaint.description}</p>
      <div class="result-meta">
        <span class="tag"><i class="fa-regular fa-clock"></i> ${complaint.createdAt}</span>
        ${includePhone ? `<span class="tag"><i class="fa-solid fa-phone"></i> ${complaint.phone}</span>` : ""}
      </div>
    </article>
  `;
}

function updateNavMenu(user) {
  const navMenu = document.getElementById("navMenu");

  // Remove all previously injected auth items
  navMenu.querySelectorAll(".nav-auth-item").forEach((el) => el.remove());

  if (user) {
    const logoutLink = document.createElement("a");
    logoutLink.href = "#";
    logoutLink.className = "nav-auth-item";
    logoutLink.innerHTML = '<i class="fa-solid fa-right-from-bracket"></i> Logout';
    logoutLink.addEventListener("click", (e) => {
      e.preventDefault();
      handleLogout();
    });
    navMenu.appendChild(logoutLink);
  } else {
    const loginLink = document.createElement("a");
    loginLink.href = "#auth";
    loginLink.className = "nav-auth-item";
    loginLink.textContent = "Login";
    navMenu.appendChild(loginLink);

    const signupLink = document.createElement("a");
    signupLink.href = "#auth";
    signupLink.className = "nav-auth-item";
    signupLink.textContent = "Signup";
    navMenu.appendChild(signupLink);
  }
}

function prefillComplaintForm() {
  const user = getCurrentUser();
  document.getElementById("complaintName").value = user?.name || "";
  document.getElementById("complaintEmail").value = user?.email || "";
  document.getElementById("complaintPhone").value = user?.phone || "";
}

function generateComplaintId() {
  const randomPart = createRandomToken();
  return `LWC-${new Date().getFullYear()}-${randomPart}`;
}

function createRandomToken() {
  if (window.crypto?.getRandomValues) {
    const array = new Uint32Array(1);
    window.crypto.getRandomValues(array);
    return array[0].toString(36).slice(0, 6).toUpperCase();
  }
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

function openSuccessModal(id) {
  successComplaintId.textContent = id;
  successModal.classList.add("show");
  successModal.setAttribute("aria-hidden", "false");
}

function closeSuccessModal() {
  successModal.classList.remove("show");
  successModal.setAttribute("aria-hidden", "true");
}

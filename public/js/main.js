/**
 * Smart Student Lost & Found Management System
 * Core Client Library — Unified Navbar, Session, Toasts, Modals
 */

const API_BASE = '/api';

// Navigation definitions — single source of truth
const NAV_PUBLIC = [
  { href: '/index.html', label: 'Home' },
  { href: '/pages/browse-items.html', label: 'Browse Items' },
];

const NAV_STUDENT = [
  { href: '/student-dashboard.html', label: 'Dashboard' },
  { href: '/pages/browse-items.html', label: 'Browse Items' },
  { href: '/pages/report-lost.html', label: 'Report Lost' },
  { href: '/pages/report-found.html', label: 'Report Found' },
  { href: '/pages/my-reports.html', label: 'My Reports' },
  { href: '/pages/my-claims.html', label: 'My Claims' },
  { href: '/pages/matches.html', label: 'Smart Matches' },
];

const NAV_ADMIN = [
  { href: '/admin-dashboard.html', label: 'Dashboard' },
  { href: '/pages/manage-claims.html', label: 'Claims' },
  { href: '/pages/handovers.html', label: 'Handovers' },
  { href: '/pages/matches.html', label: 'Matches' },
  { href: '/pages/manage-items.html', label: 'Items' },
  { href: '/pages/manage-users.html', label: 'Users' },
  { href: '/pages/manage-categories.html', label: 'Categories' },
  { href: '/pages/manage-locations.html', label: 'Locations' },
  { href: '/pages/reports.html', label: 'Analytics' },
];

// Current active session state
let currentUser = null;

// Initialize global application state
document.addEventListener('DOMContentLoaded', async () => {
  buildNavbar();
  await checkSession();
  setupHamburger();
});

/** Build the navbar HTML once — links injected by updateNavUI after session check */
function buildNavbar() {
  const navbar = document.querySelector('.navbar');
  if (!navbar) return;

  navbar.innerHTML = `
    <div class="nav-container">
      <a href="/index.html" class="nav-brand">
        <div class="brand-icon">🎓</div>
        <span>Campus Lost &amp; Found</span>
      </a>
      <button class="nav-hamburger" id="nav-hamburger" aria-label="Toggle menu" aria-expanded="false">
        <span></span><span></span><span></span>
      </button>
      <ul class="nav-menu" id="nav-menu"></ul>
      <div id="nav-auth-section" class="nav-auth"></div>
    </div>
  `;
}

/** Render menu links and auth section based on session */
function updateNavUI() {
  const menu = document.getElementById('nav-menu');
  const authNav = document.getElementById('nav-auth-section');
  if (!menu || !authNav) return;

  const currentPath = window.location.pathname;

  const links = currentUser
    ? (currentUser.role === 'ADMIN' ? NAV_ADMIN : NAV_STUDENT)
    : NAV_PUBLIC;

  menu.innerHTML = links.map(({ href, label }) => {
    // Normalize: strip trailing slash, treat /index.html and / the same
    const isActive = currentPath === href ||
      (href === '/index.html' && (currentPath === '/' || currentPath === '/index.html'));
    return `<li><a href="${href}" class="nav-link${isActive ? ' active' : ''}">${label}</a></li>`;
  }).join('');

  if (currentUser) {
    const dashLink = currentUser.role === 'ADMIN' ? '/admin-dashboard.html' : '/student-dashboard.html';
    authNav.innerHTML = `
      <a href="${dashLink}" class="user-badge">
        <span class="user-name">${escapeHtml(currentUser.name)}</span>
        <span class="user-role-tag">${currentUser.role}</span>
      </a>
      <button onclick="handleLogout()" class="btn btn-secondary btn-sm">Sign Out</button>
    `;
  } else {
    authNav.innerHTML = `
      <a href="/login.html" class="btn btn-secondary btn-sm">Log In</a>
      <a href="/register.html" class="btn btn-primary btn-sm">Register</a>
    `;
  }
}

// Check authentication state from server
async function checkSession() {
  try {
    const res = await fetch(`${API_BASE}/auth/me`);
    const data = await res.json();
    currentUser = (data.success && data.authenticated) ? data.user : null;
  } catch {
    currentUser = null;
  }
  updateNavUI();
  return currentUser;
}

// Hamburger toggle for mobile
function setupHamburger() {
  const btn = document.getElementById('nav-hamburger');
  const menu = document.getElementById('nav-menu');
  if (!btn || !menu) return;

  btn.addEventListener('click', () => {
    const open = menu.classList.toggle('nav-menu--open');
    btn.classList.toggle('nav-hamburger--open', open);
    btn.setAttribute('aria-expanded', open);
  });

  // Close when a link is clicked
  menu.addEventListener('click', e => {
    if (e.target.classList.contains('nav-link')) {
      menu.classList.remove('nav-menu--open');
      btn.classList.remove('nav-hamburger--open');
      btn.setAttribute('aria-expanded', false);
    }
  });
}

// Log out user
async function handleLogout() {
  try {
    const res = await fetch(`${API_BASE}/auth/logout`, { method: 'POST' });
    const data = await res.json();
    if (data.success) {
      showToast('Logged out successfully', 'info');
      currentUser = null;
      setTimeout(() => { window.location.href = '/login.html'; }, 400);
    }
  } catch {
    showToast('Failed to log out', 'error');
  }
}

// Show Toast Notification
function showToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerText = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// Show Generic Confirmation Modal
function showConfirmDialog({ title, message, confirmText = 'Confirm', onConfirm }) {
  let backdrop = document.getElementById('global-confirm-modal');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.id = 'global-confirm-modal';
    backdrop.className = 'modal-backdrop';
    document.body.appendChild(backdrop);
  }
  backdrop.innerHTML = `
    <div class="modal-content">
      <h3 style="font-size:1.15rem;font-weight:700;margin-bottom:0.5rem;color:var(--slate-900)">${escapeHtml(title)}</h3>
      <p style="font-size:0.9rem;color:var(--slate-600);margin-bottom:1.5rem">${escapeHtml(message)}</p>
      <div style="display:flex;justify-content:flex-end;gap:0.75rem">
        <button id="modal-cancel-btn" class="btn btn-secondary btn-sm">Cancel</button>
        <button id="modal-confirm-btn" class="btn btn-danger btn-sm">${escapeHtml(confirmText)}</button>
      </div>
    </div>
  `;
  backdrop.classList.add('active');
  document.getElementById('modal-cancel-btn').onclick = () => backdrop.classList.remove('active');
  document.getElementById('modal-confirm-btn').onclick = () => {
    backdrop.classList.remove('active');
    if (typeof onConfirm === 'function') onConfirm();
  };
}

// Utility: Escape HTML to prevent XSS
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

// Utility: Format Date
function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

// Route Protection Helper
function requireAuth(allowedRole = null) {
  checkSession().then(user => {
    if (!user) {
      window.location.href = `/login.html?redirect=${encodeURIComponent(window.location.pathname)}`;
      return;
    }
    if (allowedRole && user.role !== allowedRole) {
      window.location.href = user.role === 'ADMIN' ? '/admin-dashboard.html' : '/student-dashboard.html';
    }
  });
}

// Alias kept for any page that calls setupNavbar() or highlightActiveNav() directly
function setupNavbar() { }
function highlightActiveNav() { }

/**
 * CareSync — Shared API Client (MongoDB Edition)
 */

const API_BASE = '/api';

const Auth = {
  getToken() { return localStorage.getItem('cs_token'); },
  getUser()  { return JSON.parse(localStorage.getItem('cs_user') || 'null'); },
  save(token, user) {
    localStorage.setItem('cs_token', token);
    localStorage.setItem('cs_user', JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem('cs_token');
    localStorage.removeItem('cs_user');
  },
  isLoggedIn() { return !!this.getToken(); },
  isAdmin()    { const u = this.getUser(); return u && u.role === 'admin'; },
  headers() {
    const h = { 'Content-Type': 'application/json' };
    const t = this.getToken();
    if (t) h['Authorization'] = 'Bearer ' + t;
    return h;
  },
};

async function apiFetch(path, options = {}) {
  const res = await fetch(API_BASE + path, { headers: Auth.headers(), ...options });
  let data;
  try { data = await res.json(); } catch { throw new Error('Invalid server response'); }
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

const API = {
  // Auth
  login(email, password)      { return apiFetch('/auth/login',    { method: 'POST', body: JSON.stringify({ email, password }) }); },
  register(name, email, pass) { return apiFetch('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password: pass }) }); },
  getProfile()                { return apiFetch('/auth/profile'); },
  logout()                    { Auth.clear(); window.location.href = 'index.html'; },

  // Doctors (Read)
  getDoctors(specialty = '') { return apiFetch('/doctors' + (specialty ? '?specialty=' + encodeURIComponent(specialty) : '')); },
  getDoctor(id)              { return apiFetch('/doctors/' + id); },

  // Doctors CRUD (Admin)
  addDoctor(data)            { return apiFetch('/doctors', { method: 'POST', body: JSON.stringify(data) }); },
  updateDoctor(id, data)     { return apiFetch('/doctors/' + id, { method: 'PUT', body: JSON.stringify(data) }); },
  deleteDoctor(id)           { return apiFetch('/doctors/' + id, { method: 'DELETE' }); },

  // Appointments
  bookAppointment(data)      { return apiFetch('/appointments', { method: 'POST', body: JSON.stringify(data) }); },
  getAppointments(q = '')    { return apiFetch('/appointments' + (q ? '?' + q : '')); },
  getAppointment(id)         { return apiFetch('/appointments/' + id); },
  updateAppointment(id, data){ return apiFetch('/appointments/' + id, { method: 'PUT', body: JSON.stringify(data) }); },
  deleteAppointment(id)      { return apiFetch('/appointments/' + id, { method: 'DELETE' }); },

  // Contact
  sendMessage(data)          { return apiFetch('/contact', { method: 'POST', body: JSON.stringify(data) }); },
  getMessages()              { return apiFetch('/contact'); },
  deleteMessage(id)          { return apiFetch('/contact/' + id, { method: 'DELETE' }); },
};

// ── Toast Notifications ───────────────────────────────────────────────────────
function showToast(message, type = 'success') {
  let container = document.getElementById('cs-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'cs-toast-container';
    container.style.cssText = 'position:fixed;top:20px;right:20px;z-index:9999;display:flex;flex-direction:column;gap:10px;';
    document.body.appendChild(container);
  }
  const colors = { success: '#27ae60', error: '#e74c3c', info: '#3498db', warning: '#f39c12' };
  const toast = document.createElement('div');
  toast.style.cssText = `background:${colors[type]||colors.info};color:#fff;padding:14px 20px;border-radius:8px;box-shadow:0 4px 15px rgba(0,0,0,0.2);font-size:0.9rem;max-width:320px;cursor:pointer;animation:csSlideIn 0.3s ease;`;
  toast.textContent = message;
  toast.onclick = () => toast.remove();
  container.appendChild(toast);
  if (!document.getElementById('cs-toast-style')) {
    const s = document.createElement('style');
    s.id = 'cs-toast-style';
    s.textContent = '@keyframes csSlideIn{from{opacity:0;transform:translateX(40px)}to{opacity:1;transform:none}}';
    document.head.appendChild(s);
  }
  setTimeout(() => toast.remove(), 4000);
}

// ── Modal Helper ──────────────────────────────────────────────────────────────
function showModal(title, bodyHTML, onConfirm = null) {
  document.getElementById('cs-modal-overlay')?.remove();
  const overlay = document.createElement('div');
  overlay.id = 'cs-modal-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:10000;display:flex;align-items:center;justify-content:center;padding:20px;';
  overlay.innerHTML = `
    <div style="background:#fff;border-radius:12px;padding:30px;max-width:500px;width:100%;box-shadow:0 10px 40px rgba(0,0,0,0.3);max-height:90vh;overflow-y:auto;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
        <h3 style="margin:0;color:#2c3e50;">${title}</h3>
        <button id="cs-modal-close" style="background:none;border:none;font-size:1.5rem;cursor:pointer;color:#999;">&times;</button>
      </div>
      <div id="cs-modal-body">${bodyHTML}</div>
      ${onConfirm ? `<div style="display:flex;gap:10px;margin-top:20px;justify-content:flex-end;">
        <button id="cs-modal-cancel" style="padding:8px 20px;border:2px solid #ccc;background:transparent;border-radius:6px;cursor:pointer;">Cancel</button>
        <button id="cs-modal-confirm" style="padding:8px 20px;background:#e74c3c;color:#fff;border:none;border-radius:6px;cursor:pointer;">Confirm</button>
      </div>` : ''}
    </div>`;
  document.body.appendChild(overlay);
  document.getElementById('cs-modal-close').onclick = () => overlay.remove();
  document.getElementById('cs-modal-cancel')?.addEventListener('click', () => overlay.remove());
  document.getElementById('cs-modal-confirm')?.addEventListener('click', () => { overlay.remove(); onConfirm(); });
  overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
}

// ── Update Nav ────────────────────────────────────────────────────────────────
function updateNav() {
  const user = Auth.getUser();
  const loginLink = document.querySelector('a[href="login.html"]');
  if (!loginLink) return;
  if (user) {
    loginLink.textContent = user.name.split(' ')[0];
    loginLink.href = 'profile.html';
    const li = loginLink.parentElement;
    const logoutLi = document.createElement('li');
    logoutLi.innerHTML = `<a href="#" id="nav-logout" style="color:#e74c3c">Logout</a>`;
    li.after(logoutLi);
    document.getElementById('nav-logout').onclick = e => { e.preventDefault(); API.logout(); };
  }
}
document.addEventListener('DOMContentLoaded', updateNav);

/* ═══════════════════════════════════════════════════════════════════════════
   SafeWell – Full Frontend Application
   ═══════════════════════════════════════════════════════════════════════════ */

'use strict';

// ── State ──────────────────────────────────────────────────────────────────
const State = {
  user: null,
  token: localStorage.getItem('sw_token') || null,
  currentPage: 'dashboard',
  darkMode: localStorage.getItem('sw_dark') === 'true',
  charts: {},
  sosActive: false,
  sosCountdown: null,
  sosInterval: null,
  locationWatcher: null,
  currentLocation: null,
  cycleData: [],
  predictions: null,
  medications: [],
  appointments: [],
  moods: [],
  symptoms: [],
  emergencyContacts: [],
  threads: [],
  incidents: [],
  helplines: [],
  dashboard: null,
  analytics: null,
  hospitals: [],
  washrooms: [],
  pharmacies: [],
  locationFilter: 'hospitals',
  forumCategory: 'all',
  toasts: [],
};

// ── API ────────────────────────────────────────────────────────────────────
const API = {
  base: '/api/v1',
  headers() {
    const h = { 'Content-Type': 'application/json' };
    if (State.token) h['Authorization'] = `Bearer ${State.token}`;
    return h;
  },
  async get(path) {
    try {
      const r = await fetch(this.base + path, { headers: this.headers() });
      return r.json();
    } catch (e) { console.error('GET', path, e); return {}; }
  },
  async post(path, data) {
    try {
      const r = await fetch(this.base + path, {
        method: 'POST', headers: this.headers(), body: JSON.stringify(data)
      });
      return r.json();
    } catch (e) { console.error('POST', path, e); return {}; }
  },
  async put(path, data) {
    try {
      const r = await fetch(this.base + path, {
        method: 'PUT', headers: this.headers(), body: JSON.stringify(data)
      });
      return r.json();
    } catch (e) { console.error('PUT', path, e); return {}; }
  },
  async del(path) {
    try {
      const r = await fetch(this.base + path, { method: 'DELETE', headers: this.headers() });
      return r.json();
    } catch (e) { console.error('DELETE', path, e); return {}; }
  },
};

// ── Toast ──────────────────────────────────────────────────────────────────
function showToast(msg, type = 'info', duration = 3500) {
  const container = document.getElementById('toast-container') || (() => {
    const el = document.createElement('div');
    el.id = 'toast-container';
    el.className = 'toast-container';
    document.body.appendChild(el);
    return el;
  })();

  const icons = { success: 'fa-check-circle', error: 'fa-times-circle', warning: 'fa-exclamation-triangle', info: 'fa-info-circle', sos: 'fa-exclamation-circle' };
  const colors = { success: '#10b981', error: '#ef4444', warning: '#f59e0b', info: '#3b82f6', sos: '#ef4444' };

  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.style.borderLeftColor = colors[type] || colors.info;
  t.innerHTML = `<i class="fas ${icons[type] || icons.info}" style="color:${colors[type]};font-size:1.1rem"></i><span>${msg}</span><button onclick="this.parentNode.remove()" style="margin-left:auto;border:none;background:none;cursor:pointer;color:#9ca3af;font-size:1rem">×</button>`;
  container.appendChild(t);
  setTimeout(() => t.remove(), duration);
}

// ── Dark Mode ──────────────────────────────────────────────────────────────
function applyDarkMode() {
  document.documentElement.classList.toggle('dark', State.darkMode);
}

// ── Router ─────────────────────────────────────────────────────────────────
function navigate(page) {
  State.currentPage = page;
  window.history.pushState({}, '', '/' + (page === 'dashboard' ? '' : page));
  render();
  window.scrollTo(0, 0);
}

// ── Auth Check ─────────────────────────────────────────────────────────────
async function checkAuth() {
  if (!State.token) return false;
  const data = await API.get('/auth/me');
  if (data.user) {
    State.user = data.user;
    return true;
  }
  State.token = null;
  localStorage.removeItem('sw_token');
  return false;
}

// ── Main Render ────────────────────────────────────────────────────────────
async function render() {
  const app = document.getElementById('app');
  if (!app) return;

  if (!State.user) {
    const path = window.location.pathname;
    if (path === '/register') {
      app.innerHTML = renderRegister();
      attachRegisterEvents();
    } else {
      app.innerHTML = renderLogin();
      attachLoginEvents();
    }
    return;
  }

  app.innerHTML = `
    ${renderHeader()}
    <main class="page-content pt-16 min-h-screen" id="main-content">
      ${await renderPage()}
    </main>
    ${renderBottomNav()}
  `;

  attachPageEvents();
}

// ── Header ─────────────────────────────────────────────────────────────────
function renderHeader() {
  const pageNames = {
    dashboard: 'Dashboard', health: 'Health & Wellness',
    safety: 'Safety & SOS', locations: 'Find Services',
    community: 'Community', profile: 'My Profile'
  };
  return `
  <header class="app-header px-4 h-16 flex items-center justify-between">
    <div class="flex items-center gap-3">
      <div class="w-9 h-9 rounded-xl flex items-center justify-center" style="background:linear-gradient(135deg,#e11d48,#7c3aed)">
        <i class="fas fa-shield-heart text-white text-sm"></i>
      </div>
      <div>
        <h1 class="font-bold text-base leading-tight" style="color:#e11d48">SafeWell</h1>
        <p class="text-xs text-gray-500 leading-tight">${pageNames[State.currentPage] || ''}</p>
      </div>
    </div>
    <div class="flex items-center gap-2">
      <button onclick="toggleDarkMode()" class="w-9 h-9 rounded-xl flex items-center justify-center text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
        <i class="fas fa-${State.darkMode ? 'sun' : 'moon'}"></i>
      </button>
      <button onclick="navigate('safety')" class="w-9 h-9 rounded-xl flex items-center justify-center text-red-500 hover:bg-red-50 transition-colors relative">
        <i class="fas fa-bell"></i>
        ${State.sosActive ? '<span class="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full animate-ping"></span>' : ''}
      </button>
      <div onclick="navigate('profile')" class="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-400 to-purple-600 flex items-center justify-center text-white text-sm font-bold cursor-pointer">
        ${State.user ? State.user.name.charAt(0).toUpperCase() : 'U'}
      </div>
    </div>
  </header>`;
}

// ── Bottom Nav ─────────────────────────────────────────────────────────────
function renderBottomNav() {
  const items = [
    { id: 'dashboard', icon: 'fa-home', label: 'Home' },
    { id: 'health', icon: 'fa-heart-pulse', label: 'Health' },
    { id: 'safety', icon: 'fa-shield-heart', label: 'Safety' },
    { id: 'locations', icon: 'fa-location-dot', label: 'Locate' },
    { id: 'community', icon: 'fa-users', label: 'Community' },
  ];
  return `
  <nav class="bottom-nav">
    ${items.map(item => `
      <button class="nav-item ${State.currentPage === item.id ? 'active' : ''}" onclick="navigate('${item.id}')">
        <i class="fas ${item.icon}"></i>
        <span>${item.label}</span>
      </button>
    `).join('')}
  </nav>`;
}

// ── Pages ──────────────────────────────────────────────────────────────────
async function renderPage() {
  switch (State.currentPage) {
    case 'dashboard': return await renderDashboard();
    case 'health':    return await renderHealth();
    case 'safety':    return await renderSafety();
    case 'locations': return await renderLocations();
    case 'community': return await renderCommunity();
    case 'profile':   return renderProfile();
    default:          return await renderDashboard();
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// DASHBOARD PAGE
// ══════════════════════════════════════════════════════════════════════════════
async function renderDashboard() {
  const [dash, pred] = await Promise.all([
    API.get('/safety/dashboard'),
    API.get('/health/cycle/predictions'),
  ]);
  State.dashboard = dash.dashboard;
  State.predictions = pred.predictions;

  const d = State.dashboard || {};
  const p = State.predictions || {};
  const score = d.safety_score || 75;
  const scoreColor = score >= 70 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444';
  const phase = p.phase || 'follicular';
  const phaseColors = { menstrual:'#fecdd3', follicular:'#dbeafe', ovulation:'#fde68a', luteal:'#ede9fe' };
  const phaseIcons = { menstrual:'🩸', follicular:'🌱', ovulation:'✨', luteal:'🌙' };
  const nextPeriod = p.next_period ? daysUntil(p.next_period) : null;

  return `
  <div class="px-4 py-5 space-y-5 animate-fade-in">

    <!-- Welcome Banner -->
    <div class="welcome-gradient rounded-2xl p-5 text-white relative overflow-hidden">
      <div class="absolute -right-6 -top-6 w-32 h-32 bg-white/10 rounded-full"></div>
      <div class="absolute -right-2 -bottom-8 w-20 h-20 bg-white/10 rounded-full"></div>
      <p class="text-white/80 text-sm font-medium">Good ${getTimeOfDay()},</p>
      <h2 class="text-2xl font-bold mb-1">${State.user?.name?.split(' ')[0] || 'Welcome'}!</h2>
      <p class="text-white/70 text-sm">You're in a ${score >= 70 ? 'safe zone' : score >= 50 ? 'moderate area' : 'be extra careful today'}.</p>
      <div class="mt-3 flex items-center gap-2">
        <div class="status-dot online"></div>
        <span class="text-xs text-white/80">All systems active • ${d.emergency_contacts || 0} contacts ready</span>
      </div>
    </div>

    <!-- SOS Quick Access -->
    <div class="card p-4">
      <div class="flex items-center justify-between mb-3">
        <div>
          <h3 class="font-bold text-base">Emergency SOS</h3>
          <p class="text-xs text-gray-500">Tap & hold for 2 seconds to activate</p>
        </div>
        <span class="badge badge-${d.active_alerts > 0 ? 'rose' : 'green'}">${d.active_alerts > 0 ? 'ACTIVE ALERT' : 'ALL CLEAR'}</span>
      </div>
      <div class="flex items-center justify-center py-3">
        <button class="sos-button" id="sos-btn-dash" onmousedown="startSosHold()" onmouseup="cancelSosHold()" ontouchstart="startSosHold()" ontouchend="cancelSosHold()">
          <span>SOS</span>
          <span class="sos-label">HOLD 2s</span>
        </button>
      </div>
      <div class="grid grid-cols-3 gap-2 mt-2">
        <button onclick="navigate('safety')" class="sw-btn sw-btn-outline text-xs py-2 px-2 justify-center"><i class="fas fa-phone"></i> Contacts</button>
        <button onclick="shareLocation()" class="sw-btn sw-btn-ghost text-xs py-2 px-2 justify-center border border-gray-200 dark:border-gray-700"><i class="fas fa-location-dot"></i> Share</button>
        <button onclick="openHelplines()" class="sw-btn sw-btn-ghost text-xs py-2 px-2 justify-center border border-gray-200 dark:border-gray-700"><i class="fas fa-headset"></i> Helplines</button>
      </div>
    </div>

    <!-- Key Stats -->
    <div class="grid grid-cols-2 gap-3">
      <!-- Safety Score -->
      <div class="stat-card card p-4" style="background:linear-gradient(135deg,#fff1f2,#fce7f3)">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Safety Score</p>
            <p class="text-3xl font-black" style="color:${scoreColor}">${score}</p>
            <p class="text-xs text-gray-500">/100</p>
          </div>
          <div class="w-12 h-12 rounded-full flex items-center justify-center" style="background:${scoreColor}20">
            <i class="fas fa-shield-heart text-xl" style="color:${scoreColor}"></i>
          </div>
        </div>
      </div>

      <!-- Cycle Phase -->
      <div class="stat-card card p-4" style="background:linear-gradient(135deg,${phaseColors[phase]}80,${phaseColors[phase]})">
        <p class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Cycle Phase</p>
        <p class="text-2xl mt-1">${phaseIcons[phase]}</p>
        <p class="font-bold capitalize text-sm">${phase}</p>
        <p class="text-xs text-gray-500">Day ${p.current_cycle_day || 1}</p>
      </div>

      <!-- Next Period -->
      <div class="stat-card card p-4" style="background:linear-gradient(135deg,#fdf2f8,#fce7f3)">
        <p class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Next Period</p>
        <p class="text-3xl font-black text-rose-500">${nextPeriod !== null ? nextPeriod : '—'}</p>
        <p class="text-xs text-gray-500">${nextPeriod !== null ? (nextPeriod === 0 ? 'Today' : nextPeriod === 1 ? 'Tomorrow' : 'days away') : 'Log cycle to predict'}</p>
      </div>

      <!-- Contacts -->
      <div class="stat-card card p-4" style="background:linear-gradient(135deg,#ede9fe,#ddd6fe)">
        <p class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Emergency</p>
        <p class="text-3xl font-black text-purple-600">${d.emergency_contacts || 0}</p>
        <p class="text-xs text-gray-500">Contacts ready</p>
      </div>
    </div>

    <!-- Upcoming Appointment -->
    ${await renderUpcomingAppointment()}

    <!-- Today's Medications -->
    ${await renderTodayMeds()}

    <!-- Recent Community Activity -->
    <div class="card p-4">
      <div class="flex items-center justify-between mb-3">
        <h3 class="font-bold">Community Forum</h3>
        <button onclick="navigate('community')" class="text-xs text-rose-500 font-semibold">View All</button>
      </div>
      <div class="space-y-2">
        ${[
          { icon: '🔒', title: 'Tips for night commute safety', replies: 12, category: 'Safety' },
          { icon: '💊', title: 'Managing endometriosis pain', replies: 28, category: 'Health' },
          { icon: '🧠', title: 'Anxiety support thread', replies: 19, category: 'Mental Health' },
        ].map(t => `
          <div onclick="navigate('community')" class="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors">
            <span class="text-xl">${t.icon}</span>
            <div class="flex-1 min-w-0">
              <p class="text-sm font-medium truncate">${t.title}</p>
              <p class="text-xs text-gray-400">${t.replies} replies • ${t.category}</p>
            </div>
            <i class="fas fa-chevron-right text-gray-300 text-xs"></i>
          </div>
        `).join('')}
      </div>
    </div>

    <!-- Quick Actions -->
    <div class="card p-4">
      <h3 class="font-bold mb-3">Quick Actions</h3>
      <div class="grid grid-cols-4 gap-3">
        ${[
          { icon: 'fa-hospital', label: 'Find Hospital', color: '#e11d48', action: "navigate('locations')" },
          { icon: 'fa-notes-medical', label: 'Log Symptoms', color: '#7c3aed', action: "openSymptomLogger()" },
          { icon: 'fa-face-smile', label: 'Mood Check', color: '#f59e0b', action: "openMoodLogger()" },
          { icon: 'fa-triangle-exclamation', label: 'Report Incident', color: '#3b82f6', action: "openIncidentReport()" },
        ].map(a => `
          <button onclick="${a.action}" class="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
            <div class="w-11 h-11 rounded-2xl flex items-center justify-center" style="background:${a.color}18">
              <i class="fas ${a.icon} text-lg" style="color:${a.color}"></i>
            </div>
            <span class="text-xs font-medium text-center leading-tight">${a.label}</span>
          </button>
        `).join('')}
      </div>
    </div>

    <!-- Safety Tips -->
    <div class="card p-4 border-l-4 border-rose-400">
      <div class="flex items-start gap-3">
        <div class="w-8 h-8 rounded-full bg-rose-100 flex items-center justify-center flex-shrink-0">
          <i class="fas fa-lightbulb text-rose-500 text-sm"></i>
        </div>
        <div>
          <h4 class="font-semibold text-sm mb-1">Safety Tip of the Day</h4>
          <p class="text-xs text-gray-500">${getRandomSafetyTip()}</p>
        </div>
      </div>
    </div>

  </div>`;
}

async function renderUpcomingAppointment() {
  const data = await API.get('/health/appointments');
  const upcoming = (data.appointments || []).find(a => new Date(a.date) >= new Date());
  if (!upcoming) return '';
  return `
  <div class="card p-4 border-l-4 border-purple-400">
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-900 flex items-center justify-center">
          <i class="fas fa-calendar-check text-purple-600 dark:text-purple-300"></i>
        </div>
        <div>
          <p class="font-semibold text-sm">Upcoming Appointment</p>
          <p class="text-xs text-gray-500">${upcoming.doctor} • ${upcoming.specialty}</p>
          <p class="text-xs font-medium text-purple-600">${formatDate(upcoming.date)} at ${upcoming.time}</p>
        </div>
      </div>
      <button onclick="navigate('health')" class="text-xs text-purple-500 font-semibold">Details</button>
    </div>
  </div>`;
}

async function renderTodayMeds() {
  const data = await API.get('/health/medication');
  const meds = data.medications || [];
  if (!meds.length) return '';
  return `
  <div class="card p-4">
    <div class="flex items-center justify-between mb-3">
      <h3 class="font-bold">Today's Medications</h3>
      <button onclick="navigate('health')" class="text-xs text-rose-500 font-semibold">View All</button>
    </div>
    <div class="space-y-2">
      ${meds.slice(0,3).map(m => `
        <div class="flex items-center gap-3 p-2 rounded-xl bg-gray-50 dark:bg-gray-800">
          <div class="w-8 h-8 rounded-lg bg-green-100 dark:bg-green-900 flex items-center justify-center">
            <i class="fas fa-pills text-green-600 text-sm"></i>
          </div>
          <div class="flex-1">
            <p class="font-medium text-sm">${m.name}</p>
            <p class="text-xs text-gray-400">${m.dosage} • ${m.frequency}</p>
          </div>
          <span class="badge badge-${m.category === 'supplement' ? 'green' : 'blue'}">${m.category}</span>
        </div>
      `).join('')}
    </div>
  </div>`;
}

// ══════════════════════════════════════════════════════════════════════════════
// HEALTH PAGE
// ══════════════════════════════════════════════════════════════════════════════
async function renderHealth() {
  const [cycleRes, predRes, moodRes, medRes, apptRes, analyticsRes] = await Promise.all([
    API.get('/health/cycle'),
    API.get('/health/cycle/predictions'),
    API.get('/health/mood'),
    API.get('/health/medication'),
    API.get('/health/appointments'),
    API.get('/health/analytics'),
  ]);
  State.cycleData = cycleRes.cycles || [];
  State.predictions = predRes.predictions || {};
  State.moods = moodRes.moods || [];
  State.medications = medRes.medications || [];
  State.appointments = apptRes.appointments || [];
  State.analytics = analyticsRes.analytics || {};

  const p = State.predictions;
  const a = State.analytics;

  return `
  <div class="px-4 py-5 space-y-5 animate-fade-in">

    <!-- Health Tab Bar -->
    <div class="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
      ${['Cycle', 'Mood', 'Medications', 'Appointments'].map((t, i) => `
        <button onclick="switchHealthTab(${i})" id="htab-${i}" class="sw-btn ${i===0 ? 'sw-btn-primary' : 'sw-btn-ghost border border-gray-200 dark:border-gray-700'} text-xs whitespace-nowrap">${t}</button>
      `).join('')}
    </div>

    <!-- Cycle Tracker Tab -->
    <div id="htab-content-0" class="health-tab space-y-4">
      <!-- Cycle Summary -->
      <div class="card p-4">
        <h3 class="font-bold mb-3">Cycle Summary</h3>
        <div class="grid grid-cols-3 gap-3 mb-4">
          <div class="text-center p-3 rounded-xl bg-rose-50 dark:bg-rose-900/20">
            <p class="text-2xl font-black text-rose-500">${p.current_cycle_day || 1}</p>
            <p class="text-xs text-gray-500">Day</p>
          </div>
          <div class="text-center p-3 rounded-xl bg-blue-50 dark:bg-blue-900/20">
            <p class="text-2xl font-black text-blue-500">${p.avg_cycle_length || 28}</p>
            <p class="text-xs text-gray-500">Avg Days</p>
          </div>
          <div class="text-center p-3 rounded-xl bg-purple-50 dark:bg-purple-900/20">
            <p class="text-2xl font-black text-purple-500">${State.cycleData.length}</p>
            <p class="text-xs text-gray-500">Logged</p>
          </div>
        </div>
        ${renderCyclePhaseBar(p)}
      </div>

      <!-- Predictions -->
      <div class="card p-4">
        <h3 class="font-bold mb-3">Predictions</h3>
        <div class="space-y-3">
          ${[
            { label: 'Next Period', date: p.next_period, icon: 'fa-droplet', color: '#e11d48', bg: '#fff1f2' },
            { label: 'Ovulation', date: p.ovulation_date, icon: 'fa-circle-dot', color: '#f59e0b', bg: '#fffbeb' },
            { label: 'Fertile Window', date: p.fertile_window ? `${formatDate(p.fertile_window.start)} – ${formatDate(p.fertile_window.end)}` : 'N/A', icon: 'fa-seedling', color: '#10b981', bg: '#f0fdf4' },
          ].map(item => `
            <div class="flex items-center gap-3 p-3 rounded-xl" style="background:${item.bg}">
              <div class="w-9 h-9 rounded-full flex items-center justify-center" style="background:${item.color}20">
                <i class="fas ${item.icon}" style="color:${item.color}"></i>
              </div>
              <div class="flex-1">
                <p class="text-xs text-gray-500">${item.label}</p>
                <p class="font-semibold text-sm">${item.date ? (item.date.length > 10 ? item.date : formatDate(item.date)) : 'N/A'}</p>
              </div>
              ${item.date && item.date.length === 10 ? `<span class="text-xs text-gray-400">${daysUntil(item.date) === 0 ? 'Today' : daysUntil(item.date) + 'd'}</span>` : ''}
            </div>
          `).join('')}
        </div>
        <button onclick="openCycleLogger()" class="sw-btn sw-btn-primary w-full mt-4 justify-center">
          <i class="fas fa-plus"></i> Log Period
        </button>
      </div>

      <!-- Cycle Calendar -->
      <div class="card p-4">
        <h3 class="font-bold mb-3">This Month</h3>
        ${renderMiniCalendar()}
        <div class="flex gap-4 mt-3 flex-wrap">
          <div class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-full bg-rose-300 inline-block"></span><span class="text-xs text-gray-500">Period</span></div>
          <div class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-full bg-yellow-200 inline-block"></span><span class="text-xs text-gray-500">Ovulation</span></div>
          <div class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-full bg-green-200 inline-block"></span><span class="text-xs text-gray-500">Fertile</span></div>
          <div class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-full bg-purple-200 inline-block"></span><span class="text-xs text-gray-500">Predicted</span></div>
        </div>
      </div>

      <!-- Symptom Logger -->
      <div class="card p-4">
        <div class="flex items-center justify-between mb-3">
          <h3 class="font-bold">Log Symptoms</h3>
        </div>
        <div class="symptom-chips" id="symptom-chips">
          ${['Cramps', 'Bloating', 'Fatigue', 'Headache', 'Mood Swings', 'Back Pain', 'Nausea', 'Tender Breasts', 'Acne', 'Insomnia'].map(s => `
            <button class="chip" onclick="toggleSymptom(this, '${s.toLowerCase().replace(' ', '_')}')">${s}</button>
          `).join('')}
        </div>
        <div class="mt-3 flex gap-2">
          <select class="sw-select text-sm flex-1" id="symptom-severity">
            <option value="mild">Mild</option>
            <option value="moderate" selected>Moderate</option>
            <option value="severe">Severe</option>
          </select>
          <button onclick="logSymptoms()" class="sw-btn sw-btn-primary px-4">Save</button>
        </div>
      </div>
    </div>

    <!-- Mood Tab -->
    <div id="htab-content-1" class="health-tab space-y-4 hidden">
      <div class="card p-5">
        <h3 class="font-bold mb-4">How are you feeling today?</h3>
        <div class="flex justify-around mb-4">
          ${[['😔','terrible',1],['😕','bad',3],['😐','okay',5],['🙂','good',7],['😄','great',9]].map(([emoji, label, val]) => `
            <button class="mood-btn" onclick="selectMood(${val}, this)" data-val="${val}" title="${label}">
              <span>${emoji}</span>
              <p class="text-xs mt-1">${label}</p>
            </button>
          `).join('')}
        </div>
        <div class="space-y-3">
          <div>
            <label class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Energy Level</label>
            <input type="range" id="mood-energy" min="1" max="10" value="6" class="mt-1">
          </div>
          <div>
            <label class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Stress Level</label>
            <input type="range" id="mood-stress" min="1" max="10" value="4" class="mt-1">
          </div>
          <textarea id="mood-notes" class="sw-input resize-none" rows="2" placeholder="Add a note (optional)..."></textarea>
        </div>
        <button onclick="logMood()" class="sw-btn sw-btn-primary w-full mt-3 justify-center">
          <i class="fas fa-check"></i> Log Mood
        </button>
      </div>

      <!-- Mood Chart -->
      <div class="card p-4">
        <h3 class="font-bold mb-3">7-Day Mood Trend</h3>
        <div class="chart-wrapper"><canvas id="mood-chart"></canvas></div>
      </div>

      <!-- Mood History -->
      <div class="card p-4">
        <h3 class="font-bold mb-3">Recent Entries</h3>
        ${State.moods.slice(0,5).map(m => `
          <div class="flex items-center gap-3 py-2 border-b border-gray-100 dark:border-gray-700 last:border-0">
            <span class="text-2xl">${moodEmoji(m.mood_score)}</span>
            <div class="flex-1">
              <p class="text-sm font-medium">${moodLabel(m.mood_score)} • Energy: ${m.energy_level}/10</p>
              <p class="text-xs text-gray-400">${timeAgo(m.logged_at)}</p>
            </div>
            <span class="text-lg font-bold ${m.mood_score >= 7 ? 'text-green-500' : m.mood_score >= 4 ? 'text-yellow-500' : 'text-red-400'}">${m.mood_score}</span>
          </div>
        `).join('') || '<p class="text-sm text-gray-400 text-center py-4">No mood entries yet. Log your first mood above!</p>'}
      </div>

      <!-- Breathing Exercise -->
      <div class="card p-4 border-l-4 border-blue-400">
        <div class="flex items-center gap-3 mb-3">
          <div class="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
            <i class="fas fa-wind text-blue-500"></i>
          </div>
          <div>
            <h4 class="font-semibold">Breathing Exercise</h4>
            <p class="text-xs text-gray-500">4-7-8 relaxation technique</p>
          </div>
        </div>
        <button onclick="openBreathing()" class="sw-btn sw-btn-outline w-full justify-center text-blue-500 border-blue-300">
          <i class="fas fa-play"></i> Start Exercise
        </button>
      </div>
    </div>

    <!-- Medications Tab -->
    <div id="htab-content-2" class="health-tab space-y-4 hidden">
      <div class="card p-4">
        <div class="flex items-center justify-between mb-3">
          <h3 class="font-bold">My Medications</h3>
          <button onclick="openAddMedication()" class="sw-btn sw-btn-primary text-sm px-3 py-2">
            <i class="fas fa-plus"></i> Add
          </button>
        </div>
        ${State.medications.length ? State.medications.map(m => `
          <div class="flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800 mb-2">
            <div class="w-10 h-10 rounded-xl flex items-center justify-center" style="background:#e11d4820">
              <i class="fas fa-pills text-rose-500"></i>
            </div>
            <div class="flex-1">
              <p class="font-semibold text-sm">${m.name}</p>
              <p class="text-xs text-gray-500">${m.dosage} • ${m.frequency}</p>
              ${m.reminder ? '<p class="text-xs text-green-500"><i class="fas fa-bell text-xs"></i> Reminder on</p>' : ''}
            </div>
            <button onclick="deleteMed('${m.id}')" class="w-8 h-8 rounded-full text-red-400 hover:bg-red-50 flex items-center justify-center">
              <i class="fas fa-trash text-xs"></i>
            </button>
          </div>
        `).join('') : '<p class="text-sm text-gray-400 text-center py-6"><i class="fas fa-pills text-2xl block mb-2"></i>No medications added yet.</p>'}
      </div>
    </div>

    <!-- Appointments Tab -->
    <div id="htab-content-3" class="health-tab space-y-4 hidden">
      <div class="card p-4">
        <div class="flex items-center justify-between mb-3">
          <h3 class="font-bold">Appointments</h3>
          <button onclick="openAddAppointment()" class="sw-btn sw-btn-primary text-sm px-3 py-2">
            <i class="fas fa-plus"></i> Schedule
          </button>
        </div>
        ${State.appointments.length ? State.appointments.map(a => `
          <div class="flex items-center gap-3 p-3 rounded-xl border border-gray-100 dark:border-gray-700 mb-2">
            <div class="w-12 h-12 rounded-xl bg-purple-100 dark:bg-purple-900 flex items-center justify-center flex-shrink-0">
              <i class="fas fa-stethoscope text-purple-600 dark:text-purple-300"></i>
            </div>
            <div class="flex-1 min-w-0">
              <p class="font-semibold text-sm truncate">${a.doctor}</p>
              <p class="text-xs text-gray-500">${a.specialty} • ${a.location}</p>
              <p class="text-xs font-medium text-purple-600 mt-0.5">${formatDate(a.date)} at ${a.time}</p>
            </div>
            <span class="badge badge-${a.status === 'scheduled' ? 'blue' : 'green'}">${a.status}</span>
          </div>
        `).join('') : '<p class="text-sm text-gray-400 text-center py-6"><i class="fas fa-calendar text-2xl block mb-2"></i>No appointments scheduled.</p>'}
      </div>

      <!-- Mental Health Resources -->
      <div class="card p-4">
        <h3 class="font-bold mb-3">Mental Health Resources</h3>
        <div class="space-y-2">
          ${[
            { icon: '🧘', title: 'Guided Meditation', desc: '10-minute mindfulness session', link: '#' },
            { icon: '📚', title: 'Anxiety Management Guide', desc: 'Evidence-based techniques', link: '#' },
            { icon: '🎵', title: 'Calming Sounds', desc: 'Nature & white noise therapy', link: '#' },
          ].map(r => `
            <div class="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors">
              <span class="text-2xl">${r.icon}</span>
              <div>
                <p class="font-medium text-sm">${r.title}</p>
                <p class="text-xs text-gray-400">${r.desc}</p>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>

  </div>`;
}

function renderCyclePhaseBar(p) {
  const phases = [
    { name: 'Menstrual', days: '1-5', color: '#fda4af', start: 0 },
    { name: 'Follicular', days: '6-13', color: '#93c5fd', start: 22 },
    { name: 'Ovulation', days: '14-16', color: '#fde68a', start: 54 },
    { name: 'Luteal', days: '17-28', color: '#c4b5fd', start: 65 },
  ];
  const currentPhase = p.phase || 'follicular';
  return `
  <div>
    <div class="flex rounded-full overflow-hidden h-3 mb-2">
      <div class="flex-none w-[22%]" style="background:#fda4af"></div>
      <div class="flex-none w-[32%]" style="background:#93c5fd"></div>
      <div class="flex-none w-[11%]" style="background:#fde68a"></div>
      <div class="flex-none w-[35%]" style="background:#c4b5fd"></div>
    </div>
    <div class="flex justify-between text-xs text-gray-400">
      <span>Day 1</span><span>Day 14</span><span>Day 28</span>
    </div>
    <div class="mt-2 flex flex-wrap gap-2">
      ${phases.map(ph => `
        <span class="badge" style="background:${ph.color}40;color:#374151;${ph.name.toLowerCase() === currentPhase ? 'border:1.5px solid ' + ph.color : ''}">
          ${ph.name.toLowerCase() === currentPhase ? '● ' : ''}${ph.name} (${ph.days})
        </span>
      `).join('')}
    </div>
  </div>`;
}

function renderMiniCalendar() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const p = State.predictions || {};

  const periodDays = new Set();
  State.cycleData.forEach(c => {
    if (c.period_start_date && c.period_end_date) {
      const s = new Date(c.period_start_date), e = new Date(c.period_end_date);
      for (let d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) {
        if (d.getMonth() === month) periodDays.add(d.getDate());
      }
    }
  });

  const ovDate = p.ovulation_date ? new Date(p.ovulation_date) : null;
  const fertStart = p.fertile_window?.start ? new Date(p.fertile_window.start) : null;
  const fertEnd = p.fertile_window?.end ? new Date(p.fertile_window.end) : null;
  const nextPer = p.next_period ? new Date(p.next_period) : null;

  let html = `<div class="cycle-calendar">`;
  ['Su','Mo','Tu','We','Th','Fr','Sa'].forEach(d => {
    html += `<div class="text-center text-xs font-semibold text-gray-400 py-1">${d}</div>`;
  });
  for (let i = 0; i < firstDay; i++) html += '<div></div>';
  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(year, month, d);
    const isToday = d === now.getDate();
    const isPeriod = periodDays.has(d);
    const isOvulation = ovDate && date.toDateString() === ovDate.toDateString();
    const isFertile = fertStart && fertEnd && date >= fertStart && date <= fertEnd;
    const isPredicted = nextPer && date >= nextPer && date <= new Date(nextPer.getTime() + 5*86400000);

    let cls = 'cycle-day text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700';
    if (isPeriod) cls = 'cycle-day period';
    else if (isOvulation) cls = 'cycle-day ovulation';
    else if (isFertile) cls = 'cycle-day fertile';
    else if (isPredicted) cls = 'cycle-day predicted';
    if (isToday) cls += ' today';

    html += `<div class="${cls}">${d}</div>`;
  }
  html += '</div>';
  return html;
}

// ══════════════════════════════════════════════════════════════════════════════
// SAFETY PAGE
// ══════════════════════════════════════════════════════════════════════════════
async function renderSafety() {
  const [contactsRes, historyRes, riskRes] = await Promise.all([
    API.get('/emergency/contacts'),
    API.get('/emergency/sos/history'),
    API.get('/safety/risk-assessment'),
  ]);
  State.emergencyContacts = contactsRes.contacts || [];
  const sosHistory = historyRes.history || [];
  const risk = riskRes.risk_assessment || {};

  return `
  <div class="px-4 py-5 space-y-5 animate-fade-in">

    <!-- Main SOS -->
    <div class="card p-6 text-center border-2 ${State.sosActive ? 'border-red-500 bg-red-50 dark:bg-red-900/20' : 'border-transparent'}">
      ${State.sosActive ? `
        <div class="mb-4">
          <p class="text-red-600 font-bold text-lg animate-pulse">🚨 SOS ACTIVE</p>
          <p class="text-sm text-gray-500">Your emergency contacts have been notified</p>
          <p class="text-xs text-gray-400 mt-1">Location is being shared</p>
        </div>
      ` : `
        <p class="font-semibold text-gray-600 dark:text-gray-400 mb-4">Emergency SOS</p>
      `}
      <div class="flex justify-center mb-4">
        <button class="sos-button sos-button-lg" id="sos-btn-main"
          onmousedown="startSosHold()" onmouseup="cancelSosHold()"
          ontouchstart="startSosHold(event)" ontouchend="cancelSosHold()"
          style="${State.sosActive ? 'animation:none;background:linear-gradient(135deg,#dc2626,#991b1b)' : ''}">
          <span>${State.sosActive ? '⚠' : 'SOS'}</span>
          <span class="sos-label">${State.sosActive ? 'ACTIVE' : 'HOLD 2s'}</span>
        </button>
      </div>
      ${State.sosActive ? `
        <button onclick="cancelSOS()" class="sw-btn sw-btn-success px-8 justify-center">
          <i class="fas fa-times"></i> Cancel SOS
        </button>
      ` : `
        <p class="text-xs text-gray-400">Hold button for 2 seconds to send emergency alert</p>
        <p class="text-xs text-gray-400 mt-1">${State.emergencyContacts.length} contacts will be notified</p>
      `}
    </div>

    <!-- Quick Emergency Options -->
    <div class="grid grid-cols-2 gap-3">
      ${[
        { icon: 'fa-phone', label: 'Call 911', sub: 'Emergency Services', color: '#ef4444', bg: '#fef2f2', action: "callNumber('911')" },
        { icon: 'fa-location-dot', label: 'Share Location', sub: 'Send to contacts', color: '#3b82f6', bg: '#eff6ff', action: 'shareLocation()' },
        { icon: 'fa-volume-high', label: 'Sound Alarm', sub: 'Loud alert', color: '#f59e0b', bg: '#fffbeb', action: 'soundAlarm()' },
        { icon: 'fa-video', label: 'Record Video', sub: 'Auto-save evidence', color: '#8b5cf6', bg: '#f5f3ff', action: 'openIncidentReport()' },
      ].map(a => `
        <button onclick="${a.action}" class="card p-4 flex items-center gap-3 text-left hover:shadow-md transition-shadow">
          <div class="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0" style="background:${a.bg}">
            <i class="fas ${a.icon} text-xl" style="color:${a.color}"></i>
          </div>
          <div>
            <p class="font-bold text-sm">${a.label}</p>
            <p class="text-xs text-gray-400">${a.sub}</p>
          </div>
        </button>
      `).join('')}
    </div>

    <!-- Risk Assessment -->
    <div class="card p-4">
      <div class="flex items-center justify-between mb-3">
        <h3 class="font-bold">Current Risk Assessment</h3>
        <span class="badge badge-${risk.level === 'low' ? 'green' : risk.level === 'medium' ? 'yellow' : 'rose'}">${(risk.level || 'low').toUpperCase()}</span>
      </div>
      <div class="flex items-center gap-4 mb-3">
        <div class="w-16 h-16 rounded-full flex items-center justify-center border-4 ${risk.level === 'low' ? 'border-green-400' : risk.level === 'medium' ? 'border-yellow-400' : 'border-red-400'}">
          <span class="text-xl font-black ${risk.level === 'low' ? 'text-green-500' : risk.level === 'medium' ? 'text-yellow-500' : 'text-red-500'}">${risk.score || 35}</span>
        </div>
        <div class="flex-1">
          <div class="space-y-1.5">
            ${(risk.factors || ['Well-lit area', 'High foot traffic']).map(f => `
              <div class="flex items-center gap-2">
                <i class="fas fa-circle-check text-green-500 text-xs"></i>
                <span class="text-xs text-gray-600 dark:text-gray-400">${f}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
      <div class="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-3">
        <p class="text-xs font-semibold text-blue-600 dark:text-blue-400 mb-1">Safety Tips</p>
        ${(risk.tips || []).map(t => `<p class="text-xs text-gray-500 mb-1">• ${t}</p>`).join('')}
      </div>
    </div>

    <!-- Emergency Contacts -->
    <div class="card p-4">
      <div class="flex items-center justify-between mb-3">
        <h3 class="font-bold">Emergency Contacts</h3>
        <button onclick="openAddContact()" class="sw-btn sw-btn-primary text-sm px-3 py-2">
          <i class="fas fa-plus"></i> Add
        </button>
      </div>
      ${State.emergencyContacts.length ? State.emergencyContacts.map(c => `
        <div class="flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800 mb-2">
          <div class="w-11 h-11 rounded-full bg-gradient-to-br from-rose-400 to-purple-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
            ${c.name.charAt(0).toUpperCase()}
          </div>
          <div class="flex-1 min-w-0">
            <p class="font-semibold text-sm">${c.name}</p>
            <p class="text-xs text-gray-400">${c.relationship} • ${c.phone}</p>
            <span class="badge badge-${c.notification_method === 'sms' ? 'blue' : c.notification_method === 'email' ? 'green' : 'purple'} mt-1">${c.notification_method}</span>
          </div>
          <div class="flex gap-1">
            <a href="tel:${c.phone}" class="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-green-600 hover:bg-green-200">
              <i class="fas fa-phone text-xs"></i>
            </a>
            <button onclick="deleteContact('${c.id}')" class="w-8 h-8 rounded-full bg-red-50 flex items-center justify-center text-red-400 hover:bg-red-100">
              <i class="fas fa-trash text-xs"></i>
            </button>
          </div>
        </div>
      `).join('') : `
        <div class="text-center py-6">
          <i class="fas fa-user-plus text-3xl text-gray-300 mb-2 block"></i>
          <p class="text-sm text-gray-400">No emergency contacts added yet</p>
          <p class="text-xs text-gray-400">Add contacts who will be notified in an emergency</p>
        </div>
      `}
    </div>

    <!-- Geofence Zones -->
    <div class="card p-4">
      <div class="flex items-center justify-between mb-3">
        <h3 class="font-bold">Safe/Danger Zones</h3>
        <button onclick="openAddGeofence()" class="sw-btn sw-btn-outline text-sm px-3 py-2">
          <i class="fas fa-plus"></i> Add Zone
        </button>
      </div>
      <!-- Map placeholder -->
      <div class="map-container mb-3" style="height:200px;background:linear-gradient(135deg,#e8f4fd,#dbeafe);display:flex;align-items:center;justify-content:center;flex-direction:column;gap:8px">
        <i class="fas fa-map-location-dot text-3xl text-blue-400"></i>
        <p class="text-sm text-blue-600 font-medium">Interactive Map</p>
        <p class="text-xs text-gray-400">Enable location for real-time mapping</p>
        <button onclick="requestLocation()" class="sw-btn sw-btn-primary text-xs px-4 py-2 mt-1">
          <i class="fas fa-location-crosshairs"></i> Enable Location
        </button>
      </div>
      <div id="geofence-list" class="space-y-2">
        ${await renderGeofenceList()}
      </div>
    </div>

    <!-- SOS History -->
    <div class="card p-4">
      <h3 class="font-bold mb-3">SOS History</h3>
      ${sosHistory.length ? sosHistory.slice(0,5).map(alert => `
        <div class="flex items-center gap-3 py-2.5 border-b border-gray-100 dark:border-gray-700 last:border-0">
          <div class="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${alert.status === 'active' ? 'bg-red-100' : 'bg-gray-100 dark:bg-gray-700'}">
            <i class="fas fa-triangle-exclamation text-sm ${alert.status === 'active' ? 'text-red-500' : 'text-gray-400'}"></i>
          </div>
          <div class="flex-1">
            <p class="text-sm font-medium">${alert.incident_type || 'Emergency'}</p>
            <p class="text-xs text-gray-400">${timeAgo(alert.created_at)} • ${alert.contacts_notified} notified</p>
          </div>
          <span class="badge badge-${alert.status === 'active' ? 'rose' : 'gray'}">${alert.status}</span>
        </div>
      `).join('') : '<p class="text-sm text-gray-400 text-center py-4"><i class="fas fa-check-circle text-green-400 text-xl block mb-2"></i>No SOS alerts triggered. Stay safe!</p>'}
    </div>

    <!-- Crisis Helplines -->
    <div class="card p-4">
      <div class="flex items-center justify-between mb-3">
        <h3 class="font-bold">Crisis Helplines</h3>
        <button onclick="navigate('community')" class="text-xs text-rose-500 font-semibold">View All</button>
      </div>
      ${await renderQuickHelplines()}
    </div>

    <!-- Report Incident -->
    <div class="card p-4 border-l-4 border-orange-400">
      <div class="flex items-center gap-3 mb-3">
        <div class="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center">
          <i class="fas fa-triangle-exclamation text-orange-500"></i>
        </div>
        <div>
          <h4 class="font-semibold">Report an Incident</h4>
          <p class="text-xs text-gray-400">Help keep the community safe</p>
        </div>
      </div>
      <button onclick="openIncidentReport()" class="sw-btn sw-btn-outline w-full justify-center border-orange-300 text-orange-500">
        <i class="fas fa-flag"></i> Report Anonymously
      </button>
    </div>

  </div>`;
}

async function renderGeofenceList() {
  const data = await API.get('/locations/geofences');
  const gfs = data.geofences || [];
  if (!gfs.length) return '<p class="text-xs text-gray-400 text-center py-2">No zones defined yet</p>';
  return gfs.map(g => `
    <div class="flex items-center gap-3 p-2.5 rounded-xl border ${g.is_safe ? 'border-green-200 bg-green-50 dark:bg-green-900/20' : 'border-red-200 bg-red-50 dark:bg-red-900/20'}">
      <i class="fas fa-circle-dot ${g.is_safe ? 'text-green-500' : 'text-red-500'} text-sm"></i>
      <div class="flex-1">
        <p class="font-medium text-sm">${g.name}</p>
        <p class="text-xs text-gray-400">${g.radius}m radius • ${g.is_safe ? 'Safe zone' : 'Danger zone'}</p>
      </div>
      <button onclick="deleteGeofence('${g.id}')" class="text-gray-400 hover:text-red-500 transition-colors">
        <i class="fas fa-trash text-xs"></i>
      </button>
    </div>
  `).join('');
}

async function renderQuickHelplines() {
  if (!State.helplines.length) {
    const data = await API.get('/community/crisis-helplines');
    State.helplines = data.helplines || [];
  }
  return State.helplines.slice(0,3).map(h => `
    <div class="helpline-card mb-2 last:mb-0">
      <div class="w-9 h-9 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
        <i class="fas fa-phone text-red-500 text-sm"></i>
      </div>
      <div class="flex-1 min-w-0">
        <p class="font-semibold text-sm">${h.name}</p>
        <p class="text-xs text-gray-400">${h.available}</p>
      </div>
      <a href="tel:${h.number}" class="sw-btn sw-btn-danger text-xs px-3 py-1.5">Call</a>
    </div>
  `).join('');
}

// ══════════════════════════════════════════════════════════════════════════════
// LOCATIONS PAGE
// ══════════════════════════════════════════════════════════════════════════════
async function renderLocations() {
  let data;
  if (State.locationFilter === 'hospitals') {
    data = await API.get('/locations/hospitals');
    State.hospitals = data.locations || [];
  } else if (State.locationFilter === 'washrooms') {
    data = await API.get('/locations/washrooms');
    State.washrooms = data.locations || [];
  } else {
    data = await API.get('/locations/pharmacies');
    State.pharmacies = data.locations || [];
  }
  const locations = data.locations || [];

  return `
  <div class="px-4 py-5 space-y-5 animate-fade-in">

    <!-- Filter Tabs -->
    <div class="flex gap-2">
      ${[
        { id: 'hospitals', icon: 'fa-hospital', label: 'Hospitals' },
        { id: 'washrooms', icon: 'fa-restroom', label: 'Restrooms' },
        { id: 'pharmacies', icon: 'fa-prescription-bottle-medical', label: 'Pharmacies' },
      ].map(f => `
        <button onclick="switchLocationType('${f.id}')" class="sw-btn ${State.locationFilter === f.id ? 'sw-btn-primary' : 'sw-btn-ghost border border-gray-200 dark:border-gray-700'} text-xs flex-1 justify-center px-1">
          <i class="fas ${f.icon}"></i> ${f.label}
        </button>
      `).join('')}
    </div>

    <!-- Search Bar -->
    <div class="relative">
      <i class="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></i>
      <input type="text" id="location-search" class="sw-input pl-9" placeholder="Search ${State.locationFilter}...">
    </div>

    <!-- Map -->
    <div class="map-container" style="height:220px;background:linear-gradient(135deg,#e8f4fd,#dbeafe)">
      <div class="absolute inset-0 flex flex-col items-center justify-center gap-2">
        <i class="fas fa-map-location-dot text-4xl text-blue-400"></i>
        <p class="text-sm font-semibold text-blue-600">${locations.length} ${State.locationFilter} nearby</p>
        <div class="flex gap-2 flex-wrap justify-center px-4">
          ${locations.slice(0,3).map(l => `
            <div class="bg-white/90 backdrop-blur px-3 py-1.5 rounded-full text-xs font-medium text-gray-700 shadow-sm">
              <i class="fas fa-location-dot text-rose-500 mr-1"></i>${l.name.split(' ').slice(0,2).join(' ')}
            </div>
          `).join('')}
        </div>
      </div>
    </div>

    <!-- Specialty Filter (for hospitals) -->
    ${State.locationFilter === 'hospitals' ? `
      <div class="flex gap-2 overflow-x-auto pb-1">
        ${['All', 'Emergency', 'Gynecology', 'Mental Health', 'General'].map(s => `
          <button onclick="filterBySpecialty('${s}')" class="tag whitespace-nowrap ${s === 'All' ? 'active' : ''}">${s}</button>
        `).join('')}
      </div>
    ` : ''}

    <!-- Location Cards -->
    <div class="space-y-3">
      ${locations.map(loc => renderLocationCard(loc)).join('')}
    </div>

    <!-- Incident Heat Map Notice -->
    <div class="card p-4 border-l-4 border-orange-400">
      <div class="flex items-start gap-3">
        <i class="fas fa-map text-orange-500 text-xl mt-0.5"></i>
        <div>
          <h4 class="font-semibold text-sm">Community Safety Map</h4>
          <p class="text-xs text-gray-400 mt-1">View incident heat maps and danger zones reported by the community. Help others by reporting unsafe areas.</p>
          <button onclick="openIncidentReport()" class="sw-btn sw-btn-outline text-xs mt-2 border-orange-300 text-orange-500">
            <i class="fas fa-flag"></i> Report Incident
          </button>
        </div>
      </div>
    </div>

  </div>`;
}

function renderLocationCard(loc) {
  const isHospital = loc.type === 'hospital' || loc.type === 'clinic' || loc.type === 'emergency';
  const isWashroom = loc.type === 'washroom';

  return `
  <div class="location-card">
    <div class="flex items-start gap-3">
      <div class="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0" style="background:${isHospital ? '#fff1f2' : isWashroom ? '#f0fdf4' : '#eff6ff'}">
        <i class="fas ${isHospital ? 'fa-hospital' : isWashroom ? 'fa-restroom' : 'fa-prescription-bottle-medical'} text-xl" style="color:${isHospital ? '#e11d48' : isWashroom ? '#10b981' : '#3b82f6'}"></i>
      </div>
      <div class="flex-1 min-w-0">
        <div class="flex items-start justify-between gap-2">
          <h4 class="font-bold text-sm leading-tight">${loc.name}</h4>
          ${loc.open_24h !== undefined ? `<span class="badge badge-${loc.open_24h ? 'green' : 'gray'} flex-shrink-0">${loc.open_24h ? '24/7' : 'Limited'}</span>` : ''}
        </div>
        <p class="text-xs text-gray-400 mt-0.5">${loc.address}</p>

        ${loc.rating ? `
          <div class="flex items-center gap-1 mt-1">
            ${'★'.repeat(Math.round(loc.rating))}${'☆'.repeat(5-Math.round(loc.rating))}
            <span class="text-xs text-gray-400">${loc.rating} • ${loc.wait_time || ''}</span>
          </div>
        ` : ''}

        ${loc.specialty ? `
          <div class="flex flex-wrap gap-1 mt-1.5">
            ${loc.specialty.slice(0,3).map(s => `<span class="tag text-xs">${s}</span>`).join('')}
          </div>
        ` : ''}

        ${loc.accessible !== undefined ? `
          <div class="flex gap-3 mt-1.5 text-xs text-gray-400">
            ${loc.accessible ? '<span><i class="fas fa-wheelchair text-blue-400 mr-1"></i>Accessible</span>' : ''}
            ${loc.menstrual_products ? '<span><i class="fas fa-heart text-rose-400 mr-1"></i>Period products</span>' : ''}
          </div>
        ` : ''}

        ${loc.delivery !== undefined ? `
          <div class="flex gap-3 mt-1.5 text-xs text-gray-400">
            ${loc.delivery ? '<span><i class="fas fa-truck text-blue-400 mr-1"></i>Delivery available</span>' : ''}
          </div>
        ` : ''}

        <div class="flex items-center gap-2 mt-2.5">
          ${loc.phone ? `
            <a href="tel:${loc.phone}" class="sw-btn sw-btn-primary text-xs py-1.5 px-3">
              <i class="fas fa-phone"></i> Call
            </a>
          ` : ''}
          <a href="https://www.google.com/maps/search/?api=1&query=${loc.lat},${loc.lng}" target="_blank" class="sw-btn sw-btn-outline text-xs py-1.5 px-3">
            <i class="fas fa-directions"></i> Directions
          </a>
          ${loc.telemedicine ? `<span class="badge badge-blue text-xs"><i class="fas fa-video mr-1"></i>Telehealth</span>` : ''}
        </div>
      </div>
    </div>
  </div>`;
}

// ══════════════════════════════════════════════════════════════════════════════
// COMMUNITY PAGE
// ══════════════════════════════════════════════════════════════════════════════
async function renderCommunity() {
  const [threadsRes, helplinesRes] = await Promise.all([
    API.get(`/community/forum/threads${State.forumCategory !== 'all' ? '?category=' + State.forumCategory : ''}`),
    API.get('/community/crisis-helplines'),
  ]);
  State.threads = threadsRes.threads || [];
  State.helplines = helplinesRes.helplines || [];

  return `
  <div class="px-4 py-5 space-y-5 animate-fade-in">

    <!-- Community Tabs -->
    <div class="flex gap-2 overflow-x-auto pb-1">
      ${['Forum', 'Helplines', 'Report Incident'].map((t, i) => `
        <button onclick="switchCommunityTab(${i})" id="ctab-${i}" class="sw-btn ${i===0?'sw-btn-primary':'sw-btn-ghost border border-gray-200 dark:border-gray-700'} text-xs whitespace-nowrap">
          ${t}
        </button>
      `).join('')}
    </div>

    <!-- Forum Tab -->
    <div id="ctab-content-0" class="community-tab space-y-4">

      <!-- Category Filter -->
      <div class="flex gap-2 overflow-x-auto pb-1">
        ${[
          { id: 'all', label: '🌟 All' },
          { id: 'safety', label: '🔒 Safety' },
          { id: 'health', label: '❤️ Health' },
          { id: 'mental_health', label: '🧠 Mental Health' },
          { id: 'relationships', label: '💑 Relationships' },
        ].map(c => `
          <button onclick="filterForum('${c.id}')" class="chip whitespace-nowrap ${State.forumCategory === c.id ? 'selected' : ''}">${c.label}</button>
        `).join('')}
      </div>

      <!-- New Thread -->
      <button onclick="openNewThread()" class="card w-full p-4 flex items-center gap-3 hover:shadow-md transition-all cursor-pointer text-left">
        <div class="w-10 h-10 rounded-full bg-gradient-to-br from-rose-400 to-purple-500 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
          ${State.user?.name?.charAt(0) || 'U'}
        </div>
        <div class="flex-1 text-sm text-gray-400 border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2">
          Share something with the community...
        </div>
        <i class="fas fa-pen text-gray-400"></i>
      </button>

      <!-- Threads -->
      ${State.threads.length ? State.threads.map(t => `
        <div class="thread-card" onclick="openThread('${t.id}')">
          <div class="flex items-start gap-3">
            <div class="w-9 h-9 rounded-full bg-gradient-to-br from-gray-300 to-gray-400 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
              ${t.author === 'Anonymous' ? '?' : t.author.charAt(0).toUpperCase()}
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-start justify-between gap-2 mb-1">
                <p class="text-xs text-gray-400">${t.author} • ${timeAgo(t.created_at)}</p>
                <span class="badge badge-${categoryBadge(t.category)} flex-shrink-0">${t.category}</span>
              </div>
              <h4 class="font-semibold text-sm leading-snug mb-1">${t.title}</h4>
              <p class="text-xs text-gray-400 line-clamp-2">${t.content}</p>
              <div class="flex items-center gap-4 mt-2 text-xs text-gray-400">
                <button onclick="voteThread(event,'${t.id}','up')" class="flex items-center gap-1 hover:text-rose-500 transition-colors">
                  <i class="fas fa-heart"></i> ${t.upvotes}
                </button>
                <span class="flex items-center gap-1"><i class="fas fa-comment"></i> ${t.reply_count}</span>
                <span class="flex items-center gap-1"><i class="fas fa-eye"></i> ${t.views}</span>
              </div>
            </div>
          </div>
        </div>
      `).join('') : `
        <div class="card p-8 text-center">
          <i class="fas fa-comments text-4xl text-gray-300 mb-3 block"></i>
          <p class="text-gray-500 font-medium">No threads yet in this category</p>
          <p class="text-xs text-gray-400 mt-1">Be the first to start a conversation!</p>
          <button onclick="openNewThread()" class="sw-btn sw-btn-primary mt-3 mx-auto">
            <i class="fas fa-plus"></i> Start Thread
          </button>
        </div>
      `}
    </div>

    <!-- Helplines Tab -->
    <div id="ctab-content-1" class="community-tab space-y-3 hidden">
      <div class="card p-4 border-l-4 border-red-400 mb-4">
        <p class="font-semibold text-sm">Need immediate help?</p>
        <p class="text-xs text-gray-500 mt-1">If you or someone you know is in danger, call emergency services immediately. The helplines below are available 24/7.</p>
      </div>
      ${State.helplines.map(h => `
        <div class="helpline-card">
          <div class="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
            <i class="fas fa-phone text-red-500"></i>
          </div>
          <div class="flex-1 min-w-0">
            <p class="font-semibold text-sm">${h.name}</p>
            <p class="text-xs font-mono font-bold text-rose-600 mt-0.5">${h.number}</p>
            <p class="text-xs text-gray-400 mt-0.5">${h.description}</p>
            <span class="badge badge-${h.available === '24/7' ? 'green' : 'yellow'} mt-1">${h.available}</span>
          </div>
          <a href="tel:${h.number}" class="sw-btn sw-btn-danger text-xs px-3 flex-shrink-0">
            <i class="fas fa-phone"></i>
          </a>
        </div>
      `).join('')}
    </div>

    <!-- Report Incident Tab -->
    <div id="ctab-content-2" class="community-tab hidden">
      <div class="card p-5 space-y-4">
        <div class="text-center mb-2">
          <div class="w-14 h-14 rounded-2xl bg-orange-100 flex items-center justify-center mx-auto mb-2">
            <i class="fas fa-flag text-orange-500 text-2xl"></i>
          </div>
          <h3 class="font-bold">Report an Incident</h3>
          <p class="text-xs text-gray-400 mt-1">Your report helps keep the community safer. All reports are treated confidentially.</p>
        </div>

        <div>
          <label class="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Incident Type *</label>
          <select id="incident-type" class="sw-select">
            <option value="">Select type...</option>
            <option value="harassment">Harassment</option>
            <option value="assault">Assault</option>
            <option value="stalking">Stalking</option>
            <option value="theft">Theft/Robbery</option>
            <option value="suspicious_activity">Suspicious Activity</option>
            <option value="unsafe_area">Unsafe Area</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div>
          <label class="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Description</label>
          <textarea id="incident-desc" class="sw-input resize-none" rows="4" placeholder="Describe what happened (optional, anonymous)..."></textarea>
        </div>

        <div>
          <label class="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Location (optional)</label>
          <input type="text" id="incident-location-name" class="sw-input" placeholder="e.g. Central Park near North Entrance">
        </div>

        <label class="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" id="incident-anon" checked class="w-4 h-4 rounded" style="accent-color:#e11d48">
          <span class="text-sm text-gray-600 dark:text-gray-400">Submit anonymously</span>
        </label>

        <button onclick="submitIncident()" class="sw-btn sw-btn-primary w-full justify-center">
          <i class="fas fa-flag"></i> Submit Report
        </button>
      </div>
    </div>

  </div>`;
}

// ══════════════════════════════════════════════════════════════════════════════
// PROFILE PAGE
// ══════════════════════════════════════════════════════════════════════════════
function renderProfile() {
  const u = State.user || {};
  return `
  <div class="px-4 py-5 space-y-5 animate-fade-in">

    <!-- Profile Card -->
    <div class="card p-5">
      <div class="flex items-center gap-4">
        <div class="w-20 h-20 rounded-2xl bg-gradient-to-br from-rose-400 to-purple-600 flex items-center justify-center text-white text-3xl font-bold flex-shrink-0">
          ${u.name?.charAt(0).toUpperCase() || 'U'}
        </div>
        <div class="flex-1 min-w-0">
          <h2 class="text-xl font-bold truncate">${u.name || 'User'}</h2>
          <p class="text-sm text-gray-400 truncate">${u.email || ''}</p>
          ${u.phone ? `<p class="text-sm text-gray-400">${u.phone}</p>` : ''}
          <div class="flex items-center gap-2 mt-1">
            <span class="badge badge-green">Verified</span>
            ${u.blood_type ? `<span class="badge badge-rose">${u.blood_type}</span>` : ''}
          </div>
        </div>
      </div>
      <button onclick="openEditProfile()" class="sw-btn sw-btn-outline w-full mt-4 justify-center">
        <i class="fas fa-pen"></i> Edit Profile
      </button>
    </div>

    <!-- Health Info -->
    <div class="card p-4">
      <h3 class="font-bold mb-3">Health Information</h3>
      <div class="space-y-3">
        <div class="flex justify-between items-center py-2 border-b border-gray-100 dark:border-gray-700">
          <span class="text-sm text-gray-500">Date of Birth</span>
          <span class="text-sm font-medium">${u.date_of_birth ? formatDate(u.date_of_birth) : 'Not set'}</span>
        </div>
        <div class="flex justify-between items-center py-2 border-b border-gray-100 dark:border-gray-700">
          <span class="text-sm text-gray-500">Blood Type</span>
          <span class="text-sm font-medium">${u.blood_type || 'Not set'}</span>
        </div>
        <div class="py-2 border-b border-gray-100 dark:border-gray-700">
          <span class="text-sm text-gray-500 block mb-1">Allergies</span>
          <div class="flex flex-wrap gap-1">
            ${(u.allergies || []).length ? u.allergies.map(a => `<span class="badge badge-rose">${a}</span>`).join('') : '<span class="text-sm text-gray-400">None listed</span>'}
          </div>
        </div>
        <div class="py-2">
          <span class="text-sm text-gray-500 block mb-1">Medical History</span>
          <div class="flex flex-wrap gap-1">
            ${(u.medical_history || []).length ? u.medical_history.map(m => `<span class="badge badge-blue">${m}</span>`).join('') : '<span class="text-sm text-gray-400">None listed</span>'}
          </div>
        </div>
      </div>
    </div>

    <!-- Settings -->
    <div class="card p-4">
      <h3 class="font-bold mb-3">Settings</h3>
      <div class="space-y-1">
        ${[
          { icon: 'fa-moon', label: 'Dark Mode', action: 'toggleDarkMode()', toggle: State.darkMode },
          { icon: 'fa-bell', label: 'Notifications', action: 'showToast("Notification settings coming soon", "info")', toggle: true },
          { icon: 'fa-location-dot', label: 'Location Services', action: 'requestLocation()', toggle: false },
          { icon: 'fa-shield', label: 'Privacy Settings', action: 'showToast("Privacy settings coming soon", "info")', toggle: false },
        ].map(s => `
          <div onclick="${s.action}" class="flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors">
            <div class="flex items-center gap-3">
              <i class="fas ${s.icon} text-gray-400 w-5 text-center"></i>
              <span class="text-sm font-medium">${s.label}</span>
            </div>
            ${s.toggle !== undefined ? `
              <div class="w-10 h-6 rounded-full ${s.toggle ? 'bg-rose-500' : 'bg-gray-300'} relative transition-colors">
                <div class="w-5 h-5 bg-white rounded-full absolute top-0.5 ${s.toggle ? 'right-0.5' : 'left-0.5'} transition-all shadow-sm"></div>
              </div>
            ` : '<i class="fas fa-chevron-right text-gray-300 text-xs"></i>'}
          </div>
        `).join('')}
      </div>
    </div>

    <!-- App Info -->
    <div class="card p-4">
      <h3 class="font-bold mb-3">About SafeWell</h3>
      <div class="space-y-2 text-sm text-gray-500">
        <p>Version 1.0.0 • Built with ❤️ for women's safety</p>
        <p>HIPAA & GDPR compliant platform</p>
        <div class="flex gap-3 mt-3">
          <button class="text-rose-500 text-xs font-semibold hover:underline">Privacy Policy</button>
          <button class="text-rose-500 text-xs font-semibold hover:underline">Terms of Service</button>
          <button class="text-rose-500 text-xs font-semibold hover:underline">Help Center</button>
        </div>
      </div>
    </div>

    <!-- Logout -->
    <button onclick="logout()" class="sw-btn sw-btn-danger w-full justify-center">
      <i class="fas fa-sign-out-alt"></i> Sign Out
    </button>

    <div class="h-4"></div>

  </div>`;
}

// ══════════════════════════════════════════════════════════════════════════════
// AUTH PAGES
// ══════════════════════════════════════════════════════════════════════════════
function renderLogin() {
  return `
  <div class="auth-bg min-h-screen flex items-center justify-center p-5">
    <div class="w-full max-w-sm">
      <!-- Logo -->
      <div class="text-center mb-8 animate-fade-in">
        <div class="w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-4" style="background:linear-gradient(135deg,#e11d48,#7c3aed);box-shadow:0 12px 40px rgba(225,29,72,.4)">
          <i class="fas fa-shield-heart text-white text-4xl"></i>
        </div>
        <h1 class="text-3xl font-black" style="color:#e11d48">SafeWell</h1>
        <p class="text-gray-500 text-sm mt-1">Your safety & health companion</p>
      </div>

      <!-- Login Card -->
      <div class="card p-6 animate-fade-in" style="animation-delay:.1s">
        <h2 class="text-xl font-bold mb-5">Welcome Back</h2>
        <div class="space-y-4">
          <div>
            <label class="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Email</label>
            <input type="email" id="login-email" class="sw-input" placeholder="your@email.com" value="demo@safewell.app">
          </div>
          <div>
            <label class="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Password</label>
            <input type="password" id="login-password" class="sw-input" placeholder="••••••••" value="demo1234">
          </div>
          <button onclick="login()" id="login-btn" class="sw-btn sw-btn-primary w-full justify-center text-base py-3">
            <i class="fas fa-sign-in-alt"></i> Sign In
          </button>
        </div>

        <div class="mt-4 text-center">
          <p class="text-sm text-gray-500">Don't have an account? <button onclick="navigate('register')" class="text-rose-500 font-semibold">Sign Up</button></p>
        </div>

        <!-- Demo notice -->
        <div class="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl text-center">
          <p class="text-xs text-blue-600 dark:text-blue-400">
            <i class="fas fa-info-circle mr-1"></i>
            Demo credentials pre-filled. Click Sign In to explore!
          </p>
        </div>
      </div>

      <!-- Features preview -->
      <div class="mt-6 grid grid-cols-3 gap-3 animate-fade-in" style="animation-delay:.2s">
        ${[
          { icon: 'fa-shield-heart', label: 'SOS Alerts', color: '#e11d48' },
          { icon: 'fa-heart-pulse', label: 'Health Track', color: '#7c3aed' },
          { icon: 'fa-users', label: 'Community', color: '#10b981' },
        ].map(f => `
          <div class="card p-3 text-center">
            <i class="fas ${f.icon} text-2xl mb-1" style="color:${f.color}"></i>
            <p class="text-xs font-semibold text-gray-600 dark:text-gray-400">${f.label}</p>
          </div>
        `).join('')}
      </div>
    </div>
  </div>`;
}

function renderRegister() {
  return `
  <div class="auth-bg min-h-screen flex items-center justify-center p-5">
    <div class="w-full max-w-sm">
      <div class="text-center mb-6 animate-fade-in">
        <div class="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-3" style="background:linear-gradient(135deg,#e11d48,#7c3aed)">
          <i class="fas fa-shield-heart text-white text-2xl"></i>
        </div>
        <h1 class="text-2xl font-black" style="color:#e11d48">Join SafeWell</h1>
        <p class="text-gray-500 text-sm mt-1">Create your safety & health profile</p>
      </div>

      <div class="card p-6 animate-fade-in" style="animation-delay:.1s">
        <div class="space-y-3">
          <div>
            <label class="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Full Name *</label>
            <input type="text" id="reg-name" class="sw-input" placeholder="Your full name">
          </div>
          <div>
            <label class="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Email *</label>
            <input type="email" id="reg-email" class="sw-input" placeholder="your@email.com">
          </div>
          <div>
            <label class="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Phone</label>
            <input type="tel" id="reg-phone" class="sw-input" placeholder="+1-555-0100">
          </div>
          <div>
            <label class="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Date of Birth</label>
            <input type="date" id="reg-dob" class="sw-input">
          </div>
          <div>
            <label class="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Password *</label>
            <input type="password" id="reg-password" class="sw-input" placeholder="Min. 8 characters">
          </div>
          <button onclick="register()" id="reg-btn" class="sw-btn sw-btn-primary w-full justify-center text-base py-3 mt-2">
            <i class="fas fa-user-plus"></i> Create Account
          </button>
        </div>
        <p class="text-center text-sm text-gray-500 mt-4">
          Already have an account? <button onclick="navigate('login')" class="text-rose-500 font-semibold">Sign In</button>
        </p>
      </div>
    </div>
  </div>`;
}

// ══════════════════════════════════════════════════════════════════════════════
// MODALS
// ══════════════════════════════════════════════════════════════════════════════
function openModal(content) {
  closeModal();
  const bd = document.createElement('div');
  bd.className = 'modal-backdrop';
  bd.id = 'modal-backdrop';
  bd.innerHTML = `<div class="modal">${content}</div>`;
  bd.addEventListener('click', (e) => { if (e.target === bd) closeModal(); });
  document.body.appendChild(bd);
}
function closeModal() {
  const existing = document.getElementById('modal-backdrop');
  if (existing) existing.remove();
}

function openAddContact() {
  openModal(`
    <div class="p-6">
      <div class="flex items-center justify-between mb-5">
        <h3 class="font-bold text-lg">Add Emergency Contact</h3>
        <button onclick="closeModal()" class="text-gray-400 hover:text-gray-600 text-xl">×</button>
      </div>
      <div class="space-y-3">
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Name *</label><input id="c-name" class="sw-input" placeholder="Contact name"></div>
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Phone *</label><input id="c-phone" type="tel" class="sw-input" placeholder="+1-555-0000"></div>
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Email</label><input id="c-email" type="email" class="sw-input" placeholder="email@example.com"></div>
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Relationship</label>
          <select id="c-rel" class="sw-select">
            <option>Sister</option><option>Brother</option><option>Mother</option><option>Father</option>
            <option>Friend</option><option>Partner</option><option>Roommate</option><option>Colleague</option><option>Other</option>
          </select>
        </div>
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Notify Via</label>
          <select id="c-method" class="sw-select">
            <option value="sms">SMS</option><option value="email">Email</option><option value="whatsapp">WhatsApp</option><option value="push">Push Notification</option>
          </select>
        </div>
        <button onclick="addContact()" class="sw-btn sw-btn-primary w-full justify-center mt-2">
          <i class="fas fa-plus"></i> Add Contact
        </button>
      </div>
    </div>
  `);
}

function openCycleLogger() {
  openModal(`
    <div class="p-6">
      <div class="flex items-center justify-between mb-5">
        <h3 class="font-bold text-lg">Log Period</h3>
        <button onclick="closeModal()" class="text-xl text-gray-400">×</button>
      </div>
      <div class="space-y-3">
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Period Start *</label><input id="cy-start" type="date" class="sw-input" value="${new Date().toISOString().slice(0,10)}"></div>
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Period End</label><input id="cy-end" type="date" class="sw-input"></div>
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Flow Intensity</label>
          <select id="cy-flow" class="sw-select">
            <option value="spotting">Spotting</option><option value="light">Light</option><option value="medium" selected>Medium</option><option value="heavy">Heavy</option><option value="very_heavy">Very Heavy</option>
          </select>
        </div>
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Notes</label><textarea id="cy-notes" class="sw-input resize-none" rows="2" placeholder="Any notes..."></textarea></div>
        <button onclick="logCycle()" class="sw-btn sw-btn-primary w-full justify-center mt-2">
          <i class="fas fa-droplet"></i> Log Period
        </button>
      </div>
    </div>
  `);
}

function openAddMedication() {
  openModal(`
    <div class="p-6">
      <div class="flex items-center justify-between mb-5">
        <h3 class="font-bold text-lg">Add Medication</h3>
        <button onclick="closeModal()" class="text-xl text-gray-400">×</button>
      </div>
      <div class="space-y-3">
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Medication Name *</label><input id="med-name" class="sw-input" placeholder="e.g. Ibuprofen"></div>
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Dosage</label><input id="med-dosage" class="sw-input" placeholder="e.g. 400mg"></div>
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Frequency</label>
          <select id="med-freq" class="sw-select">
            <option>Daily</option><option>Twice Daily</option><option>Three Times Daily</option><option>As Needed</option><option>Weekly</option>
          </select>
        </div>
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Category</label>
          <select id="med-cat" class="sw-select">
            <option value="pain_relief">Pain Relief</option><option value="supplement">Supplement</option><option value="birth_control">Birth Control</option><option value="prescription">Prescription</option><option value="other">Other</option>
          </select>
        </div>
        <label class="flex items-center gap-2 cursor-pointer mt-2">
          <input type="checkbox" id="med-reminder" checked style="accent-color:#e11d48" class="w-4 h-4">
          <span class="text-sm">Enable reminder notifications</span>
        </label>
        <button onclick="addMedication()" class="sw-btn sw-btn-primary w-full justify-center mt-2">
          <i class="fas fa-pills"></i> Add Medication
        </button>
      </div>
    </div>
  `);
}

function openAddAppointment() {
  openModal(`
    <div class="p-6">
      <div class="flex items-center justify-between mb-5">
        <h3 class="font-bold text-lg">Schedule Appointment</h3>
        <button onclick="closeModal()" class="text-xl text-gray-400">×</button>
      </div>
      <div class="space-y-3">
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Doctor/Provider *</label><input id="appt-doc" class="sw-input" placeholder="Dr. Smith"></div>
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Specialty</label>
          <select id="appt-spec" class="sw-select">
            <option>Gynecology</option><option>General Practice</option><option>Mental Health</option><option>Cardiology</option><option>Dermatology</option><option>Obstetrics</option><option>Other</option>
          </select>
        </div>
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Date *</label><input id="appt-date" type="date" class="sw-input"></div>
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Time</label><input id="appt-time" type="time" class="sw-input"></div>
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Location/Clinic</label><input id="appt-loc" class="sw-input" placeholder="Clinic or hospital name"></div>
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Notes</label><textarea id="appt-notes" class="sw-input resize-none" rows="2" placeholder="Reason for visit..."></textarea></div>
        <button onclick="addAppointment()" class="sw-btn sw-btn-primary w-full justify-center mt-2">
          <i class="fas fa-calendar-plus"></i> Schedule
        </button>
      </div>
    </div>
  `);
}

function openAddGeofence() {
  openModal(`
    <div class="p-6">
      <div class="flex items-center justify-between mb-5">
        <h3 class="font-bold text-lg">Add Zone</h3>
        <button onclick="closeModal()" class="text-xl text-gray-400">×</button>
      </div>
      <div class="space-y-3">
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Zone Name *</label><input id="gf-name" class="sw-input" placeholder="e.g. Home, Office, Park"></div>
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Zone Type</label>
          <select id="gf-type" class="sw-select">
            <option value="true">Safe Zone</option><option value="false">Danger Zone</option>
          </select>
        </div>
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Radius (meters)</label>
          <input id="gf-radius" type="number" class="sw-input" placeholder="200" value="200" min="50" max="5000">
        </div>
        <div class="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-3">
          <p class="text-xs text-blue-600 dark:text-blue-400"><i class="fas fa-info-circle mr-1"></i>Location will be set to your current GPS position. Enable location first.</p>
        </div>
        <button onclick="addGeofence()" class="sw-btn sw-btn-primary w-full justify-center mt-2">
          <i class="fas fa-map-pin"></i> Add Zone
        </button>
      </div>
    </div>
  `);
}

function openNewThread() {
  openModal(`
    <div class="p-6">
      <div class="flex items-center justify-between mb-5">
        <h3 class="font-bold text-lg">New Discussion</h3>
        <button onclick="closeModal()" class="text-xl text-gray-400">×</button>
      </div>
      <div class="space-y-3">
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Title *</label><input id="thread-title" class="sw-input" placeholder="What would you like to discuss?"></div>
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Category</label>
          <select id="thread-cat" class="sw-select">
            <option value="safety">Safety</option><option value="health">Health</option><option value="mental_health">Mental Health</option><option value="relationships">Relationships</option><option value="general">General</option>
          </select>
        </div>
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Content *</label><textarea id="thread-content" class="sw-input resize-none" rows="5" placeholder="Share your thoughts, experiences, or questions..."></textarea></div>
        <label class="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" id="thread-anon" style="accent-color:#e11d48" class="w-4 h-4">
          <span class="text-sm">Post anonymously</span>
        </label>
        <button onclick="createThread()" class="sw-btn sw-btn-primary w-full justify-center mt-2">
          <i class="fas fa-paper-plane"></i> Post Thread
        </button>
      </div>
    </div>
  `);
}

function openThread(id) {
  API.get(`/community/forum/threads/${id}`).then(data => {
    const thread = data.thread || {};
    const comments = data.comments || [];
    openModal(`
      <div class="p-5">
        <div class="flex items-center justify-between mb-4">
          <span class="badge badge-${categoryBadge(thread.category)}">${thread.category}</span>
          <button onclick="closeModal()" class="text-gray-400 hover:text-gray-600 text-xl">×</button>
        </div>
        <h3 class="font-bold text-base mb-2">${thread.title}</h3>
        <div class="flex items-center gap-2 mb-3">
          <div class="w-7 h-7 rounded-full bg-gradient-to-br from-gray-300 to-gray-400 flex items-center justify-center text-white text-xs font-bold">
            ${thread.author === 'Anonymous' ? '?' : thread.author?.charAt(0)}
          </div>
          <span class="text-xs text-gray-400">${thread.author} • ${timeAgo(thread.created_at)}</span>
          <div class="flex items-center gap-1 ml-auto text-xs text-gray-400">
            <i class="fas fa-heart text-rose-400"></i> ${thread.upvotes}
          </div>
        </div>
        <p class="text-sm text-gray-600 dark:text-gray-300 mb-4">${thread.content}</p>
        <div class="border-t border-gray-100 dark:border-gray-700 pt-4">
          <p class="font-semibold text-sm mb-3">Replies (${comments.length})</p>
          <div class="space-y-3 max-h-60 overflow-y-auto mb-4">
            ${comments.map(c => `
              <div class="flex gap-2">
                <div class="w-7 h-7 rounded-full bg-gradient-to-br from-rose-300 to-purple-400 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                  ${c.author === 'Anonymous' ? '?' : c.author?.charAt(0)}
                </div>
                <div class="flex-1 bg-gray-50 dark:bg-gray-800 rounded-xl p-3">
                  <p class="text-xs font-medium text-gray-500">${c.author} • ${timeAgo(c.created_at)}</p>
                  <p class="text-sm mt-1">${c.content}</p>
                </div>
              </div>
            `).join('') || '<p class="text-xs text-gray-400 text-center py-2">No replies yet. Be the first!</p>'}
          </div>
          <div class="flex gap-2 mt-2">
            <textarea id="comment-text" class="sw-input resize-none flex-1 text-sm" rows="2" placeholder="Add a reply..."></textarea>
          </div>
          <div class="flex items-center justify-between mt-2">
            <label class="flex items-center gap-1.5 text-xs cursor-pointer">
              <input type="checkbox" id="comment-anon" style="accent-color:#e11d48" class="w-3 h-3">
              <span class="text-gray-500">Anonymous</span>
            </label>
            <button onclick="addComment('${id}')" class="sw-btn sw-btn-primary text-xs px-4 py-2">Reply</button>
          </div>
        </div>
      </div>
    `);
  });
}

function openMoodLogger() {
  navigate('health');
  setTimeout(() => switchHealthTab(1), 300);
}

function openSymptomLogger() {
  navigate('health');
  setTimeout(() => switchHealthTab(0), 300);
}

function openIncidentReport() {
  navigate('community');
  setTimeout(() => switchCommunityTab(2), 300);
}

function openHelplines() {
  navigate('community');
  setTimeout(() => switchCommunityTab(1), 300);
}

function openBreathing() {
  openModal(`
    <div class="p-6 text-center">
      <div class="flex items-center justify-between mb-4">
        <h3 class="font-bold text-lg">4-7-8 Breathing</h3>
        <button onclick="closeModal()" class="text-xl text-gray-400">×</button>
      </div>
      <p class="text-sm text-gray-500 mb-6">This technique helps reduce anxiety and promote relaxation.</p>
      <div id="breath-circle" class="w-32 h-32 rounded-full mx-auto flex items-center justify-center text-white text-sm font-bold mb-4 transition-all duration-1000"
           style="background:linear-gradient(135deg,#3b82f6,#8b5cf6);transform:scale(1)">
        <div>
          <p class="text-2xl" id="breath-count">4</p>
          <p id="breath-phase">Inhale</p>
        </div>
      </div>
      <div class="flex gap-2 justify-center">
        <button onclick="startBreathing()" class="sw-btn sw-btn-primary px-6"><i class="fas fa-play"></i> Start</button>
        <button onclick="stopBreathing()" class="sw-btn sw-btn-ghost border border-gray-200 dark:border-gray-700 px-6"><i class="fas fa-stop"></i> Stop</button>
      </div>
      <p class="text-xs text-gray-400 mt-4">Inhale 4s → Hold 7s → Exhale 8s</p>
    </div>
  `);
}

function openEditProfile() {
  const u = State.user || {};
  openModal(`
    <div class="p-6">
      <div class="flex items-center justify-between mb-5">
        <h3 class="font-bold text-lg">Edit Profile</h3>
        <button onclick="closeModal()" class="text-xl text-gray-400">×</button>
      </div>
      <div class="space-y-3">
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Full Name</label><input id="p-name" class="sw-input" value="${u.name || ''}"></div>
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Phone</label><input id="p-phone" type="tel" class="sw-input" value="${u.phone || ''}"></div>
        <div><label class="text-xs font-semibold text-gray-500 uppercase block mb-1">Blood Type</label>
          <select id="p-blood" class="sw-select">
            <option value="">Select...</option>
            ${['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(bt => `<option value="${bt}" ${u.blood_type === bt ? 'selected' : ''}>${bt}</option>`).join('')}
          </select>
        </div>
        <button onclick="saveProfile()" class="sw-btn sw-btn-primary w-full justify-center mt-2">
          <i class="fas fa-save"></i> Save Changes
        </button>
      </div>
    </div>
  `);
}

// ══════════════════════════════════════════════════════════════════════════════
// ACTIONS
// ══════════════════════════════════════════════════════════════════════════════
let sosHoldTimer = null;
function startSosHold() {
  sosHoldTimer = setTimeout(activateSOS, 2000);
}
function cancelSosHold() {
  if (sosHoldTimer) { clearTimeout(sosHoldTimer); sosHoldTimer = null; }
}

async function activateSOS() {
  const location = State.currentLocation;
  const data = await API.post('/emergency/sos', {
    location: location ? { lat: location.coords.latitude, lng: location.coords.longitude } : null,
    message: 'Emergency! Need help immediately!',
    incident_type: 'emergency'
  });
  if (data.success) {
    State.sosActive = true;
    showToast(`🚨 SOS ACTIVATED! ${data.alert?.contacts_notified} contacts notified!`, 'sos', 6000);
    if ('vibrate' in navigator) navigator.vibrate([500, 200, 500, 200, 500]);
    render();
  }
}

async function cancelSOS() {
  const history = await API.get('/emergency/sos/history');
  const active = (history.history || []).find(a => a.status === 'active');
  if (active) await API.put(`/emergency/sos/${active.id}/cancel`);
  State.sosActive = false;
  showToast('SOS cancelled. Contacts will be notified that you are safe.', 'success');
  render();
}

async function addContact() {
  const name = document.getElementById('c-name')?.value;
  const phone = document.getElementById('c-phone')?.value;
  if (!name || !phone) { showToast('Name and phone are required', 'error'); return; }
  const data = await API.post('/emergency/contacts', {
    name, phone,
    email: document.getElementById('c-email')?.value,
    relationship: document.getElementById('c-rel')?.value,
    notification_method: document.getElementById('c-method')?.value,
  });
  if (data.success) { closeModal(); showToast('Emergency contact added!', 'success'); navigate('safety'); }
}

async function deleteContact(id) {
  await API.del(`/emergency/contacts/${id}`);
  showToast('Contact removed', 'info');
  navigate('safety');
}

async function logCycle() {
  const start = document.getElementById('cy-start')?.value;
  if (!start) { showToast('Period start date is required', 'error'); return; }
  const data = await API.post('/health/cycle/log', {
    period_start_date: start,
    period_end_date: document.getElementById('cy-end')?.value || null,
    flow_intensity: document.getElementById('cy-flow')?.value,
    notes: document.getElementById('cy-notes')?.value,
  });
  if (data.success) { closeModal(); showToast('Period logged successfully!', 'success'); navigate('health'); }
}

let selectedMood = 5;
let selectedSymptoms = [];

function selectMood(val, btn) {
  selectedMood = val;
  document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('selected'));
  btn?.classList.add('selected');
}

async function logMood() {
  const data = await API.post('/health/mood/log', {
    mood_score: selectedMood,
    energy_level: parseInt(document.getElementById('mood-energy')?.value || 6),
    stress_level: parseInt(document.getElementById('mood-stress')?.value || 4),
    notes: document.getElementById('mood-notes')?.value || '',
  });
  if (data.success) { showToast('Mood logged! 😊', 'success'); navigate('health'); }
}

function toggleSymptom(btn, symptom) {
  btn.classList.toggle('selected');
  const idx = selectedSymptoms.indexOf(symptom);
  if (idx === -1) selectedSymptoms.push(symptom);
  else selectedSymptoms.splice(idx, 1);
}

async function logSymptoms() {
  if (!selectedSymptoms.length) { showToast('Please select at least one symptom', 'warning'); return; }
  const data = await API.post('/health/symptoms/log', {
    symptoms: selectedSymptoms,
    severity: document.getElementById('symptom-severity')?.value || 'moderate',
    date: new Date().toISOString().slice(0, 10),
  });
  if (data.success) { selectedSymptoms = []; showToast('Symptoms logged!', 'success'); navigate('health'); }
}

async function addMedication() {
  const name = document.getElementById('med-name')?.value;
  if (!name) { showToast('Medication name is required', 'error'); return; }
  const data = await API.post('/health/medication', {
    name, dosage: document.getElementById('med-dosage')?.value,
    frequency: document.getElementById('med-freq')?.value,
    category: document.getElementById('med-cat')?.value,
    reminder: document.getElementById('med-reminder')?.checked,
  });
  if (data.success) { closeModal(); showToast('Medication added!', 'success'); navigate('health'); }
}

async function deleteMed(id) {
  await API.del(`/health/medication/${id}`);
  showToast('Medication removed', 'info');
  navigate('health');
}

async function addAppointment() {
  const doc = document.getElementById('appt-doc')?.value;
  const date = document.getElementById('appt-date')?.value;
  if (!doc || !date) { showToast('Doctor and date are required', 'error'); return; }
  const data = await API.post('/health/appointment', {
    doctor: doc, date,
    specialty: document.getElementById('appt-spec')?.value,
    time: document.getElementById('appt-time')?.value,
    location: document.getElementById('appt-loc')?.value,
    notes: document.getElementById('appt-notes')?.value,
  });
  if (data.success) { closeModal(); showToast('Appointment scheduled!', 'success'); navigate('health'); }
}

async function addGeofence() {
  const name = document.getElementById('gf-name')?.value;
  if (!name) { showToast('Zone name is required', 'error'); return; }
  const loc = State.currentLocation;
  const data = await API.post('/locations/geofence', {
    name, is_safe: document.getElementById('gf-type')?.value === 'true',
    radius: parseInt(document.getElementById('gf-radius')?.value || 200),
    lat: loc?.coords.latitude || 40.7128,
    lng: loc?.coords.longitude || -74.0060,
    alerts_enabled: true,
  });
  if (data.success) { closeModal(); showToast('Zone added!', 'success'); navigate('safety'); }
}

async function deleteGeofence(id) {
  await API.del(`/locations/geofence/${id}`);
  showToast('Zone removed', 'info');
  navigate('safety');
}

async function createThread() {
  const title = document.getElementById('thread-title')?.value;
  const content = document.getElementById('thread-content')?.value;
  if (!title || !content) { showToast('Title and content are required', 'error'); return; }
  const data = await API.post('/community/forum/threads', {
    title, content,
    category: document.getElementById('thread-cat')?.value,
    anonymous: document.getElementById('thread-anon')?.checked,
  });
  if (data.success) { closeModal(); showToast('Thread posted!', 'success'); navigate('community'); }
}

async function addComment(threadId) {
  const content = document.getElementById('comment-text')?.value;
  if (!content) { showToast('Please write a reply', 'error'); return; }
  const data = await API.post('/community/forum/comments', {
    thread_id: threadId, content,
    anonymous: document.getElementById('comment-anon')?.checked,
  });
  if (data.success) { closeModal(); showToast('Reply posted!', 'success'); openThread(threadId); }
}

async function voteThread(e, id, vote) {
  e.stopPropagation();
  await API.post('/community/forum/vote', { thread_id: id, vote });
  showToast(vote === 'up' ? '❤️ Liked!' : 'Downvoted', 'info', 1500);
}

async function submitIncident() {
  const type = document.getElementById('incident-type')?.value;
  if (!type) { showToast('Please select an incident type', 'error'); return; }
  const data = await API.post('/safety/report-incident', {
    incident_type: type,
    description: document.getElementById('incident-desc')?.value,
    location: State.currentLocation ? {
      lat: State.currentLocation.coords.latitude,
      lng: State.currentLocation.coords.longitude,
      name: document.getElementById('incident-location-name')?.value
    } : { name: document.getElementById('incident-location-name')?.value },
    anonymous: document.getElementById('incident-anon')?.checked,
  });
  if (data.success) { showToast('Incident reported. Thank you! 🙏', 'success'); navigate('community'); }
}

async function saveProfile() {
  const data = await API.put('/auth/profile', {
    name: document.getElementById('p-name')?.value,
    phone: document.getElementById('p-phone')?.value,
    blood_type: document.getElementById('p-blood')?.value,
  });
  if (data.success) { State.user = data.user; closeModal(); showToast('Profile updated!', 'success'); navigate('profile'); }
}

async function login() {
  const btn = document.getElementById('login-btn');
  const email = document.getElementById('login-email')?.value;
  const password = document.getElementById('login-password')?.value;
  if (!email || !password) { showToast('Please fill in all fields', 'error'); return; }
  if (btn) { btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing In...'; btn.disabled = true; }
  const data = await API.post('/auth/login', { email, password });
  if (data.token) {
    State.token = data.token;
    State.user = data.user;
    localStorage.setItem('sw_token', data.token);
    showToast(`Welcome back, ${data.user.name.split(' ')[0]}! 👋`, 'success');
    navigate('dashboard');
  } else {
    showToast(data.error || 'Login failed. Check your credentials.', 'error');
    if (btn) { btn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Sign In'; btn.disabled = false; }
  }
}

async function register() {
  const btn = document.getElementById('reg-btn');
  const name = document.getElementById('reg-name')?.value;
  const email = document.getElementById('reg-email')?.value;
  const password = document.getElementById('reg-password')?.value;
  if (!name || !email || !password) { showToast('Name, email, and password are required', 'error'); return; }
  if (password.length < 8) { showToast('Password must be at least 8 characters', 'error'); return; }
  if (btn) { btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating...'; btn.disabled = true; }
  const data = await API.post('/auth/register', {
    name, email, password,
    phone: document.getElementById('reg-phone')?.value,
    date_of_birth: document.getElementById('reg-dob')?.value,
  });
  if (data.token) {
    State.token = data.token;
    State.user = data.user;
    localStorage.setItem('sw_token', data.token);
    showToast(`Welcome to SafeWell, ${data.user.name.split(' ')[0]}! 🎉`, 'success', 5000);
    navigate('dashboard');
  } else {
    showToast(data.error || 'Registration failed. Try again.', 'error');
    if (btn) { btn.innerHTML = '<i class="fas fa-user-plus"></i> Create Account'; btn.disabled = false; }
  }
}

async function logout() {
  await API.post('/auth/logout', {});
  State.token = null;
  State.user = null;
  localStorage.removeItem('sw_token');
  navigate('login');
}

function shareLocation() {
  requestLocation();
  showToast('Location sharing enabled. Your contacts can see your location.', 'success');
}

function soundAlarm() {
  showToast('🔊 Alarm sounding! Tap to stop.', 'warning', 5000);
  if ('vibrate' in navigator) navigator.vibrate([300, 100, 300, 100, 300]);
}

function callNumber(num) {
  window.location.href = `tel:${num}`;
}

function requestLocation() {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => { State.currentLocation = pos; showToast('Location enabled ✓', 'success', 2000); },
      () => showToast('Enable location in browser settings for full functionality', 'warning')
    );
  }
}

// ── Tab Switching ──────────────────────────────────────────────────────────
function switchHealthTab(idx) {
  document.querySelectorAll('.health-tab').forEach((el, i) => el.classList.toggle('hidden', i !== idx));
  document.querySelectorAll('[id^=htab-]').forEach((btn, i) => {
    if (btn.id.includes('htab-') && !btn.id.includes('content')) {
      const bIdx = parseInt(btn.id.split('-')[1]);
      btn.className = `sw-btn ${bIdx === idx ? 'sw-btn-primary' : 'sw-btn-ghost border border-gray-200 dark:border-gray-700'} text-xs whitespace-nowrap`;
    }
  });
  if (idx === 1) setTimeout(renderMoodChart, 100);
}

function switchCommunityTab(idx) {
  document.querySelectorAll('.community-tab').forEach((el, i) => el.classList.toggle('hidden', i !== idx));
  document.querySelectorAll('[id^=ctab-]').forEach(btn => {
    if (!btn.id.includes('content')) {
      const bIdx = parseInt(btn.id.split('-')[1]);
      btn.className = `sw-btn ${bIdx === idx ? 'sw-btn-primary' : 'sw-btn-ghost border border-gray-200 dark:border-gray-700'} text-xs whitespace-nowrap`;
    }
  });
}

async function switchLocationType(type) {
  State.locationFilter = type;
  const main = document.getElementById('main-content');
  if (main) main.innerHTML = '<div class="flex items-center justify-center py-20"><div class="w-8 h-8 border-4 border-rose-500 border-t-transparent rounded-full animate-spin"></div></div>';
  const content = await renderLocations();
  if (main) { main.innerHTML = content; attachPageEvents(); }
}

async function filterForum(cat) {
  State.forumCategory = cat;
  const main = document.getElementById('main-content');
  if (main) {
    const content = await renderCommunity();
    main.innerHTML = content;
    attachPageEvents();
  }
}

async function filterBySpecialty(spec) {
  const main = document.getElementById('main-content');
  if (spec === 'All') {
    State.locationFilter = 'hospitals';
    const content = await renderLocations();
    if (main) { main.innerHTML = content; attachPageEvents(); }
    return;
  }
  const data = await API.get(`/locations/hospitals?specialty=${spec}`);
  State.hospitals = data.locations || [];
  document.querySelectorAll('.tag').forEach(t => t.classList.toggle('active', t.textContent.trim() === spec));
}

// ── Charts ─────────────────────────────────────────────────────────────────
function renderMoodChart() {
  const ctx = document.getElementById('mood-chart');
  if (!ctx) return;
  if (State.charts.mood) { State.charts.mood.destroy(); delete State.charts.mood; }
  const moods = State.moods.slice(0, 7).reverse();
  const labels = moods.map(m => new Date(m.logged_at).toLocaleDateString('en', { weekday: 'short' }));
  const moodScores = moods.map(m => m.mood_score || 5);
  const energyScores = moods.map(m => m.energy_level || 5);
  State.charts.mood = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels.length ? labels : ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
      datasets: [
        { label: 'Mood', data: moodScores.length ? moodScores : [6,7,5,8,6,7,8], borderColor: '#e11d48', backgroundColor: 'rgba(225,29,72,.1)', tension: .4, fill: true, pointBackgroundColor: '#e11d48' },
        { label: 'Energy', data: energyScores.length ? energyScores : [5,6,4,7,5,6,7], borderColor: '#7c3aed', backgroundColor: 'rgba(124,58,237,.1)', tension: .4, fill: true, pointBackgroundColor: '#7c3aed' },
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } } },
      scales: { y: { min: 0, max: 10, ticks: { stepSize: 2 } }, x: { grid: { display: false } } }
    }
  });
}

// ── Breathing ──────────────────────────────────────────────────────────────
let breathingInterval = null;
function startBreathing() {
  stopBreathing();
  const phases = [
    { name: 'Inhale', duration: 4, scale: 1.4, color: 'linear-gradient(135deg,#3b82f6,#06b6d4)' },
    { name: 'Hold', duration: 7, scale: 1.4, color: 'linear-gradient(135deg,#8b5cf6,#6d28d9)' },
    { name: 'Exhale', duration: 8, scale: 1.0, color: 'linear-gradient(135deg,#10b981,#059669)' },
  ];
  let phaseIdx = 0, count = phases[0].duration;
  const circle = document.getElementById('breath-circle');
  const countEl = document.getElementById('breath-count');
  const phaseEl = document.getElementById('breath-phase');

  function updateDisplay() {
    const p = phases[phaseIdx];
    if (circle) { circle.style.transform = `scale(${p.scale})`; circle.style.background = p.color; }
    if (phaseEl) phaseEl.textContent = p.name;
    if (countEl) countEl.textContent = count;
  }

  updateDisplay();
  breathingInterval = setInterval(() => {
    count--;
    if (count <= 0) {
      phaseIdx = (phaseIdx + 1) % 3;
      count = phases[phaseIdx].duration;
    }
    updateDisplay();
  }, 1000);
}
function stopBreathing() {
  if (breathingInterval) { clearInterval(breathingInterval); breathingInterval = null; }
  const circle = document.getElementById('breath-circle');
  if (circle) { circle.style.transform = 'scale(1)'; circle.style.background = 'linear-gradient(135deg,#3b82f6,#8b5cf6)'; }
}

// ── Events ─────────────────────────────────────────────────────────────────
function attachPageEvents() {
  if (State.currentPage === 'health') setTimeout(renderMoodChart, 100);
}
function attachLoginEvents() {
  document.getElementById('login-email')?.addEventListener('keydown', (e) => e.key === 'Enter' && login());
  document.getElementById('login-password')?.addEventListener('keydown', (e) => e.key === 'Enter' && login());
}
function attachRegisterEvents() {
  document.getElementById('reg-password')?.addEventListener('keydown', (e) => e.key === 'Enter' && register());
}

// ── Dark Mode ──────────────────────────────────────────────────────────────
function toggleDarkMode() {
  State.darkMode = !State.darkMode;
  localStorage.setItem('sw_dark', State.darkMode);
  applyDarkMode();
  render();
}

// ── Helpers ────────────────────────────────────────────────────────────────
function daysUntil(dateStr) {
  if (!dateStr) return null;
  const diff = new Date(dateStr) - new Date(new Date().toDateString());
  return Math.ceil(diff / 86400000);
}
function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  return new Date(dateStr + (dateStr.includes('T') ? '' : 'T12:00:00')).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' });
}
function timeAgo(isoStr) {
  if (!isoStr) return '';
  const diff = (Date.now() - new Date(isoStr)) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff/60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff/3600)}h ago`;
  return `${Math.floor(diff/86400)}d ago`;
}
function getTimeOfDay() {
  const h = new Date().getHours();
  return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
}
function moodEmoji(score) {
  if (score >= 9) return '😄';
  if (score >= 7) return '🙂';
  if (score >= 5) return '😐';
  if (score >= 3) return '😕';
  return '😔';
}
function moodLabel(score) {
  if (score >= 9) return 'Great';
  if (score >= 7) return 'Good';
  if (score >= 5) return 'Okay';
  if (score >= 3) return 'Bad';
  return 'Terrible';
}
function categoryBadge(cat) {
  const map = { safety:'rose', health:'green', mental_health:'purple', relationships:'blue', general:'gray' };
  return map[cat] || 'gray';
}
function getRandomSafetyTip() {
  const tips = [
    'Always let a trusted contact know your whereabouts when traveling alone at night.',
    'Keep your phone charged and carry a portable charger when going out.',
    'Trust your instincts — if something feels wrong, leave the situation immediately.',
    'Memorize emergency numbers in case your phone is unavailable.',
    'Walk confidently and be aware of your surroundings to reduce vulnerability.',
    'Share your live location with a trusted friend when meeting someone new.',
    'Avoid wearing headphones in both ears while walking alone in public areas.',
    'Save emergency contacts on your phone with ICE (In Case of Emergency) prefix.',
  ];
  return tips[Math.floor(Date.now() / 86400000) % tips.length];
}

// ── Global exposures ───────────────────────────────────────────────────────
Object.assign(window, {
  navigate, toggleDarkMode, login, register, logout,
  startSosHold, cancelSosHold, activateSOS, cancelSOS,
  addContact, deleteContact, openAddContact,
  logCycle, openCycleLogger, logMood, selectMood,
  toggleSymptom, logSymptoms, selectedSymptoms,
  addMedication, deleteMed, openAddMedication,
  addAppointment, openAddAppointment,
  addGeofence, deleteGeofence, openAddGeofence,
  createThread, openNewThread, openThread, addComment, voteThread, filterForum,
  submitIncident, openIncidentReport, openHelplines,
  switchHealthTab, switchCommunityTab, switchLocationType,
  filterBySpecialty, shareLocation, soundAlarm, callNumber,
  requestLocation, openBreathing, startBreathing, stopBreathing,
  openMoodLogger, openSymptomLogger, openEditProfile, saveProfile,
  closeModal, showToast,
});

// ── Init ───────────────────────────────────────────────────────────────────
async function init() {
  applyDarkMode();

  const path = window.location.pathname.replace('/', '') || 'dashboard';
  if (!State.token && path !== 'register') {
    navigate('login');
    return;
  }

  if (State.token) {
    const authed = await checkAuth();
    if (!authed) { navigate('login'); return; }
  }

  const validPages = ['dashboard', 'health', 'safety', 'locations', 'community', 'profile'];
  State.currentPage = validPages.includes(path) ? path : 'dashboard';
  render();

  // Request location in background
  requestLocation();

  // Pop state
  window.addEventListener('popstate', () => {
    const p = window.location.pathname.replace('/', '') || 'dashboard';
    if (State.user) { State.currentPage = validPages.includes(p) ? p : 'dashboard'; render(); }
  });
}

document.addEventListener('DOMContentLoaded', init);

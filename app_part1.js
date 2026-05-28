/* =======================
DataStore (API Backend)
Backend: http://localhost:8085
======================= */
const API_BASE = '';

// Cache for local state
let _records = [];
let _foods = [];
let _settings = null;

const DataStore = {
  // --- Settings ---
  async getSettings() {
    if (_settings) return _settings;
    const res = await fetch(`${API_BASE}/api/settings`);
    _settings = await res.json();
    return _settings;
  },
  
  async saveSettings(settings) {
    const res = await fetch(`${API_BASE}/api/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings)
    });
    _settings = settings;
    return res.json();
  },
  
  // --- Records ---
  async getRecords() {
    const res = await fetch(`${API_BASE}/api/records`);
    _records = await res.json();
    return _records;
  },
  
  async getRecord(date) {
    const records = await this.getRecords();
    return records.find(r => r.date === date) || null;
  },
  
  async saveRecord(record) {
    const res = await fetch(`${API_BASE}/api/records`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record)
    });
    return res.json();
  },
  
  async deleteRecord(date) {
    const res = await fetch(`${API_BASE}/api/records/delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date })
    });
    return res.json();
  },
  
  // --- Foods ---
  async getFoods() {
    const res = await fetch(`${API_BASE}/api/foods`);
    _foods = await res.json();
    return _foods;
  },
  
  async addFood(name, kcal) {
    const res = await fetch(`${API_BASE}/api/foods`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, kcal })
    });
    return res.json();
  },
  
  async deleteFood(id) {
    const res = await fetch(`${API_BASE}/api/foods/delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id })
    });
    return res.json();
  },
  
  // --- Theme (still localStorage) ---
  getTheme() {
    return localStorage.getItem('cc_theme') || 'dark';
  },
  
  saveTheme(theme) {
    localStorage.setItem('cc_theme', theme);
  },
  
  // --- Backup & Restore ---
  async exportData() {
    const res = await fetch(`${API_BASE}/api/backup`);
    const data = await res.json();
    return JSON.stringify(data, null, 2);
  },
  
  async importData(jsonStr) {
    try {
      const data = JSON.parse(jsonStr);
      const res = await fetch(`${API_BASE}/api/restore`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      return res.ok;
    } catch (e) {
      return false;
    }
  },
  
  async clearAll() {
    const res = await fetch(`${API_BASE}/api/clear`, {
      method: 'POST'
    });
    return res.json();
  }
};

/* =======================
App Logic
======================= */

// Helpers
const $ = id => document.getElementById(id);

function getTodayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function getWeekdayName(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return ["週日","週一","週二","週三","週四","週五","週六"][date.getDay()];
}

function showMsg(el, msg, isError = false) {
  el.textContent = msg;
  el.className = 'msg-hint ' + (isError ? 'err' : 'ok');
  setTimeout(() => el.textContent = '', 4000);
}

// State
let currentMeals = { breakfast: [], lunch: [], dinner: [] };
let currentBmr = 1650;

document.addEventListener('DOMContentLoaded', async () => {
  // Configure Lucide to use thinner, more premium strokes
  lucide.createIcons({
    attrs: {
      'stroke-width': 1.5
    }
  });
  
  // Init theme (sync, from localStorage)
  initTheme();
  
  // Load data from API
  await loadData();
  
  initNav();
  initDailyView();
  initSettingsView();
  initFoodsView();
  
  // Check initial tab
  document.querySelector('.nav-btn.active').click();
});

async function loadData() {
  // Load settings
  const settings = await DataStore.getSettings();
  currentBmr = settings.bmr || 1650;
  
  // Load foods into cache
  await DataStore.getFoods();
}

// Navigation
function initNav() {
  document.querySelectorAll('.nav-btn[data-target]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      // Update active class on buttons
      document.querySelectorAll('.nav-btn[data-target]').forEach(b => b.classList.remove('active'));
      const targetBtn = e.currentTarget;
      targetBtn.classList.add('active');
      
      // Show target section
      const targetId = targetBtn.getAttribute('data-target');
      document.querySelectorAll('.view-section').forEach(sec => sec.classList.remove('active'));
      $(targetId).classList.add('active');
      
      // Hook specific view logic
      if (targetId === 'view-dashboard') loadDashboard();
      if (targetId === 'view-foods') await renderFoodsList();
      if (targetId === 'view-daily') await loadForDate($('record-date').value);
    });
  });
}

// Theme
function initTheme() {
  const currentTheme = DataStore.getTheme();
  applyTheme(currentTheme);
  
  $('theme-toggle-btn').addEventListener('click', () => {
    const newTheme = document.body.classList.contains('light-mode') ? 'dark' : 'light';
    applyTheme(newTheme);
    DataStore.saveTheme(newTheme);
  });
}

function applyTheme(theme) {
  const btn = $('theme-toggle-btn');
  if (theme === 'light') {
    document.body.classList.add('light-mode');
    btn.innerHTML = `<i data-lucide="sun"></i><span>切換主題</span>`;
  } else {
    document.body.classList.remove('light-mode');
    btn.innerHTML = `<i data-lucide="moon"></i><span>切換主題</span>`;
  }
  lucide.createIcons({ root: btn, attrs: { 'stroke-width': 1.5 } });
}

/* =======================
DataStore (API Backend)
Backend: http://localhost:8085
======================= */
const API_BASE = '';
let _records = [];
let _foods = [];
let _settings = null;

const DataStore = {
  async getSettings() {
    if (_settings) return _settings;
    const res = await fetch(`${API_BASE}/api/settings`);
    _settings = await res.json();
    return _settings;
  },
  async saveSettings(settings) {
    const res = await fetch(`${API_BASE}/api/settings`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings)
    });
    _settings = settings;
    return res.json();
  },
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
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record)
    });
    return res.json();
  },
  async deleteRecord(date) {
    const res = await fetch(`${API_BASE}/api/records/delete`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date })
    });
    return res.json();
  },
  async getFoods() {
    const res = await fetch(`${API_BASE}/api/foods`);
    _foods = await res.json();
    return _foods;
  },
  async addFood(name, kcal) {
    const res = await fetch(`${API_BASE}/api/foods`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, kcal })
    });
    return res.json();
  },
  async deleteFood(id) {
    const res = await fetch(`${API_BASE}/api/foods/delete`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id })
    });
    return res.json();
  },
  getTheme() { return localStorage.getItem('cc_theme') || 'dark'; },
  saveTheme(theme) { localStorage.setItem('cc_theme', theme); },
  async exportData() {
    const res = await fetch(`${API_BASE}/api/backup`);
    const data = await res.json();
    return JSON.stringify(data, null, 2);
  },
  async importData(jsonStr) {
    try {
      const data = JSON.parse(jsonStr);
      const res = await fetch(`${API_BASE}/api/restore`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      return res.ok;
    } catch (e) { return false; }
  },
  async clearAll() {
    const res = await fetch(`${API_BASE}/api/clear`, { method: 'POST' });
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
 // 等待 lucide 庫加載
 if (typeof lucide === 'undefined') {
 console.warn('Lucide not loaded, skipping icon initialization');
 } else {
 // Configure Lucide to use thinner, more premium strokes
 lucide.createIcons({
 attrs: {
 'stroke-width': 1.5
 }
 });
 }
 initTheme();
 await initNav();
 await initDailyView();
 await initSettingsView();
 await initFoodsView();
    
    // Check initial tab
    document.querySelector('.nav-btn.active').click();
  });
  
  // Navigation
  async function initNav() {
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
        if (targetId === 'view-dashboard') await loadDashboard();
        if (targetId === 'view-foods') await renderFoodsList();
        if (targetId === 'view-daily') await loadForDate($('record-date').value);
      });
    });
  }
  
  // Theme
  function initTheme() {
    const currentTheme = DataStore.getTheme();
    applyTheme(currentTheme);
    
    $('theme-toggle-btn').addEventListener('click', async () => {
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
  
  /* =======================
     Daily View
     ======================= */
  async function initDailyView() {
    const dateInput = $('record-date');
    dateInput.value = getTodayStr();
    
dateInput.addEventListener('change', async () => {
  await loadForDate(dateInput.value);
});
  
    $('bmr-input').addEventListener('input', () => { currentBmr = parseInt($('bmr-input').value) || 0; updateCalc(); });
    $('exercise-kcal').addEventListener('input', updateCalc);
    
    $('save-record-btn').addEventListener('click', saveDailyRecord);
    
    // Modal events
    document.querySelectorAll('.close-modal-btn').forEach(b => b.addEventListener('click', closeFoodModal));
    $('modal-food-search').addEventListener('input', filterModalFoods);
    document.querySelectorAll('.pick-food-btn').forEach(b => {
      b.addEventListener('click', (e) => openFoodModal(e.currentTarget.getAttribute('data-meal')));
    });
    
    // Initial load
    await loadForDate(dateInput.value);
  }
  
  async function loadForDate(dateStr) {
    const settings = await DataStore.getSettings();
    currentBmr = settings.bmr;
    $('bmr-input').value = currentBmr;
    
    renderPlanBanners(dateStr, settings);
    
    const rec = await DataStore.getRecord(dateStr);
    currentMeals = { breakfast: [], lunch: [], dinner: [] };
    
    if (rec) {
      currentBmr = rec.bmr || settings.bmr;
      $('bmr-input').value = currentBmr;
      $('exercise-kcal').value = rec.exercise_kcal || 0;
      $('record-weight').value = rec.weight || '';
      $('record-notes').value = rec.notes || '';
      
      (rec.meals || []).forEach(m => {
        if (currentMeals[m._meal]) {
          currentMeals[m._meal].push({ name: m.name, kcal: m.kcal });
        }
      });
    } else {
      $('exercise-kcal').value = 0;
      $('record-weight').value = '';
      $('record-notes').value = '';
    }
  
    renderMeals('breakfast');
    renderMeals('lunch');
    renderMeals('dinner');
    updateCalc();
    updateWeekSummary(dateStr);
  }
  
  function renderPlanBanners(dateStr, settings) {
    $('weekday-badge').textContent = getWeekdayName(dateStr);
    const [y, m, d] = dateStr.split("-").map(Number);
    const selDate = new Date(y, m - 1, d);
    const selDow = selDate.getDay();
    const wp = settings.weeklyPlan;
    
    const cp = wp[String(selDow)] || { carbon: '-', diet: '-' };
    const tag = $('plan-tag');
    tag.textContent = `${cp.carbon} / ${cp.diet}`;
    tag.className = 'tag ' + (cp.carbon === '多碳' ? 'tag-hc' : cp.carbon === '少碳' ? 'tag-lc' : 'tag-nc');
  
    // Render 7 day grid
    const grid = $('plan-grid');
    grid.innerHTML = '';
    const dayNames = ["日","一","二","三","四","五","六"];
    for(let i=0; i<7; i++) {
      const p = wp[String(i)] || {};
      const cc = p.carbon === '多碳' ? 'hc' : p.carbon === '少碳' ? 'lc' : 'nc';
      const iconName = p.carbon === '多碳' ? 'flame' : p.carbon === '少碳' ? 'leaf' : 'coffee';
      const isToday = i === selDow;
      
      const div = document.createElement('div');
      div.className = `plan-day ${cc} ${isToday ? 'today' : ''}`;
      div.innerHTML = `
        <div class="pd-weekday">週${dayNames[i]}</div>
        <div class="pd-carbon-wrap">
          <i class="pd-icon" data-lucide="${iconName}"></i>
          <span class="pd-carbon">${p.carbon || '-'}</span>
        </div>
        <div style="font-size: 0.75rem; margin-top:4px; color: var(--text-muted)">${p.diet || ''}</div>
      `;
      grid.appendChild(div);
    }
    lucide.createIcons({ root: grid, attrs: { 'stroke-width': 1.5 } });
  }
  
  function renderMeals(type) {
    const list = $(`meal-${type}`);
    list.innerHTML = currentMeals[type].map((m, i) => `
      <div class="meal-item">
        <span>${m.name}</span>
        <div style="display:flex; gap:12px; align-items:center;">
          <span style="color:var(--text-muted)">${m.kcal} kcal</span>
          <button class="meal-item-del" onclick="removeMeal('${type}', ${i})"><i data-lucide="trash-2" style="width:16px;height:16px"></i></button>
        </div>
      </div>
    `).join('');
    lucide.createIcons({ root: list, attrs: { 'stroke-width': 1.5 } });
  }
  
  // Auto-save debounce timer
  let autoSaveTimer = null;

  function triggerAutoSave() {
    if (!$('record-date').value) return;
    clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(async () => {
      // Trigger save silently
      const date = $('record-date').value;
      const meals = [
        ...currentMeals.breakfast.map(m => ({...m, _meal: 'breakfast'})),
        ...currentMeals.lunch.map(m => ({...m, _meal: 'lunch'})),
        ...currentMeals.dinner.map(m => ({...m, _meal: 'dinner'}))
      ];
      
      const record = {
        date,
        bmr: currentBmr,
        exercise_kcal: parseInt($('exercise-kcal').value) || 0,
        weight: parseFloat($('record-weight').value) || null,
        notes: $('record-notes').value.trim(),
        meals
      };
      
      try {
        await DataStore.saveRecord(record);
        // Show subtle auto-save indicator (Luxury Dark Mode style)
        showAutoSaveBadge();
      } catch(e) {
        console.error('Auto-save failed:', e);
      }
    }, 1000);
  }

  function showAutoSaveBadge() {
    const badge = document.createElement('span');
    badge.textContent = '✓ 已自動儲存';
    badge.style.cssText = 'position:fixed;bottom:20px;right:20px;background:rgba(18,18,18,0.95);color:#c5a059;border:1px solid rgba(197,160,89,0.3);padding:10px 18px;border-radius:12px;font-weight:600;font-size:13px;z-index:9999;box-shadow:0 4px 20px rgba(0,0,0,0.6);backdrop-filter:blur(10px);white-space:nowrap;';
    document.body.appendChild(badge);
    setTimeout(() => {
      badge.style.transition = 'opacity 0.5s, transform 0.5s';
      badge.style.opacity = '0';
      badge.style.transform = 'translateY(-10px)';
      setTimeout(() => badge.remove(), 500);
    }, 2000);
  }

  window.addMeal = function(type) {
    const nameEl = $({ breakfast: "bf-name", lunch: "lu-name", dinner: "di-name" }[type]);
    const kcalEl = $({ breakfast: "bf-kcal", lunch: "lu-kcal", dinner: "di-kcal" }[type]);
    const name = nameEl.value.trim();
    const kcal = parseInt(kcalEl.value) || 0;
    if (!name || kcal <= 0) return;
    currentMeals[type].push({ name, kcal });
    nameEl.value = "";
    kcalEl.value = "";
    renderMeals(type);
    updateCalc();
    triggerAutoSave(); // ← Auto-save on add
  };
  
  window.removeMeal = function(type, idx) {
    currentMeals[type].splice(idx, 1);
    renderMeals(type);
    updateCalc();
  };
  
  function updateCalc() {
    const exKcal = parseInt($('exercise-kcal').value) || 0;
    const consumed = [...currentMeals.breakfast, ...currentMeals.lunch, ...currentMeals.dinner]
      .reduce((s, m) => s + (m.kcal || 0), 0);
    const burned = currentBmr + exKcal;
    const deficit = consumed - burned;
    const fat = (deficit / 7700).toFixed(3);
  
    $('disp-total-burned').textContent = burned + " kcal";
    $('disp-consumed').textContent = consumed + " kcal";
    
    const dEl = $('disp-deficit');
    dEl.textContent = (deficit >= 0 ? "+" : "") + deficit + " kcal";
    dEl.style.color = deficit <= 0 ? "var(--accent)" : "var(--danger)";
  
    const fEl = $('disp-fat');
    fEl.textContent = (deficit <= 0 ? "" : "+") + fat + " kg";
    fEl.style.color = deficit <= 0 ? "var(--accent)" : "var(--danger)";
    
    // Progress bar
    const pFill = $('intake-progress-fill');
    const pText = $('intake-progress-text');
    const pHint = $('intake-exceed-hint');
    const target = Math.max(consumed, burned);
    const pct = target > 0 ? Math.min((consumed / target) * 100, 100) : 0;
    
    pFill.style.width = pct + '%';
    if (consumed > burned) {
      pFill.classList.add('over');
      pHint.textContent = `+${consumed - burned} kcal 超標`;
    } else {
      pFill.classList.remove('over');
      pHint.textContent = '';
    }
    pText.textContent = `${consumed} / ${burned} kcal`;
  }
  
  async function saveDailyRecord() {
    const date = $('record-date').value;
    const meals = [
      ...currentMeals.breakfast.map(m => ({...m, _meal: 'breakfast'})),
      ...currentMeals.lunch.map(m => ({...m, _meal: 'lunch'})),
      ...currentMeals.dinner.map(m => ({...m, _meal: 'dinner'}))
    ];
    
    const record = {
      date,
      bmr: currentBmr,
      exercise_kcal: parseInt($('exercise-kcal').value) || 0,
      weight: parseFloat($('record-weight').value) || null,
      notes: $('record-notes').value.trim(),
      meals
    };
    
    await DataStore.saveRecord(record);
    showMsg($('save-msg'), '✓ 記錄已儲存成功');
    updateWeekSummary(date);
    
    // Also save settings if BMR changed
    const settings = await DataStore.getSettings();
    if (settings.bmr !== currentBmr) {
      settings.bmr = currentBmr;
      DataStore.saveSettings(settings);
    }
  }
  
  async function updateWeekSummary(dateStr) {
    const records = await DataStore.getRecords();
    const [y, m, d] = dateStr.split("-").map(Number);
    const selDate = new Date(y, m - 1, d);
    const selDow = selDate.getDay();
    const sun = new Date(selDate); sun.setDate(selDate.getDate() - selDow);
    
    let wDeficit = 0;
    for(let i=0; i<7; i++) {
      const dt = new Date(sun); dt.setDate(sun.getDate() + i);
      const ds = `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;
      const rec = records.find(r => r.date === ds);
      if (rec) wDeficit += rec.deficit || 0;
    }
    
    const wFat = (wDeficit / 7700).toFixed(3);
    const elDef = $('week-total-deficit');
    const elFat = $('week-total-fat');
    
    elDef.textContent = (wDeficit >= 0 ? '+' : '') + wDeficit + ' kcal';
    elDef.style.color = wDeficit <= 0 ? 'var(--accent)' : 'var(--danger)';
    
    elFat.textContent = (wDeficit <= 0 ? '' : '+') + wFat + ' kg';
    elFat.style.color = wDeficit <= 0 ? 'var(--accent)' : 'var(--danger)';
  }
  
/* --- Food Modal --- */
let activeMealForModal = null;

async function openFoodModal(mealType) {
activeMealForModal = mealType;
$('food-modal').classList.add('show');
$('modal-food-search').value = '';
await renderModalFoods();
$('modal-food-search').focus();
}
  
  function closeFoodModal() {
    $('food-modal').classList.remove('show');
    activeMealForModal = null;
  }
  
  async function renderModalFoods(filter = '') {
    const foods = await DataStore.getFoods();
    const list = $('modal-food-list');
    
    const filtered = filter ? foods.filter(f => f.name.toLowerCase().includes(filter.toLowerCase())) : foods;
    
    if (filtered.length === 0) {
      list.innerHTML = `<div class="modal-empty">找不到食物...</div>`;
      return;
    }
    
    list.innerHTML = filtered.map(f => `
      <div class="modal-food-item" onclick="pickModalFood('${f.name}', ${f.kcal})">
        <span style="font-weight:600">${f.name}</span>
        <span style="color:var(--text-muted)">${f.kcal} kcal</span>
      </div>
    `).join('');
  }
  
  function filterModalFoods(e) {
    renderModalFoods(e.target.value.trim());
  }
  
  window.pickModalFood = function(name, kcal) {
    if(!activeMealForModal) return;
    const ids = { breakfast: ["bf-name", "bf-kcal"], lunch: ["lu-name", "lu-kcal"], dinner: ["di-name", "di-kcal"] };
    const [nameId, kcalId] = ids[activeMealForModal];
    $(nameId).value = name;
    $(kcalId).value = kcal;
    addMeal(activeMealForModal);
    closeFoodModal();
  };
  
  
  /* =======================
     Dashboard View
     ======================= */
  async function loadDashboard() {
    const records = await DataStore.getRecords();
    
    // Calculate stats
    let totalDeficit = 0;
    let daysWithRecords = records.length;
    let weightStart = null, weightEnd = null;
    
    const sorted = [...records].sort((a,b) => a.date.localeCompare(b.date));
    
    sorted.forEach(r => {
      totalDeficit += r.deficit || 0;
      if (r.weight) {
        if (!weightStart) weightStart = r.weight;
        weightEnd = r.weight;
      }
    });
    
    let weightChange = null;
    if (weightStart && weightEnd) weightChange = (weightEnd - weightStart).toFixed(1);
    
    $('s-days').textContent = daysWithRecords;
    
    if (weightChange !== null) {
      $('s-change').textContent = (weightChange > 0 ? '+' : '') + weightChange + ' kg';
      $('s-change').style.color = weightChange <= 0 ? 'var(--accent)' : 'var(--danger)';
    } else {
      $('s-change').textContent = '-';
      $('s-change').style.color = '';
    }
    
    $('s-deficit').textContent = Math.round(totalDeficit).toLocaleString();
    const totalFat = (totalDeficit / 7700).toFixed(2);
    $('s-fat').textContent = (totalDeficit <= 0 ? '' : '+') + totalFat + ' kg';
    $('s-fat').style.color = totalDeficit <= 0 ? 'var(--accent)' : 'var(--danger)';
    
    renderChart(sorted);
    renderTable(sorted);
  }
  
  function renderChart(records) {
    const wrap = $('weight-chart-wrap');
    const recs = records.filter(r => r.weight);
    if(recs.length < 2) {
      wrap.innerHTML = `<div style="text-align:center; padding: 40px; color:var(--text-muted)">體重數據不足，無法產生圖表</div>`;
      return;
    }
    
    wrap.innerHTML = '';
    const ws = recs.map(r => r.weight);
    const minW = Math.min(...ws) - 1;
    const maxW = Math.max(...ws) + 1;
    const range = maxW - minW;
    
    const W = wrap.clientWidth || 600;
    const H = 200;
    const PAD = {t: 20, r: 20, b: 30, l: 40};
    const innerW = W - PAD.l - PAD.r;
    const innerH = H - PAD.t - PAD.b;
    
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.style.width = '100%';
    svg.style.height = '100%';
    
    // Grid
    [minW, (minW+maxW)/2, maxW].forEach(v => {
      const y = PAD.t + innerH - ((v - minW)/range)*innerH;
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute('x1', PAD.l); line.setAttribute('x2', W - PAD.r);
      line.setAttribute('y1', y); line.setAttribute('y2', y);
      line.setAttribute('stroke', 'rgba(255,255,255,0.1)');
      svg.appendChild(line);
      
      const txt = document.createElementNS("http://www.w3.org/2000/svg", "text");
      txt.setAttribute('x', PAD.l - 8); txt.setAttribute('y', y + 4);
      txt.setAttribute('fill', 'var(--text-muted)');
      txt.setAttribute('font-size', '10');
      txt.setAttribute('text-anchor', 'end');
      txt.textContent = v.toFixed(1);
      svg.appendChild(txt);
    });
    
    const pts = recs.map((r, i) => {
      const cx = PAD.l + (i / (recs.length - 1)) * innerW;
      const cy = PAD.t + innerH - ((r.weight - minW)/range) * innerH;
      return {x: cx, y: cy, w: r.weight, d: r.date};
    });
    
    // Fill area
    const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
    const grad = document.createElementNS("http://www.w3.org/2000/svg", "linearGradient");
    grad.id = "area-grad"; grad.setAttribute("x1", "0"); grad.setAttribute("y1", "0"); grad.setAttribute("x2", "0"); grad.setAttribute("y2", "1");
    grad.innerHTML = `<stop offset="0%" stop-color="var(--primary)" stop-opacity="0.3"/><stop offset="100%" stop-color="var(--primary)" stop-opacity="0"/>`;
    defs.appendChild(grad); svg.appendChild(defs);
    
    const polyPts = pts.map(p => `${p.x},${p.y}`).join(' ') + ` ${pts[pts.length-1].x},${PAD.t+innerH} ${pts[0].x},${PAD.t+innerH}`;
    const polygon = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
    polygon.setAttribute('points', polyPts);
    polygon.setAttribute('fill', 'url(#area-grad)');
    svg.appendChild(polygon);
    
    // Line
    const linePts = pts.map(p => `${p.x},${p.y}`).join(' ');
    const polyline = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    polyline.setAttribute('points', linePts);
    polyline.setAttribute('fill', 'none');
    polyline.setAttribute('stroke', 'var(--primary)');
    polyline.setAttribute('stroke-width', '2');
    svg.appendChild(polyline);
    
    // Points
    pts.forEach((p, i) => {
      const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute('cx', p.x); circle.setAttribute('cy', p.y);
      circle.setAttribute('r', '4');
      circle.setAttribute('fill', 'var(--primary)');
      circle.setAttribute('stroke', 'var(--bg-panel)');
      circle.setAttribute('stroke-width', '2');
      
      const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
      title.textContent = `${p.d}: ${p.w}kg`;
      circle.appendChild(title);
      svg.appendChild(circle);
      
      // Date labels (sparse)
      if (recs.length <= 10 || i % Math.ceil(recs.length/6) === 0 || i === recs.length-1) {
        const txt = document.createElementNS("http://www.w3.org/2000/svg", "text");
        txt.setAttribute('x', p.x); txt.setAttribute('y', H - 8);
        txt.setAttribute('fill', 'var(--text-muted)');
        txt.setAttribute('font-size', '10');
        txt.setAttribute('text-anchor', 'middle');
        txt.textContent = p.d.slice(5);
        svg.appendChild(txt);
      }
    });
    
    wrap.appendChild(svg);
  }
  
  function renderTable(records) {
    const tbody = $('records-tbody');
    if (!records.length) {
      tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; color:var(--text-muted)">尚無紀錄</td></tr>`;
      return;
    }
    
    tbody.innerHTML = [...records].reverse().map(r => `
      <tr>
        <td>${r.date}<br><small style="color:var(--text-muted)">${getWeekdayName(r.date)}</small></td>
        <td><span class="tag ${r.carbon==='多碳'?'tag-hc':r.carbon==='少碳'?'tag-lc':'tag-nc'}">${r.carbon || '-'}</span></td>
        <td>${r.exercise_kcal || 0}</td>
        <td>${r.total_burned || 0}</td>
        <td>${r.total_consumed || 0}</td>
        <td class="${r.deficit <= 0 ? 'positive' : 'negative'}">${r.deficit >= 0 ? '+' : ''}${r.deficit}</td>
        <td class="${r.fat_kg <= 0 ? 'positive' : 'negative'}">${r.fat_kg >= 0 ? '+' : ''}${r.fat_kg}</td>
        <td>${r.weight || '-'}</td>
        <td><button class="icon-btn danger-btn" onclick="deleteRec('${r.date}')"><i data-lucide="trash-2" style="width:14px;height:14px"></i></button></td>
      </tr>
    `).join('');
    lucide.createIcons({ root: tbody, attrs: { 'stroke-width': 1.5 } });
  }
  
  window.deleteRec = async function(date) {
    if(confirm(`確定要刪除 ${date} 的紀錄嗎？`)) {
      await DataStore.deleteRecord(date);
      await loadDashboard();
    }
  };
  
  /* =======================
     Foods View
     ======================= */
async function initFoodsView() {
 $('add-food-btn').addEventListener('click', async () => {
 const name = $('new-food-name').value.trim();
 const kcal = parseInt($('new-food-kcal').value);
 if(!name || !kcal) return alert('請輸入完整資訊');
 await DataStore.addFood(name, kcal);
 $('new-food-name').value = '';
 $('new-food-kcal').value = '';
 renderFoodsList();
 });
    
    $('search-food-input').addEventListener('input', e => {
      renderFoodsList(e.target.value);
    });

  async function renderFoodsList(filter = '') {
    const foods = await DataStore.getFoods();
    const cont = $('foods-container');
    
    const filtered = filter ? foods.filter(f => f.name.toLowerCase().includes(filter.toLowerCase())) : foods;
    
    if (filtered.length === 0) {
      cont.innerHTML = `<div style="grid-column: 1/-1; text-align:center; color:var(--text-muted); padding:20px;">尚無食物資料</div>`;
      return;
    }
    
    cont.innerHTML = filtered.reverse().map(f => `
      <div class="food-card">
        <div class="food-info">
          <span class="food-name">${f.name}</span>
          <span class="food-kcal">${f.kcal} kcal</span>
        </div>
        <button class="food-del icon-btn" onclick="deleteFoodItem('${f.id}')"><i data-lucide="trash-2"></i></button>
      </div>
    `).join('');
    lucide.createIcons({ root: cont, attrs: { 'stroke-width': 1.5 } });
  }
  
  window.deleteFoodItem = async function(id) {
    if(confirm('刪除這個食物？')) {
      await DataStore.deleteFood(id);
      renderFoodsList($('search-food-input').value);
    }
  };

  await renderFoodsList();
}

  /* =======================
     Settings View
     ======================= */
  async function initSettingsView() {
    const s = await DataStore.getSettings();
    const days = ["週日","週一","週二","週三","週四","週五","週六"];
    const form = $('plan-settings-form');

    form.innerHTML = days.map((d, i) => {
      const p = s.weeklyPlan[String(i)] || {};
      return `
        <div class="ps-row">
          <span class="ps-day">${d}</span>
          <select class="ps-sel" id="ps-carbon-${i}">
            <option value="多碳" ${p.carbon==='多碳'?'selected':''}>多碳</option>
            <option value="少碳" ${p.carbon==='少碳'?'selected':''}>少碳</option>
            <option value="無碳" ${p.carbon==='無碳'?'selected':''}>無碳</option>
          </select>
          <input type="text" class="glass-input ps-input" id="ps-diet-${i}" value="${p.diet||''}" placeholder="飲食備註">
          <input type="text" class="glass-input ps-input" id="ps-ex-${i}" value="${p.exercise_desc||''}" placeholder="運動備註">
        </div>
      `;
    }).join('');

    $('save-plan-btn').addEventListener('click', async () => {
      const wp = {};
      for(let i=0; i<7; i++) {
        wp[String(i)] = {
          carbon: $(`ps-carbon-${i}`).value,
          diet: $(`ps-diet-${i}`).value,
          exercise_desc: $(`ps-ex-${i}`).value
        };
      }
      s.weeklyPlan = wp;
      await DataStore.saveSettings(s);
      showMsg($('plan-save-msg'), '✓ 計畫已更新');
      if($('view-daily').classList.contains('active')) {
        await loadForDate($('record-date').value);
      }
    });


  }
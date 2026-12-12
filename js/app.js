const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;

function showToast(message, type = 'info') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  let icon = type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️';
  toast.innerHTML = `<div class="toast-icon">${icon}</div><div>${message}</div>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'fadeOut 0.3s ease forwards';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

function playSound(type) {
  try {
    if (!audioCtx) audioCtx = new AudioContext();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(audioCtx.destination);
    if (type === 'click') {
      osc.type = 'sine'; osc.frequency.setValueAtTime(600, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
      osc.start(); osc.stop(audioCtx.currentTime + 0.1);
    } else if (type === 'success') {
      osc.type = 'triangle'; osc.frequency.setValueAtTime(400, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(800, audioCtx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
      osc.start(); osc.stop(audioCtx.currentTime + 0.3);
    } else if (type === 'error') {
      osc.type = 'sawtooth'; osc.frequency.setValueAtTime(200, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
      osc.start(); osc.stop(audioCtx.currentTime + 0.3);
    }
  } catch (e) { }
}

function switchTab(tabId, element) {
  playSound('click');
  const views = ['view-dashboard', 'view-qbank', 'view-exams', 'view-exam-running', 'view-history', 'view-mistakes', 'view-favorites', 'view-analytics', 'view-review', 'view-profile'];
  views.forEach(v => {
    const el = document.getElementById(v);
    if (el) el.style.display = 'none';
  });
  const target = document.getElementById(tabId);
  if (target) target.style.display = 'block';

  const titles = { 
    'view-dashboard': 'لوحة الطالب', 'view-qbank': 'بنك الأسئلة', 
    'view-exams': 'الامتحانات', 'view-exam-running': 'جاري الاختبار', 
    'view-history': 'سجل الاختبارات', 'view-mistakes': 'دفتر الأخطاء', 
    'view-favorites': 'الأسئلة المفضلة',
    'view-analytics': 'تحليل الأداء', 'view-review': 'مراجعة الإجابات', 
    'view-profile': 'الملف الشخصي'
  };
  if (titles[tabId]) document.getElementById('page-title').innerText = titles[tabId];

  if (element) {
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    element.classList.add('active');
  }

  // إغلاق القائمة تلقائياً على الموبايل عند اختيار صفحة
  const sidebar = document.getElementById('sidebar');
  if (sidebar && sidebar.classList.contains('open')) {
    sidebar.classList.remove('open');
  }
}

// ==================== الاسم والمهام ====================
function saveStudentName() {
  const input = document.getElementById('login-name-input');
  const name = input.value.trim();
  if (!name) {
    showToast('من فضلك اكتب اسمك أولاً', 'error');
    return;
  }
  localStorage.setItem('historia_student_name', name);
  document.getElementById('welcome-screen').style.display = 'none';
  updateStudentNameUI();
  showToast(`أهلاً بك يا ${name}!`, 'success');
}

function updateStudentNameUI() {
  const name = localStorage.getItem('historia_student_name') || 'الطالب';
  const avatars = document.querySelectorAll('.avatar');
  avatars.forEach(av => { av.innerText = name.charAt(0); });
  const topName = document.querySelector('.user-profile strong');
  if (topName) topName.innerText = name;
  const heroTitle = document.getElementById('dashboard-welcome-text');
  if (heroTitle) heroTitle.innerText = `مرحباً بك، ${name} 👋`;
  const profileName = document.querySelector('.profile-name');
  if (profileName) profileName.innerText = name;
}

document.addEventListener('DOMContentLoaded', () => {
  const savedName = localStorage.getItem('historia_student_name');
  const welcomeScreen = document.getElementById('welcome-screen');
  if (savedName) {
    if (welcomeScreen) welcomeScreen.style.display = 'none';
    updateStudentNameUI();
  } else {
    if (welcomeScreen) welcomeScreen.style.display = 'flex';
  }
});

// ==================== إغلاق التعليمات ====================
function closeQBankGuide() {
  const guide = document.getElementById('qbank-guide');
  if (guide) guide.style.display = 'none';
  localStorage.setItem('historia_qbank_guide_closed', 'true');
}

function checkQBankGuide() {
  const isClosed = localStorage.getItem('historia_qbank_guide_closed');
  const guide = document.getElementById('qbank-guide');
  if (isClosed === 'true' && guide) {
    guide.style.display = 'none';
  }
}

// ==================== نظام المهام اليومية ====================
const DAILY_TASKS_KEY = 'historia_daily_tasks';

function getDailyTasks() {
  try { return JSON.parse(localStorage.getItem(DAILY_TASKS_KEY)) || []; } catch { return []; }
}
function saveDailyTasks(tasks) { localStorage.setItem(DAILY_TASKS_KEY, JSON.stringify(tasks)); }

function renderDailyTasks() {
  const container = document.getElementById('daily-tasks-list');
  if (!container) return;
  const tasks = getDailyTasks();
  const doneCount = tasks.filter(t => t.done).length;
  const totalCount = tasks.length;
  const percent = totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100);

  const counter = document.getElementById('tasks-counter');
  if (counter) counter.innerText = `${doneCount} / ${totalCount}`;
  const fill = document.getElementById('tasks-progress-fill');
  if (fill) fill.style.width = `${percent}%`;

  if (tasks.length === 0) {
    container.innerHTML = `<div class="profile-tasks-empty"><svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg><div>لا توجد مهام بعد. أضف مهمتك الأولى!</div></div>`;
    return;
  }

  const sorted = [...tasks].sort((a, b) => (a.done === b.done ? 0 : a.done ? 1 : -1));
  container.innerHTML = sorted.map(task => `
    <label class="profile-task-item" data-id="${task.id}">
      <input type="checkbox" ${task.done ? 'checked' : ''} onchange="toggleTaskDone(${task.id})" />
      <span class="profile-task-item__check"></span>
      <span class="profile-task-item__text">${escapeHTML(task.text)}</span>
      <button type="button" class="task-delete-btn" onclick="deleteDailyTask(event, ${task.id})" title="حذف المهمة"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
    </label>`).join('');
}

function renderDashboardTasks() {
  const container = document.getElementById('dashboard-tasks-list');
  const counter = document.getElementById('dashboard-tasks-counter');
  const fill = document.getElementById('dashboard-tasks-progress-fill');
  if (!container) return;

  const tasks = getDailyTasks();
  const doneCount = tasks.filter(t => t.done).length;
  const totalCount = tasks.length;
  const percent = totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100);

  if (counter) counter.innerText = `${doneCount} / ${totalCount}`;
  if (fill) fill.style.width = `${percent}%`;

  if (tasks.length === 0) {
    container.innerHTML = '<div style="text-align:center; color:var(--muted); font-size:13px; padding:20px 0;">لا توجد مهام. أضفها من الملف الشخصي.</div>';
    return;
  }

  const sorted = [...tasks].sort((a, b) => (a.done === b.done ? 0 : a.done ? 1 : -1));
  container.innerHTML = sorted.map(task => `
    <div class="profile-task-item" style="background: #f9f9f9; margin-bottom: 8px;">
      <span class="profile-task-item__check" style="background: ${task.done ? 'var(--gold)' : 'transparent'}; border-color: ${task.done ? 'var(--gold)' : 'rgba(196,154,85,0.4)'};">
        ${task.done ? '✓' : ''}
      </span>
      <span class="profile-task-item__text" style="text-decoration: ${task.done ? 'line-through' : 'none'}; color: ${task.done ? '#999' : 'var(--navy)'};">${escapeHTML(task.text)}</span>
    </div>
  `).join('');
}

function escapeHTML(str) {
  return String(str).replace(/[&<>"']/g, s => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[s]));
}

function addDailyTask(event) {
  event.preventDefault();
  const input = document.getElementById('new-task-input');
  const text = input.value.trim();
  if (!text) return;
  const tasks = getDailyTasks();
  tasks.push({ id: Date.now(), text: text, done: false });
  saveDailyTasks(tasks);
  input.value = '';
  playSound('success');
  renderDailyTasks();
}

function toggleTaskDone(id) {
  const tasks = getDailyTasks();
  const task = tasks.find(t => t.id === id);
  if (task) { task.done = !task.done; saveDailyTasks(tasks); if (task.done) playSound('success'); renderDailyTasks(); }
}

function deleteDailyTask(event, id) {
  event.preventDefault(); event.stopPropagation();
  saveDailyTasks(getDailyTasks().filter(t => t.id !== id));
  playSound('click');
  renderDailyTasks();
}

const _originalSwitchTab = switchTab;
switchTab = function (tabId, element) {
  _originalSwitchTab(tabId, element);
  if (tabId === 'view-profile') renderDailyTasks();
  if (tabId === 'view-dashboard') renderDashboardTasks();
};

document.addEventListener('DOMContentLoaded', () => {
  renderDailyTasks();
  renderDashboardTasks();
  checkQBankGuide();
});

// ==================== التحكم في القائمة الجانبية (الموبايل) ====================
document.addEventListener('DOMContentLoaded', () => {
  const menuToggle = document.getElementById('menu-toggle');
  const sidebar = document.getElementById('sidebar');

  if (menuToggle && sidebar) {
    // فتح وقفل القائمة
    menuToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      sidebar.classList.toggle('open');
    });

    // إغلاق القائمة عند النقر خارجها
    document.addEventListener('click', (e) => {
      if (sidebar.classList.contains('open') && !sidebar.contains(e.target) && !menuToggle.contains(e.target)) {
        sidebar.classList.remove('open');
      }
    });
  }
});
const studentNamePrefix = localStorage.getItem('historia_student_name') || 'default';
const STORAGE_KEYS = {
    examHistory: `historia_${studentNamePrefix}_exam_history`,
    mistakes: `historia_${studentNamePrefix}_mistakes`,
    solved: `historia_${studentNamePrefix}_solved`,
    bookmarks: `historia_${studentNamePrefix}_bookmarks`
};

function readHistory() { try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.examHistory)) || []; } catch { return []; } }
function writeHistory(arr) { localStorage.setItem(STORAGE_KEYS.examHistory, JSON.stringify(arr.slice(0, 50))); }
function readMistakes() { try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.mistakes)) || []; } catch { return []; } }
function writeMistakes(arr) { localStorage.setItem(STORAGE_KEYS.mistakes, JSON.stringify(arr)); }
function readSolved() { try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.solved)) || []; } catch { return []; } }
function writeSolved(arr) { localStorage.setItem(STORAGE_KEYS.solved, JSON.stringify(arr)); }

function getTotalQuestionsCount() {
    let count = 0;
    if (window.AppData && AppData.units) {
        AppData.units.forEach(u => { if (u.id !== 3 && u.questions) count += u.questions.length; });
    }
    return count;
}

let setupQuestionCount = 5;
let structureExamAnswers = {};
let structureExamQuestions = [];
let examFlags = new Set();

// ============================================================
// 1) بنك الأسئلة
// ============================================================
function initQBankUnitsFilter() {
    const unitFilter = document.getElementById('qbank-filter-unit');
    if (!unitFilter || typeof AppData === 'undefined') return;
    unitFilter.innerHTML = '<option value="all">كل الوحدات</option>';
    AppData.units.forEach(u => {
        if (u.id !== 3) {
            const opt = document.createElement('option');
            opt.value = u.id; opt.textContent = u.title; unitFilter.appendChild(opt);
        }
    });
}

function initQBankFilters() {
    initQBankUnitsFilter();
    renderQBankGrid();
    const search = document.getElementById('qbank-search');
    const unitFilter = document.getElementById('qbank-filter-unit');
    const typeFilter = document.getElementById('qbank-filter-type');
    const diffFilter = document.getElementById('qbank-filter-difficulty');
    if (search) search.addEventListener('input', renderQBankGrid);
    if (unitFilter) unitFilter.addEventListener('change', renderQBankGrid);
    if (typeFilter) typeFilter.addEventListener('change', renderQBankGrid);
    if (diffFilter) diffFilter.addEventListener('change', renderQBankGrid);
}

function renderQBankGrid() {
    const grid = document.getElementById('qbank-grid');
    const countEl = document.getElementById('qbank-filter-count');
    if (!grid || typeof AppData === 'undefined') return;

    const search = (document.getElementById('qbank-search')?.value || '').trim().toLowerCase();
    const unitVal = document.getElementById('qbank-filter-unit')?.value || 'all';
    const typeVal = document.getElementById('qbank-filter-type')?.value || 'all';
    const diffVal = document.getElementById('qbank-filter-difficulty')?.value || 'all';

    let allQs = [];
    AppData.units.forEach(u => {
        if (u.id !== 3 && u.questions) allQs = allQs.concat(u.questions.map(q => ({ ...q, unitTitle: u.title, unitId: u.id })));
    });

    let filtered = allQs.filter(q => {
        const matchSearch = !search || q.text.toLowerCase().includes(search) || (q.explanation && q.explanation.toLowerCase().includes(search));
        const matchUnit = unitVal === 'all' || String(q.unitId) === String(unitVal);
        const matchType = typeVal === 'all' || (q.type || 'mcq') === typeVal;
        const matchDiff = diffVal === 'all' || (q.difficulty || 'medium') === diffVal;
        return matchSearch && matchUnit && matchType && matchDiff;
    });

    if (countEl) countEl.textContent = filtered.length + ' سؤال';

    if (!filtered.length) {
        grid.innerHTML = '<div class="empty-state-box" style="grid-column: 1/-1;"><span class="empty-state-box__icon">🔍</span><div class="empty-state-box__title">لا توجد أسئلة تطابق البحث</div></div>';
        return;
    }

    const diffNames = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' };
    const typeNames = { mcq: 'اختيار من متعدد', truefalse: 'صح أو خطأ', complete: 'إكمال' };
    const bookmarks = JSON.parse(localStorage.getItem(STORAGE_KEYS.bookmarks)) || [];

    grid.innerHTML = filtered.map(q => {
        const isSaved = bookmarks.some(b => b.text === q.text);
        const diffClass = q.difficulty || 'medium';
        return `
      <div class="q-card">
        <div class="q-card__top"><span class="q-card__num">Q${String(q.id).padStart(2, '0')}</span><span class="q-card__diff ${diffClass}">${diffNames[diffClass] || 'متوسط'}</span></div>
        <h3 class="q-card__text">${q.text}</h3>
        <div class="q-card__meta"><span>${q.unitTitle}</span><span>${typeNames[q.type || 'mcq']}</span></div>
        <div class="q-card__actions">
          <button onclick="startSingleQuestionExam(${q.id})">حل السؤال ←</button>
          <button class="q-card__fav ${isSaved ? 'saved' : ''}" onclick="toggleQBankFavorite(${q.id})">${isSaved ? '★' : '☆'}</button>
        </div>
      </div>`;
    }).join('');
}

function startSingleQuestionExam(id) {
    if (typeof AppData === 'undefined') return;
    let q = null;
    AppData.units.forEach(u => { if (u.questions) { const found = u.questions.find(x => x.id === id); if (found) q = found; } });
    if (!q) return;
    window.currentExamShowAnswers = 'after';
    structureExamQuestions = [{ ...q }];
    structureExamAnswers = {}; examFlags = new Set();
    window.examScore = 0; window.currentExamIndex = 0;
    if (typeof switchTab === 'function') switchTab('view-exam-running');
    renderStructureExamQuestion();
    startStructureExamTimer(60);
}

function toggleQBankFavorite(id) {
    let bookmarks = JSON.parse(localStorage.getItem(STORAGE_KEYS.bookmarks)) || [];
    let q = null;
    AppData.units.forEach(u => { if (u.questions) { const found = u.questions.find(x => x.id === id); if (found) q = found; } });
    if (!q) return;

    const idx = bookmarks.findIndex(b => b.text === q.text);
    if (idx > -1) {
        bookmarks.splice(idx, 1);
        if (typeof showToast === 'function') showToast("تم إزالة السؤال من المحفوظات", "info");
    } else {
        bookmarks.push(q);
        if (typeof showToast === 'function') showToast("تم حفظ السؤال بنجاح", "success");
    }
    localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarks));
    renderQBankGrid();
    if (typeof renderFavoritesPage === 'function') renderFavoritesPage(); // تحديث صفحة المفضلة لو مفتوحة
}

// ============================================================
// 2) الاختبار
// ============================================================
function selectSetupCount(btn, count) {
    document.querySelectorAll('#setup-count-options .exam-setup-choice').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    setupQuestionCount = count;
}

function initExamSetupForm() {
    const unitSelect = document.getElementById('setup-unit');
    if (!unitSelect || typeof AppData === 'undefined') return;
    if (unitSelect.options.length <= 1) {
        AppData.units.forEach(u => {
            if (u.id !== 3) {
                const opt = document.createElement('option');
                opt.value = u.id; opt.textContent = u.title; unitSelect.appendChild(opt);
            }
        });
    }
}

function generateCustomExam() {
    if (typeof AppData === 'undefined') return;
    const unitVal = document.getElementById('setup-unit')?.value || 'all';
    const diffVal = document.getElementById('setup-difficulty')?.value || 'all';
    const duration = parseInt(document.getElementById('setup-duration')?.value || '20');
    window.currentExamShowAnswers = document.getElementById('setup-show-answers')?.value || 'after';
    const types = Array.from(document.querySelectorAll('.setup-type-checkbox:checked')).map(cb => cb.value);

    let pool = [];
    AppData.units.forEach(u => {
        if (u.id !== 3 && u.questions) pool = pool.concat(u.questions.map(q => ({ ...q, unitTitle: u.title, unitId: u.id })));
    });

    pool = pool.filter(q => {
        const matchUnit = unitVal === 'all' || String(q.unitId) === String(unitVal);
        const matchDiff = diffVal === 'all' || (q.difficulty || 'medium') === diffVal;
        const matchType = types.includes(q.type || 'mcq');
        return matchUnit && matchDiff && matchType;
    });

    if (!pool.length) { if (typeof showToast === 'function') showToast('لا توجد أسئلة تطابق هذه الإعدادات.', 'error'); return; }

    pool = [...pool].sort(() => Math.random() - 0.5).slice(0, setupQuestionCount);

    window.examQuestions = pool; structureExamQuestions = pool;
    structureExamAnswers = {}; examFlags = new Set();
    window.examScore = 0; window.currentExamIndex = 0;

    if (typeof switchTab === 'function') switchTab('view-exam-running');
    document.getElementById('page-title').innerText = 'جاري الاختبار';
    renderStructureExamQuestion();
    startStructureExamTimer(duration * 60);
}

function renderStructureExamQuestion() {
    const idx = window.currentExamIndex || 0;
    const q = structureExamQuestions[idx];
    if (!q) return;

    document.getElementById('exam-current-q-display').innerText = `السؤال ${idx + 1} من ${structureExamQuestions.length}`;
    const typeNames = { mcq: "اختيار من متعدد", truefalse: "صح أو خطأ", complete: "إكمال" };
    document.getElementById('exam-question-type-badge').innerText = typeNames[q.type || 'mcq'];

    const progressPercent = Math.round(((idx + 1) / structureExamQuestions.length) * 100);
    document.getElementById('exam-progress').style.width = progressPercent + '%';

    document.getElementById('exam-q-text').innerText = q.text;
    document.getElementById('exam-options').innerHTML = q.options.map((opt, i) => {
        const isSelected = structureExamAnswers[q.id] === i;
        return `
      <button class="option-btn ${isSelected ? 'selected' : ''}" onclick="selectStructureExamAnswer(${i})" style="display: flex; justify-content: space-between; align-items: center; text-align: right; padding: 16px 20px; border: 1px solid ${isSelected ? 'var(--gold)' : 'var(--border)'}; background: ${isSelected ? 'rgba(196,154,85,0.05)' : '#fff'}; border-radius: 10px;">
        <span style="font-size: 15px;">${opt}</span>
        <span style="width: 20px; height: 20px; border-radius: 50%; border: 2px solid ${isSelected ? 'var(--gold)' : '#ccc'}; display: flex; justify-content: center; align-items: center;">
           ${isSelected ? '<span style="width: 10px; height: 10px; background: var(--gold); border-radius: 50%;"></span>' : ''}
        </span>
      </button>`;
    }).join('');

    const nav = document.getElementById('exam-navigator');
    if (nav) {
        nav.innerHTML = structureExamQuestions.map((sq, i) => {
            let bg = '#fff'; let color = 'var(--navy)'; let border = '1px solid var(--border)';
            if (structureExamAnswers[sq.id] !== undefined) { bg = '#eaf3f1'; color = 'var(--success)'; border = '1px solid #d2e8df'; }
            if (examFlags.has(sq.id)) { border = '2px solid var(--gold)'; }
            if (i === idx) { bg = 'var(--navy)'; color = '#fff'; border = '1px solid var(--navy)'; }
            return `<button onclick="jumpToExamQuestion(${i})" style="width: 36px; height: 36px; border-radius: 8px; background: ${bg}; color: ${color}; border: ${border}; font-weight: bold; cursor: pointer;">${i + 1}</button>`;
        }).join('');
    }
}

function jumpToExamQuestion(index) { window.currentExamIndex = index; renderStructureExamQuestion(); }
function nextExamQuestion() { if (window.currentExamIndex < structureExamQuestions.length - 1) { window.currentExamIndex++; renderStructureExamQuestion(); } else confirmSubmitExam(); }
function prevExamQuestion() { if (window.currentExamIndex > 0) { window.currentExamIndex--; renderStructureExamQuestion(); } }
function toggleExamFlag() { const q = structureExamQuestions[window.currentExamIndex]; if (examFlags.has(q.id)) examFlags.delete(q.id); else examFlags.add(q.id); renderStructureExamQuestion(); }

function selectStructureExamAnswer(selected) {
    const idx = window.currentExamIndex || 0; const q = structureExamQuestions[idx];
    if (!q) return;
    structureExamAnswers[q.id] = selected;
    renderStructureExamQuestion();
    setTimeout(() => { if (idx < structureExamQuestions.length - 1) { window.currentExamIndex = idx + 1; renderStructureExamQuestion(); } }, 500);
}

function startStructureExamTimer(totalSeconds) {
    const timerEl = document.getElementById('exam-timer');
    if (!timerEl) return;
    clearInterval(window.__structureExamTimer);
    let remaining = totalSeconds;
    window.__structureExamTimer = setInterval(() => {
        remaining--;
        const m = Math.floor(remaining / 60); const s = remaining % 60;
        timerEl.innerText = `${m}:${s < 10 ? '0' : ''}${s}`;
        if (remaining <= 0) { clearInterval(window.__structureExamTimer); finishStructureExam(); }
    }, 1000);
}

// ============================================================
// 3) النتائج والمراجعة
// ============================================================
function confirmSubmitExam() { document.getElementById('exam-submit-modal')?.classList.add('show'); }
function closeSubmitExamModal() { document.getElementById('exam-submit-modal')?.classList.remove('show'); }
function doSubmitExam() { closeSubmitExamModal(); finishStructureExam(); }

function finishStructureExam() {
    clearInterval(window.__structureExamTimer);
    let correct = 0, wrong = 0, unanswered = 0;
    structureExamQuestions.forEach(q => {
        const ua = structureExamAnswers[q.id];
        if (ua === undefined) unanswered++; else if (ua === q.correctAnswer) correct++; else wrong++;
    });
    const percent = structureExamQuestions.length ? Math.round((correct / structureExamQuestions.length) * 100) : 0;
    const record = {
        date: new Date().toLocaleDateString('ar-EG'), count: structureExamQuestions.length,
        percent, correct, wrong, unanswered, showAnswers: window.currentExamShowAnswers || 'after',
        questions: structureExamQuestions.map(q => ({ id: q.id, text: q.text, options: q.options, correctAnswer: q.correctAnswer, explanation: q.explanation || '', userAnswer: structureExamAnswers[q.id] }))
    };
    const hist = readHistory(); hist.unshift(record); writeHistory(hist);
    const solved = readSolved(); structureExamQuestions.forEach(q => { if (!solved.includes(q.id)) solved.push(q.id); }); writeSolved(solved);
    const mistakes = readMistakes();
    structureExamQuestions.forEach(q => {
        const ua = structureExamAnswers[q.id];
        if (ua !== undefined && ua !== q.correctAnswer && !mistakes.find(m => m.id === q.id)) mistakes.push({ id: q.id, text: q.text, options: q.options, correctAnswer: q.correctAnswer, explanation: q.explanation || '', userAnswer: ua, date: record.date });
    });
    writeMistakes(mistakes);
    renderReviewScreen(record);
    if (typeof switchTab === 'function') switchTab('view-review');
}

function renderReviewScreen(record) {
    const summary = document.getElementById('review-summary');
    if (summary) {
        summary.innerHTML = `<div class="analytics-stats-grid"><div class="analytics-stat"><span class="analytics-stat__value">${record.percent}%</span><span class="analytics-stat__label">النسبة النهائية</span></div><div class="analytics-stat"><span class="analytics-stat__value" style="color:var(--success)">${record.correct}</span><span class="analytics-stat__label">إجابات صحيحة</span></div><div class="analytics-stat"><span class="analytics-stat__value" style="color:var(--error)">${record.wrong}</span><span class="analytics-stat__label">إجابات خاطئة</span></div></div>`;
    }
    const list = document.getElementById('review-list'); const container = document.getElementById('review-answers-container'); const hiddenMsg = document.getElementById('review-hidden-msg');
    if (!list || !container || !hiddenMsg) return;
    if (record.showAnswers === 'never') { container.style.display = 'none'; hiddenMsg.style.display = 'block'; return; }
    container.style.display = 'block'; hiddenMsg.style.display = 'none';
    list.innerHTML = record.questions.map((q, i) => {
        const isCorrect = q.userAnswer === q.correctAnswer;
        return `<div class="review-item"><div class="review-item__question">${i + 1}. ${q.text}</div><div class="review-item__answer ${isCorrect ? 'correct' : 'wrong'}">إجابتك: ${q.userAnswer === undefined ? 'لم تتم الإجابة' : q.options[q.userAnswer]} ${isCorrect ? '✓' : '✕'}</div>${!isCorrect ? `<div class="review-item__answer correct">الإجابة الصحيحة: ${q.options[q.correctAnswer]}</div>` : ''}${q.explanation ? `<div class="review-item__explanation">💡 ${q.explanation}</div>` : ''}</div>`;
    }).join('');
}

// ============================================================
// 4) التقدم والأخطاء
// ============================================================
function renderHistoryPage() {
    const container = document.getElementById('history-list'); if (!container) return;
    const hist = readHistory();
    if (!hist.length) { container.innerHTML = `<div class="empty-state-box"><span class="empty-state-box__icon">📊</span><div class="empty-state-box__title">لا توجد اختبارات بعد</div></div>`; return; }
    container.innerHTML = `<div class="history-list">` + hist.map((h, i) => `<div class="history-row"><span class="history-row__date">📅 ${h.date}</span><span class="history-row__count">${h.count} سؤال</span><span class="history-row__score">${h.percent}%</span><button class="history-row__btn" onclick="openHistoryDetail(${i})">عرض</button></div>`).join('') + `</div>`;
}
function openHistoryDetail(index) { const record = readHistory()[index]; if (!record) return; renderReviewScreen(record); if (typeof switchTab === 'function') switchTab('view-review'); }

function renderMistakesPage() {
    const container = document.getElementById('mistakes-list'); if (!container) return;
    const mistakes = readMistakes();
    if (!mistakes.length) { container.innerHTML = `<div class="empty-state-box"><span class="empty-state-box__icon">⚠️</span><div class="empty-state-box__title">لا توجد أخطاء محفوظة</div></div>`; return; }
    container.innerHTML = mistakes.map(m => `<div class="mistake-card"><div class="mistake-card__question">${m.text}</div><div class="mistake-card__wrong">✕ إجابتك: ${m.options[m.userAnswer] ?? '—'}</div><div class="mistake-card__correct">✓ الصحيحة: ${m.options[m.correctAnswer]}</div>${m.explanation ? `<div class="mistake-card__explanation">💡 ${m.explanation}</div>` : ''}<div class="mistake-card__actions"><button class="mistake-card__remove" onclick="removeMistake(${m.id})">إزالة</button></div></div>`).join('');
}
function removeMistake(id) { writeMistakes(readMistakes().filter(m => m.id !== id)); renderMistakesPage(); if (typeof showToast === 'function') showToast('تم إزالة السؤال', 'info'); }

// [جديد] صفحة المفضلة
function renderFavoritesPage() {
    const container = document.getElementById('favorites-list'); if (!container) return;
    const favorites = JSON.parse(localStorage.getItem(STORAGE_KEYS.bookmarks)) || [];

    if (!favorites.length) {
        container.innerHTML = `<div class="empty-state-box" style="grid-column: 1/-1;"><span class="empty-state-box__icon">☆</span><div class="empty-state-box__title">لا توجد أسئلة مفضلة</div><div class="empty-state-box__desc">اضغط على النجمة بجوار أي سؤال في بنك الأسئلة لحفظه هنا.</div></div>`;
        return;
    }

    const diffNames = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' };
    const typeNames = { mcq: 'اختيار من متعدد', truefalse: 'صح أو خطأ', complete: 'إكمال' };

    container.innerHTML = favorites.map(q => {
        const diffClass = q.difficulty || 'medium';
        return `
      <div class="q-card">
        <div class="q-card__top"><span class="q-card__num">Q${String(q.id).padStart(2, '0')}</span><span class="q-card__diff ${diffClass}">${diffNames[diffClass] || 'متوسط'}</span></div>
        <h3 class="q-card__text">${q.text}</h3>
        <div class="q-card__meta"><span>${q.unitTitle || 'بنك شامل'}</span><span>${typeNames[q.type || 'mcq']}</span></div>
        <div class="q-card__actions">
          <button onclick="startSingleQuestionExam(${q.id})">حل السؤال ←</button>
          <button class="q-card__fav saved" onclick="toggleQBankFavorite(${q.id})">★</button>
        </div>
      </div>`;
    }).join('');
}

function renderAnalyticsPage() {
    const hist = readHistory(); const statsContainer = document.getElementById('analytics-stats'); const canvas = document.getElementById('analytics-chart'); const emptyBox = document.getElementById('analytics-empty');
    if (!hist.length) { if (statsContainer) statsContainer.innerHTML = ''; if (canvas) canvas.parentElement.style.display = 'none'; if (emptyBox) emptyBox.style.display = 'block'; return; }
    if (canvas) canvas.parentElement.style.display = 'block'; if (emptyBox) emptyBox.style.display = 'none';
    const avg = Math.round(hist.reduce((a, h) => a + h.percent, 0) / hist.length); const best = Math.max(...hist.map(h => h.percent));
    if (statsContainer) { statsContainer.innerHTML = `<div class="analytics-stat"><span class="analytics-stat__value">${avg}%</span><span class="analytics-stat__label">متوسط الدرجات</span></div><div class="analytics-stat"><span class="analytics-stat__value">${best}%</span><span class="analytics-stat__label">أعلى درجة</span></div>`; }
    if (canvas && window.Chart) {
        if (window.__analyticsChart) window.__analyticsChart.destroy();
        const labels = hist.slice().reverse().map((_, i) => 'اختبار ' + (i + 1)); const data = hist.slice().reverse().map(h => h.percent);
        window.__analyticsChart = new Chart(canvas, { type: 'line', data: { labels, datasets: [{ label: 'الدرجة', data, borderColor: '#C49A55', backgroundColor: 'rgba(196,154,85,0.15)', fill: true, tension: 0.35, pointRadius: 5 }] }, options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, max: 100 } } } });
    }
}

// ============================================================
// 5) ربط اللوحة
// ============================================================
function syncDashboardAndProfileData() {
    const hist = readHistory(); const solved = readSolved(); const totalQuestions = getTotalQuestionsCount();
    const avgScore = hist.length ? Math.round(hist.reduce((a, h) => a + h.percent, 0) / hist.length) : 0;
    const progressPercent = totalQuestions ? Math.round((solved.length / totalQuestions) * 100) : 0;

    if (document.getElementById('dashboard-completed-lessons')) document.getElementById('dashboard-completed-lessons').innerText = `${solved.length} / ${totalQuestions}`;
    if (document.getElementById('dashboard-avg-score')) document.getElementById('dashboard-avg-score').innerText = hist.length ? `${avgScore}%` : `0%`;
    if (document.getElementById('dashboard-exams-done')) document.getElementById('dashboard-exams-done').innerText = hist.length;

    const continueTitle = document.getElementById('dashboard-continue-title'); const continueProgress = document.getElementById('dashboard-continue-progress'); const continuePercent = document.getElementById('dashboard-continue-percent');
    if (continueTitle && continueProgress && continuePercent) {
        let lastUnitTitle = "لم تبدأ بعد"; let lastUnitPercent = progressPercent;
        if (solved.length > 0 && typeof AppData !== 'undefined') {
            let bestUnit = AppData.units[0]; let bestCount = 0;
            AppData.units.forEach(u => { if (u.id !== 3 && u.questions) { const count = u.questions.filter(q => solved.includes(q.id)).length; if (count > bestCount) { bestCount = count; bestUnit = u; } } });
            lastUnitTitle = bestUnit.title; const unitTotal = bestUnit.questions.length; lastUnitPercent = unitTotal ? Math.round((bestCount / unitTotal) * 100) : 0;
        }
        continueTitle.innerText = lastUnitTitle; continueProgress.style.width = `${lastUnitPercent}%`; continuePercent.innerText = `${lastUnitPercent}% مكتمل`;
    }

    if (document.getElementById('profile-progress-text')) document.getElementById('profile-progress-text').innerText = `${progressPercent}%`;
    if (document.getElementById('profile-progress-circle')) document.getElementById('profile-progress-circle').style.strokeDashoffset = 326.7 - (progressPercent / 100) * 326.7;
    if (document.getElementById('profile-lessons-done')) document.getElementById('profile-lessons-done').innerText = solved.length;
    if (document.getElementById('profile-exams-done')) document.getElementById('profile-exams-done').innerText = hist.length;
    if (document.getElementById('profile-avg-score')) document.getElementById('profile-avg-score').innerText = hist.length ? `${avgScore}%` : `0%`;

    const canvas = document.getElementById('performanceChart');
    if (canvas && window.Chart) {
        if (window.__dashboardChart) window.__dashboardChart.destroy();
        const recentHist = hist.slice(0, 7).reverse(); const labels = recentHist.length ? recentHist.map((_, i) => `اختبار ${i + 1}`) : ['لا يوجد']; const dataPoints = recentHist.length ? recentHist.map(h => h.percent) : [0];
        window.__dashboardChart = new Chart(canvas, { type: 'line', data: { labels: labels, datasets: [{ label: 'الدرجة %', data: dataPoints, borderColor: '#C49A55', backgroundColor: 'rgba(196, 154, 85, 0.15)', fill: true, tension: 0.4, pointRadius: 4, pointBackgroundColor: '#172B3A' }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, max: 100 } } } });
    }
}

// ============================================================
// 6 التهيئة
// ============================================================
(function hookSwitchTab() {
    const original = window.switchTab;
    if (typeof original !== 'function') return;
    window.switchTab = function (tabId, element) {
        original(tabId, element);
        if (tabId === 'view-history') renderHistoryPage();
        if (tabId === 'view-mistakes') renderMistakesPage();
        if (tabId === 'view-favorites') renderFavoritesPage(); // [جديد]
        if (tabId === 'view-analytics') renderAnalyticsPage();
        if (tabId === 'view-dashboard' || tabId === 'view-profile') syncDashboardAndProfileData();
    };
})();

document.addEventListener('DOMContentLoaded', function () {
    initQBankFilters();
    initExamSetupForm();
    syncDashboardAndProfileData();
});
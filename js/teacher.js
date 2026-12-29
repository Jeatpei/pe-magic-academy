import { API_BASE, SYNC_LIMITS } from './config.js';
import { QUESTIONS, REALMS } from './curriculum.js';
import qrcode from '../vendor/qrcode.mjs';

export const TEACHER_SESSION_KEY = 'magic_academy_teacher_session_v1';
export const DEFAULT_ACADEMY_BASE_URL = 'https://jeatpei.github.io/pe-magic-academy/';
export const SLIP_WARNING_TEXT =
  'QR 貼紙就是鑰匙：貼在聯絡簿裡，不要借給同學、不要拍照傳給別人。弄丟了找老師換新的，舊貼紙就作廢。';

let runtimeApiBase = API_BASE;
let runtimeFetch = (...args) => fetch(...args);

export function __configureTeacherApiForTest(apiBase, fetchFn) {
  runtimeApiBase = apiBase ?? '';
  runtimeFetch = fetchFn || ((...args) => fetch(...args));
}

export function getTeacherApiBase() {
  return String(runtimeApiBase || '').replace(/\/+$/, '');
}

export function normalizeClassCode(code) {
  return String(code || '').trim().toUpperCase();
}

export function loadTeacherSession() {
  try {
    if (typeof sessionStorage === 'undefined') return null;
    const raw = sessionStorage.getItem(TEACHER_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.classCode || !parsed?.teacherKey) return null;
    return {
      classCode: normalizeClassCode(parsed.classCode),
      teacherKey: String(parsed.teacherKey)
    };
  } catch (_) {
    return null;
  }
}

export function saveTeacherSession(classCode, teacherKey) {
  try {
    if (typeof sessionStorage === 'undefined') return;
    if (!classCode || !teacherKey) {
      sessionStorage.removeItem(TEACHER_SESSION_KEY);
      return;
    }
    sessionStorage.setItem(
      TEACHER_SESSION_KEY,
      JSON.stringify({
        classCode: normalizeClassCode(classCode),
        teacherKey: String(teacherKey)
      })
    );
  } catch (_) {}
}

export function clearTeacherSession() {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(TEACHER_SESSION_KEY);
    }
  } catch (_) {}
}

async function teacherApiRequest(path, { method = 'GET', body = null, teacherKey = null } = {}) {
  const base = getTeacherApiBase();
  if (!base) return { ok: false, status: 0, error: 'api_not_configured' };

  const headers = { Accept: 'application/json' };
  if (body !== null) headers['Content-Type'] = 'application/json';
  if (teacherKey) headers['X-Teacher-Key'] = teacherKey;

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), SYNC_LIMITS.requestTimeoutMs) : null;
  try {
    const res = await runtimeFetch(`${base}${path}`, {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined,
      signal: controller?.signal
    });
    const data = await res.json().catch(() => ({ ok: false, error: `http_${res.status}` }));
    return { ok: res.ok, ...data, status: res.status };
  } catch (_) {
    return { ok: false, status: 0, error: 'network_error' };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// --- §6.1 Setup Teacher Key (First-time, zero default, min 8 chars) ---
export async function teacherSetup(classCode, teacherKey) {
  const cc = normalizeClassCode(classCode);
  const key = String(teacherKey || '');
  if (!cc) return { ok: false, error: 'missing_class_code' };
  if (key.length < 8) return { ok: false, error: 'teacher_key_too_short' };
  return teacherApiRequest('/api/teacher/setup', {
    method: 'POST',
    body: { classCode: cc, teacherKey: key }
  });
}

// --- §6.2 Teacher Login ---
export async function teacherLogin(classCode, teacherKey) {
  const cc = normalizeClassCode(classCode);
  const key = String(teacherKey || '');
  if (!cc || !key) return { ok: false, error: 'missing_credentials' };
  return teacherApiRequest('/api/teacher/login', {
    method: 'POST',
    body: { classCode: cc, teacherKey: key }
  });
}

// --- §6.3 Class Roster ---
export async function fetchTeacherRoster(classCode, teacherKey) {
  const cc = normalizeClassCode(classCode);
  return teacherApiRequest(`/api/teacher/roster?classCode=${encodeURIComponent(cc)}`, {
    method: 'GET',
    teacherKey
  });
}

// --- §6.4 Reset Student Passport ---
export async function teacherResetPassport(classCode, seatNo, teacherKey) {
  const cc = normalizeClassCode(classCode);
  return teacherApiRequest('/api/teacher/reset-passport', {
    method: 'POST',
    body: { classCode: cc, seatNo: Number(seatNo) },
    teacherKey
  });
}

// --- §6.5 Batch Create Accounts ---
export async function teacherBatchCreate(classCode, fromSeat, toSeat, teacherKey) {
  const cc = normalizeClassCode(classCode);
  return teacherApiRequest('/api/teacher/batch-create', {
    method: 'POST',
    body: { classCode: cc, fromSeat: Number(fromSeat), toSeat: Number(toSeat) },
    teacherKey
  });
}

// --- §6.6 Delete Account ---
export async function teacherDeleteAccount(classCode, seatNo, teacherKey) {
  const cc = normalizeClassCode(classCode);
  return teacherApiRequest('/api/teacher/delete-account', {
    method: 'POST',
    body: { classCode: cc, seatNo: Number(seatNo) },
    teacherKey
  });
}

// --- §6.7 Weekly Summary ---
export async function fetchTeacherSummary(classCode, teacherKey) {
  const cc = normalizeClassCode(classCode);
  return teacherApiRequest(`/api/teacher/summary?classCode=${encodeURIComponent(cc)}`, {
    method: 'GET',
    teacherKey
  });
}

// --- Friendly Concept Tag Labels (derived from curriculum.js + fallback for future subjects) ---
const CONCEPT_INFO_MAP = (() => {
  const map = new Map();
  const realmMap = new Map(REALMS.map((r) => [r.id, r]));
  for (const q of QUESTIONS) {
    if (!q.conceptTag || map.has(q.conceptTag)) continue;
    const realm = realmMap.get(q.realm);
    const shortQ = String(q.q || '').replace(/[？?！!。].*$/, '').slice(0, 26);
    map.set(q.conceptTag, {
      emoji: realm?.emoji || '📘',
      realmName: realm?.name || '學習觀念',
      sample: shortQ
    });
  }
  return map;
})();

export function formatConceptInfo(conceptTag) {
  const tag = String(conceptTag || 'unknown');
  const hit = CONCEPT_INFO_MAP.get(tag);
  if (hit) return { tag, ...hit };
  return { tag, emoji: '📘', realmName: '跨科觀念', sample: tag };
}

export function mapTeacherError(errorCode, status = 0) {
  switch (errorCode) {
    case 'teacher_not_configured':
      return '這個班級代碼尚未設定老師密鑰，請切換到「首次設定班級密鑰」建立！';
    case 'teacher_already_configured':
      return '這個班級代碼已經設定過老師密鑰，請直接切換「老師登入」。';
    case 'teacher_key_too_short':
      return '老師密鑰至少需要 8 碼，請重新輸入。';
    case 'bad_teacher_key':
      return '班級代碼或老師密鑰不正確，請再檢查一次。';
    case 'cannot_delete_teacher':
      return '老師帳號（isTeacher）不可刪除。';
    case 'account_not_found':
      return '找不到該座號的帳號，請先重新整理名單。';
    case 'api_not_configured':
      return '尚未設定 API_BASE，無法連線至雲端後端。';
    case 'network_error':
      return '無法連線到伺服器，請檢查網路後再試一次。';
    default:
      if (status === 401 || status === 403) return '驗證失效或無權存取該班級，請重新登入。';
      return `操作未完成（${errorCode || `HTTP ${status}`}），請稍後再試。`;
  }
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatLastSeen(ts) {
  const n = Number(ts);
  if (!n || n <= 0) return { label: '尚未上線', title: '尚未登入過' };
  const d = new Date(n);
  const full = d.toLocaleString('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
  const diffMin = Math.floor((Date.now() - n) / 60000);
  if (diffMin < 1) return { label: '剛剛', title: full };
  if (diffMin < 60) return { label: `${diffMin} 分鐘前`, title: full };
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return { label: `${diffHr} 小時前`, title: full };
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 14) return { label: `${diffDay} 天前`, title: full };
  return { label: `${d.getMonth() + 1}/${d.getDate()}`, title: full };
}

export function buildQrLoginUrl(classCode, item, baseUrl = DEFAULT_ACADEMY_BASE_URL) {
  if (item?.qrLoginUrl && typeof item.qrLoginUrl === 'string' && item.qrLoginUrl.trim()) {
    return item.qrLoginUrl.trim();
  }
  const cleanBase = String(baseUrl || DEFAULT_ACADEMY_BASE_URL).replace(/#.*$/, '').replace(/\?.*$/, '');
  const cc = encodeURIComponent(normalizeClassCode(classCode));
  const seat = encodeURIComponent(String(item.seatNo));
  const pass = encodeURIComponent(String(item.passport || '').trim());
  // §1: Always generate fragment (#) form, NEVER query string (?)!
  return `${cleanBase}#qr=v1&c=${cc}&s=${seat}&p=${pass}`;
}

export function generateQrSvg(text, { errorCorrection = 'M', quietZone = 4 } = {}) {
  const qr = qrcode(0, errorCorrection);
  qr.addData(String(text || ''));
  qr.make();
  const count = qr.getModuleCount();
  const total = count + quietZone * 2;
  let paths = '';
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (qr.isDark(r, c)) {
        paths += `M${c + quietZone},${r + quietZone}h1v1h-1z`;
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges" role="img" aria-label="勇者登入 QR Code"><rect width="${total}" height="${total}" fill="#ffffff"/><path d="${paths}" fill="#000000"/></svg>`;
}

export function renderSlipCardHtml(classCode, item, baseUrl = DEFAULT_ACADEMY_BASE_URL) {
  const qrUrl = buildQrLoginUrl(classCode, item, baseUrl);
  const qrSvg = generateQrSvg(qrUrl, { errorCorrection: 'M', quietZone: 4 });
  return `
    <article class="passport-slip">
      <div class="slip-head">
        <span>✨ 星穹魔法學院</span>
        <span>班級 ${escapeHtml(classCode)}</span>
      </div>
      <div class="slip-seat-row">
        <span class="slip-seat-big">${escapeHtml(item.seatNo)} 號</span>
        <span class="slip-nick">${escapeHtml(item.nickname || `${item.seatNo}號勇者`)}</span>
      </div>
      <div class="slip-qr-wrap">${qrSvg}</div>
      <div class="slip-code-backup">備援碼 ${escapeHtml(item.passport)}</div>
      <p class="slip-warn">${SLIP_WARNING_TEXT}</p>
    </article>
  `;
}

// --- Browser UI Controller (guarded so Node tests can import cleanly) ---
if (typeof document !== 'undefined') {
  const authView = document.getElementById('auth-view');
  const dashboardView = document.getElementById('dashboard-view');
  const topActions = document.getElementById('top-actions');
  const activeClassBadge = document.getElementById('active-class-badge');
  const btnRefreshAll = document.getElementById('btn-refresh-all');
  const btnLogout = document.getElementById('btn-logout');

  const tabLogin = document.getElementById('tab-login');
  const tabSetup = document.getElementById('tab-setup');
  const formLogin = document.getElementById('form-login');
  const formSetup = document.getElementById('form-setup');
  const loginClassInput = document.getElementById('login-class');
  const loginKeyInput = document.getElementById('login-key');
  const loginErrorEl = document.getElementById('login-error');
  const btnLoginSubmit = document.getElementById('btn-login-submit');

  const setupClassInput = document.getElementById('setup-class');
  const setupKeyInput = document.getElementById('setup-key');
  const setupKey2Input = document.getElementById('setup-key2');
  const setupErrorEl = document.getElementById('setup-error');
  const btnSetupSubmit = document.getElementById('btn-setup-submit');

  const kpiTotalEl = document.getElementById('kpi-total');
  const kpiActiveEl = document.getElementById('kpi-active');
  const kpiAccEl = document.getElementById('kpi-acc');
  const kpiInactiveEl = document.getElementById('kpi-inactive');

  const summaryWeekBadge = document.getElementById('summary-week-badge');
  const topWrongListEl = document.getElementById('top-wrong-list');
  const inactiveSeatsListEl = document.getElementById('inactive-seats-list');

  const formBatch = document.getElementById('form-batch');
  const batchFromInput = document.getElementById('batch-from');
  const batchToInput = document.getElementById('batch-to');
  const btnBatchSubmit = document.getElementById('btn-batch-submit');
  const batchFeedbackEl = document.getElementById('batch-feedback');
  const printDeckPanel = document.getElementById('print-deck-panel');
  const btnPrintBatch = document.getElementById('btn-print-batch');
  const btnCopyBatch = document.getElementById('btn-copy-batch');
  const btnCloseBatch = document.getElementById('btn-close-batch');
  const batchPreviewGrid = document.getElementById('batch-preview-grid');

  const rosterSearchInput = document.getElementById('roster-search');
  const rosterTbody = document.getElementById('roster-tbody');
  const printSheetEl = document.getElementById('print-sheet');
  const toastEl = document.getElementById('teacher-toast');

  // Modals
  const modalResetConfirm = document.getElementById('modal-reset-confirm');
  const resetConfirmDesc = document.getElementById('reset-confirm-desc');
  const btnResetCancel = document.getElementById('btn-reset-cancel');
  const btnResetConfirm = document.getElementById('btn-reset-confirm');

  const modalPassportResult = document.getElementById('modal-passport-result');
  const resultStudentTitle = document.getElementById('result-student-title');
  const resultQrBox = document.getElementById('result-qr-box');
  const resultPassportCode = document.getElementById('result-passport-code');
  const btnResultCopy = document.getElementById('btn-result-copy');
  const btnResultPrint = document.getElementById('btn-result-print');
  const btnResultClose = document.getElementById('btn-result-close');

  const modalDeleteConfirm = document.getElementById('modal-delete-confirm');
  const deleteConfirmDesc = document.getElementById('delete-confirm-desc');
  const deleteConfirmCheckbox = document.getElementById('delete-confirm-checkbox');
  const deleteConfirmLabel = document.getElementById('delete-confirm-label');
  const btnDeleteCancel = document.getElementById('btn-delete-cancel');
  const btnDeleteConfirm = document.getElementById('btn-delete-confirm');

  let currentSession = null;
  let currentRoster = [];
  let currentSummary = null;
  let currentBatchCreated = [];
  let pendingResetRow = null;
  let lastResetResult = null;
  let pendingDeleteRow = null;
  let toastTimer = null;

  const academyBaseUrl = (() => {
    try {
      const u = new URL('./', window.location.href);
      return `${u.origin}${u.pathname}`;
    } catch (_) {
      return DEFAULT_ACADEMY_BASE_URL;
    }
  })();

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 3000);
  }

  function switchAuthTab(mode) {
    const isLogin = mode === 'login';
    tabLogin.classList.toggle('active', isLogin);
    tabSetup.classList.toggle('active', !isLogin);
    tabLogin.setAttribute('aria-selected', String(isLogin));
    tabSetup.setAttribute('aria-selected', String(!isLogin));
    formLogin.hidden = !isLogin;
    formSetup.hidden = isLogin;
    loginErrorEl.hidden = true;
    setupErrorEl.hidden = true;
  }

  tabLogin.addEventListener('click', () => switchAuthTab('login'));
  tabSetup.addEventListener('click', () => switchAuthTab('setup'));

  document.querySelectorAll('[data-toggle-pw]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.togglePw);
      if (!target) return;
      target.type = target.type === 'password' ? 'text' : 'password';
    });
  });

  function showAuthView(message = '') {
    currentSession = null;
    currentRoster = [];
    currentSummary = null;
    currentBatchCreated = [];
    clearTeacherSession();
    authView.hidden = false;
    dashboardView.hidden = true;
    topActions.hidden = true;
    printDeckPanel.hidden = true;
    batchFeedbackEl.hidden = true;
    printSheetEl.innerHTML = '';
    if (resultQrBox) resultQrBox.innerHTML = '';
    if (message) {
      loginErrorEl.textContent = message;
      loginErrorEl.hidden = false;
    }
  }

  function renderPrintSheet(classCode, items) {
    if (!items || items.length === 0) {
      printSheetEl.innerHTML = '';
      return;
    }
    printSheetEl.innerHTML = `
      <div class="print-header-note">
        <strong>🏫 星穹魔法學院・聯絡簿 QR 登入貼紙（班級：${escapeHtml(classCode)}・共 ${items.length} 張・A4 3×4 版面）</strong>
        — 🔒 老師保管提醒：貼紙當個資保管，發完多餘銷毀；切勿將全班貼紙拍照傳群組或公開相簿。
      </div>
      <div class="print-slips-grid">
        ${items.map((item) => renderSlipCardHtml(classCode, item, academyBaseUrl)).join('')}
      </div>
    `;
  }

  function renderKpis() {
    const students = currentRoster.filter((r) => !r.isTeacher);
    const total = students.length;
    const activeCnt = students.filter((r) => r.hasSave || Number(r.answered) > 0).length;
    const sumAns = students.reduce((s, r) => s + (Number(r.answered) || 0), 0);
    const sumCor = students.reduce((s, r) => s + (Number(r.correct) || 0), 0);
    const avgAcc = sumAns > 0 ? `${Math.round((sumCor / sumAns) * 1000) / 10}%` : '—';
    const inactiveCnt = Array.isArray(currentSummary?.inactiveSeats) ? currentSummary.inactiveSeats.length : '—';

    kpiTotalEl.textContent = `${total} 人`;
    kpiActiveEl.textContent = `${activeCnt} 人`;
    kpiAccEl.textContent = avgAcc;
    kpiInactiveEl.textContent = typeof inactiveCnt === 'number' ? `${inactiveCnt} 人` : '—';
  }

  function renderSummary() {
    if (!currentSummary) {
      summaryWeekBadge.textContent = '統計週次：—';
      topWrongListEl.innerHTML = '<p class="empty-msg">暫無統計資料</p>';
      inactiveSeatsListEl.innerHTML = '<p class="empty-msg">暫無統計資料</p>';
      return;
    }
    summaryWeekBadge.textContent = `統計週次：${currentSummary.weekOf || '近 7 天'}`;

    const concepts = Array.isArray(currentSummary.topWrongConcepts) ? currentSummary.topWrongConcepts : [];
    if (concepts.length === 0) {
      topWrongListEl.innerHTML = '<p class="empty-msg">🎉 本週尚無錯題集中觀念（或全班還沒開始答題）。</p>';
    } else {
      topWrongListEl.innerHTML = concepts
        .slice(0, 3)
        .map((c, idx) => {
          const info = formatConceptInfo(c.conceptTag);
          const wrong = Number(c.wrong) || 0;
          const total = Math.max(1, Number(c.total) || wrong || 1);
          const rate = Math.min(100, Math.round((wrong / total) * 100));
          return `
            <div class="concept-item">
              <div class="concept-top">
                <div class="concept-name">
                  #${idx + 1} ${info.emoji} ${escapeHtml(info.sample)}
                  <span class="concept-tag-code">${escapeHtml(info.tag)}</span>
                </div>
                <div class="concept-nums">錯 ${wrong} / ${total} 次（${rate}%）</div>
              </div>
              <div class="concept-bar-track">
                <div class="concept-bar-fill" style="width:${rate}%"></div>
              </div>
            </div>
          `;
        })
        .join('');
    }

    const inactive = Array.isArray(currentSummary.inactiveSeats) ? currentSummary.inactiveSeats : [];
    if (inactive.length === 0) {
      inactiveSeatsListEl.innerHTML = '<p class="empty-msg" style="color:#065f46;font-weight:700">🎉 太棒了！近 7 天沒有長期未上線的座號。</p>';
    } else {
      inactiveSeatsListEl.innerHTML = inactive
        .map((seat) => `<span class="seat-chip">${escapeHtml(seat)} 號</span>`)
        .join('');
    }
  }

  function renderRoster() {
    const keyword = String(rosterSearchInput.value || '').trim().toLowerCase();
    const sorted = [...currentRoster].sort((a, b) => (Number(a.seatNo) || 0) - (Number(b.seatNo) || 0));
    const filtered = sorted.filter((row) => {
      if (!keyword) return true;
      return (
        String(row.seatNo).includes(keyword) ||
        String(row.nickname || '').toLowerCase().includes(keyword)
      );
    });

    if (filtered.length === 0) {
      rosterTbody.innerHTML = `<tr><td colspan="7" class="empty-cell">${
        currentRoster.length === 0
          ? '目前班級還沒有任何學生帳號，可使用上方「批次建帳」一鍵建立！'
          : '找不到符合搜尋條件的座號或暱稱。'
      }</td></tr>`;
      return;
    }

    rosterTbody.innerHTML = filtered
      .map((row) => {
        const answered = Number(row.answered) || 0;
        const accNum = answered > 0 ? Number(row.accuracy) : null;
        let accClass = 'acc-none';
        let accText = '尚未作答';
        if (accNum !== null && Number.isFinite(accNum)) {
          accText = `${Math.round(accNum * 10) / 10}%`;
          accClass = accNum >= 80 ? 'acc-high' : accNum >= 60 ? 'acc-mid' : 'acc-low';
        }
        const seen = formatLastSeen(row.lastSeenAt);
        const seatLabel = row.seatNo === null || row.seatNo === undefined ? '—' : `${row.seatNo} 號`;
        return `
          <tr>
            <td>
              <span class="seat-pill">
                ${escapeHtml(seatLabel)}
                ${row.isTeacher ? '<span class="teacher-tag">👩‍🏫 老師</span>' : ''}
              </span>
            </td>
            <td><strong>${escapeHtml(row.nickname || '未命名')}</strong></td>
            <td>Lv.${Number(row.level) || 1}</td>
            <td>${answered} 題</td>
            <td><span class="acc-badge ${accClass}">${accText}</span></td>
            <td title="${escapeHtml(seen.title)}">${escapeHtml(seen.label)}</td>
            <td class="col-actions">
              <div class="row-actions">
                <button class="btn btn-outline btn-sm" type="button" data-action="reset" data-seat="${escapeHtml(row.seatNo)}">🔑 重設護照碼</button>
                ${
                  row.isTeacher
                    ? '<span class="teacher-tag">不可刪除</span>'
                    : `<button class="btn btn-ghost btn-sm" style="color:#b91c1c" type="button" data-action="delete" data-seat="${escapeHtml(row.seatNo)}">🗑️ 刪除</button>`
                }
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  async function refreshDashboard(silent = false) {
    if (!currentSession) return;
    btnRefreshAll.disabled = true;
    try {
      const [rosterRes, summaryRes] = await Promise.all([
        fetchTeacherRoster(currentSession.classCode, currentSession.teacherKey),
        fetchTeacherSummary(currentSession.classCode, currentSession.teacherKey)
      ]);
      if (rosterRes.status === 401 || rosterRes.status === 403 || summaryRes.status === 401 || summaryRes.status === 403) {
        showAuthView('驗證已失效或無權存取此班級，請重新登入。');
        return;
      }
      if (rosterRes.ok) {
        currentRoster = Array.isArray(rosterRes.roster) ? rosterRes.roster : [];
      } else {
        showToast(mapTeacherError(rosterRes.error, rosterRes.status));
      }
      if (summaryRes.ok) {
        currentSummary = summaryRes;
      }
      renderKpis();
      renderSummary();
      renderRoster();
      if (!silent) showToast('✅ 班級名單與本週總覽已更新');
    } finally {
      btnRefreshAll.disabled = false;
    }
  }

  async function enterDashboard(classCode, teacherKey) {
    const cc = normalizeClassCode(classCode);
    currentSession = { classCode: cc, teacherKey };
    saveTeacherSession(cc, teacherKey);
    activeClassBadge.textContent = `🏫 班級：${cc}`;
    authView.hidden = true;
    dashboardView.hidden = false;
    topActions.hidden = false;
    await refreshDashboard(true);
  }

  // --- Auth Submit Handlers ---
  formLogin.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginErrorEl.hidden = true;
    const cc = normalizeClassCode(loginClassInput.value);
    const key = loginKeyInput.value;
    if (!cc || !key) {
      loginErrorEl.textContent = '請輸入班級代碼與老師密鑰。';
      loginErrorEl.hidden = false;
      return;
    }
    btnLoginSubmit.disabled = true;
    try {
      const res = await teacherLogin(cc, key);
      if (!res.ok) {
        loginErrorEl.textContent = mapTeacherError(res.error, res.status);
        loginErrorEl.hidden = false;
        return;
      }
      loginKeyInput.value = '';
      await enterDashboard(res.classCode || cc, key);
      showToast(`👋 歡迎進入 ${res.classCode || cc} 班級管理台`);
    } finally {
      btnLoginSubmit.disabled = false;
    }
  });

  formSetup.addEventListener('submit', async (e) => {
    e.preventDefault();
    setupErrorEl.hidden = true;
    const cc = normalizeClassCode(setupClassInput.value);
    const k1 = setupKeyInput.value;
    const k2 = setupKey2Input.value;
    if (!cc) {
      setupErrorEl.textContent = '請輸入班級代碼（例如：DY-305）。';
      setupErrorEl.hidden = false;
      return;
    }
    if (k1.length < 8) {
      setupErrorEl.textContent = '老師密鑰至少需要 8 碼。';
      setupErrorEl.hidden = false;
      return;
    }
    if (k1 !== k2) {
      setupErrorEl.textContent = '兩次輸入的老師密鑰不一致，請重新確認。';
      setupErrorEl.hidden = false;
      return;
    }
    btnSetupSubmit.disabled = true;
    try {
      const res = await teacherSetup(cc, k1);
      if (!res.ok) {
        setupErrorEl.textContent = mapTeacherError(res.error, res.status);
        setupErrorEl.hidden = false;
        return;
      }
      setupKeyInput.value = '';
      setupKey2Input.value = '';
      await enterDashboard(res.classCode || cc, k1);
      showToast(`🔐 已成功為 ${res.classCode || cc} 設定老師密鑰並登入！`);
    } finally {
      btnSetupSubmit.disabled = false;
    }
  });

  btnRefreshAll.addEventListener('click', () => refreshDashboard(false));
  btnLogout.addEventListener('click', () => {
    showAuthView();
    showToast('🚪 已登出並清除本分頁老師密鑰');
  });

  // --- Batch Create + Print Deck ---
  formBatch.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentSession) return;
    const fromSeat = Number(batchFromInput.value);
    const toSeat = Number(batchToInput.value);
    if (!Number.isInteger(fromSeat) || !Number.isInteger(toSeat) || fromSeat < 1 || toSeat < fromSeat || toSeat > 99) {
      showToast('⚠️ 請輸入正確的座號範圍（1–99，且起始座號不可大於結束座號）');
      return;
    }
    btnBatchSubmit.disabled = true;
    try {
      const res = await teacherBatchCreate(currentSession.classCode, fromSeat, toSeat, currentSession.teacherKey);
      if (res.status === 401 || res.status === 403) {
        showAuthView('驗證已失效，請重新登入。');
        return;
      }
      if (!res.ok) {
        batchFeedbackEl.innerHTML = `<div class="alert alert-danger">${escapeHtml(mapTeacherError(res.error, res.status))}</div>`;
        batchFeedbackEl.hidden = false;
        return;
      }

      const created = Array.isArray(res.created) ? res.created : [];
      const skipped = Array.isArray(res.skipped) ? res.skipped : [];
      const skippedMsg = skipped.length > 0 ? `；已自動跳過既有座號：${skipped.map((s) => `${s}號`).join('、')}` : '';

      batchFeedbackEl.innerHTML = `<div class="alert ${created.length > 0 ? 'alert-ok' : 'alert-info'}">
        ✅ 批次建帳完成：新建 <strong>${created.length}</strong> 位座號${escapeHtml(skippedMsg)}。
      </div>`;
      batchFeedbackEl.hidden = false;

      if (created.length > 0) {
        currentBatchCreated = created;
        batchPreviewGrid.innerHTML = created
          .map((item) => renderSlipCardHtml(currentSession.classCode, item, academyBaseUrl))
          .join('');
        btnPrintBatch.textContent = `🖨️ 立即列印 A4 QR 貼紙（共 ${created.length} 張，每頁 12 張）`;
        printDeckPanel.hidden = false;
        renderPrintSheet(currentSession.classCode, created);
      } else {
        currentBatchCreated = [];
        printDeckPanel.hidden = true;
      }
      await refreshDashboard(true);
    } finally {
      btnBatchSubmit.disabled = false;
    }
  });

  btnPrintBatch.addEventListener('click', () => {
    if (!currentSession || currentBatchCreated.length === 0) return;
    renderPrintSheet(currentSession.classCode, currentBatchCreated);
    window.print();
  });

  btnCopyBatch.addEventListener('click', async () => {
    if (!currentSession || currentBatchCreated.length === 0) return;
    const lines = [
      `星穹魔法學院・班級護照備援清單（班級：${currentSession.classCode}）`,
      `登入網址：${academyBaseUrl}`,
      '※ 貼紙與護照碼等同密碼，請個別發給學生貼在聯絡簿，切勿整份轉傳群組或存進公開相簿！',
      '---',
      ...currentBatchCreated.map((c) => `${c.seatNo}號（${c.nickname || `${c.seatNo}號勇者`}）：${c.passport}`)
    ].join('\n');
    try {
      await navigator.clipboard.writeText(lines);
      showToast('📋 已複製護照備援清單（請妥善保管，勿傳群組）');
    } catch (_) {
      showToast('⚠️ 瀏覽器不允許自動複製，請直接按列印按鈕');
    }
  });

  btnCloseBatch.addEventListener('click', () => {
    currentBatchCreated = [];
    batchPreviewGrid.innerHTML = '';
    printDeckPanel.hidden = true;
    printSheetEl.innerHTML = '';
    showToast('✅ 已清除畫面上的明碼與 QR 貼紙');
  });

  // --- Roster Search & Row Actions ---
  rosterSearchInput.addEventListener('input', () => renderRoster());

  rosterTbody.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn || !currentSession) return;
    const seatNo = Number(btn.dataset.seat);
    const row = currentRoster.find((r) => Number(r.seatNo) === seatNo);
    if (!row) return;

    if (btn.dataset.action === 'reset') {
      pendingResetRow = row;
      resetConfirmDesc.textContent = `對象：${currentSession.classCode} 班 ${row.seatNo} 號（${row.nickname || `${row.seatNo}號勇者`}）`;
      modalResetConfirm.hidden = false;
    } else if (btn.dataset.action === 'delete' && !row.isTeacher) {
      pendingDeleteRow = row;
      deleteConfirmDesc.textContent = `即將永久刪除：${currentSession.classCode} 班「${row.seatNo} 號（${row.nickname || `${row.seatNo}號勇者`}）」，等級 Lv.${Number(row.level) || 1}、已答 ${Number(row.answered) || 0} 題。`;
      deleteConfirmLabel.textContent = `我已核對是「${row.seatNo} 號」，確認要永久刪除此帳號`;
      deleteConfirmCheckbox.checked = false;
      btnDeleteConfirm.disabled = true;
      modalDeleteConfirm.hidden = false;
    }
  });

  // --- Reset Passport Modal Handlers ---
  btnResetCancel.addEventListener('click', () => {
    pendingResetRow = null;
    modalResetConfirm.hidden = true;
  });

  btnResetConfirm.addEventListener('click', async () => {
    if (!currentSession || !pendingResetRow) return;
    btnResetConfirm.disabled = true;
    try {
      const res = await teacherResetPassport(currentSession.classCode, pendingResetRow.seatNo, currentSession.teacherKey);
      if (res.status === 401 || res.status === 403) {
        modalResetConfirm.hidden = true;
        showAuthView('驗證已失效，請重新登入。');
        return;
      }
      if (!res.ok || !res.passport) {
        showToast(mapTeacherError(res.error, res.status));
        modalResetConfirm.hidden = true;
        return;
      }
      lastResetResult = {
        seatNo: res.seatNo ?? pendingResetRow.seatNo,
        nickname: res.nickname || pendingResetRow.nickname || `${pendingResetRow.seatNo}號勇者`,
        passport: res.passport,
        qrLoginUrl: res.qrLoginUrl || null
      };
      modalResetConfirm.hidden = true;
      pendingResetRow = null;

      const qrUrl = buildQrLoginUrl(currentSession.classCode, lastResetResult, academyBaseUrl);
      resultStudentTitle.textContent = `${currentSession.classCode}・${lastResetResult.seatNo} 號（${lastResetResult.nickname}）`;
      if (resultQrBox) resultQrBox.innerHTML = generateQrSvg(qrUrl, { errorCorrection: 'M', quietZone: 4 });
      resultPassportCode.textContent = lastResetResult.passport;
      modalPassportResult.hidden = false;
    } finally {
      btnResetConfirm.disabled = false;
    }
  });

  btnResultCopy.addEventListener('click', async () => {
    if (!lastResetResult || !currentSession) return;
    const text = `班級 ${currentSession.classCode} / ${lastResetResult.seatNo}號（${lastResetResult.nickname}）/ 新護照碼：${lastResetResult.passport}`;
    try {
      await navigator.clipboard.writeText(text);
      showToast('📋 已複製新護照碼');
    } catch (_) {
      showToast('⚠️ 無法自動複製，請直接抄寫畫面上的 6 碼');
    }
  });

  btnResultPrint.addEventListener('click', () => {
    if (!lastResetResult || !currentSession) return;
    renderPrintSheet(currentSession.classCode, [lastResetResult]);
    window.print();
  });

  btnResultClose.addEventListener('click', () => {
    lastResetResult = null;
    resultPassportCode.textContent = '000000';
    if (resultQrBox) resultQrBox.innerHTML = '';
    modalPassportResult.hidden = true;
    if (currentBatchCreated.length > 0 && currentSession) {
      renderPrintSheet(currentSession.classCode, currentBatchCreated);
    } else {
      printSheetEl.innerHTML = '';
    }
  });

  // --- Delete Account Modal Handlers ---
  deleteConfirmCheckbox.addEventListener('change', () => {
    btnDeleteConfirm.disabled = !deleteConfirmCheckbox.checked;
  });

  btnDeleteCancel.addEventListener('click', () => {
    pendingDeleteRow = null;
    modalDeleteConfirm.hidden = true;
  });

  btnDeleteConfirm.addEventListener('click', async () => {
    if (!currentSession || !pendingDeleteRow || !deleteConfirmCheckbox.checked) return;
    btnDeleteConfirm.disabled = true;
    try {
      const targetSeat = pendingDeleteRow.seatNo;
      const res = await teacherDeleteAccount(currentSession.classCode, targetSeat, currentSession.teacherKey);
      if (res.status === 401 || res.status === 403) {
        if (res.error === 'cannot_delete_teacher') {
          showToast(mapTeacherError(res.error, res.status));
          modalDeleteConfirm.hidden = true;
          return;
        }
        modalDeleteConfirm.hidden = true;
        showAuthView('驗證已失效，請重新登入。');
        return;
      }
      if (!res.ok) {
        showToast(mapTeacherError(res.error, res.status));
        modalDeleteConfirm.hidden = true;
        return;
      }
      modalDeleteConfirm.hidden = true;
      pendingDeleteRow = null;
      showToast(`🗑️ 已刪除 ${targetSeat} 號帳號`);
      await refreshDashboard(true);
    } finally {
      btnDeleteConfirm.disabled = false;
    }
  });

  // --- Boot: Restore sessionStorage if still open in same tab ---
  const saved = loadTeacherSession();
  if (saved) {
    enterDashboard(saved.classCode, saved.teacherKey);
  } else {
    showAuthView();
  }
}

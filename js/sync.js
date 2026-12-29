import { API_BASE, SYNC_LIMITS } from './config.js';
import { GRADES, SUBJECT_ID, applyCloudQuestionsOverlay } from './curriculum.js';
import {
  writeAcademyState,
  importFullBackup,
  createDefaultAccount,
  createDefaultSubject
} from './storage.js';

export const CLOUD_SESSION_KEY = 'magic_academy_cloud_session_v1';
export const SYNC_QUEUE_KEY = 'magic_academy_sync_queue_v1';
const QUESTION_CACHE_PREFIX = 'magic_academy_questions_';

let runtimeApiBase = API_BASE;
let runtimeFetch = (...args) => fetch(...args);
let consecutiveFailures = 0;
let degradedThisSession = false;

export function __configureSyncForTest(apiBase, fetchFn) {
  runtimeApiBase = apiBase || '';
  runtimeFetch = fetchFn || ((...args) => fetch(...args));
  consecutiveFailures = 0;
  degradedThisSession = false;
}

export function getApiBase() {
  return String(runtimeApiBase || '').replace(/\/+$/, '');
}

export function isCloudEnabled() {
  return getApiBase().length > 0 && !degradedThisSession;
}

export function isCloudConfigured() {
  return getApiBase().length > 0;
}

export function loadCloudSession() {
  try {
    const raw = localStorage.getItem(CLOUD_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

export function saveCloudSession(session) {
  try {
    if (!session) localStorage.removeItem(CLOUD_SESSION_KEY);
    else localStorage.setItem(CLOUD_SESSION_KEY, JSON.stringify(session));
  } catch (_) {}
}

export function loadSyncQueue() {
  try {
    const raw = localStorage.getItem(SYNC_QUEUE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return {
      pendingSave: parsed?.pendingSave || null,
      pendingLogs: Array.isArray(parsed?.pendingLogs) ? parsed.pendingLogs : []
    };
  } catch (_) {
    return { pendingSave: null, pendingLogs: [] };
  }
}

function writeSyncQueue(q) {
  try {
    localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify({
      pendingSave: q.pendingSave || null,
      pendingLogs: Array.isArray(q.pendingLogs) ? q.pendingLogs.slice(-200) : []
    }));
  } catch (_) {}
}

// Security Rule (§2 & §4.1): NEVER upload guardianPin to D1! PIN stays strictly local.
export function stripSecretsForUpload(account) {
  const clone = JSON.parse(JSON.stringify(account));
  if (clone && clone.profile) {
    delete clone.profile.guardianPin;
  }
  return clone;
}

// v1.1 Safe Conflict Merge:
// - Monotonic achievements (pets, level/xp, totals, realm mastery, streak) take union/max -> NEVER regress!
// - Spendable/mutable state (stars, bankDemand, bankFixed, honorPoints, redeemedCoupons, wrongBook, daily lists)
//   follows newer clientTs snapshot -> prevents dual-device coin duplication & conquered-mistake resurrection!
// - Local guardianPin is ALWAYS preserved!
export function mergeCloudWithLocal(localAcc, localSub, remoteSave, localTs = 0) {
  const remoteTs = Number(remoteSave?.clientTs) || 0;
  const remoteIsNewer = remoteTs >= (Number(localTs) || 0);
  const localPin = localAcc?.profile?.guardianPin ?? null;

  const rAcc = remoteSave?.account || null;
  const rSub = remoteSave?.subjects?.[localSub.subjectId || SUBJECT_ID] || null;

  let mergedAcc = JSON.parse(JSON.stringify(remoteIsNewer && rAcc ? rAcc : localAcc));
  if (rAcc) {
    // Monotonic unions / maxes that never duplicate spendable coins
    mergedAcc.pets = mergedAcc.pets || { eggEnergy: 0, owned: [], activePetId: null };
    mergedAcc.pets.owned = [...new Set([...(localAcc.pets?.owned || []), ...(rAcc.pets?.owned || [])])];
    mergedAcc.pets.eggEnergy = Math.max(Number(localAcc.pets?.eggEnergy) || 0, Number(rAcc.pets?.eggEnergy) || 0);
    if (!mergedAcc.pets.activePetId) {
      mergedAcc.pets.activePetId = localAcc.pets?.activePetId || rAcc.pets?.activePetId || null;
    }

    const lLvl = Number(localAcc.progression?.level) || 1;
    const rLvl = Number(rAcc.progression?.level) || 1;
    if (lLvl > rLvl || (lLvl === rLvl && (Number(localAcc.progression?.xp) || 0) > (Number(rAcc.progression?.xp) || 0))) {
      mergedAcc.progression = { level: lLvl, xp: Number(localAcc.progression?.xp) || 0 };
    } else {
      mergedAcc.progression = { level: rLvl, xp: Number(rAcc.progression?.xp) || 0 };
    }

    mergedAcc.academiesVisited = [
      ...new Set([...(localAcc.academiesVisited || []), ...(rAcc.academiesVisited || [])])
    ];
  }
  // Always keep local device's guardianPin (never overwritten by cloud!)
  mergedAcc.profile = mergedAcc.profile || {};
  mergedAcc.profile.guardianPin = localPin;

  let mergedSub = JSON.parse(JSON.stringify(remoteIsNewer && rSub ? rSub : localSub));
  if (rSub) {
    mergedSub.totalAnswered = Math.max(Number(localSub.totalAnswered) || 0, Number(rSub.totalAnswered) || 0);
    mergedSub.totalCorrect = Math.max(Number(localSub.totalCorrect) || 0, Number(rSub.totalCorrect) || 0);
    mergedSub.habitStreak = Math.max(Number(localSub.habitStreak) || 0, Number(rSub.habitStreak) || 0);

    const realms = new Set([
      ...Object.keys(localSub.realmCorrect || {}),
      ...Object.keys(rSub.realmCorrect || {})
    ]);
    mergedSub.realmCorrect = mergedSub.realmCorrect || {};
    for (const k of realms) {
      mergedSub.realmCorrect[k] = Math.max(
        Number(localSub.realmCorrect?.[k]) || 0,
        Number(rSub.realmCorrect?.[k]) || 0
      );
    }

    const refs = new Set([
      ...Object.keys(localSub.reflections || {}),
      ...Object.keys(rSub.reflections || {})
    ]);
    mergedSub.reflections = mergedSub.reflections || {};
    for (const k of refs) {
      mergedSub.reflections[k] = Math.max(
        Number(localSub.reflections?.[k]) || 0,
        Number(rSub.reflections?.[k]) || 0
      );
    }
  }

  // Normalize through existing v3 merger & persist locally
  const normalized = importFullBackup(
    { version: 3, account: mergedAcc, subjects: { [localSub.subjectId || SUBJECT_ID]: mergedSub } },
    localSub.subjectId || SUBJECT_ID
  );
  // Restore local PIN explicitly (importFullBackup preserves valid 4-digit PIN, ensure exact retention)
  normalized.account.profile.guardianPin = localPin;
  writeAcademyState(normalized.account, normalized.subject);
  return normalized;
}

async function apiRequest(path, { method = 'GET', body = null, token = null } = {}) {
  const base = getApiBase();
  if (!base || degradedThisSession) {
    return { ok: false, networkOrDegraded: true, error: 'local_only' };
  }
  const headers = { Accept: 'application/json' };
  if (body !== null) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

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
    if (res.status >= 500 || res.status === 503) {
      recordFailure();
      return { ok: false, retryable: true, status: res.status, error: data.error || `http_${res.status}` };
    }
    consecutiveFailures = 0;
    return { ok: res.ok, ...data, status: res.status };
  } catch (_) {
    recordFailure();
    return { ok: false, retryable: true, networkOrDegraded: true, error: 'network_error' };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function recordFailure() {
  consecutiveFailures += 1;
  if (consecutiveFailures >= SYNC_LIMITS.maxFailuresBeforeDegrade) {
    degradedThisSession = true;
  }
}

function parseSeatNo(val) {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  if (s === '') return null;
  const n = Number(s);
  return Number.isInteger(n) && n >= 0 ? n : null;
}

// --- 3.1 Register Passport ---
export async function registerCloudAccount({ nickname, classCode = '', seatNo = null }) {
  if (!isCloudEnabled()) return { ok: false, error: 'local_only' };
  const payload = {
    nickname: String(nickname || '星辰小勇者').trim().slice(0, 12),
    classCode: String(classCode || '').trim().toUpperCase() || null,
    seatNo: parseSeatNo(seatNo)
  };
  const res = await apiRequest('/api/register', { method: 'POST', body: payload });
  if (res.ok && res.token && res.passport) {
    saveCloudSession({
      accountId: res.accountId,
      token: res.token,
      classCode: payload.classCode,
      seatNo: payload.seatNo,
      clientTs: Date.now(),
      lastSyncAt: Date.now()
    });
  }
  return res;
}

// --- 3.2 Login with Passport & Merge Save ---
export async function loginCloudAccount({ classCode = '', seatNo = null, nickname = '', passport = '' }, localAcc, localSub) {
  if (!isCloudEnabled()) return { ok: false, error: 'local_only' };
  const cleanPass = String(passport || '').trim();
  if (!/^\d{6}$/.test(cleanPass)) {
    return { ok: false, error: 'bad_passport' };
  }
  const body = { passport: cleanPass };
  const parsedSeat = parseSeatNo(seatNo);
  if (String(classCode || '').trim()) {
    body.classCode = String(classCode).trim().toUpperCase();
    if (parsedSeat !== null) body.seatNo = parsedSeat;
  } else if (String(nickname || '').trim()) {
    body.nickname = String(nickname).trim();
  }

  const res = await apiRequest('/api/login', { method: 'POST', body });
  if (!res.ok || !res.token) {
    return { ok: false, error: res.error || 'bad_passport' };
  }
  return finishCloudLogin(res, localAcc, localSub, {
    classCode: body.classCode || null,
    seatNo: body.seatNo ?? null
  });
}

// Shared post-login handling: merge cloud save with local state, persist session.
// mergeLocal=false (account switch on a shared device): the previous child's
// local save must NOT leak into the new account — start from the cloud save
// (or fresh defaults), keeping only this device's guardianPin.
function finishCloudLogin(res, localAcc, localSub, { classCode = null, seatNo = null, mergeLocal = true } = {}) {
  const prevSession = loadCloudSession();
  const profile = res.profile || {};
  let merged;
  if (mergeLocal) {
    merged = res.save
      ? mergeCloudWithLocal(localAcc, localSub, res.save, prevSession?.clientTs || 0)
      : { account: localAcc, subject: localSub };
  } else if (res.save) {
    const localPin = localAcc?.profile?.guardianPin ?? null;
    merged = importFullBackup(
      { version: 3, account: res.save.account, subjects: res.save.subjects || {} },
      localSub.subjectId || SUBJECT_ID
    );
    merged.account.profile.guardianPin = localPin;
    writeAcademyState(merged.account, merged.subject);
  } else {
    const localPin = localAcc?.profile?.guardianPin ?? null;
    merged = {
      account: createDefaultAccount(),
      subject: createDefaultSubject(localSub.subjectId || SUBJECT_ID)
    };
    merged.account.profile.guardianPin = localPin;
    if (profile.nickname) merged.account.profile.name = String(profile.nickname).slice(0, 12);
    writeAcademyState(merged.account, merged.subject);
  }
  saveCloudSession({
    accountId: res.accountId || profile.accountId || null,
    token: res.token,
    classCode: profile.classCode || classCode || res.classCode || null,
    seatNo: profile.seatNo ?? seatNo ?? res.seatNo ?? null,
    clientTs: Math.max(Date.now(), Number(res.save?.clientTs) || 0),
    lastSyncAt: Date.now()
  });
  return { ok: true, account: merged.account, subject: merged.subject, profile };
}

// --- QR sticker login (魔法學院QR登入規格.md) ---
// QR content: https://…/pe-magic-academy/#qr=v1&c=DY-305&s=12&p=483920
// Passport lives in the URL fragment (never sent to servers / access logs);
// read it, then immediately scrub the URL before doing anything else.
export function readQrLoginParams(loc = typeof window !== 'undefined' ? window.location : null) {
  if (!loc) return null;
  for (const raw of [String(loc.hash || '').slice(1), String(loc.search || '').slice(1)]) {
    if (!raw) continue;
    const q = new URLSearchParams(raw);
    if (q.get('qr') !== 'v1') continue;
    const classCode = String(q.get('c') || '').trim().toUpperCase();
    const seatNo = parseSeatNo(q.get('s'));
    const passport = String(q.get('p') || '').trim();
    if (classCode && seatNo !== null && /^\d{6}$/.test(passport)) {
      return { classCode, seatNo, passport };
    }
    return null; // qr marker present but malformed — treat as invalid sticker
  }
  return null;
}

export function consumeQrLoginParams(win = typeof window !== 'undefined' ? window : null) {
  if (!win?.location) return null;
  const params = readQrLoginParams(win.location);
  const hasQrMarker =
    /(?:^|[#?&])qr=/.test(String(win.location.hash || '')) ||
    /(?:^|[#?&])qr=/.test(String(win.location.search || ''));
  if (hasQrMarker && win.history?.replaceState) {
    // Scrub passport from address bar / history / screenshots before login.
    win.history.replaceState(null, '', win.location.pathname);
  }
  return params;
}

export async function qrLoginCloudAccount(params, localAcc, localSub) {
  if (!isCloudEnabled()) return { ok: false, error: 'local_only' };
  const classCode = String(params?.classCode || '').trim().toUpperCase();
  const seatNo = parseSeatNo(params?.seatNo);
  const passport = String(params?.passport || '').trim();
  if (!classCode || seatNo === null || !/^\d{6}$/.test(passport)) {
    return { ok: false, error: 'qr_params_required' };
  }

  const prevSession = loadCloudSession();
  const sameIdentity = Boolean(
    prevSession?.token &&
    String(prevSession.classCode || '').toUpperCase() === classCode &&
    Number(prevSession.seatNo) === seatNo
  );
  const switching = Boolean(prevSession?.token) && !sameIdentity;

  // Account switch on a shared device: push the previous child's queued
  // save/logs first, so nothing is lost when the session changes hands.
  if (switching) {
    const q = loadSyncQueue();
    if (q.pendingSave || q.pendingLogs.length > 0) {
      const flushed = await flushOfflineQueue();
      const after = loadSyncQueue();
      if (!flushed.ok && (after.pendingSave || after.pendingLogs.length > 0)) {
        return { ok: false, error: 'queue_pending' };
      }
    }
  }

  const res = await apiRequest('/api/qr-login', {
    method: 'POST',
    body: { classCode, seatNo, passport }
  });
  if (!res.ok || !res.token) {
    return { ok: false, error: res.error || 'bad_passport' };
  }
  const done = finishCloudLogin(res, localAcc, localSub, {
    classCode,
    seatNo,
    mergeLocal: !switching
  });
  return { ...done, via: 'qr', switched: switching };
}

// --- 3.3 & 3.5 Batch Push Save + Battle Answer Logs (with Stale Merge Retry & Offline Queue!) ---
export async function syncPush(account, subject, newLogs = []) {
  const session = loadCloudSession();
  const nowTs = Date.now();
  const safeAccount = stripSecretsForUpload(account);
  const savePayload = {
    account: safeAccount,
    subjects: { [subject.subjectId || SUBJECT_ID]: subject },
    saveVersion: 3,
    clientTs: nowTs
  };

  // Enforce §3.3 256KB payload guard
  const approxBytes = JSON.stringify(savePayload).length;
  if (approxBytes > SYNC_LIMITS.maxSaveBytes) {
    if (Array.isArray(savePayload.account.economy?.ledger)) {
      savePayload.account.economy.ledger = savePayload.account.economy.ledger.slice(0, 20);
    }
  }

  const queue = loadSyncQueue();
  const combinedLogs = [...queue.pendingLogs, ...(Array.isArray(newLogs) ? newLogs : [])].slice(-200);

  if (!isCloudEnabled() || !session?.token) {
    // Only queue if cloud is configured (don't bloat localStorage in pure-local mode)
    if (isCloudConfigured() && session?.token) {
      writeSyncQueue({ pendingSave: savePayload, pendingLogs: combinedLogs });
    }
    return { ok: false, queued: Boolean(isCloudConfigured() && session?.token), account, subject };
  }

  let currentAccount = account;
  let currentSubject = subject;
  let payloadToSend = savePayload;

  // 1. Push Save (with 1 automatic stale conflict merge + retry!)
  let saveRes = await apiRequest('/api/save', { method: 'POST', body: payloadToSend, token: session.token });
  if (saveRes.ok && saveRes.accepted === false && saveRes.reason === 'stale' && saveRes.save) {
    const merged = mergeCloudWithLocal(currentAccount, currentSubject, saveRes.save, session.clientTs || 0);
    currentAccount = merged.account;
    currentSubject = merged.subject;
    payloadToSend = {
      account: stripSecretsForUpload(currentAccount),
      subjects: { [currentSubject.subjectId || SUBJECT_ID]: currentSubject },
      saveVersion: 3,
      clientTs: Math.max(Date.now(), (Number(saveRes.save.clientTs) || 0) + 1)
    };
    saveRes = await apiRequest('/api/save', { method: 'POST', body: payloadToSend, token: session.token });
  }

  let saveQueued = null;
  if (saveRes.ok && saveRes.accepted) {
    saveCloudSession({ ...session, clientTs: payloadToSend.clientTs, lastSyncAt: Date.now() });
  } else if (saveRes.retryable) {
    saveQueued = payloadToSend;
  }

  // 2. Push Logs in batches of max 50 (§3.5)
  let remainingLogs = combinedLogs;
  if (remainingLogs.length > 0 && !degradedThisSession) {
    const batch = remainingLogs.slice(0, SYNC_LIMITS.maxLogsPerBatch);
    const logRes = await apiRequest('/api/logs', {
      method: 'POST',
      body: { logs: batch },
      token: session.token
    });
    if (logRes.ok) {
      remainingLogs = remainingLogs.slice(batch.length);
    }
  }

  writeSyncQueue({ pendingSave: saveQueued, pendingLogs: remainingLogs });
  return {
    ok: Boolean(saveRes.ok && saveRes.accepted),
    account: currentAccount,
    subject: currentSubject,
    merged: currentAccount !== account
  };
}

export async function flushOfflineQueue({ recover = true } = {}) {
  if (!isCloudConfigured()) return { ok: false };
  if (recover && degradedThisSession) {
    degradedThisSession = false;
    consecutiveFailures = 0;
  }
  if (!isCloudEnabled()) return { ok: false };
  const session = loadCloudSession();
  if (!session?.token) return { ok: false };
  const q = loadSyncQueue();
  if (!q.pendingSave && q.pendingLogs.length === 0) return { ok: true, empty: true };

  let pendingSave = q.pendingSave;
  let pendingLogs = q.pendingLogs;

  if (pendingSave) {
    const savedTs = pendingSave.clientTs || Date.now();
    const r = await apiRequest('/api/save', { method: 'POST', body: pendingSave, token: session.token });
    if (r.ok && r.accepted) {
      pendingSave = null;
      saveCloudSession({ ...session, clientTs: savedTs, lastSyncAt: Date.now() });
    }
  }
  if (pendingLogs.length > 0 && !degradedThisSession) {
    const batch = pendingLogs.slice(0, SYNC_LIMITS.maxLogsPerBatch);
    const lr = await apiRequest('/api/logs', { method: 'POST', body: { logs: batch }, token: session.token });
    if (lr.ok) pendingLogs = pendingLogs.slice(batch.length);
  }
  writeSyncQueue({ pendingSave, pendingLogs });
  return { ok: !pendingSave && pendingLogs.length === 0 };
}

// --- 3.4 Incremental Questions Cache + Deactivation Support ---
function questionCacheKey(subjectId, tier) {
  return `${QUESTION_CACHE_PREFIX}${subjectId}_${tier}_v1`;
}

export function hydrateQuestionCache(subjectId = SUBJECT_ID, gradeNum = 3) {
  const tier = (GRADES.find((g) => g.id === gradeNum) || GRADES[2]).tier;
  try {
    const raw = localStorage.getItem(questionCacheKey(subjectId, tier));
    if (!raw) return { tier, serverTs: 0, count: 0 };
    const cached = JSON.parse(raw);
    applyCloudQuestionsOverlay(cached.questions || [], cached.deactivatedIds || []);
    return { tier, serverTs: Number(cached.serverTs) || 0, count: (cached.questions || []).length };
  } catch (_) {
    return { tier, serverTs: 0, count: 0 };
  }
}

export async function syncQuestionsForGrade(subjectId = SUBJECT_ID, gradeNum = 3) {
  const { tier, serverTs } = hydrateQuestionCache(subjectId, gradeNum);
  if (!isCloudEnabled()) return { ok: false, offline: true };

  const res = await apiRequest(`/api/questions?subject=${encodeURIComponent(subjectId)}&tier=${encodeURIComponent(tier)}&since=${serverTs}`);
  if (!res.ok || !Array.isArray(res.questions)) return { ok: false };

  let existing = { serverTs: 0, questions: [], deactivatedIds: [] };
  try {
    const raw = localStorage.getItem(questionCacheKey(subjectId, tier));
    if (raw) existing = JSON.parse(raw);
  } catch (_) {}

  const map = new Map((existing.questions || []).map((q) => [q.id, q]));
  const removed = new Set(existing.deactivatedIds || []);

  for (const q of res.questions) {
    if (!q || !q.id) continue;
    if (q.active === 0 || q.active === false) {
      map.delete(q.id);
      removed.add(q.id);
    } else {
      removed.delete(q.id);
      map.set(q.id, q);
    }
  }
  for (const rid of res.deactivatedIds || []) {
    if (rid) {
      map.delete(rid);
      removed.add(rid);
    }
  }

  const nextCache = {
    serverTs: Number(res.serverTs) || Date.now(),
    questions: [...map.values()],
    deactivatedIds: [...removed]
  };
  try {
    localStorage.setItem(questionCacheKey(subjectId, tier), JSON.stringify(nextCache));
  } catch (_) {}
  applyCloudQuestionsOverlay(nextCache.questions, nextCache.deactivatedIds);
  return { ok: true, count: nextCache.questions.length, serverTs: nextCache.serverTs };
}

export function getSyncStatusSummary() {
  const session = loadCloudSession();
  const q = loadSyncQueue();
  const queuedCnt = (q.pendingSave ? 1 : 0) + q.pendingLogs.length;

  if (!isCloudConfigured()) {
    return { mode: 'local', label: '純本機模式（未設定 API_BASE）' };
  }
  if (degradedThisSession) {
    return { mode: 'degraded', label: `離線保護中（待補傳 ${queuedCnt} 筆，恢復連線自動同步）` };
  }
  if (!session?.token) {
    return { mode: 'unlinked', label: '雲端已就緒（尚未領取或登入護照碼）' };
  }
  const timeStr = session.lastSyncAt
    ? new Date(session.lastSyncAt).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false })
    : '剛剛';
  return {
    mode: 'connected',
    label: queuedCnt > 0
      ? `☁️ 雲端護照已連線（待補傳 ${queuedCnt} 筆）`
      : `☁️ 雲端護照已連線（上次同步 ${timeStr}）`
  };
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    degradedThisSession = false;
    consecutiveFailures = 0;
    flushOfflineQueue().catch(() => {});
  });
}

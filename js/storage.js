import { PETS, SUBJECT_ID } from './curriculum.js';

export const ACCOUNT_KEY = 'magic_academy_account_v1';
export const SUBJECT_KEY_PREFIX = 'magic_academy_subject_';
export const LEGACY_V1_KEY = 'pe_magic_academy_v1_save';

export function subjectStorageKey(subjectId = SUBJECT_ID) {
  return `${SUBJECT_KEY_PREFIX}${subjectId}_v1`;
}

export function getTodayStr(nowMs = Date.now()) {
  const d = new Date(nowMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createDefaultAccount(nowMs = Date.now()) {
  const today = getTodayStr(nowMs);
  return {
    version: 3,
    profile: {
      onboarded: false,
      name: '星辰小勇者',
      grade: 3,
      gender: 'boy',      // 'boy' | 'girl' (shared across ALL academies!)
      heroClass: 'knight',
      guardianPin: null   // ZERO hardcoded default PIN! Adult sets on first use.
    },
    progression: {
      level: 1,
      xp: 0
    },
    economy: {
      stars: 80,          // ⭐ 跨科共通活力星幣（只從可驗證的答題／錯題重練／安全題／簽到獲得）
      bankDemand: 50,     // 🏦 跨科活存（2%/日）
      bankFixed: [],      // [{ id, amount, days, rate, createdAt, matureAt }]
      autoSavePct: 20,    // 🐷 先存再花比例 (%)
      honorPoints: 20,    // 🏅 跨科榮譽點（可換老師／家長真實獎勵券）
      lastInterestDate: today,
      ledger: [
        { time: today, text: '🎁 星穹學院新生禮：活力星幣 +80、活存 +50、榮譽點 +20' }
      ],
      redeemedCoupons: []
    },
    pets: {
      eggEnergy: 2,       // 0..5（滿 5 立即孵出跨科共通台灣神獸）
      owned: [],
      activePetId: null
    },
    settings: {
      muted: false
    },
    academiesVisited: [SUBJECT_ID]
  };
}

export function createDefaultSubject(subjectId = SUBJECT_ID, nowMs = Date.now()) {
  const today = getTodayStr(nowMs);
  return {
    version: 3,
    subjectId,
    totalCorrect: 0,
    totalAnswered: 0,
    realmCorrect: { fitness: 0, balls: 0, nutrition: 0, safety: 0, mind: 0 },
    reflections: { fast: 0, concept: 0, guess: 0, mix: 0 },
    wrongBook: [],        // ['f_m2', ...] 錯題重練本（征服後移除）
    habitStreak: 0,       // 🔥 真實生活體能連續打卡天數
    lastHabitDate: '',
    dailyDate: today,
    dailyPending: [],     // [{ questId, note, submittedAt }] — 等師長批次簽核榮譽點
    dailyApproved: [],    // ['rope', ...] — 今日已簽核完成
    checkedInDate: '',
    safetyDoneDate: today,
    safetyDoneToday: []   // ['sq1', ...] — 每題安全情境每日限領一次獎勵
  };
}

export function hasGuardianPin(account) {
  return Boolean(account?.profile?.guardianPin && /^\d{4}$/.test(String(account.profile.guardianPin)));
}

function normalizeFixedDeposit(item, nowMs = Date.now()) {
  const days = Math.max(1, Number(item.days) || 7);
  const createdAt = Number(item.createdAt) || (typeof item.id === 'number' ? item.id : nowMs);
  const matureAt = Number(item.matureAt) || createdAt + days * 86400000;
  return {
    id: String(item.id || `cd_${createdAt}`),
    amount: Math.max(1, Number(item.amount) || 50),
    days,
    rate: Number(item.rate) || 0.15,
    createdAt,
    matureAt
  };
}

function mergeAccount(raw, nowMs = Date.now()) {
  const def = createDefaultAccount(nowMs);
  if (!raw || typeof raw !== 'object') return def;
  const today = getTodayStr(nowMs);
  const merged = {
    version: 3,
    profile: { ...def.profile, ...(raw.profile || {}) },
    progression: { ...def.progression, ...(raw.progression || {}) },
    economy: {
      ...def.economy,
      ...(raw.economy || {}),
      bankFixed: Array.isArray(raw.economy?.bankFixed)
        ? raw.economy.bankFixed.map((f) => normalizeFixedDeposit(f, nowMs))
        : [],
      ledger: Array.isArray(raw.economy?.ledger) ? raw.economy.ledger.slice(0, 40) : def.economy.ledger,
      redeemedCoupons: Array.isArray(raw.economy?.redeemedCoupons) ? raw.economy.redeemedCoupons : []
    },
    pets: {
      ...def.pets,
      ...(raw.pets || {}),
      owned: Array.isArray(raw.pets?.owned) ? raw.pets.owned : []
    },
    settings: { ...def.settings, ...(raw.settings || {}) },
    academiesVisited: Array.isArray(raw.academiesVisited) && raw.academiesVisited.length > 0
      ? [...new Set([...raw.academiesVisited, SUBJECT_ID])]
      : [SUBJECT_ID]
  };
  if (merged.profile.gender !== 'boy' && merged.profile.gender !== 'girl') {
    merged.profile.gender = 'boy';
  }
  // Security upgrade: clear legacy exposed '1234' default PIN from v2 so adults set a private PIN!
  if (!merged.profile.guardianPin || (raw.version === 2 && merged.profile.guardianPin === '1234')) {
    merged.profile.guardianPin = null;
  } else if (!/^\d{4}$/.test(String(merged.profile.guardianPin))) {
    merged.profile.guardianPin = null;
  }

  // Daily demand interest payout (2%/day, capped at +30/day)
  if (merged.economy.lastInterestDate !== today && merged.economy.bankDemand > 0) {
    const interest = Math.min(30, Math.max(1, Math.round(merged.economy.bankDemand * 0.02)));
    merged.economy.bankDemand += interest;
    merged.economy.lastInterestDate = today;
    merged.economy.ledger.unshift({ time: today, text: `🏦 魔法活存每日利息 +${interest} ⭐` });
    if (merged.economy.ledger.length > 40) merged.economy.ledger.length = 40;
  }
  return merged;
}

function mergeSubject(raw, subjectId = SUBJECT_ID, nowMs = Date.now()) {
  const def = createDefaultSubject(subjectId, nowMs);
  if (!raw || typeof raw !== 'object') return def;
  const today = getTodayStr(nowMs);
  const sameDaily = raw.dailyDate === today;
  const sameSafety = raw.safetyDoneDate === today;
  return {
    version: 3,
    subjectId,
    totalCorrect: Number(raw.totalCorrect) || 0,
    totalAnswered: Number(raw.totalAnswered) || 0,
    realmCorrect: { ...def.realmCorrect, ...(raw.realmCorrect || {}) },
    reflections: { ...def.reflections, ...(raw.reflections || {}) },
    wrongBook: Array.isArray(raw.wrongBook) ? [...new Set(raw.wrongBook)] : [],
    habitStreak: Number(raw.habitStreak) || 0,
    lastHabitDate: typeof raw.lastHabitDate === 'string' ? raw.lastHabitDate : '',
    dailyDate: today,
    dailyPending: sameDaily && Array.isArray(raw.dailyPending) ? raw.dailyPending : [],
    dailyApproved: sameDaily && Array.isArray(raw.dailyApproved) ? raw.dailyApproved : [],
    checkedInDate: typeof raw.checkedInDate === 'string' ? raw.checkedInDate : '',
    safetyDoneDate: today,
    safetyDoneToday: sameSafety && Array.isArray(raw.safetyDoneToday) ? raw.safetyDoneToday : []
  };
}

function migrateLegacyV1(legacy, subjectId = SUBJECT_ID, nowMs = Date.now()) {
  const today = getTodayStr(nowMs);
  const account = mergeAccount({
    profile: {
      onboarded: Boolean(legacy.onboarded),
      name: legacy.name || '星辰小勇者',
      grade: Number(legacy.grade) || 3,
      gender: 'boy',
      heroClass: legacy.heroClass || 'knight',
      guardianPin: null
    },
    progression: {
      level: Number(legacy.level) || 1,
      xp: Number(legacy.xp) || 0
    },
    economy: {
      stars: Number(legacy.stars ?? 80),
      bankDemand: Number(legacy.bankDemand ?? 50),
      bankFixed: Array.isArray(legacy.bankFixed) ? legacy.bankFixed : [],
      autoSavePct: Number(legacy.autoSavePct ?? 20),
      honorPoints: Number(legacy.honorPoints ?? 20),
      lastInterestDate: legacy.lastInterestDate || today,
      ledger: Array.isArray(legacy.ledger) ? legacy.ledger : [],
      redeemedCoupons: Array.isArray(legacy.redeemedCoupons) ? legacy.redeemedCoupons : []
    },
    pets: {
      eggEnergy: Number(legacy.eggEnergy ?? 2),
      owned: Array.isArray(legacy.pets) ? legacy.pets : [],
      activePetId: legacy.activePetId || null
    },
    settings: {
      muted: Boolean(legacy.muted)
    },
    academiesVisited: [subjectId]
  }, nowMs);

  const subject = mergeSubject({
    subjectId,
    totalCorrect: Number(legacy.totalCorrect) || 0,
    totalAnswered: Number(legacy.totalAnswered) || 0,
    realmCorrect: legacy.realmCorrect || {},
    reflections: legacy.reflections || {},
    wrongBook: [],
    dailyDate: legacy.dailyDate || today,
    dailyPending: [],
    dailyApproved: legacy.dailyDate === today && Array.isArray(legacy.dailyDone) ? legacy.dailyDone : [],
    checkedInDate: legacy.checkedInDate || '',
    safetyDoneDate: today,
    safetyDoneToday: []
  }, subjectId, nowMs);

  return { account, subject };
}

export function loadAcademyState(subjectId = SUBJECT_ID, nowMs = Date.now()) {
  try {
    const rawAcc = localStorage.getItem(ACCOUNT_KEY);
    const rawSub = localStorage.getItem(subjectStorageKey(subjectId));
    if (!rawAcc) {
      const rawLegacy = localStorage.getItem(LEGACY_V1_KEY);
      if (rawLegacy) {
        const migrated = migrateLegacyV1(JSON.parse(rawLegacy), subjectId, nowMs);
        writeAcademyState(migrated.account, migrated.subject);
        return migrated;
      }
    }
    const account = rawAcc ? mergeAccount(JSON.parse(rawAcc), nowMs) : createDefaultAccount(nowMs);
    const subject = rawSub ? mergeSubject(JSON.parse(rawSub), subjectId, nowMs) : createDefaultSubject(subjectId, nowMs);
    if (!account.academiesVisited.includes(subjectId)) {
      account.academiesVisited.push(subjectId);
    }
    return { account, subject };
  } catch (_) {
    return {
      account: createDefaultAccount(nowMs),
      subject: createDefaultSubject(subjectId, nowMs)
    };
  }
}

export function writeAcademyState(account, subject) {
  try {
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
    if (subject) {
      localStorage.setItem(subjectStorageKey(subject.subjectId || SUBJECT_ID), JSON.stringify(subject));
    }
  } catch (_) {}
}

export function xpNeededForLevel(lvl) {
  return 80 + (lvl - 1) * 45;
}

export function appendLedger(account, text, nowMs = Date.now()) {
  account.economy.ledger.unshift({ time: getTodayStr(nowMs), text });
  if (account.economy.ledger.length > 40) account.economy.ledger.length = 40;
}

export function grantRewards(account, subject, { stars = 0, honor = 0, xp = 0, reason = '' }, nowMs = Date.now()) {
  let savedToBank = 0;
  let toWallet = stars;

  if (stars > 0 && account.economy.autoSavePct > 0) {
    savedToBank = Math.round((stars * account.economy.autoSavePct) / 100);
    toWallet = stars - savedToBank;
    account.economy.bankDemand += savedToBank;
  }
  account.economy.stars += toWallet;
  account.economy.honorPoints += honor;
  account.progression.xp += xp;

  let leveledUp = false;
  while (account.progression.xp >= xpNeededForLevel(account.progression.level)) {
    account.progression.xp -= xpNeededForLevel(account.progression.level);
    account.progression.level += 1;
    leveledUp = true;
  }

  if (reason && (stars > 0 || honor > 0)) {
    const starTxt = stars > 0 ? `+${stars}⭐${savedToBank > 0 ? `（先存 ${savedToBank}⭐）` : ''}` : '';
    const honorTxt = honor > 0 ? `${starTxt ? ' ' : ''}+${honor}🏅` : '';
    appendLedger(account, `${reason}：${starTxt}${honorTxt}`, nowMs);
  }
  writeAcademyState(account, subject);
  return { leveledUp, savedToBank, toWallet };
}

// --- Wrong Book (錯題重練本) ---
export function recordWrongQuestion(account, subject, questionId) {
  if (!questionId) return;
  if (!subject.wrongBook.includes(questionId)) {
    subject.wrongBook.push(questionId);
    writeAcademyState(account, subject);
  }
}

export function clearWrongQuestion(account, subject, questionId) {
  const idx = subject.wrongBook.indexOf(questionId);
  if (idx >= 0) {
    subject.wrongBook.splice(idx, 1);
    writeAcademyState(account, subject);
    return true;
  }
  return false;
}

// --- Fixed Deposit (定存開立、到期領息、提前解約退還本金) ---
export function openFixedDeposit(account, subject, amount, days, rate, nowMs = Date.now()) {
  if (account.economy.stars < amount) {
    return { ok: false, reason: 'insufficient_stars' };
  }
  account.economy.stars -= amount;
  const cd = {
    id: `cd_${nowMs}_${Math.floor(Math.random() * 10000)}`,
    amount,
    days,
    rate,
    createdAt: nowMs,
    matureAt: nowMs + days * 86400000
  };
  account.economy.bankFixed.push(cd);
  appendLedger(account, `🔒 開立 ${days} 天魔法定存 ${amount}⭐ (+${Math.round(rate * 100)}%)`, nowMs);
  writeAcademyState(account, subject);
  return { ok: true, cd };
}

export function claimFixedDeposit(account, subject, cdId, { forceEarly = false, nowMs = Date.now() } = {}) {
  const idx = account.economy.bankFixed.findIndex((x) => x.id === cdId);
  if (idx === -1) return { ok: false, reason: 'not_found' };
  const cd = account.economy.bankFixed[idx];
  const isMatured = nowMs >= cd.matureAt;

  if (!isMatured && !forceEarly) {
    return { ok: false, reason: 'not_matured', remainingMs: cd.matureAt - nowMs };
  }

  account.economy.bankFixed.splice(idx, 1);
  if (isMatured) {
    const interest = Math.max(1, Math.round(cd.amount * cd.rate));
    const payout = cd.amount + interest;
    account.economy.stars += payout;
    appendLedger(account, `💰 ${cd.days} 天定存到期領回：本金 ${cd.amount}⭐ + 利息 ${interest}⭐`, nowMs);
    writeAcademyState(account, subject);
    return { ok: true, matured: true, principal: cd.amount, interest, payout };
  } else {
    account.economy.stars += cd.amount;
    appendLedger(account, `🔓 提前解約 ${cd.days} 天定存：退還本金 ${cd.amount}⭐（未滿期不計息）`, nowMs);
    writeAcademyState(account, subject);
    return { ok: true, matured: false, principal: cd.amount, interest: 0, payout: cd.amount };
  }
}

// --- Guardian Private PIN Setup (ZERO exposed default PIN!) ---
export function setupGuardianPin(account, subject, pin, confirmPin) {
  const p1 = String(pin || '').trim();
  const p2 = String(confirmPin || '').trim();
  if (!/^\d{4}$/.test(p1)) return { ok: false, reason: 'invalid_format' };
  if (p1 !== p2) return { ok: false, reason: 'mismatch' };
  account.profile.guardianPin = p1;
  writeAcademyState(account, subject);
  return { ok: true };
}

export function changeGuardianPin(account, subject, oldPin, newPin) {
  if (!hasGuardianPin(account)) return { ok: false, reason: 'not_set' };
  if (String(oldPin || '').trim() !== String(account.profile.guardianPin)) {
    return { ok: false, reason: 'wrong_old_pin' };
  }
  const cleanNew = String(newPin || '').trim();
  if (!/^\d{4}$/.test(cleanNew)) {
    return { ok: false, reason: 'invalid_format' };
  }
  account.profile.guardianPin = cleanNew;
  writeAcademyState(account, subject);
  return { ok: true };
}

// --- Daily Physical Habits (Builds Streak + Pending Honor Points ONLY — NO Star Coin Farming!) ---
function syncDailyBucket(subject, nowMs = Date.now()) {
  const today = getTodayStr(nowMs);
  if (subject.dailyDate !== today) {
    subject.dailyDate = today;
    subject.dailyPending = [];
    subject.dailyApproved = [];
  }
}

export function submitDailyQuest(account, subject, questId, note, nowMs = Date.now()) {
  syncDailyBucket(subject, nowMs);
  if (subject.dailyApproved.includes(questId)) {
    return { ok: false, reason: 'already_approved' };
  }
  if (subject.dailyPending.some((p) => p.questId === questId)) {
    return { ok: false, reason: 'already_pending' };
  }
  const cleanNote = String(note || '').trim().slice(0, 60);
  if (!cleanNote) {
    return { ok: false, reason: 'note_required' };
  }
  const today = getTodayStr(nowMs);
  if (subject.lastHabitDate !== today) {
    const yesterday = getTodayStr(nowMs - 86400000);
    subject.habitStreak = subject.lastHabitDate === yesterday ? subject.habitStreak + 1 : 1;
    subject.lastHabitDate = today;
  }
  const d = new Date(nowMs);
  const hhmm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  subject.dailyPending.push({ questId, note: cleanNote, submittedAt: hhmm });
  writeAcademyState(account, subject);
  return { ok: true, streak: subject.habitStreak };
}

export function cancelPendingQuest(account, subject, questId, nowMs = Date.now()) {
  syncDailyBucket(subject, nowMs);
  const before = subject.dailyPending.length;
  subject.dailyPending = subject.dailyPending.filter((p) => p.questId !== questId);
  if (subject.dailyPending.length === before) return { ok: false };
  writeAcademyState(account, subject);
  return { ok: true };
}

export function approvePendingQuests(account, subject, questDefs, pinInput, nowMs = Date.now()) {
  syncDailyBucket(subject, nowMs);
  if (!hasGuardianPin(account)) {
    return { ok: false, reason: 'pin_not_set' };
  }
  if (String(pinInput || '').trim() !== String(account.profile.guardianPin)) {
    return { ok: false, reason: 'wrong_pin' };
  }
  if (subject.dailyPending.length === 0) {
    return { ok: false, reason: 'empty' };
  }

  let totalHonor = 0;
  let totalXp = 0;
  let approvedCount = 0;

  for (const item of subject.dailyPending) {
    if (subject.dailyApproved.includes(item.questId)) continue;
    const def = questDefs.find((q) => q.id === item.questId);
    if (!def) continue;
    subject.dailyApproved.push(item.questId);
    totalHonor += def.honor;
    totalXp += 25;
    approvedCount += 1;
  }
  subject.dailyPending = [];

  if (approvedCount === 0) {
    writeAcademyState(account, subject);
    return { ok: false, reason: 'empty' };
  }

  // Only awards real-life Honor Points + XP (Stars stay strictly tied to verifiable learning!)
  const rewardResult = grantRewards(
    account,
    subject,
    {
      stars: 0,
      honor: totalHonor,
      xp: totalXp,
      reason: `✅ 師長批次簽核 ${approvedCount} 項體能行動`
    },
    nowMs
  );
  return { ok: true, approvedCount, totalHonor, rewardResult };
}

// --- Safety Quiz Anti-Farming (每題每日僅第一次答對給獎勵) ---
export function isSafetyClaimedToday(subject, quizId, nowMs = Date.now()) {
  const today = getTodayStr(nowMs);
  if (subject.safetyDoneDate !== today) {
    subject.safetyDoneDate = today;
    subject.safetyDoneToday = [];
  }
  return subject.safetyDoneToday.includes(quizId);
}

export function recordSafetyAnswer(account, subject, quiz, isCorrect, nowMs = Date.now()) {
  const alreadyClaimed = isSafetyClaimedToday(subject, quiz.id, nowMs);
  if (!isCorrect) {
    writeAcademyState(account, subject);
    return { ok: false, rewarded: false, alreadyClaimed };
  }
  if (alreadyClaimed) {
    return { ok: true, rewarded: false, alreadyClaimed: true };
  }
  subject.safetyDoneToday.push(quiz.id);
  const rewardResult = grantRewards(
    account,
    subject,
    {
      stars: quiz.reward,
      honor: 4,
      xp: 20,
      reason: `🛡️ 安全小尖兵首答過關（${quiz.tag}）`
    },
    nowMs
  );
  return { ok: true, rewarded: true, alreadyClaimed: false, rewardResult };
}

export function hatchNewPet(account, subject, nowMs = Date.now()) {
  const uncollected = PETS.filter((p) => !account.pets.owned.includes(p.id));
  const pool = uncollected.length > 0 ? uncollected : PETS;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  const isNew = !account.pets.owned.includes(picked.id);
  if (isNew) account.pets.owned.push(picked.id);
  account.pets.activePetId = picked.id;
  account.pets.eggEnergy = 0;
  appendLedger(account, `🥚 孵出跨科共通台灣神獸「${picked.emoji} ${picked.name}」(${picked.rarity})！`, nowMs);
  writeAcademyState(account, subject);
  return { pet: picked, isNew };
}

export function exportFullBackup(account, subject, nowMs = Date.now()) {
  return {
    version: 3,
    exportedAt: new Date(nowMs).toISOString(),
    account,
    subjects: {
      [subject.subjectId]: subject
    }
  };
}

export function importFullBackup(parsed, subjectId = SUBJECT_ID, nowMs = Date.now()) {
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('invalid_backup');
  }
  let nextAccount;
  let nextSubject;
  if ((parsed.version === 2 || parsed.version === 3) && parsed.account) {
    nextAccount = mergeAccount(parsed.account, nowMs);
    const subData = parsed.subjects?.[subjectId] || null;
    nextSubject = mergeSubject(subData, subjectId, nowMs);
  } else if ('stars' in parsed || 'onboarded' in parsed) {
    const mig = migrateLegacyV1(parsed, subjectId, nowMs);
    nextAccount = mig.account;
    nextSubject = mig.subject;
  } else {
    throw new Error('unrecognized_backup');
  }
  writeAcademyState(nextAccount, nextSubject);
  return { account: nextAccount, subject: nextSubject };
}

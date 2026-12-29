import {
  SUBJECT_ID,
  GRADES,
  GENDERS,
  HERO_CLASSES,
  REALMS,
  REFLECTION_REASONS,
  PETS,
  DAILY_QUESTS,
  SAFETY_QUIZZES,
  REWARD_COUPONS,
  RARITY_COLORS,
  shuffleQuestionOptions,
  getQuestionsFor,
  getQuestionsByIds
} from './curriculum.js';
import { audio } from './audio.js';
import {
  ACCOUNT_KEY,
  subjectStorageKey,
  getTodayStr,
  hasGuardianPin,
  loadAcademyState,
  writeAcademyState,
  xpNeededForLevel,
  appendLedger,
  grantRewards,
  recordWrongQuestion,
  clearWrongQuestion,
  openFixedDeposit,
  claimFixedDeposit,
  setupGuardianPin,
  changeGuardianPin,
  submitDailyQuest,
  cancelPendingQuest,
  approvePendingQuests,
  isSafetyClaimedToday,
  recordSafetyAnswer,
  hatchNewPet,
  exportFullBackup,
  importFullBackup
} from './storage.js';
import { AcademyScene3D, PetTurntable3D } from './scene3d.js';
import {
  isCloudConfigured,
  isCloudEnabled,
  loadCloudSession,
  registerCloudAccount,
  loginCloudAccount,
  consumeQrUrlAndScrubHistory,
  qrLoginCloudAccount,
  syncPush,
  flushOfflineQueue,
  hydrateQuestionCache,
  syncQuestionsForGrade,
  getSyncStatusSummary
} from './sync.js';

let { account, subject } = loadAcademyState(SUBJECT_ID);
audio.setMuted(account.settings.muted);
hydrateQuestionCache(SUBJECT_ID, account.profile.grade);

// DOM
const worldCanvas = document.getElementById('world-canvas');
const onboardingOverlay = document.getElementById('onboarding-overlay');
const heroPreviewCanvas = document.getElementById('hero-preview-canvas');
const heroPreviewCaption = document.getElementById('hero-preview-caption');
const obGendersEl = document.getElementById('ob-genders');
const obGradesEl = document.getElementById('ob-grades');
const obClassesEl = document.getElementById('ob-classes');
const obNameInput = document.getElementById('ob-name');
const obCloudClassStep = document.getElementById('ob-cloud-class-step');
const obClassCodeInput = document.getElementById('ob-class-code');
const obSeatNoInput = document.getElementById('ob-seat-no');
const obCloudErrorEl = document.getElementById('ob-cloud-error');
const obPassportLoginWrap = document.getElementById('ob-passport-login-wrap');
const btnTogglePassportLogin = document.getElementById('btn-toggle-passport-login');
const passportLoginBox = document.getElementById('passport-login-box');
const loginClassCodeInput = document.getElementById('login-class-code');
const loginSeatNoInput = document.getElementById('login-seat-no');
const loginNicknameInput = document.getElementById('login-nickname');
const loginPassportInput = document.getElementById('login-passport');
const btnPassportLogin = document.getElementById('btn-passport-login');
const passportRevealOverlay = document.getElementById('passport-reveal-overlay');
const passportCodeDisplay = document.getElementById('passport-code-display');
const btnPassportCopied = document.getElementById('btn-passport-copied');
const btnEnterAcademy = document.getElementById('btn-enter-academy');

const mainHud = document.getElementById('main-hud');
const hudAvatar = document.getElementById('hud-avatar');
const hudName = document.getElementById('hud-name');
const hudGrade = document.getElementById('hud-grade');
const hudLvl = document.getElementById('hud-lvl');
const hudXpFill = document.getElementById('hud-xp-fill');
const hudStars = document.getElementById('hud-stars');
const hudHonor = document.getElementById('hud-honor');
const hudEgg = document.getElementById('hud-egg');
const btnMute = document.getElementById('btn-mute');
const btnSetup = document.getElementById('btn-setup');
const villageDock = document.getElementById('village-dock');

const bookHud = document.getElementById('book-hud');
const btnBookBack = document.getElementById('btn-book-back');
const realmTabsEl = document.getElementById('realm-tabs');
const bookRealmTitle = document.getElementById('book-realm-title');
const bookRealmDesc = document.getElementById('book-realm-desc');
const bookRealmMastery = document.getElementById('book-realm-mastery');
const btnStartWrongReview = document.getElementById('btn-start-wrong-review');
const btnStartBattle = document.getElementById('btn-start-battle');

const battleHud = document.getElementById('battle-hud');
const btnBattleExit = document.getElementById('btn-battle-exit');
const battleHearts = document.getElementById('battle-hearts');
const battleMonsterLabel = document.getElementById('battle-monster-label');
const btnBattleTts = document.getElementById('btn-battle-tts');
const btnBattlePad = document.getElementById('btn-battle-pad');
const scratchpadBox = document.getElementById('scratchpad-box');
const scratchCanvas = document.getElementById('scratch-canvas');
const btnScratchClear = document.getElementById('btn-scratch-clear');
const battleRealmTag = document.getElementById('battle-realm-tag');
const btnHint = document.getElementById('btn-hint');
const btnGuessToggle = document.getElementById('btn-guess-toggle');
const battleHintText = document.getElementById('battle-hint-text');
const battleQuestionEl = document.getElementById('battle-question');
const readLockBanner = document.getElementById('read-lock-banner');
const battleOptionsEl = document.getElementById('battle-options');
const reflectionBox = document.getElementById('reflection-box');
const reflectExpEl = document.getElementById('reflect-exp');
const reflectReasonsEl = document.getElementById('reflect-reasons');
const reflectTipEl = document.getElementById('reflect-tip');
const btnBattleNext = document.getElementById('btn-battle-next');
const correctBox = document.getElementById('correct-box');
const correctExpEl = document.getElementById('correct-exp');
const btnCorrectNext = document.getElementById('btn-correct-next');

const sheetBackdrop = document.getElementById('sheet-backdrop');
const sheetTitleEl = document.getElementById('sheet-title');
const btnSheetClose = document.getElementById('btn-sheet-close');
const sheets = {
  pets: document.getElementById('sheet-pets'),
  quests: document.getElementById('sheet-quests'),
  bank: document.getElementById('sheet-bank'),
  safety: document.getElementById('sheet-safety'),
  hall: document.getElementById('sheet-hall')
};

// Pet House DOM
const pet3dCanvas = document.getElementById('pet-3d-canvas');
const petStageCaption = document.getElementById('pet-stage-caption');
const petEnergyLabel = document.getElementById('pet-energy-label');
const petEnergyFill = document.getElementById('pet-energy-fill');
const btnHatchEgg = document.getElementById('btn-hatch-egg');
const btnBuyEnergy = document.getElementById('btn-buy-energy');
const btnViewEgg = document.getElementById('btn-view-egg');
const btnViewHeroPet = document.getElementById('btn-view-hero-pet');
const petDexCount = document.getElementById('pet-dex-count');
const petGridEl = document.getElementById('pet-grid');

// Quests DOM
const habitStreakPill = document.getElementById('habit-streak-pill');
const btnCheckin = document.getElementById('btn-checkin');
const questListEl = document.getElementById('quest-list');
const guardianSetupPanel = document.getElementById('guardian-setup-panel');
const guardianSetPin1 = document.getElementById('guardian-set-pin1');
const guardianSetPin2 = document.getElementById('guardian-set-pin2');
const btnGuardianSetPin = document.getElementById('btn-guardian-setpin');
const guardianApprovePanel = document.getElementById('guardian-approve-panel');
const guardianPendingDesc = document.getElementById('guardian-pending-desc');
const guardianPendingBadge = document.getElementById('guardian-pending-badge');
const guardianPinInput = document.getElementById('guardian-pin-input');
const btnGuardianApprove = document.getElementById('btn-guardian-approve');

// Bank DOM
const bankWalletEl = document.getElementById('bank-wallet');
const bankDemandEl = document.getElementById('bank-demand');
const bankFixedTotalEl = document.getElementById('bank-fixed-total');
const autosaveSlider = document.getElementById('autosave-slider');
const autosaveLabel = document.getElementById('autosave-label');
const btnDep20 = document.getElementById('btn-dep-20');
const btnWd20 = document.getElementById('btn-wd-20');
const btnFixed30 = document.getElementById('btn-fixed-30');
const btnFixed50 = document.getElementById('btn-fixed-50');
const fixedDepositListEl = document.getElementById('fixed-deposit-list');
const ledgerListEl = document.getElementById('ledger-list');
const couponHonorBalEl = document.getElementById('coupon-honor-bal');
const couponListEl = document.getElementById('coupon-list');

// Safety DOM
const safetyTagEl = document.getElementById('safety-tag');
const safetyCapBadgeEl = document.getElementById('safety-cap-badge');
const btnSafetyTts = document.getElementById('btn-safety-tts');
const safetyMsgEl = document.getElementById('safety-msg');
const safetyOptsEl = document.getElementById('safety-opts');
const safetyResultEl = document.getElementById('safety-result');
const btnSafetyNext = document.getElementById('btn-safety-next');

// Hall DOM
const hallHeroTitle = document.getElementById('hall-hero-title');
const hallStatsLine = document.getElementById('hall-stats-line');
const passportDescEl = document.getElementById('passport-desc');
const syncStatusLineEl = document.getElementById('sync-status-line');
const btnReopenSetup = document.getElementById('btn-reopen-setup');
const masteryBarsEl = document.getElementById('mastery-bars');
const reflectionReportEl = document.getElementById('reflection-report');
const pinOldInput = document.getElementById('pin-old-input');
const pinNewInput = document.getElementById('pin-new-input');
const btnChangePin = document.getElementById('btn-change-pin');
const btnExportSave = document.getElementById('btn-export-save');
const importSaveInput = document.getElementById('import-save-input');
const toastEl = document.getElementById('toast');

let toastT = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => (toastEl.hidden = true), 2800);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fisherYates(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// 3D Engines
const scene3d = new AcademyScene3D(worldCanvas, {
  onFootstep: () => audio.step(),
  onBuildingClick: (id) => navigateToBuilding(id)
});
const petTurntable = new PetTurntable3D(pet3dCanvas, 320, 220);
const heroPreviewTurntable = new PetTurntable3D(heroPreviewCanvas, 320, 190);

// App Navigation State
let activeRealmIdx = 0;
let activeSheet = null;
let safetyIdx = 0;
let currentSafetyQ = null;
let battle = null;
let readLockTimer = null;

// --- Onboarding / Character Creator (with Live 3D Boy & Girl Hero Showcase!) ---
let draftGrade = account.profile.grade;
let draftGender = account.profile.gender || 'boy';
let draftClass = account.profile.heroClass;

function syncHeroPreview() {
  const gObj = GENDERS.find((x) => x.id === draftGender) || GENDERS[0];
  const cObj = HERO_CLASSES.find((x) => x.id === draftClass) || HERO_CLASSES[0];
  heroPreviewTurntable.showHero(draftClass, draftGender);
  heroPreviewCaption.textContent = `${gObj.emoji} ${gObj.title} • ${cObj.name} • 拖曳 360° 欣賞造型`;
}

function renderOnboarding() {
  obGendersEl.innerHTML = '';
  for (const gd of GENDERS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `choice-btn${gd.id === draftGender ? ' active' : ''}`;
    b.innerHTML = `<span style="font-size:1.35rem">${gd.emoji}</span><strong>${gd.label}</strong><small>${gd.title}</small>`;
    b.addEventListener('click', () => {
      draftGender = gd.id;
      audio.chime();
      renderOnboarding();
    });
    obGendersEl.appendChild(b);
  }

  obClassesEl.innerHTML = '';
  for (const c of HERO_CLASSES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `choice-btn${c.id === draftClass ? ' active' : ''}`;
    b.innerHTML = `<span style="font-size:1.25rem">${c.emoji}</span><strong>${c.name}</strong>`;
    b.addEventListener('click', () => {
      draftClass = c.id;
      audio.chime();
      renderOnboarding();
    });
    obClassesEl.appendChild(b);
  }

  obGradesEl.innerHTML = '';
  for (const g of GRADES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `choice-btn${g.id === draftGrade ? ' active' : ''}`;
    b.innerHTML = `<strong>${g.label}</strong><small>${g.badge.split('・')[0]}</small>`;
    b.addEventListener('click', () => {
      draftGrade = g.id;
      renderOnboarding();
    });
    obGradesEl.appendChild(b);
  }

  obNameInput.value = account.profile.name;
  const cloudReady = isCloudConfigured();
  const hasSession = Boolean(loadCloudSession()?.token);
  obCloudClassStep.hidden = !cloudReady || hasSession;
  obPassportLoginWrap.hidden = !cloudReady;
  if (obCloudErrorEl) obCloudErrorEl.hidden = true;
  syncHeroPreview();
}

function showOnboardingError(msg) {
  if (obCloudErrorEl) {
    obCloudErrorEl.textContent = msg;
    obCloudErrorEl.hidden = false;
  }
  showToast(msg);
  audio.wrong();
}

function triggerCloudPush(logs = []) {
  // Fire-and-forget Local-First sync: NEVER blocks gameplay or shows scary error modals!
  syncPush(account, subject, logs).then((res) => {
    if (res && res.merged && res.account && res.subject) {
      account = res.account;
      subject = res.subject;
      scene3d.syncHeroAppearance(account.profile.heroClass, account.pets.activePetId, account.pets.eggEnergy, account.profile.gender);
      updateTopHUD();
    }
  }).catch(() => {});
}

btnTogglePassportLogin?.addEventListener('click', () => {
  passportLoginBox.hidden = !passportLoginBox.hidden;
});

btnPassportLogin?.addEventListener('click', async () => {
  const res = await loginCloudAccount(
    {
      classCode: loginClassCodeInput.value,
      seatNo: loginSeatNoInput.value,
      nickname: loginNicknameInput.value,
      passport: loginPassportInput.value
    },
    account,
    subject
  );
  if (!res.ok) {
    audio.wrong();
    // §4.2: Never leak whether account exists or remaining attempts!
    showToast('🔒 護照碼不對，再檢查一次喔！');
    return;
  }
  account = res.account;
  subject = res.subject;
  account.profile.onboarded = true;
  writeAcademyState(account, subject);
  onboardingOverlay.hidden = true;
  passportLoginBox.hidden = true;
  if (obCloudErrorEl) obCloudErrorEl.hidden = true;
  loginPassportInput.value = '';
  audio.hatch();
  scene3d.syncHeroAppearance(account.profile.heroClass, account.pets.activePetId, account.pets.eggEnergy, account.profile.gender);
  enterVillageMode();
  syncQuestionsForGrade(SUBJECT_ID, account.profile.grade).catch(() => {});
  showToast(`☁️ 登入成功！已同步 ${account.profile.name} 的神獸、星幣與學習紀錄！`);
});

btnPassportCopied?.addEventListener('click', () => {
  passportRevealOverlay.hidden = true;
  audio.chime();
  enterVillageMode();
  const gd = GENDERS.find((x) => x.id === account.profile.gender) || GENDERS[0];
  showToast(`✨ 歡迎 ${gd.emoji} ${account.profile.name}（${GRADES.find((g) => g.id === account.profile.grade).label}）踏入星穹魔法學院！`);
});

btnEnterAcademy.addEventListener('click', async () => {
  if (obCloudErrorEl) obCloudErrorEl.hidden = true;
  const proposedName = (obNameInput.value || '星辰小勇者').trim().slice(0, 12);
  const rawClassCode = (obClassCodeInput?.value || '').trim().toUpperCase();
  const rawSeatStr = obSeatNoInput?.value ?? '';

  // §5: If Cloud API is configured & user doesn't have a passport session yet -> register BEFORE entering!
  // Rejections (reserved_nickname / reserved_seat / seat_taken) stay on Character Creator with clear guidance;
  // network / offline errors gracefully degrade to Local-First so offline kids are never blocked.
  if (isCloudEnabled() && !loadCloudSession()?.token) {
    btnEnterAcademy.disabled = true;
    let reg;
    try {
      reg = await registerCloudAccount({
        nickname: proposedName,
        classCode: rawClassCode,
        seatNo: rawSeatStr
      });
    } finally {
      btnEnterAcademy.disabled = false;
    }

    if (!reg.ok && !reg.retryable && !reg.networkOrDegraded) {
      if (reg.error === 'reserved_nickname') {
        showOnboardingError('🚫 這個名字是老師專用的，換一個吧！');
        obNameInput?.focus();
        return;
      }
      if (reg.error === 'reserved_seat') {
        showOnboardingError('🚫 座號 0 是老師專用座號，請填自己的座號喔！');
        obSeatNoInput?.focus();
        return;
      }
      if (reg.error === 'seat_taken') {
        showOnboardingError('🔑 這個座號已經註冊過了，用護照碼登入，或找老師！');
        if (passportLoginBox) {
          passportLoginBox.hidden = false;
          if (loginClassCodeInput && rawClassCode) loginClassCodeInput.value = rawClassCode;
          if (loginSeatNoInput && rawSeatStr !== '') loginSeatNoInput.value = rawSeatStr;
          loginPassportInput?.focus();
        }
        return;
      }
    }

    account.profile.grade = draftGrade;
    account.profile.gender = draftGender;
    account.profile.heroClass = draftClass;
    account.profile.name = proposedName;
    account.profile.onboarded = true;
    writeAcademyState(account, subject);
    onboardingOverlay.hidden = true;
    audio.chime();
    scene3d.syncHeroAppearance(account.profile.heroClass, account.pets.activePetId, account.pets.eggEnergy, account.profile.gender);
    syncQuestionsForGrade(SUBJECT_ID, account.profile.grade).catch(() => {});

    if (reg.ok && reg.passport) {
      triggerCloudPush([]);
      passportCodeDisplay.textContent = reg.passport;
      passportRevealOverlay.hidden = false;
      return;
    }
  } else {
    account.profile.grade = draftGrade;
    account.profile.gender = draftGender;
    account.profile.heroClass = draftClass;
    account.profile.name = proposedName;
    account.profile.onboarded = true;
    writeAcademyState(account, subject);
    onboardingOverlay.hidden = true;
    audio.chime();
    scene3d.syncHeroAppearance(account.profile.heroClass, account.pets.activePetId, account.pets.eggEnergy, account.profile.gender);
    syncQuestionsForGrade(SUBJECT_ID, account.profile.grade).catch(() => {});
  }

  enterVillageMode();
  const gd = GENDERS.find((x) => x.id === account.profile.gender) || GENDERS[0];
  showToast(`✨ 歡迎 ${gd.emoji} ${account.profile.name}（${GRADES.find((g) => g.id === account.profile.grade).label}）踏入星穹魔法學院！`);
});

// --- HUD & Village Navigation ---
function updateTopHUD() {
  const gd = GENDERS.find((x) => x.id === account.profile.gender) || GENDERS[0];
  const gr = GRADES.find((g) => g.id === account.profile.grade) || GRADES[2];
  hudAvatar.textContent = gd.emoji;
  hudName.textContent = account.profile.name;
  hudGrade.textContent = gr.label;
  hudLvl.textContent = `Lv.${account.progression.level}`;
  const pct = Math.min(100, Math.round((account.progression.xp / xpNeededForLevel(account.progression.level)) * 100));
  hudXpFill.style.width = `${pct}%`;
  hudStars.textContent = String(account.economy.stars);
  hudHonor.textContent = String(account.economy.honorPoints);
  hudEgg.textContent = `${Math.min(5, account.pets.eggEnergy)}/5`;
  btnMute.textContent = account.settings.muted ? '🔇' : '🔊';
}

function enterVillageMode() {
  closeSheet();
  bookHud.hidden = true;
  battleHud.hidden = true;
  mainHud.hidden = false;
  villageDock.hidden = false;
  scene3d.setMode('VILLAGE');
  updateTopHUD();
}

function navigateToBuilding(buildingId) {
  if (activeSheet) return;
  audio.chime();
  scene3d.walkHeroTo(buildingId, () => {
    if (buildingId === 'book') {
      openMagicBook();
    } else {
      openSheet(buildingId);
    }
  });
}

villageDock.querySelectorAll('.dock-btn').forEach((btn) => {
  btn.addEventListener('click', () => navigateToBuilding(btn.dataset.building));
});

btnMute.addEventListener('click', () => {
  account.settings.muted = !account.settings.muted;
  audio.setMuted(account.settings.muted);
  writeAcademyState(account, subject);
  updateTopHUD();
});

btnSetup.addEventListener('click', () => {
  draftGrade = account.profile.grade;
  draftGender = account.profile.gender || 'boy';
  draftClass = account.profile.heroClass;
  renderOnboarding();
  onboardingOverlay.hidden = false;
});

// --- 3D Pop-Up Magic Book & Mistake Review Camp ---
function openMagicBook() {
  closeSheet();
  mainHud.hidden = true;
  villageDock.hidden = true;
  battleHud.hidden = true;
  bookHud.hidden = false;
  scene3d.setMode('BOOK', REALMS[activeRealmIdx].id);
  renderBookUI();
}

function renderBookUI() {
  const r = REALMS[activeRealmIdx];
  realmTabsEl.innerHTML = '';
  REALMS.forEach((rm, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `realm-tab${idx === activeRealmIdx ? ' active' : ''}`;
    b.textContent = rm.short;
    b.addEventListener('click', () => {
      activeRealmIdx = idx;
      audio.pageFlip();
      scene3d.flipBookTo(idx);
      renderBookUI();
    });
    realmTabsEl.appendChild(b);
  });
  bookRealmTitle.textContent = `${r.emoji} ${r.name}`;
  bookRealmDesc.textContent = r.desc;
  bookRealmMastery.textContent = `已精通 ${subject.realmCorrect[r.id] || 0} 題`;

  const wCount = subject.wrongBook.length;
  btnStartWrongReview.hidden = wCount === 0;
  btnStartWrongReview.textContent = `🔥 錯題特訓營 (${wCount} 題)`;
}

btnBookBack.addEventListener('click', () => {
  audio.chime();
  enterVillageMode();
});

btnStartBattle.addEventListener('click', () => {
  startRealmBattle(REALMS[activeRealmIdx], false);
});

btnStartWrongReview.addEventListener('click', () => {
  if (subject.wrongBook.length === 0) return;
  startRealmBattle(REALMS[activeRealmIdx], true);
});

// --- 3D Battle Arena (120-Q Shuffled Pool + Mistake Review Camp + Batch Answer Logs!) ---
function startRealmBattle(realm, isReviewMode = false) {
  let picked;
  if (isReviewMode) {
    const wrongPool = getQuestionsByIds(subject.wrongBook);
    picked = fisherYates(wrongPool).slice(0, 3);
  } else {
    const pool = getQuestionsFor(realm.id, account.profile.grade);
    const primaryCount = Math.min(8, pool.length);
    picked = fisherYates(pool.slice(0, primaryCount)).slice(0, 3);
  }
  if (!picked || picked.length === 0) return;

  battle = {
    realm,
    isReviewMode,
    questions: picked,
    qIdx: 0,
    hearts: 3,
    markedGuess: false,
    answered: false,
    correctCount: 0,
    logs: []
  };
  bookHud.hidden = true;
  battleHud.hidden = false;
  scratchpadBox.hidden = true;
  scene3d.setMode('BATTLE', isReviewMode ? picked[0].realm : realm.id);
  renderBattleQuestion();
}

function renderBattleQuestion() {
  const q = battle.questions[battle.qIdx];
  battle.answered = false;
  battle.markedGuess = false;

  battleHearts.textContent = '❤️'.repeat(battle.hearts) + '🖤'.repeat(Math.max(0, 3 - battle.hearts));
  const titlePrefix = battle.isReviewMode ? '🔥 錯題特訓' : `${battle.realm.monster.emoji} ${battle.realm.monster.name}`;
  battleMonsterLabel.textContent = `${titlePrefix} (${battle.qIdx + 1}/${battle.questions.length})`;
  const qRealm = REALMS.find((x) => x.id === q.realm) || battle.realm;
  battleRealmTag.textContent = `${battle.isReviewMode ? '🔥 錯題復仇' : qRealm.short} • ${GRADES.find((g) => g.id === account.profile.grade).label}`;
  battleQuestionEl.textContent = q.q;
  battleHintText.hidden = true;
  battleHintText.textContent = `💡 提示：${q.hint}`;
  btnGuessToggle.classList.remove('active');
  btnGuessToggle.textContent = '🤔 標記「用猜的」';
  reflectionBox.hidden = true;
  correctBox.hidden = true;

  battleOptionsEl.innerHTML = '';
  q.opts.forEach((opt, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'opt-btn';
    btn.textContent = `${String.fromCharCode(65 + idx)}. ${opt}`;
    btn.disabled = true;
    btn.addEventListener('click', () => submitBattleAnswer(idx, btn));
    battleOptionsEl.appendChild(btn);
  });

  clearTimeout(readLockTimer);
  readLockBanner.hidden = false;
  readLockBanner.textContent = '👀 先把題目讀清楚再出招…';
  readLockTimer = setTimeout(() => {
    readLockBanner.hidden = true;
    battleOptionsEl.querySelectorAll('.opt-btn').forEach((b) => (b.disabled = false));
  }, 1100);
}

function submitBattleAnswer(choiceIdx, clickedBtn) {
  if (battle.answered) return;
  battle.answered = true;
  const q = battle.questions[battle.qIdx];
  const isCorrect = choiceIdx === q.ans;
  subject.totalAnswered += 1;

  const logEntry = {
    questionId: q.id,
    subjectId: SUBJECT_ID,
    conceptTag: q.conceptTag || `pe_${q.realm}`,
    correct: isCorrect,
    reflection: null,
    answeredAt: Date.now()
  };
  battle.logs.push(logEntry);

  battleOptionsEl.querySelectorAll('.opt-btn').forEach((b, i) => {
    b.disabled = true;
    if (i === q.ans) b.classList.add('correct');
  });

  scene3d.triggerSpell(isCorrect);

  if (isCorrect) {
    audio.spellHit();
    battle.correctCount += 1;
    subject.totalCorrect += 1;
    subject.realmCorrect[q.realm] = (subject.realmCorrect[q.realm] || 0) + 1;
    account.pets.eggEnergy = Math.min(5, account.pets.eggEnergy + 1);

    const clearedWrong = clearWrongQuestion(account, subject, q.id);
    const earnedStars = battle.isReviewMode || clearedWrong ? 25 : (battle.markedGuess ? 12 : 20);
    const rew = grantRewards(account, subject, {
      stars: earnedStars,
      honor: 3,
      xp: clearedWrong ? 35 : 25,
      reason: clearedWrong ? '🔥 征服錯題成功' : `${battle.realm.emoji} ${battle.realm.name}答對`
    });
    const bonusNote = clearedWrong ? ' 🏆 已從錯題本破關移除！' : '';
    correctExpEl.textContent = `✨ 魔法命中！${q.exp}（+${earnedStars}⭐、+3🏅、蛋能量 ${account.pets.eggEnergy}/5${bonusNote}${rew.leveledUp ? ' 🎉 升級啦！' : ''}）`;
    correctBox.hidden = false;
    btnCorrectNext.textContent = battle.qIdx + 1 >= battle.questions.length ? '🏆 凱旋勝利結算！' : '太神啦！下一題 ➔';
  } else {
    audio.wrong();
    clickedBtn.classList.add('wrong');
    recordWrongQuestion(account, subject, q.id);
    battle.hearts = Math.max(0, battle.hearts - 1);
    battleHearts.textContent = '❤️'.repeat(battle.hearts) + '🖤'.repeat(Math.max(0, 3 - battle.hearts));

    reflectExpEl.textContent = `❌ 正確答案是 ${String.fromCharCode(65 + q.ans)}！解析：${q.exp}`;
    reflectTipEl.hidden = true;
    btnBattleNext.hidden = true;
    reflectReasonsEl.innerHTML = '';

    for (const r of REFLECTION_REASONS) {
      const rb = document.createElement('button');
      rb.type = 'button';
      rb.className = 'mini-btn';
      rb.textContent = r.label;
      rb.addEventListener('click', () => {
        subject.reflections[r.id] = (subject.reflections[r.id] || 0) + 1;
        logEntry.reflection = r.id;
        writeAcademyState(account, subject);
        reflectReasonsEl.querySelectorAll('button').forEach((x) => x.classList.remove('active'));
        rb.classList.add('active');
        reflectTipEl.textContent = `🌟 教練小叮嚀：${r.tip}`;
        reflectTipEl.hidden = false;
        btnBattleNext.hidden = false;
        btnBattleNext.textContent = battle.hearts <= 0 ? '先回魔法書休息再戰 ➔' : battle.qIdx + 1 >= battle.questions.length ? '完成試煉結算 ➔' : '記起來了，下一題 ➔';
      });
      reflectReasonsEl.appendChild(rb);
    }
    writeAcademyState(account, subject);
    reflectionBox.hidden = false;
  }
  updateTopHUD();
}

function advanceBattle() {
  if (battle.hearts <= 0 || battle.qIdx + 1 >= battle.questions.length) {
    const won = battle.correctCount >= Math.min(2, battle.questions.length);
    if (won) {
      grantRewards(account, subject, {
        stars: 25,
        honor: 5,
        xp: 30,
        reason: battle.isReviewMode ? '🔥 完成錯題特訓營' : `🏆 擊退 ${battle.realm.monster.name}`
      });
      audio.hatch();
      showToast(`🏆 試煉過關！額外獎勵 +25⭐ +5🏅${account.pets.eggEnergy >= 5 ? ' • 🥚 神獸蛋可以孵化啦！' : ''}`);
    } else {
      showToast('💪 錯題已收進「🔥 錯題特訓營」，隨時回來復仇拿高分！');
    }
    // Sync Trigger #2: Battle settlement batch push (save + battle answer logs)!
    triggerCloudPush(battle.logs);
    scene3d.syncHeroAppearance(account.profile.heroClass, account.pets.activePetId, account.pets.eggEnergy, account.profile.gender);
    openMagicBook();
    return;
  }
  battle.qIdx += 1;
  renderBattleQuestion();
}

btnCorrectNext.addEventListener('click', advanceBattle);
btnBattleNext.addEventListener('click', advanceBattle);
btnBattleExit.addEventListener('click', () => {
  clearTimeout(readLockTimer);
  openMagicBook();
});
btnHint.addEventListener('click', () => {
  battleHintText.hidden = !battleHintText.hidden;
});
btnGuessToggle.addEventListener('click', () => {
  battle.markedGuess = !battle.markedGuess;
  btnGuessToggle.classList.toggle('active', battle.markedGuess);
  btnGuessToggle.textContent = battle.markedGuess ? '✓ 已誠實標記用猜的' : '🤔 標記「用猜的」';
});
btnBattleTts.addEventListener('click', () => {
  if (!battle) return;
  const q = battle.questions[battle.qIdx];
  audio.speak(`${q.q}。選項有：${q.opts.join('、')}`);
});

// Battle Scratchpad Canvas
const sctx = scratchCanvas.getContext('2d');
let drawing = false;
function sPos(e) {
  const r = scratchCanvas.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * scratchCanvas.width, y: ((e.clientY - r.top) / r.height) * scratchCanvas.height };
}
scratchCanvas.addEventListener('pointerdown', (e) => {
  drawing = true;
  const p = sPos(e);
  sctx.strokeStyle = '#1e1b4b';
  sctx.lineWidth = 3;
  sctx.lineCap = 'round';
  sctx.beginPath();
  sctx.moveTo(p.x, p.y);
});
scratchCanvas.addEventListener('pointermove', (e) => {
  if (!drawing) return;
  const p = sPos(e);
  sctx.lineTo(p.x, p.y);
  sctx.stroke();
});
window.addEventListener('pointerup', () => (drawing = false));
btnScratchClear.addEventListener('click', () => sctx.clearRect(0, 0, scratchCanvas.width, scratchCanvas.height));
btnBattlePad.addEventListener('click', () => {
  scratchpadBox.hidden = !scratchpadBox.hidden;
});

// --- Liquid Glass Sheets Manager ---
const SHEET_TITLES = {
  pets: '🥚 幻彩神獸水晶屋（360° 3D 鑑賞）',
  quests: '📜 每日體能行動日誌＆師長簽核',
  bank: '🏦 跨科星穹雙幣銀行＆定存管理',
  safety: '🛡️ 聖光守護燈塔＆安全防雷小尖兵',
  hall: '🏆 榮譽星冠殿堂＆跨科學習報告'
};

function openSheet(name) {
  activeSheet = name;
  sheetTitleEl.textContent = SHEET_TITLES[name] || '';
  Object.entries(sheets).forEach(([k, el]) => (el.hidden = k !== name));
  sheetBackdrop.hidden = false;
  villageDock.hidden = true;

  if (name === 'pets') renderPetSheet();
  else if (name === 'quests') renderQuestSheet();
  else if (name === 'bank') renderBankSheet();
  else if (name === 'safety') renderSafetySheet();
  else if (name === 'hall') renderHallSheet();
}

function closeSheet() {
  activeSheet = null;
  sheetBackdrop.hidden = true;
  if (scene3d.mode === 'VILLAGE' && account.profile.onboarded) {
    villageDock.hidden = false;
  }
}

btnSheetClose.addEventListener('click', closeSheet);
sheetBackdrop.addEventListener('click', (e) => {
  if (e.target === sheetBackdrop) closeSheet();
});

// --- Sheet 1: Pet House ---
function renderPetSheet() {
  const en = Math.min(5, account.pets.eggEnergy);
  petEnergyLabel.textContent = en >= 5 ? '✨ 能量滿格 (5/5)！可以立刻孵化台灣神獸！' : `神獸蛋能量：${en} / 5（答題或錯題特訓集氣）`;
  petEnergyFill.style.width = `${(en / 5) * 100}%`;
  btnHatchEgg.hidden = en < 5;
  petDexCount.textContent = `${account.pets.owned.length} / ${PETS.length}`;

  if (account.pets.activePetId) {
    const p = PETS.find((x) => x.id === account.pets.activePetId);
    if (p) {
      petTurntable.showPet(p);
      petStageCaption.textContent = `${p.emoji} ${p.name}（${p.rarity}）• ${p.bonus} • 拖曳 360° 旋轉`;
    }
  } else {
    petTurntable.showEgg(en);
    petStageCaption.textContent = `🥚 神秘台灣神獸蛋（${en}/5）• 拖曳 360° 旋轉、滾輪縮放`;
  }

  petGridEl.innerHTML = '';
  for (const p of PETS) {
    const owned = account.pets.owned.includes(p.id);
    const active = account.pets.activePetId === p.id;
    const rm = RARITY_COLORS[p.rarity];
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `pet-card${owned ? '' : ' locked'}${active ? ' active' : ''}`;
    card.innerHTML = `
      <span class="pe">${owned ? p.emoji : '❓'}</span>
      <strong>${owned ? p.name : '尚未孵出'}</strong>
      <small style="color:${rm.color}">${rm.label}${active ? ' ★同行中' : ''}</small>
    `;
    card.addEventListener('click', () => {
      if (!owned) {
        showToast('🥚 答對健體題目或征服錯題集滿 5 點能量就能孵出喔！');
        return;
      }
      account.pets.activePetId = p.id;
      writeAcademyState(account, subject);
      scene3d.syncHeroAppearance(account.profile.heroClass, account.pets.activePetId, account.pets.eggEnergy, account.profile.gender);
      petTurntable.showPet(p);
      petStageCaption.textContent = `${p.emoji} ${p.name}：${p.desc}`;
      renderPetSheet();
      audio.chime();
      showToast(`🐾 已派「${p.emoji} ${p.name}」陪你逛 3D 星穹校園！`);
    });
    petGridEl.appendChild(card);
  }
}

btnViewEgg.addEventListener('click', () => {
  petTurntable.showEgg(account.pets.eggEnergy);
  petStageCaption.textContent = `🥚 神秘台灣神獸蛋（${account.pets.eggEnergy}/5）• 拖曳 360° 旋轉`;
});

btnViewHeroPet.addEventListener('click', () => {
  const gd = GENDERS.find((x) => x.id === account.profile.gender) || GENDERS[0];
  const cls = HERO_CLASSES.find((c) => c.id === account.profile.heroClass) || HERO_CLASSES[0];
  petTurntable.showHero(account.profile.heroClass, account.profile.gender);
  petStageCaption.textContent = `${gd.emoji} ${account.profile.name}（${gd.title}・${cls.name}）• 拖曳 360° 鑑賞`;
});

btnBuyEnergy.addEventListener('click', () => {
  if (account.economy.stars < 30) {
    showToast('⭐ 星幣不足 30，快去闖關或錯題特訓賺星幣吧！');
    return;
  }
  account.economy.stars -= 30;
  account.pets.eggEnergy = Math.min(5, account.pets.eggEnergy + 2);
  appendLedger(account, '🥚 幫神獸蛋加速集氣 (-30⭐，+2 能量)');
  writeAcademyState(account, subject);
  audio.coin();
  updateTopHUD();
  renderPetSheet();
  petTurntable.showEgg(account.pets.eggEnergy);
  showToast('⚡ 幫神獸蛋灌注了 +2 能量！');
});

btnHatchEgg.addEventListener('click', () => {
  if (account.pets.eggEnergy < 5) return;
  const { pet, isNew } = hatchNewPet(account, subject);
  audio.hatch();
  scene3d.syncHeroAppearance(account.profile.heroClass, account.pets.activePetId, account.pets.eggEnergy, account.profile.gender);
  updateTopHUD();
  renderPetSheet();
  showToast(`🎉 喀嚓！孵出${isNew ? '全新' : ''}台灣神獸「${pet.emoji} ${pet.name} (${pet.rarity})」！`);
});

// --- Sheet 2: Daily Habits (Honor-Only + Zero Exposed Default PIN!) ---
function renderQuestSheet() {
  const today = getTodayStr();
  const checked = subject.checkedInDate === today;
  btnCheckin.disabled = checked;
  btnCheckin.textContent = checked ? '✓ 今日已簽到' : '✨ 今日簽到 (+25⭐)';
  habitStreakPill.textContent = `🔥 連續打卡 ${subject.habitStreak || 0} 天`;

  questListEl.innerHTML = '';
  for (const q of DAILY_QUESTS) {
    const approved = subject.dailyApproved.includes(q.id);
    const pendingItem = subject.dailyPending.find((p) => p.questId === q.id);

    const row = document.createElement('div');
    row.className = `quest-item${approved ? ' done' : pendingItem ? ' pending' : ''}`;

    if (approved) {
      row.innerHTML = `
        <div class="quest-row-top">
          <div class="quest-info">
            <strong>${q.emoji} ${q.title}</strong>
            <small>${q.desc}（師長已核發 +${q.honor}🏅）</small>
          </div>
          <span class="mini-tag cap-open">✅ 師長已簽核</span>
        </div>
      `;
    } else if (pendingItem) {
      row.innerHTML = `
        <div class="quest-row-top">
          <div class="quest-info">
            <strong>${q.emoji} ${q.title}</strong>
            <small>待師長核發真實榮譽點：+${q.honor}🏅</small>
          </div>
          <span class="mini-tag">⏳ 待師長簽核</span>
        </div>
        <div class="quest-pending-note">
          <span>📝 回報紀錄（${escapeHtml(pendingItem.submittedAt)}）：${escapeHtml(pendingItem.note)}</span>
          <button class="mini-btn" type="button" data-cancel="${q.id}">撤回</button>
        </div>
      `;
      row.querySelector('[data-cancel]').addEventListener('click', () => {
        cancelPendingQuest(account, subject, q.id);
        renderQuestSheet();
        showToast('↩️ 已撤回此項回報，可重新填寫！');
      });
    } else {
      row.innerHTML = `
        <div class="quest-row-top">
          <div class="quest-info">
            <strong>${q.emoji} ${q.title}</strong>
            <small>${q.desc}（累積打卡天數 • 師長簽核 +${q.honor}🏅）</small>
          </div>
        </div>
        <div class="quest-note-row">
          <input class="quest-note-input" type="text" maxlength="60" placeholder="${escapeHtml(q.placeholder)}" aria-label="${escapeHtml(q.title)}實作紀錄" />
          <button class="mini-btn gold-mini" type="button">📝 記錄打卡</button>
        </div>
      `;
      const input = row.querySelector('.quest-note-input');
      const submitBtn = row.querySelector('button');
      const handleSubmit = () => {
        const res = submitDailyQuest(account, subject, q.id, input.value);
        if (!res.ok) {
          if (res.reason === 'note_required') {
            showToast('✏️ 請先簡單寫下你今天做了什麼再送出打卡喔！');
            input.focus();
          }
          return;
        }
        audio.chime();
        renderQuestSheet();
        showToast(`🔥 打卡成功（連續 ${res.streak} 天）！已送進待簽核清單，師長可批次頒發 🏅 榮譽點！`);
      };
      submitBtn.addEventListener('click', handleSubmit);
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') handleSubmit();
      });
    }
    questListEl.appendChild(row);
  }

  // Zero-Default-PIN Security Panel Switching!
  const pinReady = hasGuardianPin(account);
  guardianSetupPanel.hidden = pinReady;
  guardianApprovePanel.hidden = !pinReady;

  if (pinReady) {
    const pCount = subject.dailyPending.length;
    guardianPendingBadge.textContent = `${pCount} 項待簽核`;
    guardianPendingDesc.textContent = pCount > 0
      ? `孩子已記錄 ${pCount} 項真實體能行動，確認完成後輸入師長專屬 4 位密碼即可一次核發 🏅 榮譽點！`
      : '目前沒有待簽核項目。星幣僅由答題與錯題特訓產生，體能行動由師長批次頒發真實 🏅 榮譽點！';
    btnGuardianApprove.disabled = pCount === 0;
  }
}

btnGuardianSetPin.addEventListener('click', () => {
  const res = setupGuardianPin(account, subject, guardianSetPin1.value, guardianSetPin2.value);
  if (!res.ok) {
    audio.wrong();
    if (res.reason === 'invalid_format') showToast('⚠️ 請輸入 4 位數字密碼（0–9）喔！');
    else showToast('⚠️ 兩次輸入的密碼不一致，請重新確認！');
    return;
  }
  guardianSetPin1.value = '';
  guardianSetPin2.value = '';
  audio.hatch();
  renderQuestSheet();
  showToast('🔐 師長專屬簽核密碼已安全啟用！以後請直接用這組密碼核發榮譽點！');
});

btnGuardianApprove.addEventListener('click', () => {
  const res = approvePendingQuests(account, subject, DAILY_QUESTS, guardianPinInput.value);
  if (!res.ok) {
    audio.wrong();
    if (res.reason === 'wrong_pin') showToast('🔒 師長密碼不正確，請由老師或家長輸入專屬 4 位密碼！');
    else showToast('目前沒有待簽核的體能行動喔！');
    return;
  }
  guardianPinInput.value = '';
  audio.hatch();
  updateTopHUD();
  renderQuestSheet();
  // Sync Trigger #4: Guardian PIN approval complete!
  triggerCloudPush([]);
  showToast(`✅ 師長批次簽核完成！頒發 ${res.approvedCount} 項體能榮譽：+${res.totalHonor}🏅！`);
});

btnCheckin.addEventListener('click', () => {
  const today = getTodayStr();
  if (subject.checkedInDate === today) return;
  subject.checkedInDate = today;
  account.pets.eggEnergy = Math.min(5, account.pets.eggEnergy + 1);
  grantRewards(account, subject, { stars: 25, honor: 5, xp: 20, reason: '🌟 每日活力報到' });
  audio.coin();
  updateTopHUD();
  renderQuestSheet();
  showToast('🌟 簽到成功！獲得 +25⭐、+5🏅、神獸蛋 +1 能量！');
});

// --- Sheet 3: Vitality Dual-Currency Bank ---
function formatRemaining(ms) {
  if (ms <= 0) return '已到期';
  const totalHrs = Math.ceil(ms / 3600000);
  const d = Math.floor(totalHrs / 24);
  const h = totalHrs % 24;
  return d > 0 ? `剩餘 ${d} 天 ${h} 小時` : `剩餘 ${h} 小時`;
}

function renderBankSheet() {
  bankWalletEl.textContent = `${account.economy.stars} ⭐`;
  bankDemandEl.textContent = `${account.economy.bankDemand} ⭐`;
  const fixedSum = account.economy.bankFixed.reduce((s, f) => s + f.amount, 0);
  bankFixedTotalEl.textContent = `${fixedSum} ⭐`;
  autosaveSlider.value = String(account.economy.autoSavePct);
  autosaveLabel.textContent = `${account.economy.autoSavePct}%`;
  couponHonorBalEl.textContent = `${account.economy.honorPoints} 🏅`;

  fixedDepositListEl.innerHTML = '';
  const nowMs = Date.now();
  if (account.economy.bankFixed.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'cd-empty';
    empty.textContent = '目前沒有定存單。上方可開立 3 天 (+6%) 或 7 天 (+15%) 魔法定存，到期領本利，急用也可提前解約領回本金！';
    fixedDepositListEl.appendChild(empty);
  } else {
    for (const cd of account.economy.bankFixed) {
      const matured = nowMs >= cd.matureAt;
      const estInterest = Math.max(1, Math.round(cd.amount * cd.rate));
      const item = document.createElement('div');
      item.className = `cd-item${matured ? ' matured' : ''}`;
      item.innerHTML = `
        <div class="cd-info">
          <strong>${matured ? '🎉' : '🔒'} ${cd.days} 天定存 ${cd.amount}⭐（到期可領 ${cd.amount + estInterest}⭐）</strong>
          <small>${matured ? '已滿期！立刻點擊領取本金＋利息！' : `${formatRemaining(cd.matureAt - nowMs)} • 利率 +${Math.round(cd.rate * 100)}%`}</small>
        </div>
        <div class="cd-actions"></div>
      `;
      const actions = item.querySelector('.cd-actions');
      if (matured) {
        const claimBtn = document.createElement('button');
        claimBtn.type = 'button';
        claimBtn.className = 'cta-btn tiny-cta';
        claimBtn.textContent = `💰 領取 ${cd.amount + estInterest}⭐`;
        claimBtn.addEventListener('click', () => {
          const r = claimFixedDeposit(account, subject, cd.id);
          if (r.ok) {
            audio.hatch();
            updateTopHUD();
            renderBankSheet();
            // Sync Trigger #3: Fixed deposit matured claim
            triggerCloudPush([]);
            showToast(`💰 定存到期！領回本金 ${r.principal}⭐ ＋ 利息 ${r.interest}⭐！`);
          }
        });
        actions.appendChild(claimBtn);
      } else {
        const earlyBtn = document.createElement('button');
        earlyBtn.type = 'button';
        earlyBtn.className = 'mini-btn danger-mini';
        earlyBtn.textContent = `🔓 提前解約（領回 ${cd.amount}⭐）`;
        earlyBtn.addEventListener('click', () => {
          const r = claimFixedDeposit(account, subject, cd.id, { forceEarly: true });
          if (r.ok) {
            audio.coin();
            updateTopHUD();
            renderBankSheet();
            // Sync Trigger #3: Fixed deposit early cancel
            triggerCloudPush([]);
            showToast(`🔓 已提前解約定存，退還本金 ${r.principal}⭐（未滿期不計息）`);
          }
        });
        actions.appendChild(earlyBtn);
      }
      fixedDepositListEl.appendChild(item);
    }
  }

  ledgerListEl.innerHTML = '';
  for (const item of account.economy.ledger.slice(0, 14)) {
    const div = document.createElement('div');
    div.className = 'ledger-row';
    div.textContent = `[${item.time}] ${item.text}`;
    ledgerListEl.appendChild(div);
  }

  couponListEl.innerHTML = '';
  for (const c of REWARD_COUPONS) {
    const canBuy = account.economy.honorPoints >= c.costHonor;
    const ownedCount = account.economy.redeemedCoupons.filter((x) => x === c.id).length;
    const row = document.createElement('div');
    row.className = 'quest-item';
    row.innerHTML = `
      <div class="quest-row-top">
        <div class="quest-info">
          <strong>${c.emoji} ${c.name} ${ownedCount > 0 ? `<span class="mini-tag">已換 ×${ownedCount}</span>` : ''}</strong>
          <small>${c.desc}</small>
        </div>
        <button class="mini-btn${canBuy ? ' gold-mini' : ''}" type="button" ${canBuy ? '' : 'disabled'}>${c.costHonor}🏅 兌換</button>
      </div>
    `;
    row.querySelector('button').addEventListener('click', () => {
      if (account.economy.honorPoints < c.costHonor) return;
      account.economy.honorPoints -= c.costHonor;
      account.economy.redeemedCoupons.push(c.id);
      appendLedger(account, `🎁 兌換獎勵券：${c.emoji} ${c.name} (-${c.costHonor}🏅)`);
      writeAcademyState(account, subject);
      audio.hatch();
      updateTopHUD();
      renderBankSheet();
      triggerCloudPush([]);
      showToast(`🎁 已兌換「${c.name}」！快拿給老師或爸媽看喔！`);
    });
    couponListEl.appendChild(row);
  }
}

document.querySelectorAll('.sheet-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.sheet-tab').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    const isSav = tab.dataset.banktab === 'savings';
    document.getElementById('bank-tab-savings').hidden = !isSav;
    document.getElementById('bank-tab-coupons').hidden = isSav;
  });
});

autosaveSlider.addEventListener('input', () => {
  account.economy.autoSavePct = Number(autosaveSlider.value);
  autosaveLabel.textContent = `${account.economy.autoSavePct}%`;
  writeAcademyState(account, subject);
});

btnDep20.addEventListener('click', () => {
  if (account.economy.stars < 20) return showToast('⭐ 錢包星幣不足 20 喔！');
  account.economy.stars -= 20;
  account.economy.bankDemand += 20;
  appendLedger(account, '🏦 存入活存 +20⭐');
  writeAcademyState(account, subject);
  audio.coin();
  updateTopHUD();
  renderBankSheet();
  // Sync Trigger #3: Bank deposit
  triggerCloudPush([]);
});

btnWd20.addEventListener('click', () => {
  if (account.economy.bankDemand < 20) return showToast('🏦 活存餘額不足 20 喔！');
  account.economy.bankDemand -= 20;
  account.economy.stars += 20;
  appendLedger(account, '💸 從活存領出 20⭐');
  writeAcademyState(account, subject);
  audio.coin();
  updateTopHUD();
  renderBankSheet();
  // Sync Trigger #3: Bank withdraw
  triggerCloudPush([]);
});

btnFixed30.addEventListener('click', () => {
  const res = openFixedDeposit(account, subject, 30, 3, 0.06);
  if (!res.ok) return showToast('⭐ 需要 30 星幣才能開 3 天定存喔！');
  audio.coin();
  updateTopHUD();
  renderBankSheet();
  // Sync Trigger #3: Fixed deposit open
  triggerCloudPush([]);
  showToast('🔒 成功開立 3 天定存 30⭐！到期可領 32⭐，急用也能隨時解約領回本金！');
});

btnFixed50.addEventListener('click', () => {
  const res = openFixedDeposit(account, subject, 50, 7, 0.15);
  if (!res.ok) return showToast('⭐ 需要 50 星幣才能開 7 天定存喔！');
  audio.coin();
  updateTopHUD();
  renderBankSheet();
  // Sync Trigger #3: Fixed deposit open
  triggerCloudPush([]);
  showToast('🔒 成功開立 7 天定存 50⭐！到期可領 58⭐，急用也能隨時解約領回本金！');
});

// --- Sheet 4: Safety & Anti-Scam Guard ---
function renderSafetySheet() {
  const rawSq = SAFETY_QUIZZES[safetyIdx % SAFETY_QUIZZES.length];
  const sq = shuffleQuestionOptions(rawSq);
  currentSafetyQ = sq;
  const claimed = isSafetyClaimedToday(subject, sq.id);

  safetyTagEl.textContent = sq.tag;
  safetyCapBadgeEl.textContent = claimed ? '✓ 今日已領獎勵（純複習模式）' : `✨ 今日首答 +${sq.reward}⭐`;
  safetyCapBadgeEl.className = `mini-tag ${claimed ? 'cap-done' : 'cap-open'}`;
  safetyMsgEl.textContent = sq.msg;
  safetyResultEl.hidden = true;
  btnSafetyNext.hidden = true;
  safetyOptsEl.innerHTML = '';

  sq.opts.forEach((opt, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'opt-btn';
    b.textContent = `${String.fromCharCode(65 + i)}. ${opt}`;
    b.addEventListener('click', () => {
      safetyOptsEl.querySelectorAll('button').forEach((x, idx) => {
        x.disabled = true;
        if (idx === sq.ans) x.classList.add('correct');
      });
      const ok = i === sq.ans;
      if (!ok) b.classList.add('wrong');

      const res = recordSafetyAnswer(account, subject, sq, ok);
      if (ok && res.rewarded) {
        audio.spellHit();
        updateTopHUD();
        safetyCapBadgeEl.textContent = '✓ 今日已領獎勵（純複習模式）';
        safetyCapBadgeEl.className = 'mini-tag cap-done';
        safetyResultEl.textContent = `✅ 判斷超精準！今日首答獎勵 +${sq.reward}⭐ +4🏅 • ${sq.exp}`;
      } else if (ok && res.alreadyClaimed) {
        audio.chime();
        safetyResultEl.textContent = `✅ 答對啦！（本題今日已領過獎勵，純複習練習不重複給星幣）• ${sq.exp}`;
      } else {
        audio.wrong();
        safetyResultEl.textContent = `⚠️ 小心喔！${sq.exp}`;
      }
      safetyResultEl.hidden = false;
      btnSafetyNext.hidden = false;
    });
    safetyOptsEl.appendChild(b);
  });
}

btnSafetyTts.addEventListener('click', () => {
  if (!currentSafetyQ) return;
  audio.speak(`${currentSafetyQ.tag}。${currentSafetyQ.msg}`);
});

btnSafetyNext.addEventListener('click', () => {
  safetyIdx = (safetyIdx + 1) % SAFETY_QUIZZES.length;
  renderSafetySheet();
});

// --- Sheet 5: Honor Hall & Cross-Academy Report ---
function renderHallSheet() {
  const gd = GENDERS.find((x) => x.id === account.profile.gender) || GENDERS[0];
  const cls = HERO_CLASSES.find((c) => c.id === account.profile.heroClass) || HERO_CLASSES[0];
  const gr = GRADES.find((g) => g.id === account.profile.grade) || GRADES[2];
  const acc = subject.totalAnswered > 0 ? Math.round((subject.totalCorrect / subject.totalAnswered) * 100) : 0;
  hallHeroTitle.textContent = `${gd.emoji} ${account.profile.name}（${gr.label}・${cls.name}）Lv.${account.progression.level}`;
  hallStatsLine.textContent = `健體答對 ${subject.totalCorrect}/${subject.totalAnswered} 題（${acc}%）• 錯題本 ${subject.wrongBook.length} 題 • 神獸 ${account.pets.owned.length}/${PETS.length} 隻`;
  passportDescEl.innerHTML = `共用帳號層 <code>${ACCOUNT_KEY}</code>（男女主角造型、12 神獸、活力銀行）與科目層 <code>${subjectStorageKey(SUBJECT_ID)}</code> 已獨立儲存（已連線：${account.academiesVisited.join('、')}），未來數學／國語／英語學院無縫共用！`;
  const syncInfo = getSyncStatusSummary();
  if (syncStatusLineEl) syncStatusLineEl.textContent = `同步狀態：${syncInfo.label}`;

  masteryBarsEl.innerHTML = '';
  for (const r of REALMS) {
    const cnt = subject.realmCorrect[r.id] || 0;
    const pct = Math.min(100, cnt * 12.5);
    const row = document.createElement('div');
    row.className = 'm-row';
    row.innerHTML = `
      <div class="m-row-top"><span>${r.short}</span><strong>${cnt} 題精通</strong></div>
      <div class="m-track"><div class="m-fill" style="width:${pct}%;background:${r.color}"></div></div>
    `;
    masteryBarsEl.appendChild(row);
  }

  reflectionReportEl.innerHTML = '';
  for (const rr of REFLECTION_REASONS) {
    const d = document.createElement('div');
    d.className = 'ref-stat';
    d.innerHTML = `<span>${rr.label}</span><strong>${subject.reflections[rr.id] || 0} 次</strong>`;
    reflectionReportEl.appendChild(d);
  }

  // Adapt PIN box if adult hasn't set PIN yet!
  const pinReady = hasGuardianPin(account);
  pinOldInput.placeholder = pinReady ? '目前 4 位密碼' : '新設 4 位密碼';
  pinNewInput.placeholder = pinReady ? '新 4 位密碼' : '再次輸入確認';
  btnChangePin.textContent = pinReady ? '更新密碼' : '首次設定密碼';
}

btnChangePin.addEventListener('click', () => {
  if (!hasGuardianPin(account)) {
    const res = setupGuardianPin(account, subject, pinOldInput.value, pinNewInput.value);
    if (!res.ok) {
      if (res.reason === 'invalid_format') showToast('⚠️ 密碼必須為 4 位數字喔！');
      else showToast('⚠️ 兩次輸入的密碼不一致！');
      return;
    }
    pinOldInput.value = '';
    pinNewInput.value = '';
    audio.hatch();
    renderHallSheet();
    showToast('🔐 師長專屬 4 位簽核密碼已首次設定完成！');
    return;
  }
  const res = changeGuardianPin(account, subject, pinOldInput.value, pinNewInput.value);
  if (!res.ok) {
    if (res.reason === 'wrong_old_pin') showToast('🔒 目前密碼輸入錯誤！');
    else showToast('⚠️ 新密碼必須為 4 位數字喔！');
    return;
  }
  pinOldInput.value = '';
  pinNewInput.value = '';
  audio.chime();
  showToast('🔐 師長簽核密碼已更新！');
});

btnReopenSetup.addEventListener('click', () => {
  closeSheet();
  draftGrade = account.profile.grade;
  draftGender = account.profile.gender || 'boy';
  draftClass = account.profile.heroClass;
  renderOnboarding();
  onboardingOverlay.hidden = false;
});

btnExportSave.addEventListener('click', () => {
  const payload = exportFullBackup(account, subject);
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `magic-academy-${account.profile.name}-${Date.now()}.json`;
  a.click();
  showToast('⬇️ 已下載跨科整合學習紀錄備份檔 (.json)！');
});

importSaveInput.addEventListener('change', async () => {
  const f = importSaveInput.files?.[0];
  if (!f) return;
  try {
    const parsed = JSON.parse(await f.text());
    const restored = importFullBackup(parsed, SUBJECT_ID);
    account = restored.account;
    subject = restored.subject;
    scene3d.syncHeroAppearance(account.profile.heroClass, account.pets.activePetId, account.pets.eggEnergy, account.profile.gender);
    updateTopHUD();
    renderHallSheet();
    showToast('✅ 跨科學習紀錄已成功匯入還原！');
  } catch (_) {
    showToast('⚠️ 檔案格式不正確，請選擇本系統匯出的 .json 備份檔！');
  }
});

// Resize & Main 60fps Loop
window.addEventListener('resize', () => scene3d.resize());
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && activeSheet) closeSheet();
});

window.__PE_ACADEMY__ = {
  getState: () => ({ account, subject }),
  scene3d,
  openSheet,
  openMagicBook
};

// §3: QR Code Scan Auto-Login (scrubs URL immediately before network call!)
async function handleIncomingQrLogin() {
  const qr = consumeQrUrlAndScrubHistory();
  if (!qr) return false;

  const openQrFallback = (msg) => {
    closeSheet();
    draftGrade = account.profile.grade;
    draftGender = account.profile.gender || 'boy';
    draftClass = account.profile.heroClass;
    renderOnboarding();
    onboardingOverlay.hidden = false;
    if (passportLoginBox) {
      passportLoginBox.hidden = false;
      if (loginClassCodeInput && qr.classCode) loginClassCodeInput.value = qr.classCode;
      if (loginSeatNoInput && qr.seatNo !== null && qr.seatNo !== undefined) loginSeatNoInput.value = String(qr.seatNo);
    }
    showOnboardingError(msg);
  };

  if (qr.invalid) {
    openQrFallback('🔑 這張 QR 已經失效了，請找老師換一張新的');
    return true;
  }

  const res = await qrLoginCloudAccount(qr, account, subject);
  if (!res.ok) {
    const msg = res.locked
      ? '⏳ 這張 QR 嘗試次數太多，先休息 15 分鐘，或請找老師換一張新的'
      : '🔑 這張 QR 已經失效了，請找老師換一張新的';
    openQrFallback(msg);
    return true;
  }

  account = res.account;
  subject = res.subject;
  draftGrade = account.profile.grade;
  draftGender = account.profile.gender || 'boy';
  draftClass = account.profile.heroClass;
  closeSheet();
  onboardingOverlay.hidden = true;
  passportRevealOverlay.hidden = true;
  if (passportLoginBox) passportLoginBox.hidden = true;
  if (obCloudErrorEl) obCloudErrorEl.hidden = true;
  audio.hatch();
  scene3d.syncHeroAppearance(account.profile.heroClass, account.pets.activePetId, account.pets.eggEnergy, account.profile.gender);
  enterVillageMode();
  syncQuestionsForGrade(SUBJECT_ID, account.profile.grade).catch(() => {});
  showToast(
    res.switched
      ? `📱 已切換並登入 ${account.profile.name} 的勇者帳號！`
      : `📱 掃碼登入成功！歡迎 ${account.profile.name} 回到星穹魔法學院！`
  );
  return true;
}

window.addEventListener('hashchange', () => {
  handleIncomingQrLogin().catch(() => {});
});

// Boot
scene3d.syncHeroAppearance(account.profile.heroClass, account.pets.activePetId, account.pets.eggEnergy, account.profile.gender);
(async () => {
  const handledQr = await handleIncomingQrLogin().catch(() => false);
  if (!handledQr) {
    if (!account.profile.onboarded) {
      renderOnboarding();
      onboardingOverlay.hidden = false;
    } else {
      enterVillageMode();
    }
    // Sync Trigger #1 (Boot silent sync when API_BASE is configured — zero impact in pure-local mode!)
    if (isCloudEnabled()) {
      flushOfflineQueue().catch(() => {});
      syncQuestionsForGrade(SUBJECT_ID, account.profile.grade).catch(() => {});
    }
  }
})();

let lastTs = performance.now();
function loop(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  scene3d.render(dt);
  if (!onboardingOverlay.hidden) heroPreviewTurntable.render(dt);
  if (activeSheet === 'pets') petTurntable.render(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

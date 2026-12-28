import {
  GRADES,
  HERO_CLASSES,
  REALMS,
  REFLECTION_REASONS,
  PETS,
  DAILY_QUESTS,
  SAFETY_QUIZZES,
  REWARD_COUPONS,
  RARITY_COLORS,
  getQuestionsFor
} from './curriculum.js';
import { audio } from './audio.js';
import { loadSave, writeSave, xpNeededForLevel, grantRewards, hatchNewPet } from './storage.js';
import { AcademyScene3D, PetTurntable3D } from './scene3d.js';

const save = loadSave();
audio.setMuted(save.muted);

// DOM
const worldCanvas = document.getElementById('world-canvas');
const onboardingOverlay = document.getElementById('onboarding-overlay');
const obGradesEl = document.getElementById('ob-grades');
const obClassesEl = document.getElementById('ob-classes');
const obNameInput = document.getElementById('ob-name');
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
const petDexCount = document.getElementById('pet-dex-count');
const petGridEl = document.getElementById('pet-grid');

// Quests DOM
const btnCheckin = document.getElementById('btn-checkin');
const questListEl = document.getElementById('quest-list');

// Bank DOM
const bankWalletEl = document.getElementById('bank-wallet');
const bankDemandEl = document.getElementById('bank-demand');
const bankFixedTotalEl = document.getElementById('bank-fixed-total');
const autosaveSlider = document.getElementById('autosave-slider');
const autosaveLabel = document.getElementById('autosave-label');
const btnDep20 = document.getElementById('btn-dep-20');
const btnWd20 = document.getElementById('btn-wd-20');
const btnFixed50 = document.getElementById('btn-fixed-50');
const ledgerListEl = document.getElementById('ledger-list');
const couponHonorBalEl = document.getElementById('coupon-honor-bal');
const couponListEl = document.getElementById('coupon-list');

// Safety DOM
const safetyTagEl = document.getElementById('safety-tag');
const btnSafetyTts = document.getElementById('btn-safety-tts');
const safetyMsgEl = document.getElementById('safety-msg');
const safetyOptsEl = document.getElementById('safety-opts');
const safetyResultEl = document.getElementById('safety-result');
const btnSafetyNext = document.getElementById('btn-safety-next');

// Hall DOM
const hallHeroTitle = document.getElementById('hall-hero-title');
const hallStatsLine = document.getElementById('hall-stats-line');
const btnReopenSetup = document.getElementById('btn-reopen-setup');
const masteryBarsEl = document.getElementById('mastery-bars');
const reflectionReportEl = document.getElementById('reflection-report');
const btnExportSave = document.getElementById('btn-export-save');
const importSaveInput = document.getElementById('import-save-input');
const toastEl = document.getElementById('toast');

let toastT = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => (toastEl.hidden = true), 2600);
}

// 3D Engines
const scene3d = new AcademyScene3D(worldCanvas, {
  onFootstep: () => audio.step(),
  onBuildingClick: (id) => navigateToBuilding(id)
});
const petTurntable = new PetTurntable3D(pet3dCanvas);

// App Navigation State
let activeRealmIdx = 0;
let activeSheet = null;
let safetyIdx = 0;
let battle = null;
let readLockTimer = null;

// --- Onboarding Setup ---
let draftGrade = save.grade;
let draftClass = save.heroClass;

function renderOnboarding() {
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

  obClassesEl.innerHTML = '';
  for (const c of HERO_CLASSES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `choice-btn${c.id === draftClass ? ' active' : ''}`;
    b.innerHTML = `<span style="font-size:1.35rem">${c.emoji}</span><strong>${c.name}</strong>`;
    b.addEventListener('click', () => {
      draftClass = c.id;
      renderOnboarding();
    });
    obClassesEl.appendChild(b);
  }
  obNameInput.value = save.name;
}

btnEnterAcademy.addEventListener('click', () => {
  save.grade = draftGrade;
  save.heroClass = draftClass;
  save.name = (obNameInput.value || '活力小勇者').trim().slice(0, 12);
  save.onboarded = true;
  writeSave(save);
  onboardingOverlay.hidden = true;
  audio.chime();
  scene3d.syncHeroAppearance(save.heroClass, save.activePetId, save.eggEnergy);
  enterVillageMode();
  showToast(`✨ 歡迎 ${save.name}（${GRADES.find((g) => g.id === save.grade).label}）來到 3D 健體魔法學院！`);
});

// --- HUD & Village Navigation ---
function updateTopHUD() {
  const cls = HERO_CLASSES.find((c) => c.id === save.heroClass) || HERO_CLASSES[0];
  const gr = GRADES.find((g) => g.id === save.grade) || GRADES[2];
  hudAvatar.textContent = cls.emoji;
  hudName.textContent = save.name;
  hudGrade.textContent = gr.label;
  hudLvl.textContent = `Lv.${save.level}`;
  const pct = Math.min(100, Math.round((save.xp / xpNeededForLevel(save.level)) * 100));
  hudXpFill.style.width = `${pct}%`;
  hudStars.textContent = String(save.stars);
  hudHonor.textContent = String(save.honorPoints);
  hudEgg.textContent = `${Math.min(5, save.eggEnergy)}/5`;
  btnMute.textContent = save.muted ? '🔇' : '🔊';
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
  save.muted = !save.muted;
  audio.setMuted(save.muted);
  writeSave(save);
  updateTopHUD();
});

btnSetup.addEventListener('click', () => {
  draftGrade = save.grade;
  draftClass = save.heroClass;
  renderOnboarding();
  onboardingOverlay.hidden = false;
});

// --- 3D Pop-Up Magic Book ---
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
  bookRealmMastery.textContent = `已精通 ${save.realmCorrect[r.id] || 0} 題`;
}

btnBookBack.addEventListener('click', () => {
  audio.chime();
  enterVillageMode();
});

btnStartBattle.addEventListener('click', () => {
  startRealmBattle(REALMS[activeRealmIdx]);
});

// --- 3D Battle Arena with Anti-Guess & Mandatory Error Reflection ---
function startRealmBattle(realm) {
  const pool = getQuestionsFor(realm.id, save.grade);
  const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 3);
  battle = {
    realm,
    questions: shuffled,
    qIdx: 0,
    hearts: 3,
    markedGuess: false,
    answered: false,
    correctCount: 0
  };
  bookHud.hidden = true;
  battleHud.hidden = false;
  scratchpadBox.hidden = true;
  scene3d.setMode('BATTLE', realm.id);
  renderBattleQuestion();
}

function renderBattleQuestion() {
  const q = battle.questions[battle.qIdx];
  battle.answered = false;
  battle.markedGuess = false;

  battleHearts.textContent = '❤️'.repeat(battle.hearts) + '🖤'.repeat(Math.max(0, 3 - battle.hearts));
  battleMonsterLabel.textContent = `${battle.realm.monster.emoji} ${battle.realm.monster.name} (${battle.qIdx + 1}/${battle.questions.length})`;
  battleRealmTag.textContent = `${battle.realm.short} • ${GRADES.find((g) => g.id === save.grade).label}`;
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
    btn.disabled = true; // Anti-guess short read lock!
    btn.addEventListener('click', () => submitBattleAnswer(idx, btn));
    battleOptionsEl.appendChild(btn);
  });

  // 1.1s Read-Before-Answer anti-guessing lock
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
  save.totalAnswered += 1;

  battleOptionsEl.querySelectorAll('.opt-btn').forEach((b, i) => {
    b.disabled = true;
    if (i === q.ans) b.classList.add('correct');
  });

  scene3d.triggerSpell(isCorrect);

  if (isCorrect) {
    audio.spellHit();
    battle.correctCount += 1;
    save.totalCorrect += 1;
    save.realmCorrect[battle.realm.id] = (save.realmCorrect[battle.realm.id] || 0) + 1;
    save.eggEnergy = Math.min(5, save.eggEnergy + 1);
    const rew = grantRewards(save, {
      stars: battle.markedGuess ? 12 : 20,
      honor: 3,
      xp: 25,
      reason: `${battle.realm.emoji} ${battle.realm.name}答對`
    });
    correctExpEl.textContent = `✨ 魔法命中！${q.exp}（+${battle.markedGuess ? 12 : 20}⭐、+3🏅、蛋能量 ${save.eggEnergy}/5${rew.leveledUp ? ' 🎉 升級啦！' : ''}）`;
    correctBox.hidden = false;
    btnCorrectNext.textContent = battle.qIdx + 1 >= battle.questions.length ? '🏆 凱旋勝利結算！' : '太神啦！下一題 ➔';
  } else {
    audio.wrong();
    clickedBtn.classList.add('wrong');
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
        save.reflections[r.id] = (save.reflections[r.id] || 0) + 1;
        writeSave(save);
        reflectReasonsEl.querySelectorAll('button').forEach((x) => x.classList.remove('active'));
        rb.classList.add('active');
        reflectTipEl.textContent = `🌟 教練小叮嚀：${r.tip}`;
        reflectTipEl.hidden = false;
        btnBattleNext.hidden = false;
        btnBattleNext.textContent = battle.hearts <= 0 ? '先回魔法書休息再戰 ➔' : battle.qIdx + 1 >= battle.questions.length ? '完成試煉結算 ➔' : '記起來了，下一題 ➔';
      });
      reflectReasonsEl.appendChild(rb);
    }
    reflectionBox.hidden = false;
  }
  updateTopHUD();
}

function advanceBattle() {
  if (battle.hearts <= 0 || battle.qIdx + 1 >= battle.questions.length) {
    const won = battle.correctCount >= 2;
    if (won) {
      grantRewards(save, { stars: 25, honor: 5, xp: 30, reason: `🏆 擊退 ${battle.realm.monster.name}` });
      audio.hatch();
      showToast(`🏆 試煉過關！額外獎勵 +25⭐ +5🏅${save.eggEnergy >= 5 ? ' • 🥚 神獸蛋可以孵化啦！' : ''}`);
    } else {
      showToast('💪 每次錯因反思都會讓你更強！調整一下再來挑戰！');
    }
    scene3d.syncHeroAppearance(save.heroClass, save.activePetId, save.eggEnergy);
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
  pets: '🥚 台灣神獸魔寵小屋（360° 3D 鑑賞）',
  quests: '📜 每日體能與健康挑戰任務',
  bank: '🏦 活力雙幣銀行＆獎勵兌換',
  safety: '🛡️ 運動安全＆健康防雷小尖兵',
  hall: '🏆 榮譽升級殿堂＆學習成長報告'
};

function openSheet(name) {
  activeSheet = name;
  sheetTitleEl.textContent = SHEET_TITLES[name] || '';
  Object.entries(sheets).forEach(([k, el]) => (el.hidden = k !== name));
  sheetBackdrop.hidden = false;
  villageDock.hidden = true; // Clean zero-overlap while sheet is open!

  if (name === 'pets') renderPetSheet();
  else if (name === 'quests') renderQuestSheet();
  else if (name === 'bank') renderBankSheet();
  else if (name === 'safety') renderSafetySheet();
  else if (name === 'hall') renderHallSheet();
}

function closeSheet() {
  activeSheet = null;
  sheetBackdrop.hidden = true;
  if (scene3d.mode === 'VILLAGE' && save.onboarded) {
    villageDock.hidden = false;
  }
}

btnSheetClose.addEventListener('click', closeSheet);
sheetBackdrop.addEventListener('click', (e) => {
  if (e.target === sheetBackdrop) closeSheet();
});

// --- Sheet 1: Pet House ---
function renderPetSheet() {
  const en = Math.min(5, save.eggEnergy);
  petEnergyLabel.textContent = en >= 5 ? '✨ 能量滿格 (5/5)！可以立刻孵化台灣神獸！' : `神獸蛋能量：${en} / 5（答題或完成體能任務集氣）`;
  petEnergyFill.style.width = `${(en / 5) * 100}%`;
  btnHatchEgg.hidden = en < 5;
  petDexCount.textContent = `${save.pets.length} / ${PETS.length}`;

  if (save.activePetId) {
    const p = PETS.find((x) => x.id === save.activePetId);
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
    const owned = save.pets.includes(p.id);
    const active = save.activePetId === p.id;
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
        showToast('🥚 答對健體題目或完成體能任務集滿 5 點能量就能孵出喔！');
        return;
      }
      save.activePetId = p.id;
      writeSave(save);
      scene3d.syncHeroAppearance(save.heroClass, save.activePetId, save.eggEnergy);
      petTurntable.showPet(p);
      petStageCaption.textContent = `${p.emoji} ${p.name}：${p.desc}`;
      renderPetSheet();
      audio.chime();
      showToast(`🐾 已派「${p.emoji} ${p.name}」陪你逛 3D 魔法校園！`);
    });
    petGridEl.appendChild(card);
  }
}

btnViewEgg.addEventListener('click', () => {
  petTurntable.showEgg(save.eggEnergy);
  petStageCaption.textContent = `🥚 神秘台灣神獸蛋（${save.eggEnergy}/5）• 拖曳 360° 旋轉`;
});

btnBuyEnergy.addEventListener('click', () => {
  if (save.stars < 30) {
    showToast('⭐ 星幣不足 30，快去闖關或完成體能任務賺星幣吧！');
    return;
  }
  save.stars -= 30;
  save.eggEnergy = Math.min(5, save.eggEnergy + 2);
  writeSave(save);
  audio.coin();
  updateTopHUD();
  renderPetSheet();
  petTurntable.showEgg(save.eggEnergy);
  showToast('⚡ 幫神獸蛋灌注了 +2 能量！');
});

btnHatchEgg.addEventListener('click', () => {
  if (save.eggEnergy < 5) return;
  const { pet, isNew } = hatchNewPet(save);
  save.activePetId = pet.id;
  writeSave(save);
  audio.hatch();
  scene3d.syncHeroAppearance(save.heroClass, save.activePetId, save.eggEnergy);
  updateTopHUD();
  renderPetSheet();
  showToast(`🎉 喀嚓！孵出${isNew ? '全新' : ''}台灣神獸「${pet.emoji} ${pet.name} (${pet.rarity})」！`);
});

// --- Sheet 2: Daily Quests ---
function renderQuestSheet() {
  const today = new Date().toISOString().slice(0, 10);
  const checked = save.checkedInDate === today;
  btnCheckin.disabled = checked;
  btnCheckin.textContent = checked ? '✓ 今日已簽到' : '✨ 今日簽到 (+25⭐)';

  questListEl.innerHTML = '';
  for (const q of DAILY_QUESTS) {
    const done = save.dailyDone.includes(q.id);
    const row = document.createElement('div');
    row.className = `quest-item${done ? ' done' : ''}`;
    row.innerHTML = `
      <div class="quest-info">
        <strong>${q.emoji} ${q.title}</strong>
        <small>${q.desc}（+${q.stars}⭐ / +${q.honor}🏅 / +1🥚）</small>
      </div>
      <button class="mini-btn${done ? '' : ' gold-mini'}" type="button" ${done ? 'disabled' : ''}>${done ? '✓ 已完成' : '我做完了！'}</button>
    `;
    const btn = row.querySelector('button');
    btn.addEventListener('click', () => {
      if (save.dailyDone.includes(q.id)) return;
      save.dailyDone.push(q.id);
      save.eggEnergy = Math.min(5, save.eggEnergy + 1);
      grantRewards(save, { stars: q.stars, honor: q.honor, xp: 30, reason: `${q.emoji} 完成體能任務` });
      audio.spellHit();
      updateTopHUD();
      renderQuestSheet();
      showToast(`🎉 超棒！完成「${q.title}」獲得 +${q.stars}⭐ +${q.honor}🏅！`);
    });
    questListEl.appendChild(row);
  }
}

btnCheckin.addEventListener('click', () => {
  const today = new Date().toISOString().slice(0, 10);
  if (save.checkedInDate === today) return;
  save.checkedInDate = today;
  save.eggEnergy = Math.min(5, save.eggEnergy + 1);
  grantRewards(save, { stars: 25, honor: 5, xp: 20, reason: '🌟 每日活力報到' });
  audio.coin();
  updateTopHUD();
  renderQuestSheet();
  showToast('🌟 簽到成功！獲得 +25⭐、+5🏅、神獸蛋 +1 能量！');
});

// --- Sheet 3: Vitality Dual-Currency Bank ---
function renderBankSheet() {
  bankWalletEl.textContent = `${save.stars} ⭐`;
  bankDemandEl.textContent = `${save.bankDemand} ⭐`;
  const fixedSum = save.bankFixed.reduce((s, f) => s + f.amount, 0);
  bankFixedTotalEl.textContent = `${fixedSum} ⭐`;
  autosaveSlider.value = String(save.autoSavePct);
  autosaveLabel.textContent = `${save.autoSavePct}%`;
  couponHonorBalEl.textContent = `${save.honorPoints} 🏅`;

  ledgerListEl.innerHTML = '';
  for (const item of save.ledger.slice(0, 12)) {
    const div = document.createElement('div');
    div.className = 'ledger-row';
    div.textContent = `[${item.time}] ${item.text}`;
    ledgerListEl.appendChild(div);
  }

  couponListEl.innerHTML = '';
  for (const c of REWARD_COUPONS) {
    const canBuy = save.honorPoints >= c.costHonor;
    const ownedCount = save.redeemedCoupons.filter((x) => x === c.id).length;
    const row = document.createElement('div');
    row.className = 'quest-item';
    row.innerHTML = `
      <div class="quest-info">
        <strong>${c.emoji} ${c.name} ${ownedCount > 0 ? `<span class="mini-tag">已換 ×${ownedCount}</span>` : ''}</strong>
        <small>${c.desc}</small>
      </div>
      <button class="mini-btn${canBuy ? ' gold-mini' : ''}" type="button" ${canBuy ? '' : 'disabled'}>${c.costHonor}🏅 兌換</button>
    `;
    row.querySelector('button').addEventListener('click', () => {
      if (save.honorPoints < c.costHonor) return;
      save.honorPoints -= c.costHonor;
      save.redeemedCoupons.push(c.id);
      const today = new Date().toISOString().slice(0, 10);
      save.ledger.unshift({ time: today, text: `🎁 兌換獎勵券：${c.emoji} ${c.name} (-${c.costHonor}🏅)` });
      writeSave(save);
      audio.hatch();
      updateTopHUD();
      renderBankSheet();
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
  save.autoSavePct = Number(autosaveSlider.value);
  autosaveLabel.textContent = `${save.autoSavePct}%`;
  writeSave(save);
});

btnDep20.addEventListener('click', () => {
  if (save.stars < 20) return showToast('⭐ 錢包星幣不足 20 喔！');
  save.stars -= 20;
  save.bankDemand += 20;
  save.ledger.unshift({ time: new Date().toISOString().slice(0, 10), text: '🏦 存入活存 +20⭐' });
  writeSave(save);
  audio.coin();
  updateTopHUD();
  renderBankSheet();
});

btnWd20.addEventListener('click', () => {
  if (save.bankDemand < 20) return showToast('🏦 活存餘額不足 20 喔！');
  save.bankDemand -= 20;
  save.stars += 20;
  save.ledger.unshift({ time: new Date().toISOString().slice(0, 10), text: '💸 從活存領出 20⭐' });
  writeSave(save);
  audio.coin();
  updateTopHUD();
  renderBankSheet();
});

btnFixed50.addEventListener('click', () => {
  if (save.stars < 50) return showToast('⭐ 需要 50 星幣才能開 7 天高利定存喔！');
  save.stars -= 50;
  save.bankFixed.push({ id: Date.now(), amount: 50, days: 7, rate: 0.15 });
  save.ledger.unshift({ time: new Date().toISOString().slice(0, 10), text: '🔒 開立 7 天魔法定存 50⭐ (+15%)' });
  writeSave(save);
  audio.coin();
  updateTopHUD();
  renderBankSheet();
  showToast('🔒 成功開立 7 天魔法定存！養成耐心儲蓄好習慣！');
});

// --- Sheet 4: Safety & Anti-Scam Guard ---
function renderSafetySheet() {
  const sq = SAFETY_QUIZZES[safetyIdx % SAFETY_QUIZZES.length];
  safetyTagEl.textContent = sq.tag;
  safetyMsgEl.textContent = sq.msg;
  safetyResultEl.hidden = true;
  btnSafetyNext.hidden = true;
  safetyOptsEl.innerHTML = '';

  sq.opts.forEach((opt, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'opt-btn';
    b.textContent = opt;
    b.addEventListener('click', () => {
      safetyOptsEl.querySelectorAll('button').forEach((x) => (x.disabled = true));
      const ok = i === sq.ans;
      b.classList.add(ok ? 'correct' : 'wrong');
      if (ok) {
        audio.spellHit();
        grantRewards(save, { stars: sq.reward, honor: 4, xp: 20, reason: `🛡️ 安全小尖兵答對` });
        updateTopHUD();
        safetyResultEl.textContent = `✅ 判斷超精準！+${sq.reward}⭐ +4🏅 • ${sq.exp}`;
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
  const sq = SAFETY_QUIZZES[safetyIdx % SAFETY_QUIZZES.length];
  audio.speak(`${sq.tag}。${sq.msg}`);
});

btnSafetyNext.addEventListener('click', () => {
  safetyIdx = (safetyIdx + 1) % SAFETY_QUIZZES.length;
  renderSafetySheet();
});

// --- Sheet 5: Honor Hall & Teacher/Parent Report ---
function renderHallSheet() {
  const cls = HERO_CLASSES.find((c) => c.id === save.heroClass) || HERO_CLASSES[0];
  const gr = GRADES.find((g) => g.id === save.grade) || GRADES[2];
  const acc = save.totalAnswered > 0 ? Math.round((save.totalCorrect / save.totalAnswered) * 100) : 0;
  hallHeroTitle.textContent = `${cls.emoji} ${save.name}（${gr.label}・${cls.name}）Lv.${save.level}`;
  hallStatsLine.textContent = `累計答對 ${save.totalCorrect}/${save.totalAnswered} 題（正確率 ${acc}%）• 台灣神獸 ${save.pets.length}/${PETS.length} 隻`;

  masteryBarsEl.innerHTML = '';
  for (const r of REALMS) {
    const cnt = save.realmCorrect[r.id] || 0;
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
    d.innerHTML = `<span>${rr.label}</span><strong>${save.reflections[rr.id] || 0} 次</strong>`;
    reflectionReportEl.appendChild(d);
  }
}

btnReopenSetup.addEventListener('click', () => {
  closeSheet();
  draftGrade = save.grade;
  draftClass = save.heroClass;
  renderOnboarding();
  onboardingOverlay.hidden = false;
});

btnExportSave.addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(save, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `pe-magic-academy-${save.name}-${Date.now()}.json`;
  a.click();
  showToast('⬇️ 已下載本機學習紀錄備份檔 (.json)！');
});

importSaveInput.addEventListener('change', async () => {
  const f = importSaveInput.files?.[0];
  if (!f) return;
  try {
    const parsed = JSON.parse(await f.text());
    Object.assign(save, parsed);
    writeSave(save);
    scene3d.syncHeroAppearance(save.heroClass, save.activePetId, save.eggEnergy);
    updateTopHUD();
    renderHallSheet();
    showToast('✅ 學習紀錄已成功匯入還原！');
  } catch (_) {
    showToast('⚠️ 檔案格式不正確，請選擇本系統匯出的 .json 備份檔！');
  }
});

// Resize & Main 60fps Loop
window.addEventListener('resize', () => scene3d.resize());
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && activeSheet) closeSheet();
});

window.__PE_ACADEMY__ = { save, scene3d, openSheet, openMagicBook };

// Boot
scene3d.syncHeroAppearance(save.heroClass, save.activePetId, save.eggEnergy);
if (!save.onboarded) {
  renderOnboarding();
  onboardingOverlay.hidden = false;
} else {
  enterVillageMode();
}

let lastTs = performance.now();
function loop(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  scene3d.render(dt);
  if (activeSheet === 'pets') petTurntable.render(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

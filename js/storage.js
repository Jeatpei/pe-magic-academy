import { PETS } from './curriculum.js';

const KEY = 'pe_magic_academy_v1_save';

export function createDefaultSave() {
  const today = new Date().toISOString().slice(0, 10);
  return {
    onboarded: false,
    name: '活力小勇者',
    grade: 3,
    heroClass: 'knight',
    level: 1,
    xp: 0,
    stars: 80,          // ⭐ 活力星幣 (wallet)
    bankDemand: 50,     // 🏦 活存 (2%/日)
    bankFixed: [],      // [{ id, amount, days, rate, createdAt }]
    autoSavePct: 20,    // 🐷 先存再花比例 (%)
    honorPoints: 20,    // 🏅 體能榮譽點 (可換老師/家長真實獎勵券)
    eggEnergy: 2,       // 0..5 (滿 5 立即孵出台灣神獸！)
    eggsOwned: 1,
    pets: [],           // ['bear', ...]
    activePetId: null,
    totalCorrect: 0,
    totalAnswered: 0,
    realmCorrect: { fitness: 0, balls: 0, nutrition: 0, safety: 0, mind: 0 },
    reflections: { fast: 0, concept: 0, guess: 0, mix: 0 },
    dailyDate: today,
    dailyDone: [],      // ['rope', ...]
    checkedInDate: '',
    lastInterestDate: today,
    ledger: [
      { time: today, text: '🎁 新生報到禮：活力星幣 +80、活存 +50、榮譽點 +20' }
    ],
    redeemedCoupons: [],
    muted: false
  };
}

export function loadSave() {
  const def = createDefaultSave();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return def;
    const p = JSON.parse(raw);
    const today = new Date().toISOString().slice(0, 10);
    const merged = {
      ...def,
      ...p,
      realmCorrect: { ...def.realmCorrect, ...(p.realmCorrect || {}) },
      reflections: { ...def.reflections, ...(p.reflections || {}) },
      bankFixed: Array.isArray(p.bankFixed) ? p.bankFixed : [],
      pets: Array.isArray(p.pets) ? p.pets : [],
      dailyDone: p.dailyDate === today && Array.isArray(p.dailyDone) ? p.dailyDone : [],
      dailyDate: today,
      ledger: Array.isArray(p.ledger) ? p.ledger.slice(0, 30) : def.ledger,
      redeemedCoupons: Array.isArray(p.redeemedCoupons) ? p.redeemedCoupons : []
    };
    // Daily demand interest payout (2%/day, capped at +30/day)
    if (merged.lastInterestDate !== today && merged.bankDemand > 0) {
      const interest = Math.min(30, Math.max(1, Math.round(merged.bankDemand * 0.02)));
      merged.bankDemand += interest;
      merged.lastInterestDate = today;
      merged.ledger.unshift({ time: today, text: `🏦 魔法活存每日利息 +${interest} ⭐` });
    }
    return merged;
  } catch (_) {
    return def;
  }
}

export function writeSave(save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch (_) {}
}

export function xpNeededForLevel(lvl) {
  return 80 + (lvl - 1) * 45;
}

export function grantRewards(save, { stars = 0, honor = 0, xp = 0, reason = '' }) {
  const today = new Date().toISOString().slice(0, 10);
  let savedToBank = 0;
  let toWallet = stars;

  // 🐷 先存再花自動儲蓄教育機制!
  if (stars > 0 && save.autoSavePct > 0) {
    savedToBank = Math.round((stars * save.autoSavePct) / 100);
    toWallet = stars - savedToBank;
    save.bankDemand += savedToBank;
  }
  save.stars += toWallet;
  save.honorPoints += honor;
  save.xp += xp;

  let leveledUp = false;
  while (save.xp >= xpNeededForLevel(save.level)) {
    save.xp -= xpNeededForLevel(save.level);
    save.level += 1;
    leveledUp = true;
  }

  if (reason && (stars > 0 || honor > 0)) {
    const bankTxt = savedToBank > 0 ? `（自動先存 ${savedToBank}⭐）` : '';
    save.ledger.unshift({
      time: today,
      text: `${reason}：+${stars}⭐${bankTxt}${honor > 0 ? ` +${honor}🏅` : ''}`
    });
    if (save.ledger.length > 30) save.ledger.length = 30;
  }
  writeSave(save);
  return { leveledUp, savedToBank, toWallet };
}

// Uncollected-first fair gacha hatch!
export function hatchNewPet(save) {
  const uncollected = PETS.filter((p) => !save.pets.includes(p.id));
  const pool = uncollected.length > 0 ? uncollected : PETS;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  const isNew = !save.pets.includes(picked.id);
  if (isNew) save.pets.push(picked.id);
  if (!save.activePetId) save.activePetId = picked.id;
  save.eggEnergy = 0;
  const today = new Date().toISOString().slice(0, 10);
  save.ledger.unshift({ time: today, text: `🥚 孵出台灣神獸「${picked.emoji} ${picked.name}」(${picked.rarity})！` });
  writeSave(save);
  return { pet: picked, isNew };
}

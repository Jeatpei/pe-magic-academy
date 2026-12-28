import * as THREE from '../vendor/three.module.min.js';
import { HERO_CLASSES, PETS, REALMS } from './curriculum.js';

// =====================================================================
// Procedural Canvas Textures (Sky Gradient, Gold Mosaic Plaza, Magic Rune)
// =====================================================================
function makeSkyTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, '#07051b');
  g.addColorStop(0.32, '#170f42');
  g.addColorStop(0.58, '#3b1c7a');
  g.addColorStop(0.76, '#7e22ce');
  g.addColorStop(0.90, '#db2777');
  g.addColorStop(1.0, '#fb923c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Soft nebula clouds
  const clouds = [
    [130, 210, 150, 'rgba(56,189,248,0.16)'],
    [380, 180, 170, 'rgba(244,114,182,0.18)'],
    [250, 280, 190, 'rgba(251,191,36,0.12)']
  ];
  for (const [x, y, r, col] of clouds) {
    const rg = ctx.createRadialGradient(x, y, 6, x, y, r);
    rg.addColorStop(0, col);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, 512, 512);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePlazaMosaicTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const cx = 256;
  const cy = 256;

  const bg = ctx.createRadialGradient(cx, cy, 12, cx, cy, 256);
  bg.addColorStop(0, '#fffbeb');
  bg.addColorStop(0.55, '#ede9fe');
  bg.addColorStop(0.88, '#c4b5fd');
  bg.addColorStop(1, '#a78bfa');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Concentric gold inlay circles
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 6;
  [76, 148, 224, 246].forEach((r) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 8-point celestial star compass inlay
  ctx.fillStyle = 'rgba(251, 191, 36, 0.42)';
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 === 0 ? 196 : 68;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Radial marble tile joints
  ctx.strokeStyle = 'rgba(99, 102, 241, 0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 76, cy + Math.sin(a) * 76);
    ctx.lineTo(cx + Math.cos(a) * 246, cy + Math.sin(a) * 246);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRuneCircleTexture(hexColor = '#fde047') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const cx = 256;
  const cy = 256;
  ctx.clearRect(0, 0, 512, 512);

  ctx.strokeStyle = hexColor;
  ctx.shadowColor = hexColor;
  ctx.shadowBlur = 12;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 232, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 206, 0, Math.PI * 2);
  ctx.stroke();

  // Sacred starlight hexagram inside circle
  for (let k = 0; k < 2; k++) {
    ctx.beginPath();
    for (let i = 0; i <= 3; i++) {
      const a = (i / 3) * Math.PI * 2 + (k * Math.PI) / 3;
      const x = cx + Math.cos(a) * 204;
      const y = cy + Math.sin(a) * 204;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Star dots around rim
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 219, cy + Math.sin(a) * 219, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// =====================================================================
// Stylized Gorgeous Anime-Chibi 3D Heroes (Handsome Boy & Beautiful Girl!)
// =====================================================================
export function buildHeroMesh(classId = 'knight', gender = 'boy') {
  const cls = HERO_CLASSES.find((c) => c.id === classId) || HERO_CLASSES[0];
  const isGirl = gender === 'girl';
  const group = new THREE.Group();

  // Soft glowing aura ring + shadow disc beneath hero
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 24),
    new THREE.MeshBasicMaterial({ color: 0x09071a, transparent: true, opacity: 0.38 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.56, 28),
    new THREE.MeshBasicMaterial({
      color: isGirl ? 0xf472b6 : cls.accent,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65
    })
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.03;
  auraRing.name = 'heroAura';
  group.add(auraRing);

  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'bodyGroup';
  group.add(bodyGroup);

  // Palette customized per gender & class so BOTH Boy & Girl look radiant!
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffe6d2, roughness: 0.42, metalness: 0.02 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.22, metalness: 0.78, emissive: 0xb45309, emissiveIntensity: 0.18 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.08 });
  const primaryColor = isGirl
    ? (cls.id === 'knight' ? 0x60a5fa : cls.id === 'runner' ? 0x34d399 : 0xc084fc)
    : cls.primary;
  const outfitMat = new THREE.MeshStandardMaterial({ color: primaryColor, roughness: 0.32, metalness: 0.18 });
  const capeColor = isGirl
    ? (cls.id === 'knight' ? 0xf472b6 : cls.id === 'runner' ? 0x67e8f9 : 0xf9a8d4)
    : cls.cape;
  const capeMat = new THREE.MeshStandardMaterial({
    color: capeColor,
    roughness: 0.3,
    metalness: 0.15,
    emissive: capeColor,
    emissiveIntensity: 0.18,
    side: THREE.DoubleSide
  });
  const hairHex = isGirl
    ? (cls.id === 'knight' ? 0xf472b6 : cls.id === 'runner' ? 0x38bdf8 : 0xa855f7)
    : (cls.id === 'knight' ? 0x1e293b : cls.id === 'runner' ? 0x0f766e : 0x3b0764);
  const hairMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.36, metalness: 0.16 });
  const gemMat = new THREE.MeshStandardMaterial({
    color: cls.accent,
    emissive: cls.accent,
    emissiveIntensity: 0.75,
    roughness: 0.12,
    metalness: 0.3
  });

  // ---- Legs & Royal Boots ----
  const bootMat = new THREE.MeshStandardMaterial({
    color: isGirl ? 0xf8fafc : 0x1e293b,
    roughness: 0.32,
    metalness: 0.2
  });
  [-0.13, 0.13].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.36, 12), isGirl ? skinMat : whiteMat);
    leg.position.set(lx, 0.24, 0);
    bodyGroup.add(leg);

    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.088, 0.24, 12), bootMat);
    boot.position.set(lx, 0.14, 0.02);
    bodyGroup.add(boot);

    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.092, 12, 10), bootMat);
    foot.scale.set(0.95, 0.65, 1.35);
    foot.position.set(lx, 0.06, 0.06);
    bodyGroup.add(foot);

    // Golden boot cuff trim
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.018, 8, 16), goldMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(lx, 0.26, 0.02);
    bodyGroup.add(cuff);
  });

  // ---- Torso / Outfit ----
  if (isGirl) {
    // Elegant starlight bodice + multi-layered pleated princess skirt!
    const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.18, 0.38, 16), whiteMat);
    bodice.position.y = 0.72;
    bodyGroup.add(bodice);

    const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.195, 0.26, 16), outfitMat);
    vest.position.y = 0.72;
    bodyGroup.add(vest);

    // Outer pleated skirt + luminous inner aurora petticoat
    const innerSkirt = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 0.42, 20, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 0.22, roughness: 0.3, side: THREE.DoubleSide })
    );
    innerSkirt.position.y = 0.42;
    bodyGroup.add(innerSkirt);

    const outerSkirt = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.36, 20, 1, true), outfitMat);
    outerSkirt.position.y = 0.46;
    bodyGroup.add(outerSkirt);

    // Golden hem ring around skirt
    const skirtRim = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.022, 8, 28), goldMat);
    skirtRim.rotation.x = Math.PI / 2;
    skirtRim.position.y = 0.30;
    bodyGroup.add(skirtRim);

    // Waist golden ribbon & back bow
    const waist = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.035, 8, 22), goldMat);
    waist.rotation.x = Math.PI / 2;
    waist.position.y = 0.58;
    bodyGroup.add(waist);

    // Translucent Fairy-Aurora Ribbon Wings on back!
    const wingMat = new THREE.MeshStandardMaterial({
      color: capeColor,
      emissive: capeColor,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.72,
      roughness: 0.15,
      side: THREE.DoubleSide
    });
    const wingGroup = new THREE.Group();
    wingGroup.name = 'heroCape';
    wingGroup.position.set(0, 0.72, -0.22);
    [-1, 1].forEach((side) => {
      const upper = new THREE.Mesh(new THREE.CircleGeometry(0.32, 16), wingMat);
      upper.scale.set(1.35, 0.65, 1);
      upper.position.set(side * 0.34, 0.12, -0.05);
      upper.rotation.set(0.15, side * -0.45, side * 0.38);
      wingGroup.add(upper);

      const lower = new THREE.Mesh(new THREE.CircleGeometry(0.22, 14), wingMat);
      lower.scale.set(1.2, 0.55, 1);
      lower.position.set(side * 0.26, -0.14, -0.06);
      lower.rotation.set(0.1, side * -0.4, side * -0.28);
      wingGroup.add(lower);
    });
    bodyGroup.add(wingGroup);
  } else {
    // Handsome Heroic Royal Coat + Pauldrons + Twin-Tail Flowing Cape!
    const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.33, 0.58, 16), outfitMat);
    coat.position.y = 0.62;
    bodyGroup.add(coat);

    // White prince front placket
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 0.08), whiteMat);
    placket.position.set(0, 0.63, 0.22);
    bodyGroup.add(placket);

    // Royal high collar
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.12, 16, 1, true), goldMat);
    collar.position.y = 0.90;
    bodyGroup.add(collar);

    // Sculpted metallic shoulder pauldrons
    [-0.29, 0.29].forEach((sx, i) => {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), goldMat);
      pauldron.position.set(sx, 0.87, 0);
      pauldron.rotation.z = i === 0 ? 0.35 : -0.35;
      bodyGroup.add(pauldron);
    });

    // Golden heroic belt + buckle gem
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.042, 8, 22), goldMat);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.50;
    bodyGroup.add(belt);

    // Dynamic Twin-Tail Starlight Cape!
    const capeGroup = new THREE.Group();
    capeGroup.name = 'heroCape';
    capeGroup.position.set(0, 0.86, -0.22);
    const capeMain = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.78, 10, 1, true, Math.PI * 0.15, Math.PI * 0.7), capeMat);
    capeMain.position.set(0, -0.36, -0.04);
    capeMain.rotation.x = 0.22;
    capeGroup.add(capeMain);

    const capeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.05, 0.04), goldMat);
    capeTrim.position.set(0, -0.72, -0.22);
    capeGroup.add(capeTrim);
    bodyGroup.add(capeGroup);
  }

  // Radiant Chest Star Brooch
  const brooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), gemMat);
  brooch.scale.set(1, 1.25, 0.55);
  brooch.position.set(0, 0.78, 0.26);
  bodyGroup.add(brooch);

  // ---- Arms & Class-Specific Magical Weapon ----
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.06, 0.34, 10), isGirl ? whiteMat : outfitMat);
  armL.position.set(-0.31, 0.68, 0.03);
  armL.rotation.z = 0.28;
  bodyGroup.add(armL);
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), skinMat);
  handL.position.set(-0.36, 0.50, 0.06);
  bodyGroup.add(handL);

  const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.06, 0.34, 10), isGirl ? whiteMat : outfitMat);
  armR.position.set(0.32, 0.70, 0.08);
  armR.rotation.set(-0.35, 0, -0.32);
  bodyGroup.add(armR);
  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), skinMat);
  handR.position.set(0.38, 0.55, 0.16);
  bodyGroup.add(handR);

  // Magical Weapon held in Right Hand!
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0.42, 0.58, 0.22);
  weaponGroup.rotation.x = 0.22;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.18, 10), goldMat);
  shaft.position.y = 0.22;
  weaponGroup.add(shaft);

  if (cls.id === 'knight') {
    // Glowing Starlight Lance Tip + Energy Wing Guard + Floating Crest Shield on Left!
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 6), gemMat);
    tip.position.y = 0.98;
    weaponGroup.add(tip);
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 8, 16), goldMat);
    guard.position.y = 0.74;
    weaponGroup.add(guard);

    const shield = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.16, 0.06, 6),
      new THREE.MeshStandardMaterial({ color: primaryColor, metalness: 0.5, roughness: 0.22, emissive: primaryColor, emissiveIntensity: 0.25 })
    );
    shield.rotation.set(Math.PI / 2, 0, 0.3);
    shield.position.set(-0.46, 0.56, 0.16);
    const shieldGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), gemMat);
    shieldGem.position.set(-0.46, 0.56, 0.21);
    bodyGroup.add(shield, shieldGem);
  } else if (cls.id === 'runner') {
    // Radiant Aurora Wing Baton with Twin Energy Halos!
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), gemMat);
    core.position.y = 0.86;
    weaponGroup.add(core);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.022, 8, 22), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    halo.position.y = 0.86;
    halo.rotation.x = Math.PI / 3;
    weaponGroup.add(halo);
  } else {
    // Starlight Crescent Wand cradling a glowing orb!
    const moon = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.036, 10, 20, Math.PI * 1.45), goldMat);
    moon.position.y = 0.90;
    moon.rotation.z = 0.5;
    weaponGroup.add(moon);
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 14, 14),
      new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xec4899, emissiveIntensity: 0.8, roughness: 0.1 })
    );
    orb.position.y = 0.90;
    weaponGroup.add(orb);
  }
  bodyGroup.add(weaponGroup);

  // ---- Head, Expressive Anime Face & Gorgeous Hair ----
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.24, 0);
  bodyGroup.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 20), skinMat);
  head.scale.set(1.0, 0.96, 0.96);
  headGroup.add(head);

  // Expressive Multi-Layer Anime Eyes + Catchlights + Rosy Blush!
  const irisColor = isGirl
    ? (cls.id === 'knight' ? 0x3b82f6 : cls.id === 'runner' ? 0x10b981 : 0xa855f7)
    : (cls.id === 'knight' ? 0x2563eb : cls.id === 'runner' ? 0x059669 : 0x7c3aed);
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const irisMat = new THREE.MeshBasicMaterial({ color: irisColor });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const cheekMat = new THREE.MeshBasicMaterial({ color: 0xfda4af, transparent: true, opacity: isGirl ? 0.65 : 0.35 });

  [-0.115, 0.115].forEach((ex, idx) => {
    // Sclera
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(isGirl ? 0.068 : 0.058, 12, 12), eyeWhiteMat);
    sclera.scale.set(1.0, isGirl ? 1.18 : 1.0, 0.45);
    sclera.position.set(ex, 0.01, 0.29);
    headGroup.add(sclera);

    // Colored Iris
    const iris = new THREE.Mesh(new THREE.SphereGeometry(isGirl ? 0.052 : 0.046, 12, 12), irisMat);
    iris.scale.set(1.0, isGirl ? 1.16 : 1.0, 0.45);
    iris.position.set(ex, 0.008, 0.308);
    headGroup.add(iris);

    // Pupil
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), pupilMat);
    pupil.scale.set(1, 1.1, 0.45);
    pupil.position.set(ex, 0.006, 0.32);
    headGroup.add(pupil);

    // Bright Anime Specular Catchlight
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), eyeWhiteMat);
    glint.position.set(ex + 0.02, 0.032, 0.33);
    headGroup.add(glint);

    // Eyelash / Eyebrow arc
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.018, 0.02), pupilMat);
    brow.position.set(ex, isGirl ? 0.09 : 0.088, 0.31);
    brow.rotation.z = isGirl ? (idx === 0 ? 0.14 : -0.14) : (idx === 0 ? -0.1 : 0.1);
    headGroup.add(brow);

    // Soft blush cheek
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), cheekMat);
    cheek.scale.set(1.3, 0.65, 0.35);
    cheek.position.set(ex * 1.55, -0.065, 0.275);
    headGroup.add(cheek);
  });

  // Warm Smile
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.045, 0.011, 8, 12, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0xe11d48 })
  );
  smile.position.set(0, -0.085, 0.315);
  smile.rotation.z = Math.PI;
  headGroup.add(smile);

  // ---- Sculpted Hair & Royal Headpiece ----
  // Base Hair Crown Dome
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.368, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  hairCap.position.y = 0.03;
  headGroup.add(hairCap);

  // Back Hair Volume
  const backHair = new THREE.Mesh(new THREE.SphereGeometry(0.35, 18, 14), hairMat);
  backHair.position.set(0, -0.02, -0.07);
  headGroup.add(backHair);

  if (isGirl) {
    // Sculpted Anime Bangs framing beautiful face
    [-0.22, -0.10, 0.02, 0.13, 0.23].forEach((bx, idx) => {
      const bang = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.26, 8), hairMat);
      bang.position.set(bx, 0.14 - Math.abs(bx) * 0.18, 0.29 - Math.abs(bx) * 0.25);
      bang.rotation.set(0.28, 0, (idx - 2) * -0.16);
      headGroup.add(bang);
    });

    // Long Flowing Radiant Twin-Tails with Golden Star Ribbons!
    [-1, 1].forEach((side) => {
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.028, 8, 14), goldMat);
      tie.position.set(side * 0.34, 0.10, -0.08);
      tie.rotation.y = side * 0.7;
      headGroup.add(tie);

      const tailUpper = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.56, 12), hairMat);
      tailUpper.position.set(side * 0.42, -0.18, -0.14);
      tailUpper.rotation.z = side * 0.32;
      tailUpper.rotation.x = 0.18;
      headGroup.add(tailUpper);

      const tailLower = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.46, 10), hairMat);
      tailLower.position.set(side * 0.50, -0.46, -0.18);
      tailLower.rotation.z = side * 0.18;
      tailLower.rotation.x = 0.24;
      headGroup.add(tailLower);

      // Cute side hair locks framing cheeks
      const sideLock = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.34, 8), hairMat);
      sideLock.position.set(side * 0.29, -0.06, 0.16);
      sideLock.rotation.z = side * 0.12;
      headGroup.add(sideLock);
    });

    // Sparkling Starlight Princess Tiara!
    const tiaraBand = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.022, 8, 24, Math.PI), goldMat);
    tiaraBand.position.set(0, 0.26, 0.10);
    tiaraBand.rotation.x = -0.55;
    headGroup.add(tiaraBand);

    const tiaraJewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), gemMat);
    tiaraJewel.position.set(0, 0.40, 0.24);
    headGroup.add(tiaraJewel);

    [-0.12, 0.12].forEach((tx, idx) => {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.14, 6), goldMat);
      spire.position.set(tx, 0.36, 0.22);
      spire.rotation.z = idx === 0 ? 0.25 : -0.25;
      headGroup.add(spire);
    });
  } else {
    // Handsome Layered Dynamic Anime Spiky Hair!
    const spikes = [
      [0, 0.20, 0.30, 0.45, 0, 0.08, 0.085, 0.24],
      [-0.14, 0.18, 0.28, 0.38, 0, 0.35, 0.08, 0.25],
      [0.14, 0.19, 0.27, 0.38, 0, -0.32, 0.08, 0.25],
      [-0.27, 0.12, 0.16, 0.2, 0, 0.65, 0.085, 0.28],
      [0.27, 0.12, 0.16, 0.2, 0, -0.65, 0.085, 0.28],
      [0, 0.39, 0.08, -0.35, 0, 0.05, 0.11, 0.30],
      [-0.18, 0.36, -0.02, -0.45, 0, 0.5, 0.10, 0.28],
      [0.18, 0.36, -0.02, -0.45, 0, -0.5, 0.10, 0.28],
      [0, 0.28, -0.28, -0.9, 0, 0, 0.12, 0.32],
      [-0.20, 0.14, -0.26, -0.8, 0, 0.4, 0.10, 0.28],
      [0.20, 0.14, -0.26, -0.8, 0, -0.4, 0.10, 0.28]
    ];
    for (const [x, y, z, rx, ry, rz, r, h] of spikes) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), hairMat);
      sp.position.set(x, y, z);
      sp.rotation.set(rx, ry, rz);
      headGroup.add(sp);
    }

    // Sleek Royal Golden Prince Circlet + Glowing Wing Crest (doesn't hide the cool hair!)
    const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.024, 8, 26), goldMat);
    circlet.rotation.x = Math.PI / 2 - 0.12;
    circlet.position.set(0, 0.20, 0.01);
    headGroup.add(circlet);

    const crestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), gemMat);
    crestGem.position.set(0, 0.24, 0.36);
    headGroup.add(crestGem);

    if (cls.id === 'mage') {
      // Floating Arcane Halo Crown for Star Mage Boy!
      const haloCrown = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.022, 8, 22), goldMat);
      haloCrown.rotation.x = Math.PI / 2;
      haloCrown.position.set(0, 0.55, -0.04);
      headGroup.add(haloCrown);
    }
  }

  return group;
}

// =====================================================================
// Egg, 12 Taiwan Spirit Pets & Boss Monsters (Upgraded with Gloss & Halos!)
// =====================================================================
export function buildEggMesh(energy = 0) {
  const group = new THREE.Group();

  const nest = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.18, 12, 24),
    new THREE.MeshStandardMaterial({ color: 0xc28538, roughness: 0.72, metalness: 0.15 })
  );
  nest.rotation.x = Math.PI / 2;
  nest.position.y = 0.16;
  group.add(nest);

  // Golden starlight halo around the nest
  const nestHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.82, 0.022, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.55 })
  );
  nestHalo.rotation.x = Math.PI / 2;
  nestHalo.position.y = 0.12;
  group.add(nestHalo);

  const eggGroup = new THREE.Group();
  eggGroup.name = 'eggPivot';
  eggGroup.position.y = 0.22;
  group.add(eggGroup);

  const eggMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e7,
    roughness: 0.2,
    metalness: 0.12,
    emissive: energy >= 5 ? 0xfbbf24 : 0x7c3aed,
    emissiveIntensity: 0.12 + (energy / 5) * 0.32
  });
  const egg = new THREE.Mesh(new THREE.SphereGeometry(0.56, 26, 22), eggMat);
  egg.scale.set(0.88, 1.18, 0.88);
  egg.position.y = 0.58;
  eggGroup.add(egg);

  const spotColors = [0xff6b9d, 0x38bdf8, 0x4ade80, 0xfbbf24, 0xc084fc];
  for (let i = 0; i < 11; i++) {
    const phi = 0.6 + (i % 4) * 0.42;
    const theta = i * 1.15;
    const r = 0.49;
    const spot = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 10, 10),
      new THREE.MeshStandardMaterial({ color: spotColors[i % spotColors.length], roughness: 0.25, emissive: spotColors[i % spotColors.length], emissiveIntensity: 0.18 })
    );
    spot.position.set(
      Math.sin(phi) * Math.cos(theta) * r * 0.94,
      0.58 + Math.cos(phi) * r * 1.18,
      Math.sin(phi) * Math.sin(theta) * r * 0.94
    );
    spot.scale.set(1, 1, 0.5);
    spot.lookAt(0, 0.58, 0);
    eggGroup.add(spot);
  }

  return group;
}

export function buildPetMesh(petDef) {
  const p = petDef || PETS[0];
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: p.body, roughness: 0.35, metalness: p.rarity === 'UR' ? 0.45 : 0.12 });
  const accMat = new THREE.MeshStandardMaterial({
    color: p.accent,
    roughness: 0.28,
    emissive: p.rarity === 'UR' || p.rarity === 'SSR' ? p.accent : 0x000000,
    emissiveIntensity: p.rarity === 'UR' ? 0.42 : 0.18
  });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.54, 24, 20), bodyMat);
  body.scale.set(1, 0.96, 0.95);
  body.position.y = 0.62;
  group.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 22, 18), bodyMat);
  head.position.set(0, 1.18, 0.1);
  group.add(head);

  if (p.id === 'bear') {
    [-0.11, 0.11].forEach((x, idx) => {
      const vbar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.06), accMat);
      vbar.position.set(x, 0.68, 0.49);
      vbar.rotation.z = idx === 0 ? 0.42 : -0.42;
      group.add(vbar);
    });
  } else {
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 14), accMat);
    belly.scale.set(0.95, 0.9, 0.45);
    belly.position.set(0, 0.58, 0.38);
    group.add(belly);
  }

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const cheekMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
  [-0.14, 0.14].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), eyeMat);
    eye.position.set(ex, 1.24, 0.46);
    group.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), glintMat);
    glint.position.set(ex + 0.022, 1.265, 0.51);
    group.add(glint);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), cheekMat);
    cheek.scale.set(1.2, 0.7, 0.5);
    cheek.position.set(ex * 1.55, 1.12, 0.43);
    group.add(cheek);
  });

  if (p.ear === 'round') {
    [-0.28, 0.28].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 12), bodyMat);
      ear.position.set(ex, 1.54, 0.08);
      group.add(ear);
    });
  } else if (p.ear === 'point') {
    [-0.25, 0.25].forEach((ex, idx) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 8), bodyMat);
      ear.position.set(ex, 1.6, 0.08);
      ear.rotation.z = idx === 0 ? 0.22 : -0.22;
      group.add(ear);
    });
  } else if (p.ear === 'wing') {
    [-0.58, 0.58].forEach((wx, idx) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.32), accMat);
      wing.position.set(wx, 0.72, -0.05);
      wing.rotation.z = idx === 0 ? 0.35 : -0.35;
      group.add(wing);
    });
  } else if (p.ear === 'horn') {
    [-0.18, 0.18].forEach((hx, idx) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.44, 8), accMat);
      horn.position.set(hx, 1.65, 0.05);
      horn.rotation.z = idx === 0 ? 0.25 : -0.25;
      group.add(horn);
    });
  } else if (p.ear === 'shell') {
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.54, 16, 12), accMat);
    shell.scale.set(0.95, 0.9, 0.65);
    shell.position.set(0, 0.66, -0.24);
    group.add(shell);
  } else if (p.ear === 'fin') {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.45, 8), accMat);
    fin.position.set(0, 1.12, -0.45);
    fin.rotation.x = -0.6;
    group.add(fin);
  }

  if (p.rarity === 'SSR' || p.rarity === 'UR') {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.036, 10, 26),
      new THREE.MeshBasicMaterial({ color: p.rarity === 'UR' ? 0xfde047 : 0xc084fc })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 1.88, 0.06);
    group.add(halo);
  }

  return group;
}

function buildMonsterMesh(monsterDef) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: monsterDef.color, roughness: 0.32, metalness: 0.22 });
  const hornMat = new THREE.MeshStandardMaterial({ color: monsterDef.horn, emissive: monsterDef.horn, emissiveIntensity: 0.55 });

  const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.82, 1), mat);
  body.position.y = 1.02;
  g.add(body);

  // Orbiting dark energy ring around boss
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.12, 0.04, 8, 26),
    new THREE.MeshBasicMaterial({ color: monsterDef.horn, transparent: true, opacity: 0.65 })
  );
  ring.position.y = 1.02;
  ring.rotation.x = Math.PI * 0.42;
  ring.name = 'bossRing';
  g.add(ring);

  [-0.38, 0.38].forEach((hx, i) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.58, 8), hornMat);
    horn.position.set(hx, 1.82, 0);
    horn.rotation.z = i === 0 ? 0.34 : -0.34;
    g.add(horn);
  });

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  [-0.25, 0.25].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), eyeMat);
    eye.position.set(ex, 1.14, 0.68);
    g.add(eye);
  });
  return g;
}

// =====================================================================
// Main Full-Screen Three.js 3D Starlight Academy World (VILLAGE|BOOK|BATTLE)
// =====================================================================
export class AcademyScene3D {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.cb = callbacks;
    this.mode = 'VILLAGE';
    this.webglReady = false;
    this.time = 0;

    this.orbitAngle = 0.56;
    this.targetOrbitAngle = 0.56;
    this.isDragging = false;
    this.dragMoved = false;
    this.lastPointerX = 0;

    this.heroTarget = null;
    this.heroWalkCb = null;
    this.stepTimer = 0;

    this.bookRealmIdx = 0;
    this.bookFlip = 0;

    this.spellOrb = null;
    this.spellT = 0;
    this.monsterShake = 0;
    this.impactSparks = [];

    try {
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.2;
      this.webglReady = true;
    } catch (_) {
      this.webglReady = false;
      return;
    }

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x160f3a);
    this.scene.fog = new THREE.FogExp2(0x1e134b, 0.015);

    this.camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 160);
    this.camera.position.set(0, 7.8, 14.2);
    this.camera.lookAt(0, 1.2, 0);

    // Rich Celestial Academy Lighting (Warm Golden Key + Sakura/Cyan Rim Lights!)
    const hemi = new THREE.HemisphereLight(0xfef3c7, 0x3b1d7a, 1.25);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfffbeb, 1.5);
    sun.position.set(10, 18, 12);
    this.scene.add(sun);
    const pinkRim = new THREE.PointLight(0xf472b6, 2.2, 34);
    pinkRim.position.set(-9, 7, -7);
    this.scene.add(pinkRim);
    const cyanRim = new THREE.PointLight(0x38bdf8, 2.0, 34);
    cyanRim.position.set(9, 6, 8);
    this.scene.add(cyanRim);
    const plazaGlow = new THREE.PointLight(0xfde047, 1.6, 16);
    plazaGlow.position.set(0, 3.2, 0);
    this.scene.add(plazaGlow);

    this.buildCelestialSky();

    this.villageGroup = new THREE.Group();
    this.bookGroup = new THREE.Group();
    this.battleGroup = new THREE.Group();
    this.scene.add(this.villageGroup, this.bookGroup, this.battleGroup);

    this.buildingDefs = [
      { id: 'book',   name: '星光競技聖殿', x: 0,    z: -4.6, color: 0x38bdf8, roof: 0x2563eb },
      { id: 'pets',   name: '幻彩神獸水晶屋', x: -4.8, z: -2.0, color: 0xf472b6, roof: 0xdb2777 },
      { id: 'quests', name: '勇者告示鐘樓', x: 4.8,  z: -2.0, color: 0x34d399, roof: 0x059669 },
      { id: 'bank',   name: '黃金星穹銀行', x: -4.4, z: 2.8,  color: 0xfbbf24, roof: 0xd97706 },
      { id: 'safety', name: '聖光守護燈塔', x: 4.4,  z: 2.8,  color: 0xfb7185, roof: 0xe11d48 },
      { id: 'hall',   name: '榮譽星冠殿堂', x: 0,    z: 4.8,  color: 0xc084fc, roof: 0x7c3aed }
    ];
    this.clickableMeshes = [];
    this.buildingAnchors = {};
    this.floatingPetals = null;
    this.satelliteIslets = [];

    this.buildVillageScene();
    this.buildBookScene();
    this.buildBattleScene();

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.bindInteractions();
    this.resize();
    this.setMode('VILLAGE');
  }

  buildCelestialSky() {
    // Twilight Aurora Sky Dome
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(72, 28, 20),
      new THREE.MeshBasicMaterial({ map: makeSkyTexture(), side: THREE.BackSide, fog: false })
    );
    this.scene.add(skyDome);

    // 3 Translucent Glowing Aurora Ribbons overhead
    this.auroraRibbons = [];
    const auroraCols = [0x38bdf8, 0xf472b6, 0xfde047];
    auroraCols.forEach((col, i) => {
      const ribbon = new THREE.Mesh(
        new THREE.TorusGeometry(28 + i * 4, 0.75, 8, 56, Math.PI * 0.9),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.22, side: THREE.DoubleSide, fog: false })
      );
      ribbon.position.set(0, 14 + i * 2.5, -18 - i * 3);
      ribbon.rotation.set(0.35 + i * 0.08, i * 0.45, 0.12 * (i - 1));
      this.scene.add(ribbon);
      this.auroraRibbons.push(ribbon);
    });

    // Radiant Golden Moon & Ringed Magic Planet in the Sky!
    const moonGroup = new THREE.Group();
    moonGroup.position.set(-18, 17, -28);
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(2.6, 22, 18),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, fog: false })
    );
    const moonRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.1, 0.18, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.6, fog: false })
    );
    moonRing.rotation.set(1.25, 0.35, 0.2);
    moonGroup.add(moon, moonRing);
    this.scene.add(moonGroup);

    // 550 Multi-Colored Twinkling Stars
    const geo = new THREE.BufferGeometry();
    const count = 550;
    const pos = new Float32Array(count * 3);
    const cols = new Float32Array(count * 3);
    const palette = [new THREE.Color(0xfef08a), new THREE.Color(0xbae6fd), new THREE.Color(0xfbcfe8), new THREE.Color(0xffffff)];
    for (let i = 0; i < count; i++) {
      const r = 24 + Math.random() * 38;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.55;
      pos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      pos[i * 3 + 1] = 2 + Math.cos(phi) * r * 0.72;
      pos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
      const c = palette[i % palette.length];
      cols[i * 3] = c.r;
      cols[i * 3 + 1] = c.g;
      cols[i * 3 + 2] = c.b;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const mat = new THREE.PointsMaterial({ size: 0.32, vertexColors: true, transparent: true, opacity: 0.92, fog: false });
    this.starPoints = new THREE.Points(geo, mat);
    this.scene.add(this.starPoints);
  }

  buildVillageScene() {
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.22, metalness: 0.78, emissive: 0x92400e, emissiveIntensity: 0.16 });
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, metalness: 0.08 });

    // Multi-Tiered Floating Crystal-Rock Island Base
    const islandTop = new THREE.Mesh(
      new THREE.CylinderGeometry(8.4, 7.6, 1.1, 40),
      new THREE.MeshStandardMaterial({ color: 0x5b3a8e, roughness: 0.65, metalness: 0.15 })
    );
    islandTop.position.y = -0.62;
    this.villageGroup.add(islandTop);

    const islandUnder = new THREE.Mesh(
      new THREE.ConeGeometry(7.5, 4.4, 14),
      new THREE.MeshStandardMaterial({ color: 0x2e1b5b, roughness: 0.75, flatShading: true })
    );
    islandUnder.rotation.x = Math.PI;
    islandUnder.position.y = -3.35;
    this.villageGroup.add(islandUnder);

    // Golden Energy Rim around Floating Island
    const islandTrim = new THREE.Mesh(new THREE.TorusGeometry(8.42, 0.14, 10, 48), goldMat);
    islandTrim.rotation.x = Math.PI / 2;
    islandTrim.position.y = -0.02;
    this.villageGroup.add(islandTrim);

    // Orbiting Satellite Floating Crystal Islets!
    for (let i = 0; i < 4; i++) {
      const islet = new THREE.Group();
      const angle = (i / 4) * Math.PI * 2 + 0.4;
      islet.userData = { baseAngle: angle, radius: 11.4 + (i % 2) * 1.4, baseY: 1.2 + (i % 3) * 0.9 };
      const rock = new THREE.Mesh(
        new THREE.ConeGeometry(0.9, 1.8, 6),
        new THREE.MeshStandardMaterial({ color: 0x4c1d95, flatShading: true })
      );
      rock.rotation.x = Math.PI;
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55, 0),
        new THREE.MeshStandardMaterial({
          color: [0x38bdf8, 0xf472b6, 0xfde047, 0x34d399][i],
          emissive: [0x0284c7, 0xdb2777, 0xd97706, 0x059669][i],
          emissiveIntensity: 0.65,
          roughness: 0.15
        })
      );
      crystal.scale.set(0.7, 1.45, 0.7);
      crystal.position.y = 1.25;
      islet.add(rock, crystal);
      this.villageGroup.add(islet);
      this.satelliteIslets.push(islet);
    }

    // Lush Emerald Lawn Top
    const grass = new THREE.Mesh(
      new THREE.CylinderGeometry(8.32, 8.38, 0.22, 40),
      new THREE.MeshStandardMaterial({ color: 0x16a374, roughness: 0.68 })
    );
    grass.position.y = -0.04;
    this.villageGroup.add(grass);

    // Classic Red-Gold Athletic Running Track Ring!
    const track = new THREE.Mesh(
      new THREE.RingGeometry(2.75, 3.72, 44),
      new THREE.MeshStandardMaterial({ color: 0xe06d3b, roughness: 0.58, side: THREE.DoubleSide })
    );
    track.rotation.x = -Math.PI / 2;
    track.position.y = 0.085;
    this.villageGroup.add(track);

    // White Track Lane Lines
    [3.08, 3.40].forEach((r) => {
      const lane = new THREE.Mesh(
        new THREE.RingGeometry(r - 0.02, r + 0.02, 44),
        new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
      );
      lane.rotation.x = -Math.PI / 2;
      lane.position.y = 0.092;
      this.villageGroup.add(lane);
    });

    // Grand Marble & Gold Star Mosaic Central Plaza!
    const plaza = new THREE.Mesh(
      new THREE.CircleGeometry(2.74, 40),
      new THREE.MeshStandardMaterial({ map: makePlazaMosaicTexture(), roughness: 0.35, metalness: 0.15 })
    );
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.y = 0.095;
    this.villageGroup.add(plaza);

    // Glowing Rotating Sacred Magic Circle on Plaza!
    this.plazaRune = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 4.6),
      new THREE.MeshBasicMaterial({ map: makeRuneCircleTexture('#fde047'), transparent: true, opacity: 0.75, depthWrite: false })
    );
    this.plazaRune.rotation.x = -Math.PI / 2;
    this.plazaRune.position.y = 0.11;
    this.villageGroup.add(this.plazaRune);

    // Glowing Marble Walkways from Plaza to all 6 Pavilions + Golden Fairy Lanterns!
    const lanternMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (const b of this.buildingDefs) {
      const len = Math.hypot(b.x, b.z) - 2.6;
      const path = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.04, len),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 })
      );
      const midX = b.x * 0.56;
      const midZ = b.z * 0.56;
      path.position.set(midX, 0.08, midZ);
      path.lookAt(b.x, 0.08, b.z);
      this.villageGroup.add(path);

      // Pair of fairy street lanterns flanking each path
      const ang = Math.atan2(b.z, b.x);
      [-0.68, 0.68].forEach((offset) => {
        const lx = Math.cos(ang) * 3.9 - Math.sin(ang) * offset;
        const lz = Math.sin(ang) * 3.9 + Math.cos(ang) * offset;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.95, 8), goldMat);
        pole.position.set(lx, 0.52, lz);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), lanternMat);
        lamp.position.set(lx, 1.04, lz);
        this.villageGroup.add(pole, lamp);
      });
    }

    // Golden Perimeter Balustrade Posts with Glowing Pearls
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const px = Math.cos(a) * 8.02;
      const pz = Math.sin(a) * 8.02;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.48, 8), marbleMat);
      post.position.set(px, 0.30, pz);
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), goldMat);
      pearl.position.set(px, 0.58, pz);
      this.villageGroup.add(post, pearl);
    }

    // Lush Sakura Cherry-Blossom & Starlight Crystal Trees!
    const treeAngles = [0.46, 1.08, 2.06, 2.68, 3.68, 4.22, 5.20, 5.82];
    const sakuraCols = [0xf9a8d4, 0xfbcfe8, 0xf472b6, 0xc4b5fd];
    treeAngles.forEach((a, idx) => {
      const tx = Math.cos(a) * 6.95;
      const tz = Math.sin(a) * 6.95;
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.22, 1.15, 8),
        new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.8 })
      );
      trunk.position.set(tx, 0.58, tz);
      this.villageGroup.add(trunk);

      const canopyMat = new THREE.MeshStandardMaterial({
        color: sakuraCols[idx % sakuraCols.length],
        emissive: sakuraCols[idx % sakuraCols.length],
        emissiveIntensity: 0.16,
        roughness: 0.5
      });
      // Triple cloud-blossom crown!
      [[0, 1.55, 0, 0.72], [-0.42, 1.32, 0.22, 0.5], [0.38, 1.36, -0.24, 0.52]].forEach(([ox, oy, oz, r]) => {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), canopyMat);
        puff.position.set(tx + ox, oy, tz + oz);
        this.villageGroup.add(puff);
      });
    });

    // Floating Golden Fireflies / Sakura Petals drifting gently across campus!
    const pGeo = new THREE.BufferGeometry();
    const pCount = 120;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 15;
      pPos[i * 3 + 1] = 0.5 + Math.random() * 5.2;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 15;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    this.floatingPetals = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: 0xfef08a, size: 0.18, transparent: true, opacity: 0.85 })
    );
    this.villageGroup.add(this.floatingPetals);

    // 6 Grand Architectural Magic Pavilions!
    for (const b of this.buildingDefs) {
      const bg = this.buildGrandPavilion(b, goldMat, marbleMat);
      bg.position.set(b.x, 0.08, b.z);
      bg.lookAt(0, 0.08, 0);
      this.villageGroup.add(bg);
      this.buildingAnchors[b.id] = { x: b.x * 0.62, z: b.z * 0.62, group: bg };
    }

    // Hero + Companion Pet/Egg in Village (facing initial camera at C-position!)
    this.villageHero = buildHeroMesh('knight', 'boy');
    this.villageHero.position.set(0.15, 0.1, 0.45);
    this.villageHero.rotation.y = 0.56;
    this.villageGroup.add(this.villageHero);

    this.villageCompanion = buildEggMesh(2);
    this.villageCompanion.scale.setScalar(0.68);
    this.villageCompanion.position.set(-1.35, 0.1, 0.9);
    this.villageGroup.add(this.villageCompanion);
  }

  buildGrandPavilion(b, goldMat, marbleMat) {
    const bg = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.34, metalness: 0.18 });
    const roofMat = new THREE.MeshStandardMaterial({
      color: b.roof,
      roughness: 0.25,
      metalness: 0.35,
      emissive: b.roof,
      emissiveIntensity: 0.26
    });
    const addClick = (mesh) => {
      mesh.userData.buildingId = b.id;
      this.clickableMeshes.push(mesh);
      bg.add(mesh);
    };

    // Two-tier Marble & Gold Pedestal
    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.54, 0.20, 20), marbleMat);
    base1.position.y = 0.10;
    const base2 = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.32, 0.16, 20), goldMat);
    base2.position.y = 0.24;
    addClick(base1);
    bg.add(base2);

    // Ornate Columns around pavilion
    const colCount = b.id === 'bank' || b.id === 'book' ? 6 : 4;
    for (let i = 0; i < colCount; i++) {
      const a = (i / colCount) * Math.PI * 2 + Math.PI / colCount;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.10, 1.35, 10), marbleMat);
      col.position.set(Math.cos(a) * 1.02, 0.98, Math.sin(a) * 1.02);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.10, 0.10, 10), goldMat);
      cap.position.set(Math.cos(a) * 1.02, 1.66, Math.sin(a) * 1.02);
      bg.add(col, cap);
    }

    if (b.id === 'book') {
      // 🏟️ Grand Starlight Colosseum Gate
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.94, 1.32, 16), bodyMat);
      core.position.y = 0.98;
      addClick(core);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.06, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), roofMat);
      dome.position.y = 1.65;
      addClick(dome);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.06, 10, 28), goldMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 1.68;
      bg.add(ring);
    } else if (b.id === 'pets') {
      // 🥚 Translucent Crystal Conservatory Dome
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0xf9a8d4,
        emissive: 0xec4899,
        emissiveIntensity: 0.28,
        roughness: 0.12,
        metalness: 0.2,
        transparent: true,
        opacity: 0.78
      });
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.96, 1.12, 16), glassMat);
      wall.position.y = 0.88;
      addClick(wall);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.08, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), roofMat);
      dome.position.y = 1.44;
      addClick(dome);
      const rib1 = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.04, 8, 24, Math.PI), goldMat);
      rib1.position.y = 1.44;
      const rib2 = rib1.clone();
      rib2.rotation.y = Math.PI / 2;
      bg.add(rib1, rib2);
    } else if (b.id === 'quests') {
      // 📜 Fairy-Tale Heraldic Clock Tower
      const tower = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.56, 1.22), bodyMat);
      tower.position.y = 1.1;
      addClick(tower);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(1.05, 1.28, 4), roofMat);
      spire.position.y = 2.52;
      spire.rotation.y = Math.PI / 4;
      addClick(spire);
      const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 16), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      clock.rotation.x = Math.PI / 2;
      clock.position.set(0, 1.42, 0.62);
      bg.add(clock);
    } else if (b.id === 'bank') {
      // 🏦 Imperial Golden Treasury Temple
      const vault = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.92, 1.3, 16), marbleMat);
      vault.position.y = 0.96;
      addClick(vault);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.98, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), goldMat);
      dome.position.y = 1.62;
      addClick(dome);
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.1, 18), goldMat);
      coin.rotation.x = Math.PI / 2;
      coin.position.y = 2.92;
      coin.name = 'beacon';
      bg.add(coin);
      return bg;
    } else if (b.id === 'safety') {
      // 🛡️ Radiant Spiral Crystal Lighthouse
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.92, 1.85, 14), marbleMat);
      shaft.position.y = 1.22;
      addClick(shaft);
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.82, 0.42, 14), bodyMat);
      stripe.position.y = 1.12;
      bg.add(stripe);
      const lanternRoom = new THREE.Mesh(
        new THREE.CylinderGeometry(0.56, 0.56, 0.44, 12),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      lanternRoom.position.y = 2.32;
      addClick(lanternRoom);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.78, 0.68, 12), roofMat);
      roof.position.y = 2.86;
      addClick(roof);
    } else {
      // 🏆 Majestic Royal Crown Palace (Hall)
      const hall = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 1.04, 1.38, 8), bodyMat);
      hall.position.y = 1.0;
      addClick(hall);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.24, 1.15, 8), roofMat);
      roof.position.y = 2.26;
      addClick(roof);
      const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 10, 20), goldMat);
      crownRing.rotation.x = Math.PI / 2;
      crownRing.position.y = 3.12;
      crownRing.name = 'beacon';
      bg.add(crownRing);
      return bg;
    }

    // Floating Glowing Starlight Crystal Beacon above pavilion!
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 0.85, roughness: 0.15 })
    );
    gem.position.y = b.id === 'quests' || b.id === 'safety' ? 3.55 : 3.05;
    gem.name = 'beacon';
    bg.add(gem);
    return bg;
  }

  buildBookScene() {
    this.bookPivot = new THREE.Group();
    this.bookPivot.position.set(0, 0.45, 0);
    this.bookGroup.add(this.bookPivot);

    const coverMat = new THREE.MeshStandardMaterial({ color: 0x3b0764, roughness: 0.3, metalness: 0.35 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.22, metalness: 0.8 });
    const pageMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.62 });

    const leftCover = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.20, 4.6), coverMat);
    leftCover.position.set(-1.82, 0, 0);
    leftCover.rotation.z = -0.14;
    this.bookPivot.add(leftCover);

    const leftPage = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.26, 4.25), pageMat);
    leftPage.position.set(-1.7, 0.16, 0);
    leftPage.rotation.z = -0.14;
    this.bookPivot.add(leftPage);

    const rightCover = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.20, 4.6), coverMat);
    rightCover.position.set(1.82, 0, 0);
    rightCover.rotation.z = 0.14;
    this.bookPivot.add(rightCover);

    const rightPage = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.26, 4.25), pageMat);
    rightPage.position.set(1.7, 0.16, 0);
    rightPage.rotation.z = 0.14;
    this.bookPivot.add(rightPage);

    // Golden Spine & Hovering Constellation Halo
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 4.65, 14), goldMat);
    spine.rotation.x = Math.PI / 2;
    spine.position.set(0, -0.12, 0);
    this.bookPivot.add(spine);

    this.turnPagePivot = new THREE.Group();
    this.turnPagePivot.position.set(0, 0.28, 0);
    const turnLeaf = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.05, 4.15), pageMat);
    turnLeaf.position.set(1.6, 0, 0);
    this.turnPagePivot.add(turnLeaf);
    this.turnPagePivot.visible = false;
    this.bookPivot.add(this.turnPagePivot);

    this.bookDiorama = new THREE.Group();
    this.bookDiorama.position.set(0, 0.52, 0);
    this.bookPivot.add(this.bookDiorama);
    this.rebuildBookDiorama(0);
  }

  rebuildBookDiorama(realmIdx) {
    while (this.bookDiorama.children.length) this.bookDiorama.remove(this.bookDiorama.children[0]);
    const r = REALMS[realmIdx] || REALMS[0];
    const accentMat = new THREE.MeshStandardMaterial({ color: r.hex, emissive: r.hex, emissiveIntensity: 0.48, roughness: 0.22, metalness: 0.25 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.22, metalness: 0.8 });

    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.055, 10, 32), goldMat);
    ring.rotation.x = Math.PI / 2;
    this.bookDiorama.add(ring);

    const innerRune = new THREE.Mesh(
      new THREE.PlaneGeometry(2.9, 2.9),
      new THREE.MeshBasicMaterial({ map: makeRuneCircleTexture(r.color), transparent: true, opacity: 0.72, depthWrite: false })
    );
    innerRune.rotation.x = -Math.PI / 2;
    innerRune.position.y = 0.02;
    this.bookDiorama.add(innerRune);

    if (r.id === 'fitness') {
      const oval = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.18, 12, 30), new THREE.MeshStandardMaterial({ color: 0xea580c }));
      oval.rotation.x = Math.PI / 2;
      oval.scale.set(1.3, 0.78, 1);
      this.bookDiorama.add(oval);
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), accentMat);
      star.position.y = 1.22;
      this.bookDiorama.add(star);
    } else if (r.id === 'balls') {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.62, 22, 20), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 }));
      ball.position.set(-0.42, 1.05, 0);
      this.bookDiorama.add(ball);
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.075, 10, 24), goldMat);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.set(0.75, 1.4, 0);
      this.bookDiorama.add(hoop);
    } else if (r.id === 'nutrition') {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 0.98, 0.16, 26), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      plate.position.y = 0.24;
      this.bookDiorama.add(plate);
      [0x22c55e, 0xef4444, 0xfbbf24, 0x38bdf8].forEach((c, idx) => {
        const food = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), new THREE.MeshStandardMaterial({ color: c, roughness: 0.3 }));
        const a = (idx / 4) * Math.PI * 2;
        food.position.set(Math.cos(a) * 0.54, 0.58, Math.sin(a) * 0.54);
        this.bookDiorama.add(food);
      });
    } else if (r.id === 'safety') {
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.45, 0.3), accentMat);
      vBar.position.y = 1.18;
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.42, 0.3), accentMat);
      hBar.position.y = 1.18;
      this.bookDiorama.add(vBar, hBar);
    } else {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.88, 0), accentMat);
      crystal.position.y = 1.25;
      const halo = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.04, 8, 26), goldMat);
      halo.position.y = 1.25;
      halo.rotation.x = Math.PI / 3;
      this.bookDiorama.add(crystal, halo);
    }
  }

  buildBattleScene() {
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.22, metalness: 0.78 });
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.38 });

    const arena = new THREE.Mesh(
      new THREE.CylinderGeometry(6.2, 5.2, 0.65, 36),
      new THREE.MeshStandardMaterial({ color: 0x2e1f6e, roughness: 0.55, metalness: 0.15 })
    );
    arena.position.y = -0.32;
    this.battleGroup.add(arena);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(6.18, 0.12, 10, 44), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.0;
    this.battleGroup.add(rim);

    // Glowing Arcane Duel Circle on Arena Floor!
    this.battleRune = new THREE.Mesh(
      new THREE.PlaneGeometry(8.2, 8.2),
      new THREE.MeshBasicMaterial({ map: makeRuneCircleTexture('#38bdf8'), transparent: true, opacity: 0.68, depthWrite: false })
    );
    this.battleRune.rotation.x = -Math.PI / 2;
    this.battleRune.position.y = 0.03;
    this.battleGroup.add(this.battleRune);

    // 4 Floating Starlight Obelisk Pillars around Arena Back!
    [-4.8, -2.2, 2.2, 4.8].forEach((px, i) => {
      const pz = -3.8 - (i === 1 || i === 2 ? 0.9 : 0);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 3.2, 10), marbleMat);
      pillar.position.set(px, 1.6, pz);
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 0),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.7 })
      );
      crystal.position.set(px, 3.55, pz);
      this.battleGroup.add(pillar, crystal);
    });

    this.battleHero = buildHeroMesh('knight', 'boy');
    this.battleHero.position.set(-2.5, 0, 0.5);
    this.battleHero.rotation.y = Math.PI * 0.42;
    this.battleGroup.add(this.battleHero);

    this.battleMonster = buildMonsterMesh(REALMS[0].monster);
    this.battleMonster.position.set(2.4, 0, -0.2);
    this.battleMonster.rotation.y = -Math.PI * 0.45;
    this.battleGroup.add(this.battleMonster);

    this.spellOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    this.spellOrb.visible = false;
    this.battleGroup.add(this.spellOrb);
  }

  syncHeroAppearance(heroClass, activePetId, eggEnergy, gender = 'boy') {
    if (!this.webglReady) return;
    const pos = this.villageHero.position.clone();
    const rotY = this.villageHero.rotation.y;
    this.villageGroup.remove(this.villageHero);
    this.villageHero = buildHeroMesh(heroClass, gender);
    this.villageHero.position.copy(pos);
    this.villageHero.rotation.y = rotY;
    this.villageGroup.add(this.villageHero);

    const cPos = this.villageCompanion.position.clone();
    this.villageGroup.remove(this.villageCompanion);
    const petDef = activePetId ? PETS.find((p) => p.id === activePetId) : null;
    this.villageCompanion = petDef ? buildPetMesh(petDef) : buildEggMesh(eggEnergy);
    this.villageCompanion.scale.setScalar(petDef ? 0.62 : 0.68);
    this.villageCompanion.position.copy(cPos);
    this.villageGroup.add(this.villageCompanion);

    this.battleGroup.remove(this.battleHero);
    this.battleHero = buildHeroMesh(heroClass, gender);
    this.battleHero.position.set(-2.5, 0, 0.5);
    this.battleHero.rotation.y = Math.PI * 0.42;
    this.battleGroup.add(this.battleHero);
  }

  setMode(mode, realmId = null) {
    this.mode = mode;
    if (!this.webglReady) return;
    this.villageGroup.visible = mode === 'VILLAGE';
    this.bookGroup.visible = mode === 'BOOK';
    this.battleGroup.visible = mode === 'BATTLE';

    if (mode === 'BOOK' && realmId) {
      const idx = REALMS.findIndex((r) => r.id === realmId);
      if (idx >= 0) this.flipBookTo(idx);
    }
    if (mode === 'BATTLE' && realmId) {
      const r = REALMS.find((x) => x.id === realmId) || REALMS[0];
      this.battleGroup.remove(this.battleMonster);
      this.battleMonster = buildMonsterMesh(r.monster);
      this.battleMonster.position.set(2.4, 0, -0.2);
      this.battleMonster.rotation.y = -Math.PI * 0.45;
      this.battleGroup.add(this.battleMonster);
    }
  }

  flipBookTo(realmIdx) {
    if (!this.webglReady) return;
    this.bookRealmIdx = realmIdx;
    this.bookFlip = 0.001;
    this.turnPagePivot.visible = true;
    this.rebuildBookDiorama(realmIdx);
  }

  walkHeroTo(buildingId, onArrive) {
    if (!this.webglReady || this.mode !== 'VILLAGE') {
      onArrive?.();
      return;
    }
    const anchor = this.buildingAnchors[buildingId];
    if (!anchor) {
      onArrive?.();
      return;
    }
    this.heroTarget = new THREE.Vector3(anchor.x, 0.1, anchor.z);
    this.heroWalkCb = onArrive;
  }

  triggerSpell(isCorrect) {
    if (!this.webglReady || this.mode !== 'BATTLE') return;
    this.spellOrb.visible = true;
    this.spellOrb.material.color.setHex(isCorrect ? 0xfde047 : 0xfb7185);
    this.spellT = 0.001;
    this.spellForward = isCorrect;
  }

  bindInteractions() {
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.mode !== 'VILLAGE') return;
      this.isDragging = true;
      this.dragMoved = false;
      this.lastPointerX = e.clientX;
    });
    window.addEventListener('pointermove', (e) => {
      if (!this.isDragging || this.mode !== 'VILLAGE') return;
      const dx = e.clientX - this.lastPointerX;
      if (Math.abs(dx) > 4) this.dragMoved = true;
      this.targetOrbitAngle -= dx * 0.006;
      this.lastPointerX = e.clientX;
    });
    window.addEventListener('pointerup', (e) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      if (!this.dragMoved && this.mode === 'VILLAGE') {
        const rect = this.canvas.getBoundingClientRect();
        this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const hits = this.raycaster.intersectObjects(this.clickableMeshes, false);
        if (hits.length > 0 && hits[0].object.userData.buildingId) {
          this.cb.onBuildingClick?.(hits[0].object.userData.buildingId);
        }
      }
    });
  }

  resize() {
    if (!this.webglReady) return;
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 800;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  render(dt) {
    if (!this.webglReady) return;
    this.time += dt;
    this.starPoints.rotation.y += dt * 0.022;

    if (this.auroraRibbons) {
      this.auroraRibbons.forEach((rb, i) => {
        rb.rotation.z = 0.12 * (i - 1) + Math.sin(this.time * 0.4 + i) * 0.06;
      });
    }

    if (this.mode === 'VILLAGE') {
      this.orbitAngle += (this.targetOrbitAngle - this.orbitAngle) * Math.min(1, dt * 8);
      const radius = window.innerWidth < 700 ? 17.6 : 14.2;
      this.camera.position.set(Math.sin(this.orbitAngle) * radius, 7.8, Math.cos(this.orbitAngle) * radius);
      this.camera.lookAt(0, 1.2, 0);

      if (this.plazaRune) this.plazaRune.rotation.z += dt * 0.22;
      if (this.floatingPetals) {
        this.floatingPetals.rotation.y += dt * 0.08;
        this.floatingPetals.position.y = Math.sin(this.time * 1.1) * 0.22;
      }

      // Orbit satellite floating crystal islets!
      this.satelliteIslets.forEach((islet, i) => {
        const { baseAngle, radius: rad, baseY } = islet.userData;
        const a = baseAngle + this.time * 0.12;
        islet.position.set(Math.cos(a) * rad, baseY + Math.sin(this.time * 1.4 + i) * 0.35, Math.sin(a) * rad);
        islet.rotation.y += dt * 0.5;
      });

      // Animate building beacons
      for (const id of Object.keys(this.buildingAnchors)) {
        const beacon = this.buildingAnchors[id].group.getObjectByName('beacon');
        if (beacon) {
          beacon.rotation.y += dt * 2.1;
          beacon.position.y += Math.sin(this.time * 3 + id.length) * 0.003;
        }
      }

      // Animate hero cape & walking
      const cape = this.villageHero.getObjectByName('heroCape');
      if (cape) cape.rotation.x = Math.sin(this.time * 4.2) * 0.09;

      if (this.heroTarget) {
        const dx = this.heroTarget.x - this.villageHero.position.x;
        const dz = this.heroTarget.z - this.villageHero.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.25) {
          this.heroTarget = null;
          const cb = this.heroWalkCb;
          this.heroWalkCb = null;
          cb?.();
        } else {
          const speed = 7.4 * dt;
          this.villageHero.position.x += (dx / dist) * Math.min(dist, speed);
          this.villageHero.position.z += (dz / dist) * Math.min(dist, speed);
          this.villageHero.rotation.y = Math.atan2(dx, dz);
          const bg = this.villageHero.getObjectByName('bodyGroup');
          if (bg) bg.position.y = Math.abs(Math.sin(this.time * 16)) * 0.22;
          this.stepTimer += dt;
          if (this.stepTimer > 0.18) {
            this.stepTimer = 0;
            this.cb.onFootstep?.();
          }
        }
      } else {
        const bg = this.villageHero.getObjectByName('bodyGroup');
        if (bg) bg.position.y = Math.sin(this.time * 3) * 0.05;
      }

      const targetCx = this.villageHero.position.x - 1.22;
      const targetCz = this.villageHero.position.z + 0.55;
      this.villageCompanion.position.x += (targetCx - this.villageCompanion.position.x) * Math.min(1, dt * 3.5);
      this.villageCompanion.position.z += (targetCz - this.villageCompanion.position.z) * Math.min(1, dt * 3.5);
      this.villageCompanion.rotation.y = Math.sin(this.time * 1.5) * 0.4;
    } else if (this.mode === 'BOOK') {
      this.camera.position.set(0, 5.2, 7.6);
      this.camera.lookAt(0, 0.9, 0);
      this.bookPivot.position.y = 0.45 + Math.sin(this.time * 2.2) * 0.1;
      this.bookDiorama.rotation.y += dt * 0.7;
      if (this.bookFlip > 0) {
        this.bookFlip += dt * 2.8;
        this.turnPagePivot.rotation.z = Math.min(Math.PI, this.bookFlip * Math.PI);
        if (this.bookFlip >= 1) {
          this.bookFlip = 0;
          this.turnPagePivot.visible = false;
        }
      }
    } else if (this.mode === 'BATTLE') {
      this.camera.position.set(0, 3.6, 8.8);
      this.camera.lookAt(0, 1.15, 0);
      if (this.battleRune) this.battleRune.rotation.z -= dt * 0.35;
      this.battleHero.position.y = Math.sin(this.time * 3.5) * 0.06;
      const bCape = this.battleHero.getObjectByName('heroCape');
      if (bCape) bCape.rotation.x = Math.sin(this.time * 5) * 0.1;
      this.battleMonster.position.y = Math.sin(this.time * 2.8) * 0.12;
      const bRing = this.battleMonster.getObjectByName('bossRing');
      if (bRing) bRing.rotation.z += dt * 2.2;

      if (this.monsterShake > 0) {
        this.monsterShake = Math.max(0, this.monsterShake - dt * 3);
        this.battleMonster.position.x = 2.4 + Math.sin(this.time * 55) * 0.25 * this.monsterShake;
      } else {
        this.battleMonster.position.x = 2.4;
      }

      if (this.spellT > 0) {
        this.spellT += dt * 2.8;
        const u = Math.min(1, this.spellT);
        const sx = this.spellForward ? -2.0 : 2.1;
        const ex = this.spellForward ? 2.2 : -2.1;
        this.spellOrb.position.set(sx + (ex - sx) * u, 1.2 + Math.sin(u * Math.PI) * 1.15, 0.2);
        if (this.spellT >= 1) {
          this.spellT = 0;
          this.spellOrb.visible = false;
          if (this.spellForward) this.monsterShake = 1;
        }
      }
    }

    this.renderer.render(this.scene, this.camera);
  }
}

// =====================================================================
// Embedded 360° Interactive Turntable (Supports Eggs, Pets AND Heroes!)
// =====================================================================
export class PetTurntable3D {
  constructor(canvas, width = 320, height = 220) {
    this.canvas = canvas;
    this.ready = false;
    this.rotY = 0.25;
    this.zoom = 3.2;
    this.dragging = false;
    this.lastX = 0;
    this.time = 0;

    try {
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(width, height, false);
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.2;
      this.ready = true;
    } catch (_) {
      return;
    }

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 30);
    this.camera.position.set(0, 1.35, this.zoom);
    this.camera.lookAt(0, 0.88, 0);

    this.scene.add(new THREE.HemisphereLight(0xfffbeb, 0x4c1d95, 1.35));
    const dir = new THREE.DirectionalLight(0xfffbeb, 1.4);
    dir.position.set(3, 5, 4);
    this.scene.add(dir);
    const pink = new THREE.PointLight(0xf472b6, 1.5, 12);
    pink.position.set(-3, 2, 2);
    this.scene.add(pink);

    this.pivot = new THREE.Group();
    this.scene.add(this.pivot);

    canvas.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.lastX = e.clientX;
    });
    window.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      this.rotY += (e.clientX - this.lastX) * 0.015;
      this.lastX = e.clientX;
    });
    window.addEventListener('pointerup', () => (this.dragging = false));
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.zoom = Math.max(2.1, Math.min(4.6, this.zoom + e.deltaY * 0.002));
      this.camera.position.z = this.zoom;
    }, { passive: false });
  }

  showEgg(energy) {
    if (!this.ready) return;
    while (this.pivot.children.length) this.pivot.remove(this.pivot.children[0]);
    this.currentEnergy = energy;
    this.isEgg = true;
    this.zoom = 3.1;
    this.camera.position.set(0, 1.25, this.zoom);
    this.camera.lookAt(0, 0.75, 0);
    this.pivot.add(buildEggMesh(energy));
  }

  showPet(petDef) {
    if (!this.ready) return;
    while (this.pivot.children.length) this.pivot.remove(this.pivot.children[0]);
    this.isEgg = false;
    this.zoom = 3.2;
    this.camera.position.set(0, 1.35, this.zoom);
    this.camera.lookAt(0, 0.9, 0);
    this.pivot.add(buildPetMesh(petDef));
  }

  showHero(classId, gender) {
    if (!this.ready) return;
    while (this.pivot.children.length) this.pivot.remove(this.pivot.children[0]);
    this.isEgg = false;
    this.zoom = 3.15;
    this.camera.position.set(0, 1.32, this.zoom);
    this.camera.lookAt(0, 0.92, 0);
    // Glowing golden pedestal under hero in creator!
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.85, 0.14, 24),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.72 })
    );
    ped.position.y = -0.07;
    this.pivot.add(ped, buildHeroMesh(classId, gender));
  }

  render(dt) {
    if (!this.ready) return;
    this.time += dt;
    if (!this.dragging) this.rotY += dt * 0.65;
    this.pivot.rotation.y = this.rotY;
    if (this.isEgg) {
      const wobble = (this.currentEnergy || 0) >= 5 ? 0.16 : 0.04;
      this.pivot.rotation.z = Math.sin(this.time * 7) * wobble;
    } else {
      this.pivot.rotation.z = 0;
      this.pivot.position.y = Math.sin(this.time * 3) * 0.05;
    }
    this.renderer.render(this.scene, this.camera);
  }
}

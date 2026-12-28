import * as THREE from '../vendor/three.module.min.js';
import { HERO_CLASSES, PETS, REALMS } from './curriculum.js';

// Shared 3D Procedural Builders (Hero, Egg, 12 Taiwan Spirit Pets, Monsters)
export function buildHeroMesh(classId = 'knight') {
  const cls = HERO_CLASSES.find((c) => c.id === classId) || HERO_CLASSES[0];
  const group = new THREE.Group();

  // Soft shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.55, 20),
    new THREE.MeshBasicMaterial({ color: 0x09071a, transparent: true, opacity: 0.35 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'bodyGroup';
  group.add(bodyGroup);

  // Tunic / Torso
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.38, 0.62, 14),
    new THREE.MeshStandardMaterial({ color: cls.primary, roughness: 0.45, metalness: 0.12 })
  );
  torso.position.y = 0.56;
  bodyGroup.add(torso);

  // Glowing belt
  const belt = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.05, 8, 18),
    new THREE.MeshStandardMaterial({ color: cls.accent, emissive: cls.accent, emissiveIntensity: 0.35 })
  );
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.46;
  bodyGroup.add(belt);

  // Cape on back
  const cape = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.58, 0.07),
    new THREE.MeshStandardMaterial({ color: cls.cape, roughness: 0.6 })
  );
  cape.position.set(0, 0.58, -0.26);
  cape.rotation.x = 0.18;
  bodyGroup.add(cape);

  // Head
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 18, 16),
    new THREE.MeshStandardMaterial({ color: 0xffe0bd, roughness: 0.5 })
  );
  head.position.y = 1.16;
  bodyGroup.add(head);

  // Eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e1b4b });
  [-0.12, 0.12].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), eyeMat);
    eye.position.set(ex, 1.18, 0.31);
    bodyGroup.add(eye);
  });

  // Class headgear / prop
  if (cls.id === 'knight') {
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.39, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: 0x93c5fd, metalness: 0.45, roughness: 0.3 })
    );
    helm.position.y = 1.2;
    bodyGroup.add(helm);
    const plume = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.34, 10),
      new THREE.MeshStandardMaterial({ color: cls.accent, emissive: cls.accent, emissiveIntensity: 0.25 })
    );
    plume.position.set(0, 1.66, -0.04);
    bodyGroup.add(plume);
  } else if (cls.id === 'runner') {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.06, 8, 20),
      new THREE.MeshStandardMaterial({ color: cls.accent, emissive: cls.accent, emissiveIntensity: 0.4 })
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = 1.32;
    bodyGroup.add(band);
  } else {
    // Wizard hat with glowing star brim!
    const hat = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 0.65, 14),
      new THREE.MeshStandardMaterial({ color: cls.primary, roughness: 0.4 })
    );
    hat.position.y = 1.72;
    bodyGroup.add(hat);
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.52, 0.52, 0.05, 18),
      new THREE.MeshStandardMaterial({ color: cls.accent })
    );
    brim.position.y = 1.44;
    bodyGroup.add(brim);
  }

  // Little boots
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
  [-0.14, 0.14].forEach((lx) => {
    const boot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), bootMat);
    boot.position.set(lx, 0.14, 0.04);
    bodyGroup.add(boot);
  });

  return group;
}

export function buildEggMesh(energy = 0) {
  const group = new THREE.Group();

  // Woven golden nest
  const nest = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.18, 10, 22),
    new THREE.MeshStandardMaterial({ color: 0xb47b3a, roughness: 0.85 })
  );
  nest.rotation.x = Math.PI / 2;
  nest.position.y = 0.16;
  group.add(nest);

  const eggGroup = new THREE.Group();
  eggGroup.name = 'eggPivot';
  eggGroup.position.y = 0.22;
  group.add(eggGroup);

  // Pear-shaped glossy egg
  const eggMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e7,
    roughness: 0.28,
    metalness: 0.06,
    emissive: energy >= 5 ? 0xfbbf24 : 0x7c3aed,
    emissiveIntensity: 0.08 + (energy / 5) * 0.25
  });
  const egg = new THREE.Mesh(new THREE.SphereGeometry(0.56, 24, 20), eggMat);
  egg.scale.set(0.88, 1.18, 0.88);
  egg.position.y = 0.58;
  eggGroup.add(egg);

  // Colorful magical pastel speckles around the egg!
  const spotColors = [0xff6b9d, 0x38bdf8, 0x4ade80, 0xfbbf24, 0xc084fc];
  for (let i = 0; i < 11; i++) {
    const phi = 0.6 + (i % 4) * 0.42;
    const theta = i * 1.15;
    const r = 0.49;
    const spot = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 10, 10),
      new THREE.MeshStandardMaterial({ color: spotColors[i % spotColors.length], roughness: 0.35 })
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

  // Chubby plush body
  const bodyMat = new THREE.MeshStandardMaterial({ color: p.body, roughness: 0.42, metalness: p.rarity === 'UR' ? 0.35 : 0.08 });
  const accMat = new THREE.MeshStandardMaterial({ color: p.accent, roughness: 0.35, emissive: p.rarity === 'UR' ? p.accent : 0x000000, emissiveIntensity: p.rarity === 'UR' ? 0.3 : 0 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.54, 22, 18), bodyMat);
  body.scale.set(1, 0.96, 0.95);
  body.position.y = 0.62;
  group.add(body);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), bodyMat);
  head.position.set(0, 1.18, 0.1);
  group.add(head);

  // Belly patch or Formosan Black Bear white V!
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

  // Cute eyes & blush cheeks
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const cheekMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
  [-0.14, 0.14].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), eyeMat);
    eye.position.set(ex, 1.24, 0.46);
    group.add(eye);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), cheekMat);
    cheek.scale.set(1.2, 0.7, 0.5);
    cheek.position.set(ex * 1.55, 1.12, 0.43);
    group.add(cheek);
  });

  // Species-specific silhouette ears / wings / horns / shell!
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
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.32), accMat);
      wing.position.set(wx, 0.72, -0.05);
      wing.rotation.z = idx === 0 ? 0.35 : -0.35;
      group.add(wing);
    });
  } else if (p.ear === 'horn') {
    [-0.18, 0.18].forEach((hx, idx) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 8), accMat);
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

  // Halo ring for SSR / UR pets!
  if (p.rarity === 'SSR' || p.rarity === 'UR') {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.035, 8, 22),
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
  const mat = new THREE.MeshStandardMaterial({ color: monsterDef.color, roughness: 0.4 });
  const hornMat = new THREE.MeshStandardMaterial({ color: monsterDef.horn, emissive: monsterDef.horn, emissiveIntensity: 0.35 });

  const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 1), mat);
  body.position.y = 0.95;
  g.add(body);

  [-0.36, 0.36].forEach((hx, i) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.52, 8), hornMat);
    horn.position.set(hx, 1.72, 0);
    horn.rotation.z = i === 0 ? 0.32 : -0.32;
    g.add(horn);
  });

  // Glowing angry eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  [-0.24, 0.24].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), eyeMat);
    eye.position.set(ex, 1.08, 0.64);
    g.add(eye);
  });
  return g;
}

// =====================================================================
// Main Full-Screen Three.js 3D Academy World (VILLAGE | BOOK | BATTLE)
// =====================================================================
export class AcademyScene3D {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.cb = callbacks;
    this.mode = 'VILLAGE'; // VILLAGE | BOOK | BATTLE
    this.webglReady = false;
    this.time = 0;

    // Camera orbit angle in village
    this.orbitAngle = 0;
    this.targetOrbitAngle = 0;
    this.isDragging = false;
    this.dragMoved = false;
    this.lastPointerX = 0;

    // Hero walking state in village
    this.heroTarget = null;
    this.heroWalkCb = null;
    this.stepTimer = 0;

    // Book flip animation
    this.bookRealmIdx = 0;
    this.bookFlip = 0;

    // Battle animations
    this.spellOrb = null;
    this.spellT = 0;
    this.monsterShake = 0;
    this.sparks = [];

    try {
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.15;
      this.webglReady = true;
    } catch (_) {
      this.webglReady = false;
      return;
    }

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1b1440);
    this.scene.fog = new THREE.FogExp2(0x1b1440, 0.022);

    this.camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 120);
    this.camera.position.set(0, 7.6, 13.5);
    this.camera.lookAt(0, 1.1, 0);

    // Warm Magic Academy Lighting
    const hemi = new THREE.HemisphereLight(0xddd6fe, 0x312e81, 1.15);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfffbeb, 1.35);
    sun.position.set(8, 16, 10);
    this.scene.add(sun);
    const rim = new THREE.PointLight(0xf472b6, 1.4, 28);
    rim.position.set(-7, 6, -6);
    this.scene.add(rim);

    // Floating Starfield Sky
    this.buildSkyStars();

    // 3 Scene Root Groups
    this.villageGroup = new THREE.Group();
    this.bookGroup = new THREE.Group();
    this.battleGroup = new THREE.Group();
    this.scene.add(this.villageGroup, this.bookGroup, this.battleGroup);

    this.buildingDefs = [
      { id: 'book',   name: '健體試煉門', x: 0,    z: -4.2, color: 0x38bdf8, roof: 0x2563eb },
      { id: 'pets',   name: '魔寵蘑菇屋', x: -4.4, z: -1.8, color: 0xf472b6, roof: 0xec4899 },
      { id: 'quests', name: '體能公告欄', x: 4.4,  z: -1.8, color: 0x22c55e, roof: 0x15803d },
      { id: 'bank',   name: '活力魔法銀行', x: -4.0, z: 2.6,  color: 0xfbbf24, roof: 0xd97706 },
      { id: 'safety', name: '急救安全站', x: 4.0,  z: 2.6,  color: 0xfb7185, roof: 0xe11d48 },
      { id: 'hall',   name: '榮譽升級殿', x: 0,    z: 4.4,  color: 0xa855f7, roof: 0x7c3aed }
    ];
    this.clickableMeshes = [];
    this.buildingAnchors = {};

    this.buildVillageScene();
    this.buildBookScene();
    this.buildBattleScene();

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.bindInteractions();
    this.resize();
    this.setMode('VILLAGE');
  }

  buildSkyStars() {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(260 * 3);
    for (let i = 0; i < 260; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 65;
      pos[i * 3 + 1] = 2 + Math.random() * 26;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 65;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: 0xfef08a, size: 0.24, transparent: true, opacity: 0.85 });
    this.starPoints = new THREE.Points(geo, mat);
    this.scene.add(this.starPoints);
  }

  buildVillageScene() {
    // Floating Island Base
    const island = new THREE.Mesh(
      new THREE.CylinderGeometry(7.6, 5.4, 2.2, 36),
      new THREE.MeshStandardMaterial({ color: 0x4c3575, roughness: 0.8 })
    );
    island.position.y = -1.1;
    this.villageGroup.add(island);

    // Grass top disc
    const grass = new THREE.Mesh(
      new THREE.CylinderGeometry(7.55, 7.6, 0.24, 36),
      new THREE.MeshStandardMaterial({ color: 0x22a06b, roughness: 0.72 })
    );
    grass.position.y = -0.05;
    this.villageGroup.add(grass);

    // Inner stone plaza + mini running track ring!
    const track = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.55, 36),
      new THREE.MeshStandardMaterial({ color: 0xd97742, roughness: 0.65, side: THREE.DoubleSide })
    );
    track.rotation.x = -Math.PI / 2;
    track.position.y = 0.085;
    this.villageGroup.add(track);

    const plaza = new THREE.Mesh(
      new THREE.CircleGeometry(2.58, 32),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 })
    );
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.y = 0.09;
    this.villageGroup.add(plaza);

    // Glowing Magic Academy Center Emblem
    const rune = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.35, 32),
      new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
    );
    rune.rotation.x = -Math.PI / 2;
    rune.position.y = 0.1;
    this.villageGroup.add(rune);

    // Decorative glowing trees around edge
    const treeAngles = [0.55, 1.35, 2.35, 3.65, 4.95, 5.65];
    treeAngles.forEach((a) => {
      const tx = Math.cos(a) * 6.4;
      const tz = Math.sin(a) * 6.4;
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.2, 0.9, 8),
        new THREE.MeshStandardMaterial({ color: 0x78350f })
      );
      trunk.position.set(tx, 0.45, tz);
      this.villageGroup.add(trunk);
      const foliage = new THREE.Mesh(
        new THREE.ConeGeometry(0.75, 1.65, 9),
        new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.65 })
      );
      foliage.position.set(tx, 1.55, tz);
      this.villageGroup.add(foliage);
    });

    // 6 Interactive 3D Buildings
    for (const b of this.buildingDefs) {
      const bg = new THREE.Group();
      bg.position.set(b.x, 0.08, b.z);
      bg.lookAt(0, 0.08, 0);

      // Pedestal
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(1.18, 1.28, 0.24, 16),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
      );
      base.position.y = 0.12;
      bg.add(base);

      // Building body
      const body = new THREE.Mesh(
        b.id === 'pets' ? new THREE.CylinderGeometry(0.65, 0.8, 1.1, 14) : new THREE.BoxGeometry(1.35, 1.25, 1.2),
        new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.45 })
      );
      body.position.y = 0.82;
      body.userData.buildingId = b.id;
      bg.add(body);
      this.clickableMeshes.push(body);

      // Distinct Roof
      const roof = new THREE.Mesh(
        b.id === 'pets'
          ? new THREE.SphereGeometry(1.05, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)
          : b.id === 'bank'
            ? new THREE.SphereGeometry(0.86, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52)
            : new THREE.ConeGeometry(1.18, 0.95, 6),
        new THREE.MeshStandardMaterial({ color: b.roof, roughness: 0.35, emissive: b.roof, emissiveIntensity: 0.22 })
      );
      roof.position.y = b.id === 'pets' ? 1.3 : 1.72;
      roof.userData.buildingId = b.id;
      bg.add(roof);
      this.clickableMeshes.push(roof);

      // Floating glowing beacon gem above each building!
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 0.7 })
      );
      gem.position.y = 2.68;
      gem.name = 'beacon';
      bg.add(gem);

      this.villageGroup.add(bg);
      this.buildingAnchors[b.id] = { x: b.x * 0.62, z: b.z * 0.62, group: bg };
    }

    // Hero + Companion Pet/Egg container in Village
    this.villageHero = buildHeroMesh('knight');
    this.villageHero.position.set(0, 0.1, 0.8);
    this.villageGroup.add(this.villageHero);

    this.villageCompanion = buildEggMesh(2);
    this.villageCompanion.scale.setScalar(0.68);
    this.villageCompanion.position.set(-1.25, 0.1, 0.9);
    this.villageGroup.add(this.villageCompanion);
  }

  buildBookScene() {
    // Giant 3D Open Leather Magic Book!
    this.bookPivot = new THREE.Group();
    this.bookPivot.position.set(0, 0.4, 0);
    this.bookGroup.add(this.bookPivot);

    const coverMat = new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.4, metalness: 0.2 });
    const pageMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.7 });

    // Left cover & page
    const leftCover = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.18, 4.4), coverMat);
    leftCover.position.set(-1.72, 0, 0);
    leftCover.rotation.z = -0.14;
    this.bookPivot.add(leftCover);

    const leftPage = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.24, 4.1), pageMat);
    leftPage.position.set(-1.62, 0.16, 0);
    leftPage.rotation.z = -0.14;
    this.bookPivot.add(leftPage);

    // Right cover & page
    const rightCover = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.18, 4.4), coverMat);
    rightCover.position.set(1.72, 0, 0);
    rightCover.rotation.z = 0.14;
    this.bookPivot.add(rightCover);

    const rightPage = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.24, 4.1), pageMat);
    rightPage.position.set(1.62, 0.16, 0);
    rightPage.rotation.z = 0.14;
    this.bookPivot.add(rightPage);

    // Animated Turning Page Pivot!
    this.turnPagePivot = new THREE.Group();
    this.turnPagePivot.position.set(0, 0.26, 0);
    const turnLeaf = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.05, 4.0), pageMat);
    turnLeaf.position.set(1.52, 0, 0);
    this.turnPagePivot.add(turnLeaf);
    this.turnPagePivot.visible = false;
    this.bookPivot.add(this.turnPagePivot);

    // Pop-up Miniature 3D Diorama container standing on top of the open book!
    this.bookDiorama = new THREE.Group();
    this.bookDiorama.position.set(0, 0.48, 0);
    this.bookPivot.add(this.bookDiorama);
    this.rebuildBookDiorama(0);
  }

  rebuildBookDiorama(realmIdx) {
    while (this.bookDiorama.children.length) this.bookDiorama.remove(this.bookDiorama.children[0]);
    const r = REALMS[realmIdx] || REALMS[0];
    const accentMat = new THREE.MeshStandardMaterial({ color: r.hex, emissive: r.hex, emissiveIntensity: 0.35, roughness: 0.3 });

    // Glowing halo under miniature diorama
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.06, 10, 28), accentMat);
    ring.rotation.x = Math.PI / 2;
    this.bookDiorama.add(ring);

    if (r.id === 'fitness') {
      // Mini 3D oval running track + golden trophy cone
      const oval = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.18, 10, 28), new THREE.MeshStandardMaterial({ color: 0xea580c }));
      oval.rotation.x = Math.PI / 2;
      oval.scale.set(1.3, 0.78, 1);
      this.bookDiorama.add(oval);
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), accentMat);
      star.position.y = 1.15;
      this.bookDiorama.add(star);
    } else if (r.id === 'balls') {
      // Mini 3D glowing basketball + golden hoop!
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 18), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 }));
      ball.position.set(-0.4, 1.0, 0);
      this.bookDiorama.add(ball);
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.07, 10, 22), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
      hoop.rotation.x = Math.PI / 2;
      hoop.position.set(0.75, 1.35, 0);
      this.bookDiorama.add(hoop);
    } else if (r.id === 'nutrition') {
      // 3D Rainbow Healthy Plate!
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.95, 0.16, 24), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      plate.position.y = 0.22;
      this.bookDiorama.add(plate);
      [0x22c55e, 0xef4444, 0xfbbf24, 0x38bdf8].forEach((c, idx) => {
        const food = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), new THREE.MeshStandardMaterial({ color: c }));
        const a = (idx / 4) * Math.PI * 2;
        food.position.set(Math.cos(a) * 0.52, 0.55, Math.sin(a) * 0.52);
        this.bookDiorama.add(food);
      });
    } else if (r.id === 'safety') {
      // Glowing 3D Medical Shield Cross!
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.4, 0.28), accentMat);
      vBar.position.y = 1.1;
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.42, 0.28), accentMat);
      hBar.position.y = 1.1;
      this.bookDiorama.add(vBar, hBar);
    } else {
      // Glowing 3D Mind Crystal!
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), accentMat);
      crystal.position.y = 1.18;
      this.bookDiorama.add(crystal);
    }
  }

  buildBattleScene() {
    // Floating Rune Stone Arena
    const arena = new THREE.Mesh(
      new THREE.CylinderGeometry(5.8, 4.8, 0.6, 32),
      new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.65 })
    );
    arena.position.y = -0.3;
    this.battleGroup.add(arena);

    const rune = new THREE.Mesh(
      new THREE.RingGeometry(3.4, 3.7, 36),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    rune.rotation.x = -Math.PI / 2;
    rune.position.y = 0.02;
    this.battleGroup.add(rune);

    this.battleHero = buildHeroMesh('knight');
    this.battleHero.position.set(-2.5, 0, 0.5);
    this.battleHero.rotation.y = Math.PI * 0.45;
    this.battleGroup.add(this.battleHero);

    this.battleMonster = buildMonsterMesh(REALMS[0].monster);
    this.battleMonster.position.set(2.4, 0, -0.2);
    this.battleMonster.rotation.y = -Math.PI * 0.45;
    this.battleGroup.add(this.battleMonster);

    // Spell projectile orb
    this.spellOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    this.spellOrb.visible = false;
    this.battleGroup.add(this.spellOrb);
  }

  syncHeroAppearance(heroClass, activePetId, eggEnergy) {
    if (!this.webglReady) return;
    // Rebuild Village Hero
    const pos = this.villageHero.position.clone();
    this.villageGroup.remove(this.villageHero);
    this.villageHero = buildHeroMesh(heroClass);
    this.villageHero.position.copy(pos);
    this.villageGroup.add(this.villageHero);

    // Rebuild Village Companion (Pet or Egg!)
    const cPos = this.villageCompanion.position.clone();
    this.villageGroup.remove(this.villageCompanion);
    const petDef = activePetId ? PETS.find((p) => p.id === activePetId) : null;
    this.villageCompanion = petDef ? buildPetMesh(petDef) : buildEggMesh(eggEnergy);
    this.villageCompanion.scale.setScalar(petDef ? 0.62 : 0.68);
    this.villageCompanion.position.copy(cPos);
    this.villageGroup.add(this.villageCompanion);

    // Rebuild Battle Hero
    this.battleGroup.remove(this.battleHero);
    this.battleHero = buildHeroMesh(heroClass);
    this.battleHero.position.set(-2.5, 0, 0.5);
    this.battleHero.rotation.y = Math.PI * 0.45;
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
    this.starPoints.rotation.y += dt * 0.025;

    if (this.mode === 'VILLAGE') {
      this.orbitAngle += (this.targetOrbitAngle - this.orbitAngle) * Math.min(1, dt * 8);
      const radius = window.innerWidth < 700 ? 16.5 : 13.5;
      this.camera.position.set(Math.sin(this.orbitAngle) * radius, 7.6, Math.cos(this.orbitAngle) * radius);
      this.camera.lookAt(0, 1.0, 0);

      // Animate building beacons
      for (const id of Object.keys(this.buildingAnchors)) {
        const beacon = this.buildingAnchors[id].group.getObjectByName('beacon');
        if (beacon) {
          beacon.rotation.y += dt * 2.2;
          beacon.position.y = 2.68 + Math.sin(this.time * 3 + id.length) * 0.14;
        }
      }

      // Walk hero smoothly to clicked building!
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
          const speed = 7.2 * dt;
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
        if (bg) bg.position.y = Math.sin(this.time * 3) * 0.04;
      }

      // Companion hops gently near hero
      const targetCx = this.villageHero.position.x - 1.15;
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
      this.battleHero.position.y = Math.sin(this.time * 3.5) * 0.06;
      this.battleMonster.position.y = Math.sin(this.time * 2.8) * 0.12;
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
        this.spellOrb.position.set(sx + (ex - sx) * u, 1.2 + Math.sin(u * Math.PI) * 1.1, 0.2);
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
// Embedded 360° Interactive Pet & Egg Turntable inside Pet House Modal
// =====================================================================
export class PetTurntable3D {
  constructor(canvas) {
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
      this.renderer.setSize(320, 220, false);
      this.ready = true;
    } catch (_) {
      return;
    }

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 320 / 220, 0.1, 30);
    this.camera.position.set(0, 1.35, this.zoom);
    this.camera.lookAt(0, 0.85, 0);

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x4c1d95, 1.25));
    const dir = new THREE.DirectionalLight(0xfffbeb, 1.2);
    dir.position.set(3, 5, 4);
    this.scene.add(dir);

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
    this.pivot.add(buildEggMesh(energy));
  }

  showPet(petDef) {
    if (!this.ready) return;
    while (this.pivot.children.length) this.pivot.remove(this.pivot.children[0]);
    this.isEgg = false;
    this.pivot.add(buildPetMesh(petDef));
  }

  render(dt) {
    if (!this.ready) return;
    this.time += dt;
    if (!this.dragging) this.rotY += dt * 0.55;
    this.pivot.rotation.y = this.rotY;
    if (this.isEgg) {
      const wobble = (this.currentEnergy || 0) >= 5 ? 0.16 : 0.04;
      this.pivot.rotation.z = Math.sin(this.time * 7) * wobble;
    } else {
      this.pivot.rotation.z = 0;
      this.pivot.position.y = Math.sin(this.time * 3) * 0.06;
    }
    this.renderer.render(this.scene, this.camera);
  }
}

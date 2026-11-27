import * as THREE from 'three';
import { SanctuaryMaterials } from './materials';
import { SanctuaryTextureSet } from './textures';

export type SanctuaryExhibitId = 'weapon' | 'bonfire' | 'kael' | 'relic';

export interface SanctuaryExhibitMeta {
  id: SanctuaryExhibitId;
  label: string;
  title: string;
  subtitle: string;
  cameraPreset: {
    general: [number, number, number];
    detail: [number, number, number];
    low: [number, number, number];
    targetY: number;
  };
}

export const SANCTUARY_EXHIBITS: SanctuaryExhibitMeta[] = [
  {
    id: 'weapon',
    label: 'Arma',
    title: 'Matadragones en la Forja',
    subtitle: 'Espadón de 9 piezas forjado en acero y bronce del Alba',
    cameraPreset: {
      general: [3.2, 2.35, 4.1],
      detail: [1.55, 1.95, 1.9],
      low: [2.6, 0.75, 3.2],
      targetY: 1.45,
    },
  },
  {
    id: 'bonfire',
    label: 'Hoguera',
    title: 'Hoguera del Santuario',
    subtitle: 'Espada espiral clavada en ascuas vivas y anillo de basalto',
    cameraPreset: {
      general: [3.1, 2.1, 3.6],
      detail: [1.5, 1.4, 1.75],
      low: [2.5, 0.65, 2.9],
      targetY: 1.0,
    },
  },
  {
    id: 'kael',
    label: 'Kael',
    title: 'Kael el Renegado',
    subtitle: 'Maestro espadachín en guardia de combate (11 piezas)',
    cameraPreset: {
      general: [3.4, 2.2, 4.3],
      detail: [1.65, 2.05, 1.95],
      low: [2.7, 0.72, 3.4],
      targetY: 1.4,
    },
  },
  {
    id: 'relic',
    label: 'Reliquia',
    title: 'Ojo del Eclipse',
    subtitle: 'Astrolabio de bronce con núcleo cristalino sobre altar rúnico',
    cameraPreset: {
      general: [3.0, 2.2, 3.7],
      detail: [1.35, 1.85, 1.55],
      low: [2.4, 0.85, 3.0],
      targetY: 1.45,
    },
  },
];

export function groundHeightAt(x: number, z: number): number {
  const dist = Math.hypot(x, z);
  if (dist <= 5.2) return 0;
  const t = THREE.MathUtils.smoothstep(dist, 5.2, 26);
  const ridge =
    Math.sin(x * 0.24) * Math.cos(z * 0.22) * 1.35 +
    Math.sin(x * 0.11 + z * 0.14) * 1.1 +
    1.15;
  return Math.max(0, t * ridge);
}

function registerExplodablePart(
  mesh: THREE.Object3D,
  explodeX: number,
  explodeY: number,
  explodeZ: number
): void {
  mesh.userData.basePos = mesh.position.clone();
  mesh.userData.explodeDir = new THREE.Vector3(explodeX, explodeY, explodeZ);
}

function enableShadows(obj: THREE.Object3D, cast = true, receive = true): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

function safeComputeTangents(geom: THREE.BufferGeometry): void {
  if (geom.index && geom.attributes.uv && geom.attributes.normal && geom.attributes.position) {
    geom.computeTangents();
  }
}

export interface BuiltExhibit {
  group: THREE.Group;
  parts: THREE.Object3D[];
  animatedNodes: {
    ringOuter?: THREE.Object3D;
    ringInner?: THREE.Object3D;
    crystal?: THREE.Object3D;
    satellites?: THREE.Object3D[];
    kaelUpper?: THREE.Object3D;
    kaelSword?: THREE.Object3D;
    kaelCape?: THREE.Object3D;
    bonfireEmbers?: THREE.Object3D;
  };
  geometries: THREE.BufferGeometry[];
}

function addContactShadow(
  parent: THREE.Group,
  textures: SanctuaryTextureSet,
  radius: number,
  geometries: THREE.BufferGeometry[],
  disposables: THREE.Material[]
): void {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.62,
  });
  const shadow = new THREE.Mesh(geo, mat);
  shadow.position.y = 0.015;
  shadow.renderOrder = 1;
  parent.add(shadow);
  geometries.push(geo);
  disposables.push(mat);
}

export function buildWeaponExhibit(
  mats: SanctuaryMaterials,
  textures: SanctuaryTextureSet,
  extraMaterials: THREE.Material[]
): BuiltExhibit {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const parts: THREE.Object3D[] = [];

  addContactShadow(group, textures, 1.55, geometries, extraMaterials);

  // 1. Stone forge plinth (bottom-center flush at y=0)
  const plinthGeo = new THREE.CylinderGeometry(0.95, 1.15, 0.24, 8);
  const plinth = new THREE.Mesh(plinthGeo, mats.basalt);
  plinth.position.set(0, 0.12, 0);
  registerExplodablePart(plinth, 0, -0.15, 0);
  group.add(plinth);
  parts.push(plinth);
  geometries.push(plinthGeo);

  // 2. Forged Anvil body (ExtrudeGeometry with bevels)
  const anvilShape = new THREE.Shape();
  anvilShape.moveTo(-0.46, 0);
  anvilShape.lineTo(0.46, 0);
  anvilShape.lineTo(0.32, 0.22);
  anvilShape.lineTo(0.24, 0.44);
  anvilShape.lineTo(0.68, 0.52);
  anvilShape.lineTo(0.68, 0.66);
  anvilShape.lineTo(-0.56, 0.66);
  anvilShape.lineTo(-0.78, 0.56);
  anvilShape.lineTo(-0.38, 0.44);
  anvilShape.lineTo(-0.32, 0.22);
  anvilShape.closePath();

  const anvilGeo = new THREE.ExtrudeGeometry(anvilShape, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  anvilGeo.translate(0, 0, -0.22);
  safeComputeTangents(anvilGeo);
  const anvil = new THREE.Mesh(anvilGeo, mats.darkIron);
  anvil.position.set(0, 0.24, 0);
  registerExplodablePart(anvil, 0, -0.32, 0);
  group.add(anvil);
  parts.push(anvil);
  geometries.push(anvilGeo);

  // Sword assembly base height (tip sits embedded in anvil top)
  const swordPivotY = 0.88;

  // 3. Beveled Greatsword Blade (ExtrudeGeometry)
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.lineTo(0.14, 0.28);
  bladeShape.lineTo(0.18, 1.55);
  bladeShape.lineTo(0.11, 1.62);
  bladeShape.lineTo(-0.11, 1.62);
  bladeShape.lineTo(-0.18, 1.55);
  bladeShape.lineTo(-0.14, 0.28);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  bladeGeo.translate(0, 0, -0.0225);
  const bladeMesh = new THREE.Mesh(bladeGeo, mats.blade);
  bladeMesh.position.set(0, swordPivotY, 0);
  registerExplodablePart(bladeMesh, 0, 0.45, 0);
  group.add(bladeMesh);
  parts.push(bladeMesh);
  geometries.push(bladeGeo);

  // 4. Central Edge / Spine Highlight Ridge
  const spineGeo = new THREE.BoxGeometry(0.06, 1.38, 0.1);
  const spineMesh = new THREE.Mesh(spineGeo, mats.edgeHighlight);
  spineMesh.position.set(0, swordPivotY + 0.88, 0);
  registerExplodablePart(spineMesh, 0, 0.55, 0.42);
  group.add(spineMesh);
  parts.push(spineMesh);
  geometries.push(spineGeo);

  // 5. Engraved Crimson Fuller Inlay
  const fullerGeo = new THREE.BoxGeometry(0.032, 1.1, 0.112);
  const fullerMesh = new THREE.Mesh(fullerGeo, mats.eclipseCrystal);
  fullerMesh.position.set(0, swordPivotY + 0.96, 0);
  registerExplodablePart(fullerMesh, 0, 0.55, -0.45);
  group.add(fullerMesh);
  parts.push(fullerMesh);
  geometries.push(fullerGeo);

  // 6. Ornate Winged Crossguard (ExtrudeGeometry)
  const guardShape = new THREE.Shape();
  guardShape.moveTo(-0.48, 0.08);
  guardShape.lineTo(-0.22, -0.04);
  guardShape.lineTo(0.22, -0.04);
  guardShape.lineTo(0.48, 0.08);
  guardShape.lineTo(0.38, 0.16);
  guardShape.lineTo(0.14, 0.07);
  guardShape.lineTo(-0.14, 0.07);
  guardShape.lineTo(-0.38, 0.16);
  guardShape.closePath();

  const guardGeo = new THREE.ExtrudeGeometry(guardShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  guardGeo.translate(0, 0, -0.07);
  const guardMesh = new THREE.Mesh(guardGeo, mats.goldTrim);
  guardMesh.position.set(0, swordPivotY + 1.63, 0);
  registerExplodablePart(guardMesh, 0, 0.82, 0);
  group.add(guardMesh);
  parts.push(guardMesh);
  geometries.push(guardGeo);

  // 7. Ribbed Leather Grip (LatheGeometry)
  const gripPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const rib = Math.sin(t * Math.PI * 6) * 0.01;
    gripPts.push(new THREE.Vector2(0.052 + rib, t * 0.46));
  }
  const gripGeo = new THREE.LatheGeometry(gripPts, 20);
  const gripMesh = new THREE.Mesh(gripGeo, mats.leatherGrip);
  gripMesh.position.set(0, swordPivotY + 1.72, 0);
  registerExplodablePart(gripMesh, 0, 1.08, 0);
  group.add(gripMesh);
  parts.push(gripMesh);
  geometries.push(gripGeo);

  // 8. Weighted Faceted Pommel (LatheGeometry)
  const pommelPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.07, 0.02),
    new THREE.Vector2(0.11, 0.08),
    new THREE.Vector2(0.08, 0.15),
    new THREE.Vector2(0.02, 0.2),
    new THREE.Vector2(0, 0.22),
  ];
  const pommelGeo = new THREE.LatheGeometry(pommelPts, 10);
  const pommelMesh = new THREE.Mesh(pommelGeo, mats.goldTrim);
  pommelMesh.position.set(0, swordPivotY + 2.18, 0);
  registerExplodablePart(pommelMesh, 0, 1.38, 0);
  group.add(pommelMesh);
  parts.push(pommelMesh);
  geometries.push(pommelGeo);

  // 9. Hanging Chain Accent from Crossguard (TubeGeometry)
  const chainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, swordPivotY + 1.66, 0.02),
    new THREE.Vector3(-0.42, swordPivotY + 1.36, 0.08),
    new THREE.Vector3(-0.32, swordPivotY + 1.14, 0.02),
    new THREE.Vector3(-0.18, swordPivotY + 1.38, -0.03),
  ]);
  const chainGeo = new THREE.TubeGeometry(chainCurve, 28, 0.018, 8, false);
  const chainMesh = new THREE.Mesh(chainGeo, mats.darkIron);
  registerExplodablePart(chainMesh, -0.52, 0.65, 0.25);
  group.add(chainMesh);
  parts.push(chainMesh);
  geometries.push(chainGeo);

  enableShadows(group);
  return { group, parts, animatedNodes: {}, geometries };
}

export function buildBonfireExhibit(
  mats: SanctuaryMaterials,
  textures: SanctuaryTextureSet,
  extraMaterials: THREE.Material[]
): BuiltExhibit {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const parts: THREE.Object3D[] = [];

  addContactShadow(group, textures, 1.85, geometries, extraMaterials);

  // 1. Recessed Basalt Ash Pit Ring (LatheGeometry)
  const ringPts = [
    new THREE.Vector2(0.1, 0.02),
    new THREE.Vector2(0.95, 0.04),
    new THREE.Vector2(1.25, 0.18),
    new THREE.Vector2(1.42, 0.16),
    new THREE.Vector2(1.48, 0),
    new THREE.Vector2(0.05, 0),
  ];
  const ringGeo = new THREE.LatheGeometry(ringPts, 16);
  const ring = new THREE.Mesh(ringGeo, mats.basalt);
  registerExplodablePart(ring, 0, -0.18, 0);
  group.add(ring);
  parts.push(ring);
  geometries.push(ringGeo);

  // 2. Glowing Ember Ash Bed
  const emberGeo = new THREE.CylinderGeometry(0.86, 0.92, 0.14, 18);
  const emberBed = new THREE.Mesh(emberGeo, mats.emberCore);
  emberBed.position.set(0, 0.11, 0);
  registerExplodablePart(emberBed, 0, 0.14, 0);
  group.add(emberBed);
  parts.push(emberBed);
  geometries.push(emberGeo);

  // 3–7. Five Charred Logs angled into the heart of the bonfire
  const logGeo = new THREE.CylinderGeometry(0.11, 0.14, 1.05, 10);
  geometries.push(logGeo);
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const log = new THREE.Mesh(logGeo, mats.charredWood);
    log.position.set(Math.cos(ang) * 0.42, 0.24, Math.sin(ang) * 0.42);
    log.rotation.order = 'YXZ';
    log.rotation.y = -ang + Math.PI / 2;
    log.rotation.x = 0.72;
    registerExplodablePart(log, Math.cos(ang) * 0.55, 0.25, Math.sin(ang) * 0.55);
    group.add(log);
    parts.push(log);
  }

  // 8. Coiled Iron Bonfire Sword (Plunged into embers)
  const swordGroup = new THREE.Group();
  swordGroup.position.set(0, 0.18, 0);
  swordGroup.rotation.z = -0.14;
  swordGroup.rotation.x = 0.08;

  // Coiled Blade via TubeGeometry spiral + core blade
  const coilPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    const r = 0.055 * (1 - t * 0.25);
    coilPts.push(
      new THREE.Vector3(
        Math.cos(t * Math.PI * 5.2) * r,
        t * 1.45,
        Math.sin(t * Math.PI * 5.2) * r
      )
    );
  }
  const coilGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 48, 0.032, 8, false);
  const coilMesh = new THREE.Mesh(coilGeo, mats.blade);
  swordGroup.add(coilMesh);
  geometries.push(coilGeo);

  const guardGeo = new THREE.BoxGeometry(0.56, 0.07, 0.1);
  const guard = new THREE.Mesh(guardGeo, mats.goldTrim);
  guard.position.y = 1.45;
  swordGroup.add(guard);
  geometries.push(guardGeo);

  const hiltGeo = new THREE.CylinderGeometry(0.04, 0.045, 0.4, 12);
  const hilt = new THREE.Mesh(hiltGeo, mats.leatherGrip);
  hilt.position.y = 1.66;
  swordGroup.add(hilt);
  geometries.push(hiltGeo);

  const pomGeo = new THREE.OctahedronGeometry(0.08, 0);
  const pom = new THREE.Mesh(pomGeo, mats.goldTrim);
  pom.position.y = 1.9;
  swordGroup.add(pom);
  geometries.push(pomGeo);

  registerExplodablePart(swordGroup, 0, 0.72, 0);
  group.add(swordGroup);
  parts.push(swordGroup);

  // 9. Sacred Rune Ring Halo hovering around the crossguard
  const haloGeo = new THREE.TorusGeometry(0.46, 0.018, 10, 40);
  const halo = new THREE.Mesh(haloGeo, mats.eclipseCrystal);
  halo.position.set(0, 1.56, 0);
  halo.rotation.x = Math.PI * 0.42;
  registerExplodablePart(halo, 0, 1.05, 0);
  group.add(halo);
  parts.push(halo);
  geometries.push(haloGeo);

  enableShadows(group);
  return {
    group,
    parts,
    animatedNodes: { bonfireEmbers: emberBed, ringOuter: halo },
    geometries,
  };
}

export function buildKaelExhibit(
  mats: SanctuaryMaterials,
  textures: SanctuaryTextureSet,
  extraMaterials: THREE.Material[]
): BuiltExhibit {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const parts: THREE.Object3D[] = [];

  addContactShadow(group, textures, 1.55, geometries, extraMaterials);

  // 1. Carved Arena Plinth
  const plinthGeo = new THREE.CylinderGeometry(0.95, 1.08, 0.16, 10);
  const plinth = new THREE.Mesh(plinthGeo, mats.basalt);
  plinth.position.y = 0.08;
  registerExplodablePart(plinth, 0, -0.15, 0);
  group.add(plinth);
  parts.push(plinth);
  geometries.push(plinthGeo);

  // 2 & 3. Armored Greaves & Sabatons (Left & Right)
  const legPts = [
    new THREE.Vector2(0.02, 0),
    new THREE.Vector2(0.16, 0.04),
    new THREE.Vector2(0.14, 0.35),
    new THREE.Vector2(0.17, 0.65),
    new THREE.Vector2(0.15, 0.92),
    new THREE.Vector2(0.05, 0.95),
  ];
  const legGeo = new THREE.LatheGeometry(legPts, 12);
  geometries.push(legGeo);

  const leftLeg = new THREE.Mesh(legGeo, mats.darkIron);
  leftLeg.position.set(-0.26, 0.16, 0.08);
  leftLeg.rotation.z = 0.12;
  registerExplodablePart(leftLeg, -0.38, -0.05, 0.18);
  group.add(leftLeg);
  parts.push(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, mats.darkIron);
  rightLeg.position.set(0.28, 0.16, -0.08);
  rightLeg.rotation.z = -0.14;
  registerExplodablePart(rightLeg, 0.38, -0.05, -0.18);
  group.add(rightLeg);
  parts.push(rightLeg);

  // Upper Body Sub-Group for subtle breathing / guard animation
  const upperGroup = new THREE.Group();
  upperGroup.position.set(0, 1.05, 0);
  group.add(upperGroup);

  // 4. Cuirass Torso (LatheGeometry armored chest)
  const torsoPts = [
    new THREE.Vector2(0.05, 0),
    new THREE.Vector2(0.28, 0.04),
    new THREE.Vector2(0.24, 0.25),
    new THREE.Vector2(0.36, 0.62),
    new THREE.Vector2(0.26, 0.84),
    new THREE.Vector2(0.12, 0.9),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 12);
  const torso = new THREE.Mesh(torsoGeo, mats.blade);
  registerExplodablePart(torso, 0, 0.28, 0);
  upperGroup.add(torso);
  parts.push(torso);
  geometries.push(torsoGeo);

  // 5. Golden Chest Crest & Waist Belt
  const crestShape = new THREE.Shape();
  crestShape.moveTo(0, 0.22);
  crestShape.lineTo(0.18, 0.08);
  crestShape.lineTo(0, -0.2);
  crestShape.lineTo(-0.18, 0.08);
  crestShape.closePath();
  const crestGeo = new THREE.ExtrudeGeometry(crestShape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  const crest = new THREE.Mesh(crestGeo, mats.goldTrim);
  crest.position.set(0, 0.52, 0.3);
  registerExplodablePart(crest, 0, 0.35, 0.55);
  upperGroup.add(crest);
  parts.push(crest);
  geometries.push(crestGeo);

  // 6 & 7. Layered Shoulder Pauldrons
  const pauldronGeo = new THREE.SphereGeometry(0.22, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58);
  geometries.push(pauldronGeo);

  const leftPauldron = new THREE.Mesh(pauldronGeo, mats.goldTrim);
  leftPauldron.position.set(-0.42, 0.72, 0);
  leftPauldron.rotation.z = 0.45;
  registerExplodablePart(leftPauldron, -0.65, 0.48, 0);
  upperGroup.add(leftPauldron);
  parts.push(leftPauldron);

  const rightPauldron = new THREE.Mesh(pauldronGeo, mats.goldTrim);
  rightPauldron.position.set(0.42, 0.72, 0);
  rightPauldron.rotation.z = -0.45;
  registerExplodablePart(rightPauldron, 0.65, 0.48, 0);
  upperGroup.add(rightPauldron);
  parts.push(rightPauldron);

  // 8. Crested Warrior Helm + Glowing Visor Slit
  const helmGroup = new THREE.Group();
  helmGroup.position.set(0, 0.94, 0);

  const helmPts = [
    new THREE.Vector2(0.08, 0),
    new THREE.Vector2(0.2, 0.08),
    new THREE.Vector2(0.21, 0.3),
    new THREE.Vector2(0.14, 0.44),
    new THREE.Vector2(0.02, 0.48),
  ];
  const helmGeo = new THREE.LatheGeometry(helmPts, 12);
  const helmMesh = new THREE.Mesh(helmGeo, mats.darkIron);
  helmGroup.add(helmMesh);
  geometries.push(helmGeo);

  const visorGeo = new THREE.BoxGeometry(0.22, 0.04, 0.12);
  const visor = new THREE.Mesh(visorGeo, mats.visorGlow);
  visor.position.set(0, 0.24, 0.16);
  helmGroup.add(visor);
  geometries.push(visorGeo);

  const plumeShape = new THREE.Shape();
  plumeShape.moveTo(0, 0);
  plumeShape.lineTo(-0.22, 0.18);
  plumeShape.lineTo(-0.32, 0.06);
  plumeShape.lineTo(-0.08, -0.06);
  plumeShape.closePath();
  const plumeGeo = new THREE.ExtrudeGeometry(plumeShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  plumeGeo.rotateY(Math.PI / 2);
  const plume = new THREE.Mesh(plumeGeo, mats.crimsonCloth);
  plume.position.set(-0.02, 0.44, -0.04);
  helmGroup.add(plume);
  geometries.push(plumeGeo);

  registerExplodablePart(helmGroup, 0, 0.85, 0);
  upperGroup.add(helmGroup);
  parts.push(helmGroup);

  // 9. Flowing Crimson Battle Cape
  const capeShape = new THREE.Shape();
  capeShape.moveTo(-0.34, 0.78);
  capeShape.lineTo(0.34, 0.78);
  capeShape.lineTo(0.56, -0.82);
  capeShape.lineTo(0, -0.94);
  capeShape.lineTo(-0.56, -0.82);
  capeShape.closePath();
  const capeGeo = new THREE.ExtrudeGeometry(capeShape, {
    depth: 0.025,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
  });
  const cape = new THREE.Mesh(capeGeo, mats.crimsonCloth);
  cape.position.set(0, 0, -0.3);
  cape.rotation.x = 0.22;
  registerExplodablePart(cape, 0, 0.25, -0.65);
  upperGroup.add(cape);
  parts.push(cape);
  geometries.push(capeGeo);

  // 10 & 11. Warrior Longsword Held Across Guard Stance
  const swordGroup = new THREE.Group();
  swordGroup.position.set(0.36, 0.46, 0.34);
  swordGroup.rotation.set(0.32, -0.25, 0.62);

  const kBladeShape = new THREE.Shape();
  kBladeShape.moveTo(-0.05, 0);
  kBladeShape.lineTo(0.05, 0);
  kBladeShape.lineTo(0.04, 1.32);
  kBladeShape.lineTo(0, 1.52);
  kBladeShape.lineTo(-0.04, 1.32);
  kBladeShape.closePath();
  const kBladeGeo = new THREE.ExtrudeGeometry(kBladeShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  kBladeGeo.translate(0, 0, -0.012);
  const kBlade = new THREE.Mesh(kBladeGeo, mats.edgeHighlight);
  swordGroup.add(kBlade);
  geometries.push(kBladeGeo);

  const kGuardGeo = new THREE.BoxGeometry(0.36, 0.055, 0.08);
  const kGuard = new THREE.Mesh(kGuardGeo, mats.goldTrim);
  swordGroup.add(kGuard);
  geometries.push(kGuardGeo);

  const kGripGeo = new THREE.CylinderGeometry(0.032, 0.036, 0.34, 10);
  const kGrip = new THREE.Mesh(kGripGeo, mats.leatherGrip);
  kGrip.position.y = -0.18;
  swordGroup.add(kGrip);
  geometries.push(kGripGeo);

  const kPomGeo = new THREE.OctahedronGeometry(0.055, 0);
  const kPom = new THREE.Mesh(kPomGeo, mats.goldTrim);
  kPom.position.y = -0.37;
  swordGroup.add(kPom);
  geometries.push(kPomGeo);

  registerExplodablePart(swordGroup, 0.55, 0.45, 0.6);
  upperGroup.add(swordGroup);
  parts.push(swordGroup);

  enableShadows(group);
  return {
    group,
    parts,
    animatedNodes: { kaelUpper: upperGroup, kaelSword: swordGroup, kaelCape: cape },
    geometries,
  };
}

export function buildRelicExhibit(
  mats: SanctuaryMaterials,
  textures: SanctuaryTextureSet,
  extraMaterials: THREE.Material[]
): BuiltExhibit {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const parts: THREE.Object3D[] = [];

  addContactShadow(group, textures, 1.5, geometries, extraMaterials);

  // 1. Stepped Obsidian Altar Pedestal (LatheGeometry)
  const altarPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.95, 0),
    new THREE.Vector2(0.88, 0.14),
    new THREE.Vector2(0.58, 0.22),
    new THREE.Vector2(0.42, 0.68),
    new THREE.Vector2(0.62, 0.84),
    new THREE.Vector2(0.62, 0.92),
    new THREE.Vector2(0, 0.92),
  ];
  const altarGeo = new THREE.LatheGeometry(altarPts, 8);
  const altar = new THREE.Mesh(altarGeo, mats.basalt);
  registerExplodablePart(altar, 0, -0.22, 0);
  group.add(altar);
  parts.push(altar);
  geometries.push(altarGeo);

  // 2. Brass Altar Crown Collar
  const collarGeo = new THREE.TorusGeometry(0.54, 0.035, 10, 24);
  collarGeo.rotateX(Math.PI / 2);
  const collar = new THREE.Mesh(collarGeo, mats.goldTrim);
  collar.position.y = 0.93;
  registerExplodablePart(collar, 0, 0.08, 0);
  group.add(collar);
  parts.push(collar);
  geometries.push(collarGeo);

  // 3. Outer Astrolabe Crescent Ring
  const outerRingGeo = new THREE.TorusGeometry(0.68, 0.045, 14, 48);
  const outerRing = new THREE.Mesh(outerRingGeo, mats.goldTrim);
  outerRing.position.y = 1.72;
  registerExplodablePart(outerRing, -0.45, 0.55, 0);
  group.add(outerRing);
  parts.push(outerRing);
  geometries.push(outerRingGeo);

  // 4. Inner Iron Rune Ring
  const innerRingGeo = new THREE.TorusGeometry(0.46, 0.03, 12, 36);
  const innerRing = new THREE.Mesh(innerRingGeo, mats.darkIron);
  innerRing.position.y = 1.72;
  innerRing.rotation.y = Math.PI / 3;
  registerExplodablePart(innerRing, 0.45, 0.62, 0);
  group.add(innerRing);
  parts.push(innerRing);
  geometries.push(innerRingGeo);

  // 5. Transmissive Crimson Eclipse Core Crystal
  const crystalGeo = new THREE.OctahedronGeometry(0.32, 0);
  crystalGeo.scale(0.85, 1.35, 0.85);
  const crystal = new THREE.Mesh(crystalGeo, mats.eclipseCrystal);
  crystal.position.y = 1.72;
  registerExplodablePart(crystal, 0, 0.82, 0);
  group.add(crystal);
  parts.push(crystal);
  geometries.push(crystalGeo);

  // 6–9. Four Orbiting Stigma Shard Satellites
  const satGeo = new THREE.OctahedronGeometry(0.085, 0);
  satGeo.scale(0.65, 1.5, 0.65);
  geometries.push(satGeo);
  const satellites: THREE.Object3D[] = [];
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2;
    const sat = new THREE.Mesh(satGeo, mats.eclipseCrystal);
    sat.position.set(Math.cos(ang) * 0.92, 1.72, Math.sin(ang) * 0.92);
    registerExplodablePart(sat, Math.cos(ang) * 0.65, 0.45, Math.sin(ang) * 0.65);
    group.add(sat);
    parts.push(sat);
    satellites.push(sat);
  }

  enableShadows(group);
  return {
    group,
    parts,
    animatedNodes: { ringOuter: outerRing, ringInner: innerRing, crystal, satellites },
    geometries,
  };
}

export interface AshEnvironment {
  group: THREE.Group;
  embersMesh: THREE.InstancedMesh;
  emberSeeds: { x: number; y: number; z: number; speed: number; phase: number; scale: number }[];
  eclipseCorona: THREE.Mesh;
  dispose: () => void;
}

export function buildAshClearingEnvironment(
  mats: SanctuaryMaterials
): AshEnvironment {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const localMaterials: THREE.Material[] = [];

  // 1. Continuous Ground Mesh extending out to the horizon fog
  const terrainGeo = new THREE.PlaneGeometry(110, 110, 72, 72);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    posAttr.setY(i, groundHeightAt(x, z));
  }
  terrainGeo.computeVertexNormals();
  const terrain = new THREE.Mesh(terrainGeo, mats.ashGround);
  terrain.receiveShadow = true;
  group.add(terrain);
  geometries.push(terrainGeo);

  // 2. Instanced Basalt Perimeter Rocks (36 instances with ±15% scale & tint variation)
  const rockGeo = new THREE.DodecahedronGeometry(0.95, 1);
  const rockCount = 36;
  const rockInstanced = new THREE.InstancedMesh(rockGeo, mats.basalt, rockCount);
  rockInstanced.castShadow = true;
  rockInstanced.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  for (let i = 0; i < rockCount; i++) {
    const ang = (i / rockCount) * Math.PI * 2 + (i % 3) * 0.08;
    const rad = 7.5 + (i % 5) * 3.8;
    const rx = Math.cos(ang) * rad;
    const rz = Math.sin(ang) * rad;
    const ry = groundHeightAt(rx, rz) - 0.15;
    dummy.position.set(rx, ry, rz);
    dummy.rotation.set(i * 0.4, ang, i * 0.2);
    const sx = 0.85 + ((i * 17) % 30) / 100;
    const sy = 0.65 + ((i * 13) % 45) / 100;
    dummy.scale.set(sx * 1.4, sy * 1.2, sx * 1.3);
    dummy.updateMatrix();
    rockInstanced.setMatrixAt(i, dummy.matrix);
    const shade = 0.8 + ((i * 23) % 35) / 100;
    cTmp.setRGB(shade, shade * 0.96, shade * 0.98);
    rockInstanced.setColorAt(i, cTmp);
  }
  rockInstanced.instanceMatrix.needsUpdate = true;
  if (rockInstanced.instanceColor) rockInstanced.instanceColor.needsUpdate = true;
  rockInstanced.computeBoundingSphere();
  group.add(rockInstanced);
  geometries.push(rockGeo);

  // 3. Instanced Hill of Swords Monument Blades (48 planted swords around outer mist)
  const swordGeo = new THREE.BoxGeometry(0.11, 1.75, 0.035);
  swordGeo.translate(0, 0.82, 0);
  const swordCount = 48;
  const swordInstanced = new THREE.InstancedMesh(swordGeo, mats.darkIron, swordCount);
  swordInstanced.castShadow = true;
  swordInstanced.receiveShadow = true;
  for (let i = 0; i < swordCount; i++) {
    const ang = (i / swordCount) * Math.PI * 2 + 0.15;
    const rad = 5.6 + (i % 6) * 2.35;
    const sx = Math.cos(ang) * rad;
    const sz = Math.sin(ang) * rad;
    const sy = groundHeightAt(sx, sz) - 0.1;
    dummy.position.set(sx, sy, sz);
    dummy.rotation.set(((i % 5) - 2) * 0.11, ang + 0.6, ((i % 7) - 3) * 0.08);
    const sc = 0.85 + ((i * 19) % 30) / 100;
    dummy.scale.set(sc, sc * (0.9 + (i % 3) * 0.2), sc);
    dummy.updateMatrix();
    swordInstanced.setMatrixAt(i, dummy.matrix);
    const tint = 0.72 + ((i * 11) % 35) / 100;
    cTmp.setRGB(tint, tint * 0.98, tint * 1.04);
    swordInstanced.setColorAt(i, cTmp);
  }
  swordInstanced.instanceMatrix.needsUpdate = true;
  if (swordInstanced.instanceColor) swordInstanced.instanceColor.needsUpdate = true;
  swordInstanced.computeBoundingSphere();
  group.add(swordInstanced);
  geometries.push(swordGeo);

  // 4. Instanced Rising Ember & Ash Motes (90 instances)
  const emberGeo = new THREE.OctahedronGeometry(0.032, 0);
  const emberMat = new THREE.MeshBasicMaterial({ color: 0xffa64d });
  const emberCount = 90;
  const embersMesh = new THREE.InstancedMesh(emberGeo, emberMat, emberCount);
  embersMesh.frustumCulled = false;
  const emberSeeds = Array.from({ length: emberCount }, (_, i) => ({
    x: (Math.sin(i * 12.9898) * 0.5) * 14,
    y: (i / emberCount) * 5.2,
    z: (Math.cos(i * 78.233) * 0.5) * 14,
    speed: 0.35 + (i % 5) * 0.14,
    phase: i * 0.7,
    scale: 0.65 + (i % 4) * 0.32,
  }));
  group.add(embersMesh);
  geometries.push(emberGeo);
  localMaterials.push(emberMat);

  // 5. Distant Crimson Eclipse Sun on the Horizon
  const eclipseGroup = new THREE.Group();
  eclipseGroup.position.set(-14, 11.5, -36);

  const sunCoreGeo = new THREE.SphereGeometry(3.2, 24, 24);
  const sunCoreMat = new THREE.MeshBasicMaterial({ color: 0x050203, fog: false });
  const sunCore = new THREE.Mesh(sunCoreGeo, sunCoreMat);
  eclipseGroup.add(sunCore);

  const coronaGeo = new THREE.RingGeometry(3.15, 3.85, 48);
  const coronaMat = new THREE.MeshBasicMaterial({
    color: 0xd92828,
    side: THREE.DoubleSide,
    fog: false,
  });
  const eclipseCorona = new THREE.Mesh(coronaGeo, coronaMat);
  eclipseCorona.lookAt(0, 0, 0);
  eclipseGroup.add(eclipseCorona);
  group.add(eclipseGroup);

  geometries.push(sunCoreGeo, coronaGeo);
  localMaterials.push(sunCoreMat, coronaMat);

  return {
    group,
    embersMesh,
    emberSeeds,
    eclipseCorona,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      localMaterials.forEach((m) => m.dispose());
    },
  };
}

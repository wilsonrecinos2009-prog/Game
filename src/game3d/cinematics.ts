import * as THREE from 'three';
import { CinematicId } from '../game/types';
import { SanctuaryMaterials } from './materials';
import {
  buildAshClearingEnvironment,
  buildBonfireExhibit,
  buildKaelExhibit,
  buildRelicExhibit,
} from './models';
import { SanctuaryTextureSet } from './textures';

export const CINEMATIC_STORAGE_KEY = 'eclipse_unlocked_cinematics_v1';

export interface CinematicSubtitle {
  startSec: number;
  endSec: number;
  speaker?: string;
  text: string;
}

export interface CinematicMeta {
  id: CinematicId;
  title: string;
  subtitle: string;
  zoneLabel: string;
  isBossEntry: boolean;
  durationSec: number;
  bgHex: number;
  fogDensity: number;
  keyLightHex: number;
  rimLightHex: number;
  cameraPoints: [number, number, number][];
  lookPoints: [number, number, number][];
  subtitles: CinematicSubtitle[];
}

export const CINEMATICS: CinematicMeta[] = [
  {
    id: 'prologue',
    title: 'Obertura del Reloj Detenido',
    subtitle: 'Prólogo · El despertar bajo la ceniza',
    zoneLabel: 'Bosque de las Cenizas',
    isBossEntry: false,
    durationSec: 13.5,
    bgHex: 0x110b0d,
    fogDensity: 0.032,
    keyLightHex: 0xffd7b0,
    rimLightHex: 0xd92e2e,
    cameraPoints: [
      [4.6, 0.85, 5.4],
      [2.2, 1.55, 4.1],
      [-1.4, 2.35, 3.8],
      [-3.2, 3.2, 5.2],
      [0.4, 2.0, 6.2],
    ],
    lookPoints: [
      [0, 0.9, 0],
      [0, 1.35, 0],
      [0, 2.2, -0.8],
      [-0.4, 2.7, -1.6],
      [0, 1.75, 0],
    ],
    subtitles: [
      {
        startSec: 0.5,
        endSec: 4.5,
        speaker: 'Crónica de Hierro',
        text: 'Cuando el Gran Reloj dejó de latir, el Sol Negro selló el cielo sobre los vivos y los caídos.',
      },
      {
        startSec: 4.7,
        endSec: 9.0,
        speaker: 'Crónica de Hierro',
        text: 'Tu sombra fue devorada por el Estigma, mas cada golpe de acero todavía puede quebrar el ocaso.',
      },
      {
        startSec: 9.2,
        endSec: 13.2,
        text: 'Cruza los cinco biomas del Eclipse, jura tu pacto y reclama el destino del Trono.',
      },
    ],
  },
  {
    id: 'kael_intro',
    title: 'Kael el Renegado',
    subtitle: 'Duelo de Espadas · Umbral del Bosque',
    zoneLabel: 'Bosque de las Cenizas',
    isBossEntry: true,
    durationSec: 11.5,
    bgHex: 0x120c0c,
    fogDensity: 0.036,
    keyLightHex: 0xffd2a6,
    rimLightHex: 0xd93636,
    cameraPoints: [
      [-3.2, 0.75, 3.9],
      [-1.1, 1.45, 2.5],
      [1.2, 1.85, 2.3],
      [2.8, 1.5, 3.6],
    ],
    lookPoints: [
      [0, 1.0, 0],
      [0, 1.65, 0.1],
      [0.15, 1.8, 0.15],
      [0, 1.35, 0],
    ],
    subtitles: [
      {
        startSec: 0.4,
        endSec: 5.5,
        speaker: 'Kael el Renegado',
        text: 'Ningún portador del Estigma cruzó jamás este claro sin probar antes el peso de mi mandoble.',
      },
      {
        startSec: 5.7,
        endSec: 11.0,
        speaker: 'Kael el Renegado',
        text: 'Sin hechizos ni escudos: que el choque de nuestras hojas decida quién merece seguir caminando.',
      },
    ],
  },
  {
    id: 'cathedral_arrival',
    title: 'La Catedral Sumergida',
    subtitle: 'Capítulo II · Aguas Negras y Vitrales',
    zoneLabel: 'Catedral Sumergida',
    isBossEntry: false,
    durationSec: 12.5,
    bgHex: 0x091018,
    fogDensity: 0.034,
    keyLightHex: 0x9ec8eb,
    rimLightHex: 0xb8243c,
    cameraPoints: [
      [0.2, 1.1, 6.8],
      [-2.1, 1.9, 4.4],
      [1.8, 2.5, 2.6],
      [0.0, 1.5, 3.9],
    ],
    lookPoints: [
      [0, 1.5, -2.0],
      [0, 2.2, -2.5],
      [0, 2.5, -2.8],
      [0, 1.35, -1.2],
    ],
    subtitles: [
      {
        startSec: 0.4,
        endSec: 6.0,
        speaker: 'Voz del Abismo',
        text: 'Bajo las aguas inmóviles yacen los templos que rezaron al alba antes de que la sangre tiñera el vidrio.',
      },
      {
        startSec: 6.2,
        endSec: 12.0,
        text: 'En el corazón de la nave hundida aguarda Vespera, guardiana del último relicario sagrado.',
      },
    ],
  },
  {
    id: 'vespera_intro',
    title: 'Vespera, Dama del Relicario',
    subtitle: 'Custodia de la Catedral · Filo del Vitral',
    zoneLabel: 'Catedral Sumergida',
    isBossEntry: true,
    durationSec: 11.5,
    bgHex: 0x0d0a16,
    fogDensity: 0.035,
    keyLightHex: 0xc2d8f0,
    rimLightHex: 0xe02848,
    cameraPoints: [
      [3.4, 0.8, 4.2],
      [1.3, 1.7, 2.7],
      [-1.2, 2.2, 2.4],
      [0.0, 1.4, 3.8],
    ],
    lookPoints: [
      [0, 1.1, 0],
      [0, 1.75, 0],
      [0, 1.9, 0],
      [0, 1.4, 0],
    ],
    subtitles: [
      {
        startSec: 0.4,
        endSec: 5.8,
        speaker: 'Vespera',
        text: 'El agua negra conserva intacta la fe de quienes cayeron… y también la hoja que los vengará.',
      },
      {
        startSec: 6.0,
        endSec: 11.0,
        speaker: 'Vespera',
        text: 'Inclínate ante el vitral carmesí o únete al coro silencioso bajo las bóvedas.',
      },
    ],
  },
  {
    id: 'verdugo_intro',
    title: 'El Verdugo Silencioso',
    subtitle: 'Cuchilla del Reloj · Catacumbas Profundas',
    zoneLabel: 'Catacumbas del Reloj',
    isBossEntry: true,
    durationSec: 11.5,
    bgHex: 0x130d0b,
    fogDensity: 0.038,
    keyLightHex: 0xf2c894,
    rimLightHex: 0xd93828,
    cameraPoints: [
      [-3.8, 0.9, 4.6],
      [-1.5, 1.65, 3.0],
      [1.4, 2.25, 2.7],
      [0.2, 1.35, 4.1],
    ],
    lookPoints: [
      [0, 1.15, 0],
      [0, 1.85, 0],
      [0, 1.95, 0],
      [0, 1.35, 0],
    ],
    subtitles: [
      {
        startSec: 0.4,
        endSec: 5.5,
        text: 'Los péndulos de bronce oscilan en tinieblas eternas midiendo los últimos latidos de los intrusos.',
      },
      {
        startSec: 5.7,
        endSec: 11.0,
        speaker: 'Sentencia del Hierro',
        text: 'El Verdugo Silencioso no pronuncia condena alguna; su guillotina habla por el Reloj.',
      },
    ],
  },
  {
    id: 'malakor_intro',
    title: 'Malakor, Señor del Eclipse',
    subtitle: 'Trono del Sol Negro · Confrontación Final',
    zoneLabel: 'Nexo del Eclipse',
    isBossEntry: true,
    durationSec: 13.5,
    bgHex: 0x1a0609,
    fogDensity: 0.028,
    keyLightHex: 0xffc694,
    rimLightHex: 0xff2838,
    cameraPoints: [
      [0.0, 0.75, 6.4],
      [-2.8, 1.65, 4.4],
      [2.6, 2.6, 3.6],
      [0.0, 2.1, 4.6],
    ],
    lookPoints: [
      [0, 1.4, 0],
      [0, 1.95, 0],
      [0, 2.2, -0.3],
      [0, 1.85, 0],
    ],
    subtitles: [
      {
        startSec: 0.5,
        endSec: 6.5,
        speaker: 'Malakor',
        text: 'Crucificaste la ceniza y desafiaste el Estigma para llegar hasta el corazón del Sol Negro.',
      },
      {
        startSec: 6.8,
        endSec: 13.0,
        speaker: 'Malakor',
        text: 'Yo soy la cerradura que retiene la nada eterna. ¡Demuestra con tu acero que eres digno del Trono!',
      },
    ],
  },
];

export function getCinematicMeta(id: CinematicId): CinematicMeta {
  return CINEMATICS.find((c) => c.id === id) || CINEMATICS[0];
}

export function loadUnlockedCinematics(): CinematicId[] {
  try {
    const raw = localStorage.getItem(CINEMATIC_STORAGE_KEY);
    if (!raw) return ['prologue'];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return ['prologue'];
    const valid = parsed.filter((id): id is CinematicId =>
      CINEMATICS.some((c) => c.id === id)
    );
    return valid.includes('prologue') ? valid : ['prologue', ...valid];
  } catch {
    return ['prologue'];
  }
}

export function unlockCinematicGlobal(id: CinematicId): CinematicId[] {
  const current = loadUnlockedCinematics();
  if (!current.includes(id)) {
    const next = [...current, id];
    try {
      localStorage.setItem(CINEMATIC_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage error
    }
    return next;
  }
  return current;
}

export interface BuiltCinematicStage {
  group: THREE.Group;
  gears: THREE.Object3D[];
  pendulum?: THREE.Object3D;
  crystal?: THREE.Object3D;
  satellites?: THREE.Object3D[];
  ringOuter?: THREE.Object3D;
  ringInner?: THREE.Object3D;
  kaelUpper?: THREE.Object3D;
  kaelSword?: THREE.Object3D;
  kaelCape?: THREE.Object3D;
  eclipseCorona: THREE.Mesh;
  embersMesh: THREE.InstancedMesh;
  emberSeeds: { x: number; y: number; z: number; speed: number; phase: number; scale: number }[];
  dispose: () => void;
}

function buildGearWheel(
  radius: number,
  thickness: number,
  teeth: number,
  material: THREE.Material,
  geometries: THREE.BufferGeometry[]
): THREE.Group {
  const g = new THREE.Group();
  const rimGeo = new THREE.TorusGeometry(radius, radius * 0.12, 10, 32);
  const spokeGeo = new THREE.BoxGeometry(radius * 1.85, radius * 0.14, thickness);
  const toothGeo = new THREE.BoxGeometry(radius * 0.16, radius * 0.24, thickness);
  const hubGeo = new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, thickness * 1.35, 12);
  hubGeo.rotateX(Math.PI / 2);

  g.add(new THREE.Mesh(rimGeo, material));
  for (let s = 0; s < 3; s++) {
    const spoke = new THREE.Mesh(spokeGeo, material);
    spoke.rotation.z = (s / 3) * Math.PI;
    g.add(spoke);
  }
  for (let t = 0; t < teeth; t++) {
    const ang = (t / teeth) * Math.PI * 2;
    const tooth = new THREE.Mesh(toothGeo, material);
    tooth.position.set(Math.cos(ang) * (radius + radius * 0.12), Math.sin(ang) * (radius + radius * 0.12), 0);
    tooth.rotation.z = ang + Math.PI / 2;
    g.add(tooth);
  }
  g.add(new THREE.Mesh(hubGeo, material));
  geometries.push(rimGeo, spokeGeo, toothGeo, hubGeo);
  return g;
}

function buildGothicArch(
  width: number,
  height: number,
  mat: THREE.Material,
  trimMat: THREE.Material,
  geometries: THREE.BufferGeometry[]
): THREE.Group {
  const arch = new THREE.Group();
  const pillarGeo = new THREE.BoxGeometry(0.38, height, 0.44);
  const left = new THREE.Mesh(pillarGeo, mat);
  left.position.set(-width / 2, height / 2, 0);
  const right = new THREE.Mesh(pillarGeo, mat);
  right.position.set(width / 2, height / 2, 0);

  const archShape = new THREE.Shape();
  archShape.moveTo(-width / 2 - 0.2, height);
  archShape.quadraticCurveTo(0, height + 1.45, width / 2 + 0.2, height);
  archShape.lineTo(width / 2 - 0.12, height - 0.2);
  archShape.quadraticCurveTo(0, height + 0.92, -width / 2 + 0.12, height - 0.2);
  archShape.closePath();

  const archGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: 0.38,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  archGeo.translate(0, 0, -0.19);
  const topArch = new THREE.Mesh(archGeo, trimMat);

  arch.add(left, right, topArch);
  geometries.push(pillarGeo, archGeo);
  return arch;
}

function buildDignitaryFigure(
  variant: 'vespera' | 'verdugo' | 'malakor',
  mats: SanctuaryMaterials,
  geometries: THREE.BufferGeometry[],
  extraMaterials: THREE.Material[]
): { group: THREE.Group; upper: THREE.Group; weapon: THREE.Object3D; cape: THREE.Object3D } {
  const group = new THREE.Group();

  const plinthGeo = new THREE.CylinderGeometry(1.05, 1.24, 0.2, 10);
  const plinth = new THREE.Mesh(plinthGeo, mats.basalt);
  plinth.position.y = 0.1;
  group.add(plinth);
  geometries.push(plinthGeo);

  // Robed lower / armored greaves (LatheGeometry)
  const lowerPts =
    variant === 'vespera'
      ? [
          new THREE.Vector2(0.08, 0),
          new THREE.Vector2(0.62, 0.05),
          new THREE.Vector2(0.42, 0.55),
          new THREE.Vector2(0.28, 1.05),
        ]
      : [
          new THREE.Vector2(0.06, 0),
          new THREE.Vector2(0.45, 0.08),
          new THREE.Vector2(0.38, 0.58),
          new THREE.Vector2(0.32, 1.08),
        ];
  const lowerGeo = new THREE.LatheGeometry(lowerPts, 14);
  const lowerMesh = new THREE.Mesh(
    lowerGeo,
    variant === 'vespera' ? mats.crimsonCloth : mats.darkIron
  );
  lowerMesh.position.y = 0.2;
  group.add(lowerMesh);
  geometries.push(lowerGeo);

  const upper = new THREE.Group();
  upper.position.y = 1.24;
  group.add(upper);

  const torsoPts = [
    new THREE.Vector2(0.1, 0),
    new THREE.Vector2(variant === 'vespera' ? 0.26 : 0.34, 0.08),
    new THREE.Vector2(variant === 'malakor' ? 0.48 : 0.38, 0.68),
    new THREE.Vector2(0.18, 0.92),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 12);
  const torsoMesh = new THREE.Mesh(
    torsoGeo,
    variant === 'malakor' ? mats.darkIron : mats.blade
  );
  upper.add(torsoMesh);
  geometries.push(torsoGeo);

  // Pauldrons
  const pauldronGeo = new THREE.SphereGeometry(
    variant === 'malakor' ? 0.28 : 0.21,
    14,
    10,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.6
  );
  geometries.push(pauldronGeo);
  for (const side of [-1, 1]) {
    const p = new THREE.Mesh(
      pauldronGeo,
      variant === 'verdugo' ? mats.darkIron : mats.goldTrim
    );
    p.position.set(side * (variant === 'malakor' ? 0.52 : 0.42), 0.72, 0);
    p.rotation.z = -side * 0.45;
    upper.add(p);
  }

  // Head & Crown/Helm
  const helmGroup = new THREE.Group();
  helmGroup.position.set(0, 0.96, 0);
  const helmGeo = new THREE.CylinderGeometry(0.16, 0.22, 0.42, 10);
  const helm = new THREE.Mesh(helmGeo, mats.darkIron);
  helm.position.y = 0.21;
  helmGroup.add(helm);
  geometries.push(helmGeo);

  const visorGeo = new THREE.BoxGeometry(0.22, 0.045, 0.14);
  const visorMat =
    variant === 'vespera'
      ? new THREE.MeshStandardMaterial({
          color: 0xd0e8ff,
          emissive: 0x8cc8ff,
          emissiveIntensity: 2.0,
        })
      : mats.visorGlow;
  if (variant === 'vespera') extraMaterials.push(visorMat);
  const visor = new THREE.Mesh(visorGeo, visorMat);
  visor.position.set(0, 0.22, 0.14);
  helmGroup.add(visor);
  geometries.push(visorGeo);

  if (variant === 'vespera' || variant === 'malakor') {
    const hornGeo = new THREE.ConeGeometry(0.055, 0.48, 8);
    geometries.push(hornGeo);
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(
        hornGeo,
        variant === 'malakor' ? mats.goldTrim : mats.edgeHighlight
      );
      horn.position.set(side * 0.16, 0.54, 0);
      horn.rotation.z = -side * 0.36;
      helmGroup.add(horn);
    }
  }
  upper.add(helmGroup);

  // Flowing Cape
  const capeShape = new THREE.Shape();
  capeShape.moveTo(-0.36, 0.78);
  capeShape.lineTo(0.36, 0.78);
  capeShape.lineTo(0.62, -0.92);
  capeShape.lineTo(0, -1.05);
  capeShape.lineTo(-0.62, -0.92);
  capeShape.closePath();
  const capeGeo = new THREE.ExtrudeGeometry(capeShape, {
    depth: 0.03,
    bevelEnabled: false,
  });
  const cape = new THREE.Mesh(capeGeo, mats.crimsonCloth);
  cape.position.set(0, 0, -0.28);
  cape.rotation.x = 0.2;
  upper.add(cape);
  geometries.push(capeGeo);

  // Signature Weapon
  const weapon = new THREE.Group();
  weapon.position.set(0.46, 0.42, 0.34);
  weapon.rotation.set(0.24, -0.2, 0.46);

  const shaftGeo = new THREE.CylinderGeometry(0.03, 0.035, 1.95, 10);
  const shaft = new THREE.Mesh(shaftGeo, mats.darkIron);
  shaft.position.y = 0.55;
  weapon.add(shaft);
  geometries.push(shaftGeo);

  if (variant === 'verdugo') {
    const axeShape = new THREE.Shape();
    axeShape.moveTo(0, 0.25);
    axeShape.lineTo(0.55, 0.65);
    axeShape.quadraticCurveTo(0.65, 0, 0.52, -0.58);
    axeShape.lineTo(0, -0.22);
    axeShape.closePath();
    const axeGeo = new THREE.ExtrudeGeometry(axeShape, {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    axeGeo.translate(0, 0, -0.02);
    const axe = new THREE.Mesh(axeGeo, mats.edgeHighlight);
    axe.position.y = 1.15;
    weapon.add(axe);
    geometries.push(axeGeo);
  } else {
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.08, 0);
    bladeShape.lineTo(0.08, 0);
    bladeShape.lineTo(0.05, 1.45);
    bladeShape.lineTo(0, 1.72);
    bladeShape.lineTo(-0.05, 1.45);
    bladeShape.closePath();
    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.035,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    bladeGeo.translate(0, 0, -0.0175);
    const blade = new THREE.Mesh(
      bladeGeo,
      variant === 'malakor' ? mats.eclipseCrystal : mats.edgeHighlight
    );
    blade.position.y = 0.45;
    weapon.add(blade);
    geometries.push(bladeGeo);
  }

  upper.add(weapon);
  return { group, upper, weapon, cape };
}

export function buildCinematicStage(
  id: CinematicId,
  mats: SanctuaryMaterials,
  textures: SanctuaryTextureSet,
  extraMaterials: THREE.Material[]
): BuiltCinematicStage {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const gears: THREE.Object3D[] = [];

  const env = buildAshClearingEnvironment(mats);
  group.add(env.group);

  let pendulum: THREE.Object3D | undefined;
  let crystal: THREE.Object3D | undefined;
  let satellites: THREE.Object3D[] | undefined;
  let ringOuter: THREE.Object3D | undefined;
  let ringInner: THREE.Object3D | undefined;
  let kaelUpper: THREE.Object3D | undefined;
  let kaelSword: THREE.Object3D | undefined;
  let kaelCape: THREE.Object3D | undefined;

  if (id === 'prologue') {
    const bonfire = buildBonfireExhibit(mats, textures, extraMaterials);
    group.add(bonfire.group);
    ringOuter = bonfire.animatedNodes.ringOuter;
    geometries.push(...bonfire.geometries);

    const g1 = buildGearWheel(1.9, 0.18, 16, mats.goldTrim, geometries);
    g1.position.set(-1.6, 2.8, -3.2);
    group.add(g1);
    gears.push(g1);

    const g2 = buildGearWheel(1.15, 0.15, 12, mats.darkIron, geometries);
    g2.position.set(1.3, 3.6, -3.4);
    group.add(g2);
    gears.push(g2);
  } else if (id === 'kael_intro') {
    const kael = buildKaelExhibit(mats, textures, extraMaterials);
    group.add(kael.group);
    kaelUpper = kael.animatedNodes.kaelUpper;
    kaelSword = kael.animatedNodes.kaelSword;
    kaelCape = kael.animatedNodes.kaelCape;
    geometries.push(...kael.geometries);
  } else if (id === 'cathedral_arrival') {
    const waterGeo = new THREE.CircleGeometry(7.2, 36);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b1622,
      metalness: 0.25,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.85,
    });
    extraMaterials.push(waterMat);
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.position.y = 0.04;
    group.add(water);
    geometries.push(waterGeo);

    for (let i = 0; i < 3; i++) {
      const arch = buildGothicArch(3.8, 3.4, mats.basalt, mats.goldTrim, geometries);
      arch.position.set(0, 0, -1.2 - i * 2.2);
      group.add(arch);
    }

    const relic = buildRelicExhibit(mats, textures, extraMaterials);
    relic.group.position.set(0, 0, -2.5);
    group.add(relic.group);
    crystal = relic.animatedNodes.crystal;
    ringOuter = relic.animatedNodes.ringOuter;
    ringInner = relic.animatedNodes.ringInner;
    satellites = relic.animatedNodes.satellites;
    geometries.push(...relic.geometries);
  } else if (id === 'vespera_intro') {
    const waterGeo = new THREE.CircleGeometry(6.4, 32);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x101828,
      metalness: 0.2,
      roughness: 0.1,
      transparent: true,
      opacity: 0.82,
    });
    extraMaterials.push(waterMat);
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.position.y = 0.03;
    group.add(water);
    geometries.push(waterGeo);

    const arch = buildGothicArch(4.2, 3.6, mats.basalt, mats.goldTrim, geometries);
    arch.position.set(0, 0, -2.2);
    group.add(arch);

    const fig = buildDignitaryFigure('vespera', mats, geometries, extraMaterials);
    group.add(fig.group);
    kaelUpper = fig.upper;
    kaelSword = fig.weapon;
    kaelCape = fig.cape;
  } else if (id === 'verdugo_intro') {
    const arch = buildGothicArch(4.6, 3.8, mats.darkIron, mats.goldTrim, geometries);
    arch.position.set(0, 0, -2.0);
    group.add(arch);

    const g1 = buildGearWheel(1.6, 0.18, 14, mats.goldTrim, geometries);
    g1.position.set(0, 2.5, -2.5);
    group.add(g1);
    gears.push(g1);

    const pendGroup = new THREE.Group();
    pendGroup.position.set(0, 3.8, -1.6);
    const rodGeo = new THREE.CylinderGeometry(0.03, 0.03, 2.2, 8);
    const rod = new THREE.Mesh(rodGeo, mats.darkIron);
    rod.position.y = -1.1;
    const cresGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.06, 16, 1, false, 0, Math.PI);
    cresGeo.rotateX(Math.PI / 2);
    const cres = new THREE.Mesh(cresGeo, mats.edgeHighlight);
    cres.position.y = -2.2;
    pendGroup.add(rod, cres);
    group.add(pendGroup);
    geometries.push(rodGeo, cresGeo);
    pendulum = pendGroup;

    const fig = buildDignitaryFigure('verdugo', mats, geometries, extraMaterials);
    group.add(fig.group);
    kaelUpper = fig.upper;
    kaelSword = fig.weapon;
    kaelCape = fig.cape;
  } else {
    // malakor_intro
    const fig = buildDignitaryFigure('malakor', mats, geometries, extraMaterials);
    group.add(fig.group);
    kaelUpper = fig.upper;
    kaelSword = fig.weapon;
    kaelCape = fig.cape;

    const haloGeo = new THREE.TorusGeometry(1.85, 0.055, 12, 48);
    const halo = new THREE.Mesh(haloGeo, mats.eclipseCrystal);
    halo.position.set(0, 2.35, -0.6);
    group.add(halo);
    geometries.push(haloGeo);
    ringOuter = halo;

    const g1 = buildGearWheel(2.3, 0.16, 18, mats.darkIron, geometries);
    g1.position.set(0, 2.35, -1.1);
    group.add(g1);
    gears.push(g1);
  }

  return {
    group,
    gears,
    pendulum,
    crystal,
    satellites,
    ringOuter,
    ringInner,
    kaelUpper,
    kaelSword,
    kaelCape,
    eclipseCorona: env.eclipseCorona,
    embersMesh: env.embersMesh,
    emberSeeds: env.emberSeeds,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      env.dispose();
    },
  };
}

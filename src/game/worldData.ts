import {
  ActiveCovenant,
  AmbushZone,
  Bonfire,
  Chest,
  ClassDef,
  ClassId,
  CovenantAltar,
  CovenantKind,
  EliteBounty,
  EnvTrap,
  Item,
  Platform,
  RelicDef,
  RelicId,
  SecretWall,
  SkillDef,
} from './types';
import { PROLOGUE_BY_CLASS } from './storyData';

export const CANVAS_W = 480;
export const CANVAS_H = 270;
export const TILE = 16;
export const WORLD_W = 7200;

export const ZONE_NAMES = [
  'Bosque de las Cenizas',
  'Colina de las Espadas',
  'Catedral Sumergida',
  'Catacumbas del Reloj',
  'Nexo del Eclipse',
];

export const BONFIRES: Bonfire[] = [
  { id: 0, x: 80, name: 'Santuario de Ceniza', zone: 0 },
  { id: 1, x: 1420, name: 'Colina de las Espadas', zone: 1 },
  { id: 2, x: 2980, name: 'Atrio de la Catedral', zone: 2 },
  { id: 3, x: 4500, name: 'Cripta del Péndulo', zone: 3 },
  { id: 4, x: 5990, name: 'Umbral del Estigma', zone: 4 },
  { id: 5, x: 6630, name: 'Altar del Eclipse', zone: 4 },
];

export const CLASES: Record<ClassId, ClassDef> = {
  esp: {
    id: 'esp',
    name: 'Espadachín Errante',
    title: 'Portador del Estigma',
    description:
      'Inspirado en el Espadachín Negro. Equilibrado, con ondas de acero, parry mortal y Furia del Berserker al límite de la muerte.',
    prologue: PROLOGUE_BY_CLASS.esp.paragraphs[0],
    branches: ['Filo', 'Voluntad'],
    hp: 105,
    str: 8,
    def: 3,
    startWeaponIdx: 0,
  },
  caz: {
    id: 'caz',
    name: 'Cazador de Sombras',
    title: 'Hoja Furtiva',
    description:
      'Velocidad letal y críticos devastadores. Domina cortes relámpago, lluvia de dagas en abanico y ejecución tras la espalda.',
    prologue: PROLOGUE_BY_CLASS.caz.paragraphs[0],
    branches: ['Sombra', 'Cacería'],
    hp: 88,
    str: 9,
    def: 2,
    startWeaponIdx: 3,
  },
  pen: {
    id: 'pen',
    name: 'Caballero Penitente',
    title: 'Bastión de Hierro',
    description:
      'Armadura forjada en culpa. Escala daño con su defensa, refleja golpes con espinas y aplasta enemigos con su escudo.',
    prologue: PROLOGUE_BY_CLASS.pen.paragraphs[0],
    branches: ['Penitencia', 'Bastión'],
    hp: 130,
    str: 6,
    def: 6,
    startWeaponIdx: 1,
  },
};

export const PELO: [string, string][] = [
  ['Negro', '#1a1414'],
  ['Ceniza', '#9a9a9a'],
  ['Blanco', '#e8e4dc'],
  ['Rojo óxido', '#8a2a1c'],
];

export const CAPA: [string, string][] = [
  ['Sangre', '#7a1010'],
  ['Noche', '#1f2a44'],
  ['Musgo', '#2f3d2a'],
  ['Hueso', '#b8ad98'],
];

export const ARMAS: [string, number, 1 | 2 | 3 | 4][] = [
  ['Espada mellada', 4, 1],
  ['Espada de hierro negro', 8, 1],
  ['Hacha del verdugo', 11, 1],
  ['Daga del halcón', 13, 2],
  ['Mandoble de los halcones', 18, 2],
  ['Alabarda de vitral', 23, 3],
  ['Hoja forjada en sangre', 28, 3],
  ['Segadora del péndulo', 34, 4],
  ['Matadragones de hierro', 40, 4],
];

export const ARMAD: [string, number, 1 | 2 | 3 | 4][] = [
  ['Harapos del errante', 0, 1],
  ['Gambesón curtido', 3, 1],
  ['Cota de acero negro', 6, 2],
  ['Peto del cuervo', 10, 2],
  ['Manto de la catedral', 14, 3],
  ['Armadura del penitente', 18, 3],
  ['Coraza del cronómetro', 23, 4],
  ['Coraza del Berserker', 28, 4],
];

export const SKILLS: SkillDef[] = [
  {
    id: 'onda',
    branch: 'Filo',
    cls: 'esp',
    name: 'Corte ondulante',
    cost: 1,
    req: null,
    type: 'a',
    mult: 1.65,
    fury: 25,
    proj: true,
    range: 0,
    desc: 'Proyecta una onda de hierro a distancia ×1.65 (25 furia).',
  },
  {
    id: 'salto',
    branch: 'Filo',
    cls: 'esp',
    name: 'Tajo saltado',
    cost: 1,
    req: 'onda',
    type: 'a',
    mult: 2.45,
    fury: 30,
    range: 62,
    leap: true,
    am: 28,
    dl: 18,
    desc: 'Saltas y descargas el espadón contra el suelo ×2.45 (30 furia).',
  },
  {
    id: 'danza',
    branch: 'Filo',
    cls: 'esp',
    name: 'Torbellino de acero',
    cost: 2,
    req: 'salto',
    type: 'a',
    mult: 0.95,
    fury: 45,
    mh: true,
    hn: 5,
    both: true,
    range: 60,
    desc: '5 tajos circulares imparables ×0.95 cada uno (45 furia).',
  },
  {
    id: 'volun',
    branch: 'Voluntad',
    cls: 'esp',
    name: 'Voluntad errante',
    cost: 1,
    req: null,
    type: 'p',
    desc: 'Regeneras vida lentamente y recibes 12% menos de daño.',
  },
  {
    id: 'parry',
    branch: 'Voluntad',
    cls: 'esp',
    name: 'Contraataque mortal',
    cost: 1,
    req: 'volun',
    type: 'a',
    fury: 20,
    parry: true,
    desc: 'Postura de parry ampliada: anulas el golpe, contraatacas ×3.2 y aturdes (20 furia).',
  },
  {
    id: 'bers',
    branch: 'Voluntad',
    cls: 'esp',
    name: 'Armadura del Berserker',
    cost: 2,
    req: 'parry',
    type: 'p',
    desc: 'Con menos de 40% de vida desatas furia oscura: +55% de daño y +15% crítico.',
  },
  {
    id: 'pies',
    branch: 'Sombra',
    cls: 'caz',
    name: 'Pies ligeros',
    cost: 1,
    req: null,
    type: 'p',
    desc: '+25% velocidad de movimiento y el dash se recarga mucho más rápido.',
  },
  {
    id: 'relamp',
    branch: 'Sombra',
    cls: 'caz',
    name: 'Corte relámpago',
    cost: 1,
    req: 'pies',
    type: 'a',
    mult: 1.35,
    fury: 25,
    dash: true,
    dv: 9,
    dt: 10,
    mh: true,
    hn: 3,
    both: false,
    range: 46,
    desc: 'Embestida veloz con 3 cortes seguidos ×1.35 (25 furia).',
  },
  {
    id: 'fantasma',
    branch: 'Sombra',
    cls: 'caz',
    name: 'Ejecución sombría',
    cost: 2,
    req: 'relamp',
    type: 'a',
    mult: 2.7,
    fury: 35,
    ign: true,
    tp: true,
    range: 48,
    desc: 'Te teletransportas tras el enemigo cercano con crítico seguro ×2.7 (35 furia).',
  },
  {
    id: 'ojo',
    branch: 'Cacería',
    cls: 'caz',
    name: 'Ojo de halcón',
    cost: 1,
    req: null,
    type: 'p',
    desc: '+16% probabilidad crítica y tus críticos infligen ×2.15.',
  },
  {
    id: 'dagas',
    branch: 'Cacería',
    cls: 'caz',
    name: 'Lluvia de dagas',
    cost: 1,
    req: 'ojo',
    type: 'a',
    mult: 0.95,
    fury: 20,
    proj: true,
    fan: [-0.75, 0, 0.75],
    range: 0,
    desc: 'Lanzas 3 dagas en abanico ×0.95 cada una (20 furia).',
  },
  {
    id: 'caza',
    branch: 'Cacería',
    cls: 'caz',
    name: 'Sed de caza',
    cost: 2,
    req: 'dagas',
    type: 'p',
    desc: 'Cada enemigo abatido restaura 8% de vida y otorga 25 de furia.',
  },
  {
    id: 'carne',
    branch: 'Penitencia',
    cls: 'pen',
    name: 'Carne curtida',
    cost: 1,
    req: null,
    type: 'p',
    desc: '+40 vida máxima permanente.',
  },
  {
    id: 'espinas',
    branch: 'Penitencia',
    cls: 'pen',
    name: 'Espinas de culpa',
    cost: 1,
    req: 'carne',
    type: 'p',
    desc: 'Reflejas el 40% del daño recibido hacia el atacante.',
  },
  {
    id: 'juicio',
    branch: 'Penitencia',
    cls: 'pen',
    name: 'Juicio penitente',
    cost: 2,
    req: 'espinas',
    type: 'a',
    mult: 2.1,
    fury: 40,
    range: 76,
    both: true,
    fj: true,
    stun: 75,
    desc: 'Impacto sísmico en área: escala con tu defensa y aturde (40 furia).',
  },
  {
    id: 'escudo',
    branch: 'Bastión',
    cls: 'pen',
    name: 'Muro de hierro',
    cost: 1,
    req: null,
    type: 'a',
    fury: 15,
    guard: true,
    desc: 'Bloqueas 80% del daño durante 1.6 s (15 furia).',
  },
  {
    id: 'embest',
    branch: 'Bastión',
    cls: 'pen',
    name: 'Embestida de escudo',
    cost: 1,
    req: 'escudo',
    type: 'a',
    mult: 1.55,
    fury: 20,
    range: 48,
    dash: true,
    dv: 6.5,
    stun: 60,
    desc: 'Arremetes con el escudo y aturdes al objetivo ×1.55 (20 furia).',
  },
  {
    id: 'voto',
    branch: 'Bastión',
    cls: 'pen',
    name: 'Voto de hierro',
    cost: 2,
    req: 'embest',
    type: 'p',
    desc: '+6 defensa permanente y ganas el doble de furia al recibir golpes.',
  },
  {
    id: 'pact_ash_nova',
    branch: 'Ceniza',
    cls: 'faction',
    faction: 'ash',
    name: 'Erupción de Ceniza',
    cost: 0,
    req: null,
    type: 'a',
    mult: 2.35,
    fury: 25,
    range: 74,
    both: true,
    ign: true,
    stun: 50,
    desc: 'Habilidad de Facción · Estallido de ascuas ×2.35 en área, purga 15 de Estigma y restaura 12% Vida (25 furia).',
  },
  {
    id: 'pact_dawn_aegis',
    branch: 'Alba',
    cls: 'faction',
    faction: 'dawn',
    name: 'Juicio del Alba',
    cost: 0,
    req: null,
    type: 'a',
    mult: 2.2,
    fury: 20,
    range: 64,
    both: false,
    stun: 70,
    desc: 'Habilidad de Facción · Onda sagrada ×2.2 que quiebra Postura (×1.8) y concede guardia 1.5 s (20 furia).',
  },
  {
    id: 'pact_blood_harvest',
    branch: 'Carmesí',
    cls: 'faction',
    faction: 'blood',
    name: 'Cosecha Carmesí',
    cost: 0,
    req: null,
    type: 'a',
    mult: 2.45,
    fury: 30,
    range: 66,
    both: true,
    dash: true,
    dv: 7.5,
    dt: 10,
    desc: 'Habilidad de Facción · Arremetida sangrienta ×2.45 que drena el 22% del daño infligido como Vida (30 furia).',
  },
];

export const FACTION_BLESSINGS: Record<
  CovenantKind,
  { id: string; name: string; desc: string; durationSec: number }
> = {
  ash: {
    id: 'blessing_ash',
    name: 'Llama de Ceniza Viva',
    desc: 'Regenera +1.5% Vida cada 2 s, +30% XP obtenido y -20% Estigma recibido.',
    durationSec: 180,
  },
  dawn: {
    id: 'blessing_dawn',
    name: 'Égida del Alba',
    desc: '+40% daño a Postura, +6 Defensa adicional y +30% Oro al vencer enemigos.',
    durationSec: 180,
  },
  blood: {
    id: 'blessing_blood',
    name: 'Frenesí de Sangre',
    desc: '+28% Ataque, +14% Crítico y roba 8% del daño infligido como Vida.',
    durationSec: 180,
  },
};

export const FACTION_SKILL_BY_KIND: Record<CovenantKind, string> = {
  ash: 'pact_ash_nova',
  dawn: 'pact_dawn_aegis',
  blood: 'pact_blood_harvest',
};

export function createInitialPlatforms(): Platform[] {
  const raw: Platform[] = [
    // Zone 0: Bosque de las Cenizas
    { x: 350, y: 142, w: 68, style: 'wood' },
    { x: 560, y: 122, w: 72, style: 'wood' },
    { x: 870, y: 140, w: 76, style: 'wood' },
    { x: 1120, y: 118, w: 80, style: 'stone' },
    // Zone 1: Colina de las Espadas
    { x: 1640, y: 138, w: 74, style: 'stone' },
    { x: 1920, y: 112, w: 76, style: 'stone' },
    { x: 2090, y: 132, w: 62, style: 'stone', moveAxis: 'x', moveRange: 52, moveSpeed: 0.025, phase: 0 },
    { x: 2240, y: 140, w: 84, style: 'stone' },
    { x: 2420, y: 120, w: 64, style: 'stone', moveAxis: 'y', moveRange: 26, moveSpeed: 0.032, phase: 1.2 },
    { x: 2560, y: 118, w: 74, style: 'stone' },
    // Zone 2: Catedral Sumergida
    { x: 3120, y: 138, w: 76, style: 'stone' },
    { x: 3320, y: 116, w: 68, style: 'stone', moveAxis: 'x', moveRange: 48, moveSpeed: 0.028, phase: 0.6 },
    { x: 3455, y: 112, w: 76, style: 'stone' },
    { x: 3690, y: 132, w: 68, style: 'stone', moveAxis: 'y', moveRange: 28, moveSpeed: 0.03, phase: 2.1 },
    { x: 3920, y: 126, w: 80, style: 'stone' },
    // Zone 3: Catacumbas del Reloj
    { x: 4680, y: 136, w: 72, style: 'obsidian' },
    { x: 4850, y: 122, w: 66, style: 'obsidian', moveAxis: 'x', moveRange: 58, moveSpeed: 0.032, phase: 0 },
    { x: 5015, y: 110, w: 78, style: 'obsidian' },
    { x: 5290, y: 124, w: 64, style: 'obsidian', moveAxis: 'y', moveRange: 30, moveSpeed: 0.035, phase: 1.5 },
    { x: 5540, y: 132, w: 74, style: 'obsidian' },
    // Zone 4: Nexo del Eclipse
    { x: 6180, y: 136, w: 76, style: 'obsidian' },
    { x: 6355, y: 110, w: 78, style: 'obsidian' },
    { x: 6715, y: 128, w: 70, style: 'obsidian' },
    { x: 7030, y: 128, w: 66, style: 'obsidian' },
  ];
  return raw.map((p) => ({
    ...p,
    baseX: p.x,
    baseY: p.y,
    dx: 0,
    dy: 0,
  }));
}

export const PLATFORMS: Platform[] = createInitialPlatforms();

export function createInitialChests(): Chest[] {
  const makeItem = (k: 'w' | 'a', idx: number, prefix: string): Item => {
    const src = k === 'w' ? ARMAS[idx] : ARMAD[idx];
    return {
      id: `${prefix}_${k}_${idx}`,
      k,
      n: src[0],
      v: src[1],
      r: src[2],
    };
  };

  return [
    {
      id: 'chest_forest_1',
      x: 595,
      y: 122,
      opened: false,
      gold: 45,
      item: makeItem('w', 2, 'ch1'),
    },
    {
      id: 'chest_forest_2',
      x: 1160,
      y: 118,
      opened: false,
      gold: 60,
      item: makeItem('a', 2, 'ch2'),
    },
    {
      id: 'chest_hill_1',
      x: 1958,
      y: 112,
      opened: false,
      gold: 85,
      item: makeItem('w', 4, 'ch3'),
    },
    {
      id: 'chest_hill_2',
      x: 2596,
      y: 118,
      opened: false,
      gold: 110,
      item: makeItem('a', 3, 'ch4'),
    },
    {
      id: 'chest_cathedral_1',
      x: 3490,
      y: 112,
      opened: false,
      gold: 135,
      item: makeItem('w', 5, 'ch5'),
    },
    {
      id: 'chest_cathedral_2',
      x: 3960,
      y: 126,
      opened: false,
      gold: 150,
      item: makeItem('a', 4, 'ch6'),
    },
    {
      id: 'chest_catacombs_1',
      x: 5055,
      y: 110,
      opened: false,
      gold: 185,
      item: makeItem('w', 7, 'ch7'),
    },
    {
      id: 'chest_eclipse_1',
      x: 6392,
      y: 110,
      opened: false,
      gold: 230,
      item: makeItem('w', 8, 'ch8'),
    },
  ];
}

export const COVENANT_META: Record<CovenantKind, ActiveCovenant> = {
  ash: {
    kind: 'ash',
    name: 'Pacto de la Ceniza Serena',
    boon: '+35 Vida máx. y +25% XP al explorar',
    curse: '-15% Furia obtenida en combate',
  },
  dawn: {
    kind: 'dawn',
    name: 'Pacto del Juramento del Alba',
    boon: '+25% daño a Postura, +5 Def. y +25% Oro',
    curse: '-12% Ataque bruto',
  },
  blood: {
    kind: 'blood',
    name: 'Pacto del Cáliz Carmesí',
    boon: '+24% Ataque y +10% probabilidad crítica',
    curse: '+18% daño recibido y +25% Estigma ganado',
  },
};

export function createInitialAltars(): CovenantAltar[] {
  return [
    {
      id: 'altar_ash',
      x: 940,
      zone: 0,
      kind: 'ash',
      name: COVENANT_META.ash.name,
      boon: COVENANT_META.ash.boon,
      curse: COVENANT_META.ash.curse,
      used: false,
    },
    {
      id: 'altar_dawn',
      x: 3250,
      zone: 2,
      kind: 'dawn',
      name: COVENANT_META.dawn.name,
      boon: COVENANT_META.dawn.boon,
      curse: COVENANT_META.dawn.curse,
      used: false,
    },
    {
      id: 'altar_blood',
      x: 4930,
      zone: 3,
      kind: 'blood',
      name: COVENANT_META.blood.name,
      boon: COVENANT_META.blood.boon,
      curse: COVENANT_META.blood.curse,
      used: false,
    },
  ];
}

export function createInitialTraps(): EnvTrap[] {
  return [
    { id: 'trap_hill_spikes', kind: 'spikes', x: 2145, y: 0, w: 32, h: 10, zone: 1, period: 170, phase: 0, dmg: 14 },
    { id: 'trap_hill_ember', kind: 'ember_vent', x: 2495, y: 0, w: 22, h: 36, zone: 1, period: 150, phase: 40, dmg: 16 },
    { id: 'trap_cath_spikes', kind: 'spikes', x: 3365, y: 0, w: 34, h: 10, zone: 2, period: 160, phase: 25, dmg: 18 },
    { id: 'trap_cath_pendulum', kind: 'pendulum', x: 3760, y: 38, w: 18, h: 96, zone: 2, period: 180, phase: 0, dmg: 22 },
    { id: 'trap_cath_ember', kind: 'ember_vent', x: 4030, y: 0, w: 22, h: 40, zone: 2, period: 145, phase: 70, dmg: 20 },
    { id: 'trap_cata_pend1', kind: 'pendulum', x: 4880, y: 34, w: 20, h: 98, zone: 3, period: 165, phase: 12, dmg: 26 },
    { id: 'trap_cata_ember', kind: 'ember_vent', x: 5110, y: 0, w: 24, h: 44, zone: 3, period: 140, phase: 50, dmg: 24 },
    { id: 'trap_cata_pend2', kind: 'pendulum', x: 5590, y: 34, w: 20, h: 98, zone: 3, period: 155, phase: 80, dmg: 28 },
    { id: 'trap_nexus_spikes', kind: 'spikes', x: 6460, y: 0, w: 36, h: 12, zone: 4, period: 145, phase: 30, dmg: 28 },
  ];
}

export function createInitialAmbushes(): AmbushZone[] {
  return [
    {
      id: 'ambush_forest',
      title: 'Emboscada del Claro Sombrío',
      x: 1020,
      minX: 900,
      maxX: 1150,
      zone: 0,
      waves: [
        { archetype: 'Lobo de ceniza', count: 2 },
        { archetype: 'Saqueador', count: 2, eliteLast: true },
      ],
      goldReward: 85,
      active: false,
      cleared: false,
      currentWave: 0,
    },
    {
      id: 'ambush_hill',
      title: 'Cerco de las Espadas Rotas',
      x: 2730,
      minX: 2610,
      maxX: 2860,
      zone: 1,
      waves: [
        { archetype: 'Esqueleto', count: 2 },
        { archetype: 'Espectro', count: 2, eliteLast: true },
      ],
      goldReward: 135,
      active: false,
      cleared: false,
      currentWave: 0,
    },
    {
      id: 'ambush_catacombs',
      title: 'Trampa de la Bóveda del Reloj',
      x: 5210,
      minX: 5080,
      maxX: 5340,
      zone: 3,
      waves: [
        { archetype: 'Esqueleto', count: 2 },
        { archetype: 'Autómata del Reloj', count: 2, eliteLast: true },
      ],
      goldReward: 210,
      active: false,
      cleared: false,
      currentWave: 0,
    },
  ];
}

export const ELITE_BOUNTIES: EliteBounty[] = [
  {
    id: 'bounty_capellan',
    name: 'Esqueleto',
    title: 'Capellán del Acero',
    zone: 1,
    x: 2300,
    archetype: 'Esqueleto',
    hp: 240,
    atk: 23,
    def: 8,
    xp: 110,
    oro: 130,
    sp: 0.72,
    rewardItem: { id: 'bounty_w_1', k: 'w', n: 'Mandoble del Capellán', v: 21, r: 3 },
  },
  {
    id: 'bounty_diacono',
    name: 'Acólito del Abismo',
    title: 'Diácono de las Aguas',
    zone: 2,
    x: 3820,
    archetype: 'Acólito del Abismo',
    hp: 340,
    atk: 29,
    def: 9,
    xp: 165,
    oro: 185,
    sp: 0.85,
    rewardItem: { id: 'bounty_a_2', k: 'a', n: 'Vestidura del Abismo', v: 17, r: 3 },
  },
  {
    id: 'bounty_guardian',
    name: 'Autómata del Reloj',
    title: 'Guardián del Péndulo',
    zone: 3,
    x: 5470,
    archetype: 'Autómata del Reloj',
    hp: 460,
    atk: 35,
    def: 15,
    xp: 230,
    oro: 245,
    sp: 0.64,
    rewardItem: { id: 'bounty_w_3', k: 'w', n: 'Hoja del Péndulo Eterno', v: 36, r: 4 },
  },
];

export function buildTerrain(): number[] {
  const H: number[] = [];
  let h = 11;
  let s = 7;
  const len = Math.ceil(WORLD_W / TILE) + 4;
  for (let i = 0; i < len; i++) {
    s = (s * 9301 + 49297) % 233280;
    const r = s / 233280;
    if (r < 0.12 && h > 9) h--;
    else if (r > 0.88 && h < 13) h++;
    H.push(h);
  }
  for (const b of BONFIRES) {
    const center = Math.floor(b.x / TILE);
    for (let i = center - 5; i <= center + 5; i++) {
      if (i >= 0 && i < H.length) H[i] = 11;
    }
  }
  // Flatten around NPCs, Altars, Mini-Bosses, and Ambushes
  const flatSpots = [470, 940, 1020, 1280, 1850, 2300, 2730, 3250, 3820, 4320, 4930, 5210, 5470, 5800, 6160];
  for (const nx of flatSpots) {
    const center = Math.floor(nx / TILE);
    for (let i = center - 4; i <= center + 4; i++) {
      if (i >= 0 && i < H.length) H[i] = 11;
    }
  }
  for (let i = Math.floor(6740 / TILE); i < H.length; i++) {
    H[i] = 11;
  }
  return H;
}

export const RELICS: Record<RelicId, RelicDef> = {
  sello_reloj: {
    id: 'sello_reloj',
    name: 'Sello del Reloj Roto',
    subtitle: 'Eco Cortante',
    desc: 'Tu dash deja una sombra afilada que hiere y llena Postura a los enemigos atravesados.',
    color: '#8fb4d0',
  },
  colmillo_carmesi: {
    id: 'colmillo_carmesi',
    name: 'Colmillo Carmesí',
    subtitle: 'Sed de Sangre',
    desc: 'Amplía la ventana de recuperación Rally (+1.5s) y aumenta la vida recuperada al contraatacar al 55%.',
    color: '#e04a3a',
  },
  piedra_templada: {
    id: 'piedra_templada',
    name: 'Piedra de Hierro Templado',
    subtitle: 'Quebrantaacero',
    desc: 'Tus golpes, parries y choques de espada acumulan un 50% más de Postura en el rival.',
    color: '#c2a05a',
  },
  ojo_eclipse: {
    id: 'ojo_eclipse',
    name: 'Ojo del Eclipse',
    subtitle: 'Frenesí de Estilo',
    desc: 'Al alcanzar Rango A, S o ECLIPSE ganas +18% de ataque y +30% de Furia adicional.',
    color: '#d96a74',
  },
  velo_sombra: {
    id: 'velo_sombra',
    name: 'Velo del Sin Sombra',
    subtitle: 'Paso Intocable',
    desc: 'Extiende los frames invulnerables del dash y reduce un 30% el Estigma recibido.',
    color: '#9aa4ac',
  },
  corona_sangre: {
    id: 'corona_sangre',
    name: 'Corona de Vitral Rojo',
    subtitle: 'Fervor Sumergido',
    desc: 'Tus ejecuciones restauran 18% de Vida máxima y tus golpes críticos otorgan +6 de Furia.',
    color: '#e05064',
  },
  engranaje_eterno: {
    id: 'engranaje_eterno',
    name: 'Engranaje del Siglo',
    subtitle: 'Pulso de Acero',
    desc: 'Acelera la recarga del dash un 20% y reduce el daño de trampas ambientales a la mitad.',
    color: '#d8b068',
  },
};

export function createInitialSecretWalls(): SecretWall[] {
  return [
    {
      id: 'wall_forest_1',
      x: 735,
      y: 0,
      w: 18,
      h: 44,
      zone: 0,
      hp: 2,
      maxHp: 2,
      broken: false,
      hint: 'Muro agrietado entre raíces antiguas',
      relicId: 'velo_sombra',
      gold: 55,
    },
    {
      id: 'wall_hill_1',
      x: 1715,
      y: 0,
      w: 18,
      h: 46,
      zone: 1,
      hp: 2,
      maxHp: 2,
      broken: false,
      hint: 'Losa quebradiza bajo los estandartes',
      relicId: 'colmillo_carmesi',
      gold: 80,
    },
    {
      id: 'wall_hill_2',
      x: 2425,
      y: 0,
      w: 18,
      h: 46,
      zone: 1,
      hp: 2,
      maxHp: 2,
      broken: false,
      hint: 'Altar sellado en la ladera de espadas',
      relicId: 'sello_reloj',
      gold: 95,
    },
    {
      id: 'wall_cathedral_1',
      x: 3610,
      y: 0,
      w: 18,
      h: 48,
      zone: 2,
      hp: 2,
      maxHp: 2,
      broken: false,
      hint: 'Vitral sellado tras las aguas negras',
      relicId: 'corona_sangre',
      gold: 140,
    },
    {
      id: 'wall_cathedral_2',
      x: 4080,
      y: 0,
      w: 18,
      h: 48,
      zone: 2,
      hp: 2,
      maxHp: 2,
      broken: false,
      hint: 'Nave lateral hundida',
      relicId: 'ojo_eclipse',
      gold: 155,
    },
    {
      id: 'wall_catacombs_1',
      x: 5400,
      y: 0,
      w: 18,
      h: 50,
      zone: 3,
      hp: 3,
      maxHp: 3,
      broken: false,
      hint: 'Compuerta oxidada del relojero',
      relicId: 'engranaje_eterno',
      gold: 190,
    },
    {
      id: 'wall_eclipse_1',
      x: 6510,
      y: 0,
      w: 18,
      h: 50,
      zone: 4,
      hp: 3,
      maxHp: 3,
      broken: false,
      hint: 'Pilar de obsidiana resonante',
      bonusItem: { id: 'secret_armor_nexus', k: 'a', n: 'Coraza del Sol Negro', v: 29, r: 4 },
      gold: 230,
    },
  ];
}

export function zoneAt(x: number): number {
  if (x < 1450) return 0;
  if (x < 2950) return 1;
  if (x < 4450) return 2;
  if (x < 5950) return 3;
  return 4;
}

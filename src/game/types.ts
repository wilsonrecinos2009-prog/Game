export type ClassId = 'esp' | 'caz' | 'pen';

export type ScreenMode =
  | 'CREATOR'
  | 'INTRO'
  | 'PLAYING'
  | 'PAUSED'
  | 'MENU'
  | 'DIALOGUE'
  | 'ALTAR'
  | 'FINAL_CHOICE'
  | 'VICTORY';

export type MenuTab = 'inv' | 'sk' | 'shop' | 'map' | 'codex' | 'controls';

export type EndingId = 'break' | 'usurp' | 'dawn';

export type WeatherKind = 'ash' | 'rain' | 'fog' | 'blood_storm' | 'blood_eclipse';

export type RelicId =
  | 'sello_reloj'
  | 'colmillo_carmesi'
  | 'piedra_templada'
  | 'ojo_eclipse'
  | 'velo_sombra'
  | 'corona_sangre'
  | 'engranaje_eterno';

export type StyleRank = 'D' | 'C' | 'B' | 'A' | 'S' | 'ECLIPSE';

export type CovenantKind = 'blood' | 'ash' | 'dawn';

export type CinematicId =
  | 'prologue'
  | 'kael_intro'
  | 'cathedral_arrival'
  | 'vespera_intro'
  | 'verdugo_intro'
  | 'malakor_intro';

export interface CovenantAltar {
  id: string;
  x: number;
  zone: number;
  kind: CovenantKind;
  name: string;
  boon: string;
  curse: string;
  used: boolean;
}

export interface ActiveCovenant {
  kind: CovenantKind;
  name: string;
  boon: string;
  curse: string;
}

export interface FactionBlessing {
  kind: CovenantKind;
  id: string;
  name: string;
  desc: string;
  remainingTicks: number;
  maxTicks: number;
}

export interface EnvTrap {
  id: string;
  kind: 'pendulum' | 'spikes' | 'ember_vent';
  x: number;
  y: number;
  w: number;
  h: number;
  zone: number;
  period: number;
  phase: number;
  dmg: number;
  active?: boolean;
  angle?: number;
  bladeX?: number;
  bladeY?: number;
  hitCd?: number;
}

export interface AmbushZone {
  id: string;
  title: string;
  x: number;
  minX: number;
  maxX: number;
  zone: number;
  waves: { archetype: EnemyArchetype; count: number; eliteLast?: boolean }[];
  goldReward: number;
  active: boolean;
  cleared: boolean;
  currentWave: number;
}

export interface EliteBounty {
  id: string;
  name: string;
  title: string;
  zone: number;
  x: number;
  archetype: EnemyArchetype;
  hp: number;
  atk: number;
  def: number;
  xp: number;
  oro: number;
  sp: number;
  rewardItem: Item;
}

export interface RelicDef {
  id: RelicId;
  name: string;
  subtitle: string;
  desc: string;
  color: string;
}

export interface SecretWall {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  zone: number;
  hp: number;
  maxHp: number;
  broken: boolean;
  hint: string;
  relicId?: RelicId;
  bonusItem?: Item;
  gold: number;
}

export interface ClassDef {
  id: ClassId;
  name: string;
  title: string;
  description: string;
  prologue: string;
  branches: [string, string];
  hp: number;
  str: number;
  def: number;
  startWeaponIdx: number;
}

export interface CreatorConfig {
  cls: ClassId;
  pelo: number;
  capa: number;
  cic: boolean;
  nom: string;
}

export type ItemKind = 'w' | 'a' | 'p';

export interface Item {
  id: string;
  k: ItemKind;
  n: string;
  v: number;
  r: 1 | 2 | 3 | 4;
}

export interface SkillDef {
  id: string;
  branch: string;
  cls: ClassId | 'faction';
  faction?: CovenantKind;
  name: string;
  cost: number;
  req: string | null;
  type: 'a' | 'p';
  mult?: number;
  fury?: number;
  range?: number;
  both?: boolean;
  ign?: boolean;
  dash?: boolean;
  dv?: number;
  dt?: number;
  proj?: boolean;
  fan?: number[];
  mh?: boolean;
  hn?: number;
  parry?: boolean;
  guard?: boolean;
  tp?: boolean;
  fj?: boolean;
  leap?: boolean;
  am?: number;
  dl?: number;
  stun?: number;
  desc: string;
}

export type EnemyArchetype =
  | 'Lobo de ceniza'
  | 'Saqueador'
  | 'Esqueleto'
  | 'Espectro'
  | 'Centinela Anfibio'
  | 'Acólito del Abismo'
  | 'Autómata del Reloj'
  | 'Sacrificado'
  | 'Guardia demoníaco'
  | 'Kael el Renegado'
  | 'Vespera, Dama del Relicario'
  | 'Verdugo Silencioso'
  | 'Señor del Eclipse';

export interface Enemy {
  id: number;
  n: EnemyArchetype;
  hp: number;
  mhp: number;
  atk: number;
  def: number;
  xp: number;
  oro: number;
  sp: number;
  x: number;
  y: number;
  vy: number;
  on: boolean;
  dir: 1 | -1;
  cd: number;
  wind: number;
  hit: number;
  kb: number;
  z: number;
  boss: boolean;
  miniBoss?: boolean;
  phase2?: boolean;
  t: number;
  sh: number;
  bk: number;
  stun: number;
  lt: number;
  lx: number;
  dn: boolean;
  lg: number;
  dt: number;
  isElite?: boolean;
  bountyId?: string;
  displayTitle?: string;
  ambushId?: string;
  posture: number;
  maxPosture: number;
  brokenTimer: number;
  unblockable?: boolean;
  patternStep?: number;
  bossPhase?: number;
  activePattern?: string;
  comboHitsLeft?: number;
  comboTick?: number;
  comboSeq?: ('slash_down' | 'slash_up' | 'thrust' | 'spin' | 'slam')[];
  suddenComboFlash?: number;
  suddenAttackCd?: number;
  helmAirborne?: boolean;
  whirlTicks?: number;
}

export interface Platform {
  x: number;
  y: number;
  w: number;
  style: 'wood' | 'stone' | 'obsidian';
  moveAxis?: 'x' | 'y';
  moveRange?: number;
  moveSpeed?: number;
  phase?: number;
  baseX?: number;
  baseY?: number;
  dx?: number;
  dy?: number;
}

export interface Chest {
  id: string;
  x: number;
  y: number;
  opened: boolean;
  gold: number;
  item: Item;
}

export interface Bonfire {
  id: number;
  x: number;
  name: string;
  zone: number;
}

export interface NpcChoice {
  id: string;
  label: string;
  hint: string;
  alignment: 'dawn' | 'abyss';
  reply: string;
}

export type NpcAttitudeTier = 'serene' | 'uneasy' | 'fearful' | 'consumed';

export interface NpcStigmaReaction {
  attitudeLabel: string;
  greetingOverride: string;
  afterDawnOverride: string;
  afterAbyssOverride: string;
  bark: string;
}

export interface NpcDef {
  id: 'vael' | 'seraphina' | 'cassian';
  name: string;
  role: string;
  x: number;
  zone: number;
  color: string;
  accent: string;
  greeting: string;
  afterDawn: string;
  afterAbyss: string;
  stigmaReactions: Record<'uneasy' | 'fearful' | 'consumed', NpcStigmaReaction>;
  choices: [NpcChoice, NpcChoice];
}

export interface BossParleyChoice {
  id: string;
  label: string;
  hint: string;
  stance: 'honor' | 'stigma' | 'dawn';
  reply: string;
}

export interface BossDialogueProfile {
  id: EnemyArchetype;
  name: string;
  role: string;
  zoneName: string;
  color: string;
  accent: string;
  ruinBio: string;
  greeting: string;
  stigmaGreeting: string;
  dawnGreeting: string;
  choices: [BossParleyChoice, BossParleyChoice, BossParleyChoice];
  barks: {
    clash: string[];
    phase2: string[];
    suddenCombo: string[];
    postureBreak: string[];
    playerHurt: string[];
    bloodEclipse: string[];
    defeat: string[];
  };
}

export interface RuinSpeechBanner {
  speaker: string;
  role?: string;
  text: string;
  tone: 'neutral' | 'crimson' | 'gold';
}

export interface LoreStone {
  id: string;
  title: string;
  zone: number;
  x: number;
  y: number;
  text: string;
}

export interface DropItem {
  x: number;
  y: number;
  it: Item;
}

export interface StoryFlags {
  humanity: number; // + for Dawn choices, - for Abyss choices
  npcChoices: Record<string, 'dawn' | 'abyss'>;
  bossParleys?: Record<string, string>;
  readLore: string[];
  defeatedMiniBosses: string[];
  clearedAmbushes: string[];
  slainBounties: string[];
  unlockedCinematics: CinematicId[];
  xpBonusMult: number;
  abyssDmgMult: number;
  shopPriceMult: number;
}

export interface PlayerState {
  nom: string;
  cls: ClassId;
  pelo: number;
  capa: number;
  cic: boolean;
  lv: number;
  xp: number;
  hp: number;
  mhp: number;
  fu: number;
  str: number;
  def: number;
  oro: number;
  pts: number;
  pot: number;
  maxPot: number;
  sk: Record<string, boolean>;
  inv: Item[];
  eq: {
    w: Item;
    a: Item;
  };
  x: number;
  y: number;
  vx: number;
  vy: number;
  on: boolean;
  dir: 1 | -1;
  at: number;
  am: number;
  cd: number;
  iv: number;
  rx: number;
  dt: number;
  fr: number;
  dv: number;
  dvt: number;
  dsh: number;
  dcd: number;
  cb: number;
  ad: boolean;
  par: number;
  gd: number;
  baseGuard: number;
  fc: boolean;
  fj: boolean;
  fk: SkillDef | null;
  pend: [number, boolean, number, boolean, number, number] | null;
  mh: { n: number; rg: number; m: number; b: boolean; i: boolean } | null;
  dropThrough: number;
  plunging: boolean;
  pogoTimer: number;
  factionSkills: string[];
  maxHpSacrificed: number;
  stigma: number;
  stigmaHold: number;
  rallyHp: number;
  rallyTimer: number;
  styleScore: number;
  styleTimer: number;
  styleRank: StyleRank;
  relics: RelicId[];
  equippedRelics: RelicId[];
  execTimer: number;
  execTargetX: number;
  execTargetY: number;
}

export interface HudState {
  nom: string;
  cls: ClassId;
  lv: number;
  xp: number;
  xpNext: number;
  hp: number;
  mhp: number;
  rallyHp: number;
  fu: number;
  oro: number;
  pot: number;
  pts: number;
  atkTotal: number;
  defTotal: number;
  zone: number;
  zoneName: string;
  weatherLabel: string;
  bloodEclipseActive: boolean;
  worldProgress: number; // 0..1
  dashReadyRatio: number;
  activeSkills: SkillDef[];
  unlockedSkills: Record<string, boolean>;
  eq: { w: Item; a: Item };
  inv: Item[];
  relics: RelicId[];
  equippedRelics: RelicId[];
  discoveredWalls: number;
  totalWalls: number;
  nearBonfire: Bonfire | null;
  nearChest: Chest | null;
  nearNpc: NpcDef | null;
  nearLore: LoreStone | null;
  nearAltar: CovenantAltar | null;
  activeCovenant: ActiveCovenant | null;
  activeBlessing: {
    kind: CovenantKind;
    name: string;
    desc: string;
    remainingSec: number;
    totalSec: number;
  } | null;
  unlockedFactionSkills: string[];
  activeAmbush: {
    title: string;
    wave: number;
    totalWaves: number;
    remaining: number;
  } | null;
  discoveredBonfires: number[];
  boss: {
    name: string;
    hp: number;
    mhp: number;
    posture: number;
    maxPosture: number;
    broken: boolean;
    phase2: boolean;
    phaseLabel?: string;
    isMini?: boolean;
  } | null;
  bossIntro: {
    name: string;
    subtitle: string;
    quote?: string;
    isMini?: boolean;
    glitchActive?: boolean;
    glitchProgress?: number;
  } | null;
  canExecute: boolean;
  styleRank: StyleRank;
  styleScore: number;
  styleFuryBonusPct: number;
  message: string;
  ruinSpeech: RuinSpeechBanner | null;
  stigmaAlert: boolean;
  stigma: number;
  stigmaTierName: string;
  stigmaAtkBonusPct: number;
  stigmaCritBonusPct: number;
  dead: boolean;
  bossDefeated: boolean;
  story: StoryFlags;
}

export interface SaveData {
  version: number;
  player: {
    nom: string;
    cls: ClassId;
    pelo: number;
    capa: number;
    cic: boolean;
    lv: number;
    xp: number;
    hp: number;
    mhp: number;
    fu: number;
    str: number;
    def: number;
    oro: number;
    pts: number;
    pot: number;
    maxPot: number;
    sk: Record<string, boolean>;
    inv: Item[];
    eq: { w: Item; a: Item };
    rx: number;
    relics?: RelicId[];
    equippedRelics?: RelicId[];
    factionSkills?: string[];
    maxHpSacrificed?: number;
  };
  discoveredBonfires: number[];
  openedChests: string[];
  brokenWalls?: string[];
  usedAltars?: string[];
  activeCovenant?: ActiveCovenant | null;
  activeBlessing?: FactionBlessing | null;
  bossDefeated: boolean;
  story: StoryFlags;
}

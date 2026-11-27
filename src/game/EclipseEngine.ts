import { eclipseAudio } from '../audio/eclipseAudio';
import { ComboStrikeKind, getCinematicBoss } from './CinematicBoss';
import { EnvironmentRenderer } from './environment';
import { WeatherSystem } from './weather';
import {
  drawCovenantAltarSprite,
  drawEnemySprite,
  drawEnvTrapSprite,
  drawLoreStoneSprite,
  drawNpcSprite,
  drawPlayerSprite,
  RARITY_WEAPON_COLORS,
} from './sprites';
import { getBossDialogueProfile, getNpcAmbientRuinBark, getNpcStigmaTier, LORE_STONES, NPCS } from './storyData';
import {
  ActiveCovenant,
  AmbushZone,
  BossDialogueProfile,
  Chest,
  CinematicId,
  CovenantAltar,
  CreatorConfig,
  DropItem,
  Enemy,
  EnemyArchetype,
  EnvTrap,
  FactionBlessing,
  HudState,
  NpcDef,
  Platform,
  PlayerState,
  RelicId,
  RuinSpeechBanner,
  SaveData,
  SecretWall,
  SkillDef,
  StoryFlags,
  StyleRank,
} from './types';
import {
  ARMAD,
  ARMAS,
  BONFIRES,
  buildTerrain,
  CANVAS_H,
  CANVAS_W,
  CLASES,
  COVENANT_META,
  createInitialAltars,
  createInitialAmbushes,
  createInitialChests,
  createInitialPlatforms,
  createInitialSecretWalls,
  createInitialTraps,
  ELITE_BOUNTIES,
  FACTION_BLESSINGS,
  FACTION_SKILL_BY_KIND,
  RELICS,
  SKILLS,
  TILE,
  WORLD_W,
  ZONE_NAMES,
  zoneAt,
} from './worldData';

const SAVE_KEY = 'eclipse_de_hierro_save_v3';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const rnd = (a: number, b: number) => Math.floor(Math.random() * (b - a + 1)) + a;
const easeOutCubic = (q: number) => 1 - Math.pow(1 - q, 3);

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  l: number;
  c: string;
}

interface FloatingText {
  x: number;
  y: number;
  t: string;
  c: string;
  l: number;
}

interface SlashVfx {
  id: string;
  t: number;
  l: number;
  f: 1 | -1;
  fix?: boolean;
  x?: number;
  y?: number;
  c?: string;
  a?: number;
}

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  l: number;
  m: number;
  f: 1 | -1;
  h: Enemy[];
  r: number;
  fromEnemy?: boolean;
  dmg?: number;
}

interface DashTrail {
  x: number;
  y: number;
  f: 1 | -1;
  l: number;
}

interface Raven {
  x: number;
  y: number;
  speed: number;
  phase: number;
}

interface BladeAfterimage {
  x: number;
  y: number;
  angle: number;
  len: number;
  width: number;
  color: string;
  life: number;
  maxLife: number;
  dir: 1 | -1;
  thrust: number;
}

interface ClashSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

interface SwordClashState {
  enemy: Enemy;
  timer: number;
  maxTimer: number;
  playerPush: number;
  x: number;
  y: number;
  ringRadius: number;
}

interface GroundHazard {
  kind: 'shockwave' | 'pillar';
  x: number;
  y: number;
  vx: number;
  radius: number;
  dmg: number;
  telegraph: number;
  active: number;
  hitPlayer: boolean;
}

const STYLE_THRESHOLDS: { rank: StyleRank; min: number; furyPct: number }[] = [
  { rank: 'ECLIPSE', min: 480, furyPct: 60 },
  { rank: 'S', min: 360, furyPct: 45 },
  { rank: 'A', min: 240, furyPct: 30 },
  { rank: 'B', min: 140, furyPct: 20 },
  { rank: 'C', min: 60, furyPct: 10 },
  { rank: 'D', min: 0, furyPct: 0 },
];

const CLASHABLE_ENEMIES = new Set<EnemyArchetype>([
  'Saqueador',
  'Esqueleto',
  'Centinela Anfibio',
  'Autómata del Reloj',
  'Guardia demoníaco',
  'Kael el Renegado',
  'Vespera, Dama del Relicario',
  'Verdugo Silencioso',
  'Señor del Eclipse',
]);

export interface EngineCallbacks {
  onHudUpdate: (hud: HudState) => void;
  onOpenNpcDialogue: (npc: NpcDef, story: StoryFlags, stigma: number) => void;
  onOpenBossDialogue?: (
    boss: BossDialogueProfile,
    story: StoryFlags,
    stigma: number,
    bloodEclipseActive: boolean,
    covenantName: string | null
  ) => void;
  onOpenAltar?: (
    altar: CovenantAltar,
    info: {
      mhp: number;
      hp: number;
      stigma: number;
      activeCovenant: ActiveCovenant | null;
      activeBlessing: FactionBlessing | null;
      factionSkills: string[];
    }
  ) => void;
  onBossDefeatedChoice: (playerName: string, story: StoryFlags) => void;
  onTriggerCinematic?: (id: CinematicId) => void;
}

const DEFAULT_STORY: StoryFlags = {
  humanity: 0,
  npcChoices: {},
  bossParleys: {},
  readLore: [],
  defeatedMiniBosses: [],
  clearedAmbushes: [],
  slainBounties: [],
  unlockedCinematics: ['prologue'],
  xpBonusMult: 1,
  abyssDmgMult: 1,
  shopPriceMult: 1,
};

export class EclipseEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;

  private terrain: number[] = buildTerrain();
  private P: PlayerState | null = null;
  private EN: Enemy[] = [];
  private DR: DropItem[] = [];
  private CHESTS: Chest[] = createInitialChests();
  private PA: Particle[] = [];
  private FT: FloatingText[] = [];
  private SL: SlashVfx[] = [];
  private PRJ: Projectile[] = [];
  private TR: DashTrail[] = [];
  private ravens: Raven[] = Array.from({ length: 6 }, (_, i) => ({
    x: i * 95,
    y: 26 + (i % 3) * 18,
    speed: 0.28 + (i % 3) * 0.08,
    phase: i * 1.4,
  }));

  private discoveredBonfires = new Set<number>([0]);
  private bossDefeated = false;
  private story: StoryFlags = {
    ...DEFAULT_STORY,
    npcChoices: {},
    readLore: [],
    defeatedMiniBosses: [],
    clearedAmbushes: [],
    slainBounties: [],
    unlockedCinematics: ['prologue'],
  };

  private PLATFORMS: Platform[] = createInitialPlatforms();
  private ALTARS: CovenantAltar[] = createInitialAltars();
  private TRAPS: EnvTrap[] = createInitialTraps();
  private AMBUSHES: AmbushZone[] = createInitialAmbushes();
  private activeCovenant: ActiveCovenant | null = null;
  private activeBlessing: FactionBlessing | null = null;
  private standingPlatform: Platform | null = null;
  private trapHurtCooldown = 0;
  private pogoHitIds = new Set<number>();
  private pogoBouncedThisSwing = false;

  private keys: Record<string, boolean> = {};
  private paused = false;
  private tm = 0;
  private HS = 0;
  private SHK = 0;
  private lightningFlash = 0;
  private nextEnemyId = 1;
  private msg = { t: 0, s: '' };

  private rafId: number | null = null;
  private lastTime = 0;
  private acc = 0;
  private hudSyncTick = 0;
  private lastCamX = 0;
  private envRenderer = new EnvironmentRenderer();
  private weather = new WeatherSystem();
  private wasBloodEclipse = false;
  private clash: SwordClashState | null = null;
  private clashCooldown = 0;
  private slowAcc = 0;
  private clashSparks: ClashSpark[] = [];
  private bladeTrail: BladeAfterimage[] = [];
  private realTick = 0;
  private playerKb = 0;
  private WALLS: SecretWall[] = createInitialSecretWalls();
  private HAZARDS: GroundHazard[] = [];
  private seenBossIntros = new Set<string>();
  private bossIntro: {
    name: string;
    subtitle: string;
    quote?: string;
    isMini?: boolean;
    glitchDuration: number;
    totalDuration: number;
    timer: number;
  } | null = null;
  private camX = 0;
  private camZoom = 1;
  private camLeadX = 0;
  private camFocusY = CANVAS_H * 0.56;
  private parryZoomTimer = 0;
  private parryFocusX = 0;
  private parryFocusY = CANVAS_H * 0.56;
  private dashHitIds = new Set<number>();
  private interactKeyLabel = 'E';
  private npcBarkCooldowns: Record<string, number> = {};
  private pendingBossParley: EnemyArchetype | null = null;
  private bossBarkCooldown = 0;
  private ruinSpeech: (RuinSpeechBanner & { timer: number }) | null = null;
  private bossPostureBonusTarget: EnemyArchetype | null = null;
  private bossStigmaRewardTarget: EnemyArchetype | null = null;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No se pudo inicializar el contexto 2D.');
    this.ctx = context;
    this.ctx.imageSmoothingEnabled = false;
    this.callbacks = callbacks;
  }

  public hasSaveData(): boolean {
    try {
      return Boolean(localStorage.getItem(SAVE_KEY));
    } catch {
      return false;
    }
  }

  public startLoop(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const dtMs = Math.min(50, Math.max(0, now - this.lastTime));
      this.lastTime = now;
      this.acc += dtMs;
      while (this.acc >= 16.6667) {
        this.step();
        this.acc -= 16.6667;
      }
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public setPaused(p: boolean): void {
    this.paused = p;
    if (p) this.keys = {};
  }

  public setInteractHint(label: string): void {
    this.interactKeyLabel = label || 'E';
  }

  public startNewGame(crea: CreatorConfig): void {
    const cls = CLASES[crea.cls];
    const wDef = ARMAS[cls.startWeaponIdx];
    const aDef = ARMAD[0];

    this.P = {
      nom: crea.nom.trim() || 'Guts',
      cls: crea.cls,
      pelo: crea.pelo,
      capa: crea.capa,
      cic: crea.cic,
      lv: 1,
      xp: 0,
      hp: cls.hp,
      mhp: cls.hp,
      fu: 0,
      str: cls.str,
      def: cls.def,
      oro: 35,
      pts: 1,
      pot: 3,
      maxPot: 5,
      sk: {},
      inv: [],
      eq: {
        w: { id: 'start_w', k: 'w', n: wDef[0], v: wDef[1], r: wDef[2] },
        a: { id: 'start_a', k: 'a', n: aDef[0], v: aDef[1], r: aDef[2] },
      },
      x: 80,
      y: this.groundY(80),
      vx: 0,
      vy: 0,
      on: true,
      dir: 1,
      at: 0,
      am: 13,
      cd: 0,
      iv: 0,
      rx: 80,
      dt: 0,
      fr: 0,
      dv: 0,
      dvt: 0,
      dsh: 0,
      dcd: 0,
      cb: 0,
      ad: true,
      par: 0,
      gd: 0,
      baseGuard: 0,
      fc: false,
      fj: false,
      fk: null,
      pend: null,
      mh: null,
      dropThrough: 0,
      plunging: false,
      pogoTimer: 0,
      factionSkills: [],
      maxHpSacrificed: 0,
      stigma: 0,
      stigmaHold: 0,
      rallyHp: 0,
      rallyTimer: 0,
      styleScore: 0,
      styleTimer: 0,
      styleRank: 'D',
      relics: [],
      equippedRelics: [],
      execTimer: 0,
      execTargetX: 0,
      execTargetY: 0,
    };

    this.PA = [];
    this.FT = [];
    this.SL = [];
    this.PRJ = [];
    this.TR = [];
    this.DR = [];
    this.HAZARDS = [];
    this.HS = 0;
    this.SHK = 0;
    this.clash = null;
    this.clashCooldown = 0;
    this.slowAcc = 0;
    this.clashSparks = [];
    this.bladeTrail = [];
    this.playerKb = 0;
    this.seenBossIntros = new Set();
    this.bossIntro = null;
    this.pendingBossParley = null;
    this.bossBarkCooldown = 0;
    this.ruinSpeech = null;
    this.bossPostureBonusTarget = null;
    this.bossStigmaRewardTarget = null;
    this.camZoom = 1;
    this.camLeadX = 0;
    this.dashHitIds.clear();
    this.keys = {};
    this.bossDefeated = false;
    this.discoveredBonfires = new Set([0]);
    this.CHESTS = createInitialChests();
    this.WALLS = createInitialSecretWalls();
    this.PLATFORMS = createInitialPlatforms();
    this.ALTARS = createInitialAltars();
    this.TRAPS = createInitialTraps();
    this.AMBUSHES = createInitialAmbushes();
    this.activeCovenant = null;
    this.activeBlessing = null;
    this.standingPlatform = null;
    this.trapHurtCooldown = 0;
    this.pogoHitIds.clear();
    this.pogoBouncedThisSwing = false;
    this.story = {
      humanity: 0,
      npcChoices: {},
      bossParleys: {},
      readLore: [],
      defeatedMiniBosses: [],
      clearedAmbushes: [],
      slainBounties: [],
      unlockedCinematics: ['prologue'],
      xpBonusMult: 1,
      abyssDmgMult: 1,
      shopPriceMult: 1,
    };
    this.paused = false;

    this.spawnEnemies();
    this.weather.resetForZone(0);
    this.wasBloodEclipse = false;
    this.resetCameraToPlayer();
    this.say(`${this.P.nom} despierta bajo el Eclipse. Busca a Vael en el bosque.`);
    this.saveGame();
    this.emitHud();
  }

  public loadSavedGame(): boolean {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw) as SaveData;
      if (!data || !data.player) return false;

      const sp = data.player;
      const loadedRelics: RelicId[] = [...(sp.relics || [])];
      const loadedEquipped: RelicId[] = [...(sp.equippedRelics || [])];
      if (
        data.story?.defeatedMiniBosses?.includes('Kael el Renegado') &&
        !loadedRelics.includes('piedra_templada')
      ) {
        loadedRelics.push('piedra_templada');
      }

      this.P = {
        ...sp,
        x: sp.rx,
        y: this.groundY(sp.rx),
        vx: 0,
        vy: 0,
        on: true,
        dir: 1,
        at: 0,
        am: 13,
        cd: 0,
        iv: 0,
        dt: 0,
        fr: 0,
        dv: 0,
        dvt: 0,
        dsh: 0,
        dcd: 0,
        cb: 0,
        ad: true,
        par: 0,
        gd: 0,
        baseGuard: 0,
        fc: false,
        fj: false,
        fk: null,
        pend: null,
        mh: null,
        dropThrough: 0,
        plunging: false,
        pogoTimer: 0,
        factionSkills: [...(sp.factionSkills || [])],
        maxHpSacrificed: sp.maxHpSacrificed || 0,
        stigma: 0,
        stigmaHold: 0,
        rallyHp: 0,
        rallyTimer: 0,
        styleScore: 0,
        styleTimer: 0,
        styleRank: 'D',
        relics: loadedRelics,
        equippedRelics: loadedEquipped,
        execTimer: 0,
        execTargetX: 0,
        execTargetY: 0,
      };
      for (const fsid of this.P.factionSkills) {
        this.P.sk[fsid] = true;
      }

      this.discoveredBonfires = new Set(data.discoveredBonfires || [0]);
      this.bossDefeated = Boolean(data.bossDefeated);
      this.story = data.story
        ? {
            ...DEFAULT_STORY,
            ...data.story,
            npcChoices: { ...(data.story.npcChoices || {}) },
            bossParleys: { ...(data.story.bossParleys || {}) },
            readLore: [...(data.story.readLore || [])],
            defeatedMiniBosses: [...(data.story.defeatedMiniBosses || [])],
            clearedAmbushes: [...(data.story.clearedAmbushes || [])],
            slainBounties: [...(data.story.slainBounties || [])],
            unlockedCinematics: [...(data.story.unlockedCinematics || ['prologue'])],
          }
        : {
            ...DEFAULT_STORY,
            npcChoices: {},
            bossParleys: {},
            readLore: [],
            defeatedMiniBosses: [],
            clearedAmbushes: [],
            slainBounties: [],
            unlockedCinematics: ['prologue'],
          };

      const openedSet = new Set(data.openedChests || []);
      this.CHESTS = createInitialChests().map((c) => ({
        ...c,
        opened: openedSet.has(c.id),
      }));

      const brokenSet = new Set(data.brokenWalls || []);
      this.WALLS = createInitialSecretWalls().map((w) => ({
        ...w,
        broken: brokenSet.has(w.id),
        hp: brokenSet.has(w.id) ? 0 : w.maxHp,
      }));

      const usedAltarSet = new Set(data.usedAltars || []);
      this.ALTARS = createInitialAltars().map((a) => ({
        ...a,
        used: usedAltarSet.has(a.id),
      }));
      this.activeCovenant = data.activeCovenant ? { ...data.activeCovenant } : null;
      this.activeBlessing = data.activeBlessing ? { ...data.activeBlessing } : null;

      const clearedSet = new Set(this.story.clearedAmbushes);
      this.AMBUSHES = createInitialAmbushes().map((amb) => ({
        ...amb,
        cleared: clearedSet.has(amb.id),
        active: false,
        currentWave: 0,
      }));

      this.PLATFORMS = createInitialPlatforms();
      this.TRAPS = createInitialTraps();
      this.standingPlatform = null;
      this.trapHurtCooldown = 0;
      this.pogoHitIds.clear();
      this.pogoBouncedThisSwing = false;

      this.PA = [];
      this.FT = [];
      this.SL = [];
      this.PRJ = [];
      this.TR = [];
      this.DR = [];
      this.HAZARDS = [];
      this.HS = 0;
      this.SHK = 0;
      this.clash = null;
      this.clashCooldown = 0;
      this.slowAcc = 0;
      this.clashSparks = [];
      this.bladeTrail = [];
      this.playerKb = 0;
      this.seenBossIntros = new Set();
      this.bossIntro = null;
      this.pendingBossParley = null;
      this.bossBarkCooldown = 0;
      this.ruinSpeech = null;
      this.bossPostureBonusTarget = null;
      this.bossStigmaRewardTarget = null;
      this.camZoom = 1;
      this.camLeadX = 0;
      this.dashHitIds.clear();
      this.keys = {};
      this.paused = false;

      this.spawnEnemies();
      this.weather.resetForZone(zoneAt(this.P.x));
      this.wasBloodEclipse = false;
      this.resetCameraToPlayer();
      this.say(`Partida cargada. ${this.P.nom} retoma su camino.`);
      this.emitHud();
      return true;
    } catch {
      return false;
    }
  }

  public saveGame(): void {
    if (!this.P) return;
    try {
      const data: SaveData = {
        version: 5,
        player: {
          nom: this.P.nom,
          cls: this.P.cls,
          pelo: this.P.pelo,
          capa: this.P.capa,
          cic: this.P.cic,
          lv: this.P.lv,
          xp: this.P.xp,
          hp: this.P.hp,
          mhp: this.P.mhp,
          fu: this.P.fu,
          str: this.P.str,
          def: this.P.def,
          oro: this.P.oro,
          pts: this.P.pts,
          pot: this.P.pot,
          maxPot: this.P.maxPot,
          sk: { ...this.P.sk },
          inv: [...this.P.inv],
          eq: { ...this.P.eq },
          rx: this.P.rx,
          relics: [...this.P.relics],
          equippedRelics: [...this.P.equippedRelics],
          factionSkills: [...this.P.factionSkills],
          maxHpSacrificed: this.P.maxHpSacrificed,
        },
        discoveredBonfires: Array.from(this.discoveredBonfires),
        openedChests: this.CHESTS.filter((c) => c.opened).map((c) => c.id),
        brokenWalls: this.WALLS.filter((w) => w.broken).map((w) => w.id),
        usedAltars: this.ALTARS.filter((a) => a.used).map((a) => a.id),
        activeCovenant: this.activeCovenant ? { ...this.activeCovenant } : null,
        activeBlessing: this.activeBlessing ? { ...this.activeBlessing } : null,
        bossDefeated: this.bossDefeated,
        story: {
          ...this.story,
          npcChoices: { ...this.story.npcChoices },
          readLore: [...this.story.readLore],
          defeatedMiniBosses: [...this.story.defeatedMiniBosses],
          clearedAmbushes: [...this.story.clearedAmbushes],
          slainBounties: [...this.story.slainBounties],
          unlockedCinematics: [...this.story.unlockedCinematics],
        },
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage error
    }
  }

  private groundY(x: number): number {
    const idx = clamp(Math.floor(x / TILE), 0, this.terrain.length - 1);
    return this.terrain[idx] * TILE;
  }

  private surfaceYAt(worldX: number): number {
    let sy = this.groundY(worldX);
    for (const pl of this.PLATFORMS) {
      if (worldX >= pl.x && worldX <= pl.x + pl.w && pl.y < sy) {
        sy = pl.y;
      }
    }
    return sy;
  }

  private stigmaTierInfo(): { name: string; atkPct: number; critPct: number } {
    const s = this.P ? this.P.stigma : 0;
    if (s >= 85) return { name: 'Frenesí del Eclipse', atkPct: 48, critPct: 20 };
    if (s >= 55) return { name: 'Estigma Desatado', atkPct: 30, critPct: 12 };
    if (s >= 25) return { name: 'Estigma Sangrante', atkPct: 15, critPct: 6 };
    return { name: 'Estigma Latente', atkPct: 0, critPct: 0 };
  }

  private hasRelic(id: RelicId): boolean {
    return Boolean(this.P && this.P.equippedRelics.includes(id));
  }

  private styleRankInfo(): { rank: StyleRank; furyPct: number } {
    const score = this.P ? this.P.styleScore : 0;
    for (const row of STYLE_THRESHOLDS) {
      if (score >= row.min) return { rank: row.rank, furyPct: row.furyPct };
    }
    return { rank: 'D', furyPct: 0 };
  }

  private addStyle(points: number): void {
    if (!this.P) return;
    this.P.styleScore = clamp(this.P.styleScore + points, 0, 560);
    this.P.styleTimer = 240;
    this.P.styleRank = this.styleRankInfo().rank;
  }

  private grantFury(raw: number): void {
    if (!this.P) return;
    const { rank, furyPct } = this.styleRankInfo();
    const relicBonus =
      this.hasRelic('ojo_eclipse') && (rank === 'A' || rank === 'S' || rank === 'ECLIPSE')
        ? 0.3
        : 0;
    const covMult = this.activeCovenant?.kind === 'ash' ? 0.85 : 1;
    const mult = (1 + furyPct / 100 + relicBonus) * covMult;
    this.P.fu = Math.min(100, this.P.fu + raw * mult);
  }

  private atkTotal(): number {
    if (!this.P) return 0;
    const base = this.P.str + this.P.eq.w.v + this.P.lv * 2;
    const { atkPct } = this.stigmaTierInfo();
    const { rank } = this.styleRankInfo();
    const ojoPct =
      this.hasRelic('ojo_eclipse') && (rank === 'A' || rank === 'S' || rank === 'ECLIPSE') ? 18 : 0;
    const covPct =
      this.activeCovenant?.kind === 'blood' ? 24 : this.activeCovenant?.kind === 'dawn' ? -12 : 0;
    const blessPct = this.activeBlessing?.kind === 'blood' ? 28 : 0;
    return Math.max(1, Math.round(base * (1 + (atkPct + ojoPct + covPct + blessPct) / 100)));
  }

  private defTotal(): number {
    if (!this.P) return 0;
    return (
      this.P.def +
      this.P.eq.a.v +
      (this.activeCovenant?.kind === 'dawn' ? 5 : 0) +
      (this.activeBlessing?.kind === 'dawn' ? 6 : 0)
    );
  }

  private activeSkills(): SkillDef[] {
    if (!this.P) return [];
    return SKILLS.filter(
      (s) =>
        s.type === 'a' &&
        (this.P!.sk[s.id] || this.P!.factionSkills.includes(s.id))
    );
  }

  private say(s: string): void {
    this.msg = { t: 185, s };
  }

  private floatText(x: number, y: number, t: string, c: string): void {
    this.FT.push({ x, y, t, c, l: 42 });
  }

  private speakRuinLine(
    speaker: string,
    text: string,
    tone: 'neutral' | 'crimson' | 'gold' = 'neutral',
    durationTicks = 220,
    role?: string
  ): void {
    this.ruinSpeech = {
      speaker,
      role,
      text,
      tone,
      timer: durationTicks,
    };
  }

  private triggerBossBark(
    e: Enemy,
    kind: 'clash' | 'phase2' | 'suddenCombo' | 'postureBreak' | 'playerHurt' | 'bloodEclipse' | 'defeat',
    force = false
  ): void {
    if (!force && this.bossBarkCooldown > 0) return;
    const profile = getBossDialogueProfile(e.n);
    if (!profile) return;
    const lines = profile.barks[kind];
    if (!lines || lines.length === 0) return;
    const line = lines[Math.floor(Math.random() * lines.length)];
    const tone: 'neutral' | 'crimson' | 'gold' =
      kind === 'phase2' || kind === 'suddenCombo' || kind === 'bloodEclipse'
        ? 'crimson'
        : kind === 'clash' || kind === 'postureBreak'
          ? 'gold'
          : 'neutral';
    this.bossBarkCooldown = force ? 85 : 195;
    this.speakRuinLine(profile.name, line, tone, 210, profile.role);
    this.emitHud();
  }

  private unlockCinematic(id: CinematicId, triggerModal = false): boolean {
    if (!this.story.unlockedCinematics.includes(id)) {
      this.story.unlockedCinematics.push(id);
      try {
        const raw = localStorage.getItem('eclipse_unlocked_cinematics_v1');
        const arr: string[] = raw ? JSON.parse(raw) : ['prologue'];
        if (!arr.includes(id)) {
          arr.push(id);
          localStorage.setItem('eclipse_unlocked_cinematics_v1', JSON.stringify(arr));
        }
      } catch {
        // Ignore storage error
      }
      this.saveGame();
      if (triggerModal && this.callbacks.onTriggerCinematic) {
        this.setPaused(true);
        this.callbacks.onTriggerCinematic(id);
        return true;
      }
    }
    return false;
  }

  private postureCapFor(name: EnemyArchetype, isElite?: boolean): number {
    const map: Record<EnemyArchetype, number> = {
      'Lobo de ceniza': 45,
      Saqueador: 60,
      Esqueleto: 75,
      Espectro: 55,
      'Centinela Anfibio': 70,
      'Acólito del Abismo': 50,
      'Autómata del Reloj': 110,
      Sacrificado: 85,
      'Guardia demoníaco': 115,
      'Kael el Renegado': 140,
      'Vespera, Dama del Relicario': 195,
      'Verdugo Silencioso': 210,
      'Señor del Eclipse': 260,
    };
    return Math.round((map[name] || 75) * (isElite ? 1.35 : 1));
  }

  private createEnemyInstance(
    spec: [EnemyArchetype, number, number, number, number, number, number],
    x: number,
    z: number,
    isElite = false,
    opts?: { bountyId?: string; displayTitle?: string; ambushId?: string }
  ): Enemy {
    const hpScale = opts?.bountyId ? 2.1 : isElite ? 1.45 : 1;
    const atkScale = opts?.bountyId ? 1.35 : isElite ? 1.2 : 1;
    const xpScale = opts?.bountyId ? 2.2 : isElite ? 1.6 : 1;
    const oroScale = opts?.bountyId ? 2.6 : isElite ? 1.8 : 1;
    return {
      id: this.nextEnemyId++,
      n: spec[0],
      hp: Math.round(spec[1] * hpScale),
      mhp: Math.round(spec[1] * hpScale),
      atk: Math.round(spec[2] * atkScale),
      def: spec[3] + (opts?.bountyId ? 3 : 0),
      xp: Math.round(spec[4] * xpScale),
      oro: Math.round(spec[5] * oroScale),
      sp: spec[6],
      x,
      y: this.groundY(x),
      vy: 0,
      on: true,
      dir: -1,
      cd: 0,
      wind: 0,
      hit: 0,
      kb: 0,
      z,
      boss: false,
      t: 0,
      sh: 0,
      bk: 0,
      stun: 0,
      lt: 0,
      lx: 0,
      dn: false,
      lg: 0,
      dt: 0,
      isElite: isElite || Boolean(opts?.bountyId),
      bountyId: opts?.bountyId,
      displayTitle: opts?.displayTitle,
      ambushId: opts?.ambushId,
      posture: 0,
      maxPosture: this.postureCapFor(spec[0], isElite || Boolean(opts?.bountyId)),
      brokenTimer: 0,
      patternStep: 0,
    };
  }

  private spawnEnemies(): void {
    this.EN = [];
    // Reset any unfinished ambushes
    for (const amb of this.AMBUSHES) {
      if (!amb.cleared) {
        amb.active = false;
        amb.currentWave = 0;
      }
    }

    const roster: [EnemyArchetype, number, number, number, number, number, number][][] = [
      [
        ['Lobo de ceniza', 50, 8, 0, 16, 10, 0.95],
        ['Saqueador', 68, 11, 2, 22, 13, 0.65],
      ],
      [
        ['Esqueleto', 120, 18, 6, 40, 26, 0.62],
        ['Espectro', 95, 20, 3, 44, 28, 0.84],
      ],
      [
        ['Centinela Anfibio', 155, 22, 8, 56, 36, 0.72],
        ['Acólito del Abismo', 130, 24, 5, 60, 40, 0.78],
      ],
      [
        ['Autómata del Reloj', 205, 29, 12, 80, 52, 0.56],
        ['Esqueleto', 180, 26, 9, 72, 46, 0.68],
      ],
      [
        ['Sacrificado', 225, 32, 11, 92, 58, 0.68],
        ['Guardia demoníaco', 270, 36, 15, 115, 75, 0.6],
      ],
    ];

    let idx = 0;
    for (let x = 280; x < 6520; x += 185) {
      if (BONFIRES.some((b) => Math.abs(x - b.x) < 110)) continue;
      if (NPCS.some((n) => Math.abs(x - n.x) < 90)) continue;
      if (this.ALTARS.some((a) => Math.abs(x - a.x) < 75)) continue;
      if (this.AMBUSHES.some((a) => x >= a.minX - 20 && x <= a.maxX + 20)) continue;
      if (ELITE_BOUNTIES.some((b) => Math.abs(x - b.x) < 105)) continue;
      if (
        Math.abs(x - 1280) < 110 ||
        Math.abs(x - 4320) < 110 ||
        Math.abs(x - 5800) < 110
      ) {
        continue;
      }

      const z = zoneAt(x);
      const spec = roster[z][idx % 2];
      const isElite = idx > 0 && idx % 6 === 0;
      this.EN.push(this.createEnemyInstance(spec, x, z, isElite));
      idx++;
    }

    // Named Elite Bounties across Zones 1, 2, 3
    for (const b of ELITE_BOUNTIES) {
      if (this.story.slainBounties.includes(b.id)) continue;
      const spec = roster[b.zone].find((r) => r[0] === b.archetype) || roster[b.zone][0];
      this.EN.push(
        this.createEnemyInstance(spec, b.x, b.zone, true, {
          bountyId: b.id,
          displayTitle: b.title,
        })
      );
    }

    // Mini-Boss 1: Kael el Renegado (guards end of Forest)
    if (!this.story.defeatedMiniBosses.includes('Kael el Renegado')) {
      this.EN.push({
        id: this.nextEnemyId++,
        n: 'Kael el Renegado',
        hp: 300,
        mhp: 300,
        atk: 19,
        def: 5,
        xp: 120,
        oro: 100,
        sp: 0.84,
        x: 1280,
        y: this.groundY(1280),
        vy: 0,
        on: true,
        dir: -1,
        cd: 0,
        wind: 0,
        hit: 0,
        kb: 0,
        z: 0,
        boss: false,
        miniBoss: true,
        t: 0,
        sh: 0,
        bk: 0,
        stun: 0,
        lt: 0,
        lx: 0,
        dn: false,
        lg: 0,
        dt: 0,
        posture: 0,
        maxPosture: this.postureCapFor('Kael el Renegado'),
        brokenTimer: 0,
        patternStep: 0,
      });
    }

    // Mini-Boss 2: Vespera, Dama del Relicario (guards end of Sunken Cathedral)
    if (!this.story.defeatedMiniBosses.includes('Vespera, Dama del Relicario')) {
      this.EN.push({
        id: this.nextEnemyId++,
        n: 'Vespera, Dama del Relicario',
        hp: 560,
        mhp: 560,
        atk: 30,
        def: 9,
        xp: 210,
        oro: 170,
        sp: 0.78,
        x: 4320,
        y: this.groundY(4320),
        vy: 0,
        on: true,
        dir: -1,
        cd: 0,
        wind: 0,
        hit: 0,
        kb: 0,
        z: 2,
        boss: false,
        miniBoss: true,
        t: 0,
        sh: 0,
        bk: 0,
        stun: 0,
        lt: 0,
        lx: 0,
        dn: false,
        lg: 0,
        dt: 0,
        posture: 0,
        maxPosture: this.postureCapFor('Vespera, Dama del Relicario'),
        brokenTimer: 0,
        patternStep: 0,
      });
    }

    // Mini-Boss 3: Verdugo Silencioso (guards end of Clockwork Catacombs)
    if (!this.story.defeatedMiniBosses.includes('Verdugo Silencioso')) {
      this.EN.push({
        id: this.nextEnemyId++,
        n: 'Verdugo Silencioso',
        hp: 700,
        mhp: 700,
        atk: 35,
        def: 12,
        xp: 275,
        oro: 220,
        sp: 0.68,
        x: 5800,
        y: this.groundY(5800),
        vy: 0,
        on: true,
        dir: -1,
        cd: 0,
        wind: 0,
        hit: 0,
        kb: 0,
        z: 3,
        boss: false,
        miniBoss: true,
        t: 0,
        sh: 0,
        bk: 0,
        stun: 0,
        lt: 0,
        lx: 0,
        dn: false,
        lg: 0,
        dt: 0,
        posture: 0,
        maxPosture: this.postureCapFor('Verdugo Silencioso'),
        brokenTimer: 0,
        patternStep: 0,
      });
    }

    // Final Boss: Señor del Eclipse (in Nexus of the Eclipse, Zone 4)
    if (!this.bossDefeated) {
      this.EN.push({
        id: this.nextEnemyId++,
        n: 'Señor del Eclipse',
        hp: 1450,
        mhp: 1450,
        atk: 42,
        def: 15,
        xp: 480,
        oro: 420,
        sp: 0.58,
        x: 6980,
        y: this.groundY(6980),
        vy: 0,
        on: true,
        dir: -1,
        cd: 0,
        wind: 0,
        hit: 0,
        kb: 0,
        z: 4,
        boss: true,
        phase2: false,
        t: 0,
        sh: 0,
        bk: 0,
        stun: 0,
        lt: 0,
        lx: 0,
        dn: false,
        lg: 0,
        dt: 0,
        posture: 0,
        maxPosture: this.postureCapFor('Señor del Eclipse'),
        brokenTimer: 0,
        patternStep: 0,
      });
    }
  }

  // ---- Player Actions ----
  public setKey(k: string, down: boolean): void {
    this.keys[k] = down;
    if (down && k === 'down' && this.P && this.P.on) {
      const g = this.groundY(this.P.x);
      if (this.P.y < g - 2) {
        this.P.dropThrough = 14;
        this.P.on = false;
      }
    }
  }

  public triggerAttack(): void {
    if (!this.P || this.paused || this.P.dt > 0) return;

    // Interactive sparring push during a slow-motion Sword Clash
    if (this.clash) {
      this.clash.playerPush = Math.min(3, this.clash.playerPush + 1);
      this.SHK = Math.max(this.SHK, 4.5);
      eclipseAudio.playHit(true);
      this.floatText(this.clash.x, this.clash.y - 24, '¡IMPULSO!', '#ffd040');
      for (let i = 0; i < 10; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.6 + Math.random() * 3.4;
        this.clashSparks.push({
          x: this.clash.x,
          y: this.clash.y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.8,
          life: 16 + rnd(0, 8),
          color: i % 2 === 0 ? '#ffffff' : '#ffd040',
        });
      }
      return;
    }

    // Priority: Visceral Execution if a nearby enemy has broken posture!
    const execTarget = this.EN.find(
      (e) =>
        e.hp > 0 &&
        e.brokenTimer > 0 &&
        Math.abs(e.x - this.P!.x) < 52 &&
        Math.abs(e.y - this.P!.y) < 42
    );
    if (execTarget) {
      this.executeEnemy(execTarget);
      return;
    }

    // Hollow Knight-style Downward Pogo Slash when holding Down while airborne!
    if (!this.P.on && this.keys.down && this.P.cd <= 0 && this.P.at <= 0) {
      this.P.pogoTimer = 13;
      this.P.at = 13;
      this.P.am = 13;
      this.P.cd = 17;
      this.P.fk = null;
      this.P.plunging = false;
      this.pogoHitIds.clear();
      this.pogoBouncedThisSwing = false;
      this.SL.push({ id: 'pogo', t: 0, l: 13, f: this.P.dir });
      eclipseAudio.playSwing(false);
      this.checkPogoHits();
      return;
    }

    if (this.P.cd <= 0 && this.P.at <= 0) {
      this.P.cb = (this.P.cb + 1) % 3;
      this.P.at = 13;
      this.P.am = 13;
      this.P.cd = 21;
      this.P.fk = null;
      this.addSlashFx(`b${this.P.cb}`);
      this.P.pend = [40, false, 1, false, 0, 5];
      eclipseAudio.playSwing(this.P.cb === 2);
    }
  }

  public triggerDash(): void {
    if (!this.P || this.paused || this.P.dt > 0 || this.P.dcd > 0 || this.clash) return;
    if (!this.P.on && !this.P.ad) return;
    if (!this.P.on) this.P.ad = false;
    this.dashHitIds.clear();
    this.playerKb = 0;
    this.P.dv = this.P.dir * 7.2;
    this.P.dvt = 10;
    this.P.dsh = 10;
    const baseDashCd = this.P.sk.pies ? 22 : 38;
    this.P.dcd = this.hasRelic('engranaje_eterno') ? Math.round(baseDashCd * 0.8) : baseDashCd;
    const baseIv = this.hasRelic('velo_sombra') ? 19 : 13;
    this.P.iv = Math.max(this.P.iv, baseIv);
    this.P.vy = 0;
    this.P.at = 0;
    eclipseAudio.playDash();
    const nearDanger = this.EN.some(
      (e) => e.hp > 0 && Math.abs(e.x - this.P!.x) < 64 && (e.wind > 0 || e.lt > 0)
    );
    if (nearDanger) this.addStyle(25);
    for (let i = 0; i < 8; i++) {
      this.PA.push({
        x: this.P.x,
        y: this.P.y - 2,
        vx: -this.P.dir * Math.random() * 3,
        vy: -Math.random(),
        l: 18,
        c: this.hasRelic('sello_reloj') ? '#8fb4d0' : '#8a7a6a',
      });
    }
  }

  public triggerGuardParry(): void {
    if (!this.P || this.paused || this.P.dt > 0 || this.P.at > 0 || this.clash) return;
    if (this.P.baseGuard > 0) return;
    this.P.par = Math.max(this.P.par, 11);
    this.P.baseGuard = 34;
    this.P.cd = Math.max(this.P.cd, 16);
    eclipseAudio.playSwing(false);
  }

  public triggerPotion(): void {
    if (!this.P || this.paused || this.P.dt > 0) return;
    if (this.P.pot < 1 || this.P.hp >= this.P.mhp) return;
    this.P.pot--;
    const heal = Math.round(this.P.mhp * 0.55);
    this.P.hp = Math.min(this.P.mhp, this.P.hp + heal);
    this.P.stigma = Math.max(0, this.P.stigma - 25);
    this.floatText(this.P.x, this.P.y - 32, `+${heal} HP`, '#e66');
    eclipseAudio.playPotion();
    this.emitHud();
  }

  public triggerInteract(): boolean {
    if (!this.P || this.paused || this.P.dt > 0) return false;
    const P = this.P;

    // 1. Lore Stone
    const lore = LORE_STONES.find(
      (ls) => Math.abs(ls.x - P.x) < 28 && Math.abs(ls.y - P.y) < 38
    );
    if (lore) {
      const alreadyRead = this.story.readLore.includes(lore.id);
      if (!alreadyRead) {
        this.story.readLore.push(lore.id);
        this.grantXp(25);
        P.fu = Math.min(100, P.fu + 25);
        this.floatText(lore.x, lore.y - 28, '+25 XP · Crónica', '#8fb4d0');
        eclipseAudio.playLevelUp();
        this.saveGame();
      }
      this.say(`Crónica "${lore.title}" registrada en el Códice (C).`);
      this.emitHud();
      return true;
    }

    // 2. NPC Dialogue
    const npc = NPCS.find((n) => Math.abs(n.x - P.x) < 34);
    if (npc) {
      this.setPaused(true);
      this.emitHud();
      this.callbacks.onOpenNpcDialogue(npc, { ...this.story }, Math.round(P.stigma));
      return true;
    }

    // 3. Chest
    const chest = this.CHESTS.find(
      (c) => !c.opened && Math.abs(c.x - P.x) < 26 && Math.abs(c.y - P.y) < 34
    );
    if (chest) {
      chest.opened = true;
      P.oro += chest.gold;
      P.inv.push({ ...chest.item });
      P.pot = Math.min(P.maxPot, P.pot + 1);
      for (let i = 0; i < 16; i++) {
        this.PA.push({
          x: chest.x,
          y: chest.y - 6,
          vx: (Math.random() - 0.5) * 3,
          vy: -Math.random() * 3,
          l: 28,
          c: '#c2a05a',
        });
      }
      this.floatText(chest.x, chest.y - 24, `+${chest.gold} Oro`, '#c2a05a');
      this.say(`Cofre abierto: ${chest.item.n} (+1 Poción)`);
      eclipseAudio.playLevelUp();
      this.saveGame();
      this.emitHud();
      return true;
    }

    // 4. Covenant Altar
    const altar = this.ALTARS.find(
      (a) => Math.abs(a.x - P.x) < 34 && Math.abs(this.groundY(a.x) - P.y) < 38
    );
    if (altar) {
      if (this.callbacks.onOpenAltar) {
        this.setPaused(true);
        this.emitHud();
        this.callbacks.onOpenAltar(altar, {
          mhp: P.mhp,
          hp: P.hp,
          stigma: Math.round(P.stigma),
          activeCovenant: this.activeCovenant ? { ...this.activeCovenant } : null,
          activeBlessing: this.activeBlessing ? { ...this.activeBlessing } : null,
          factionSkills: [...P.factionSkills],
        });
        return true;
      }
      return true;
    }

    // 5. Bonfire
    const bon = BONFIRES.find((b) => Math.abs(b.x - P.x) < 34);
    if (bon) {
      this.discoveredBonfires.add(bon.id);
      P.hp = P.mhp;
      P.fu = 0;
      P.stigma = 0;
      P.stigmaHold = 0;
      P.pot = Math.max(P.pot, 3);
      P.rx = bon.x;
      this.spawnEnemies();
      this.say(`Hoguera "${bon.name}": vida, Estigma y pociones restauradas. Guardado.`);
      eclipseAudio.playBonfire();
      this.saveGame();
      this.emitHud();
      return true;
    }

    return false;
  }

  public performAltarRitual(
    altarId: string,
    rewardKind: 'blessing' | 'skill',
    sacrificeType: 'hp' | 'stigma'
  ): { ok: boolean; message: string } {
    if (!this.P) return { ok: false, message: 'No hay guerrero activo.' };
    const P = this.P;
    const altar = this.ALTARS.find((a) => a.id === altarId);
    if (!altar) return { ok: false, message: 'Altar no encontrado.' };

    const skillId = FACTION_SKILL_BY_KIND[altar.kind];
    if (rewardKind === 'skill' && P.factionSkills.includes(skillId)) {
      return { ok: false, message: 'Ya dominas la habilidad exclusiva de esta facción.' };
    }

    if (sacrificeType === 'hp') {
      const hpCost =
        rewardKind === 'blessing'
          ? Math.max(12, Math.round(P.mhp * 0.15))
          : Math.max(16, Math.round(P.mhp * 0.22));
      if (P.mhp - hpCost < 45) {
        return { ok: false, message: 'Tu vitalidad es demasiado frágil para este sacrificio.' };
      }
      P.mhp -= hpCost;
      P.hp = Math.min(P.hp, P.mhp);
      P.maxHpSacrificed += hpCost;
    } else {
      const minRequired = rewardKind === 'blessing' ? 20 : 25;
      const stigmaCost = rewardKind === 'blessing' ? 25 : 35;
      if (P.stigma < minRequired) {
        return {
          ok: false,
          message: `Necesitas al menos ${minRequired}% de Estigma para ofrecerlo al altar.`,
        };
      }
      P.stigma = Math.max(0, P.stigma - stigmaCost);
      P.stigmaHold = 0;
    }

    // Bind faction covenant alignment
    if (this.activeCovenant?.kind !== altar.kind) {
      if (this.activeCovenant?.kind === 'ash') {
        P.mhp = Math.max(45, P.mhp - 35);
        P.hp = Math.min(P.hp, P.mhp);
      }
      if (altar.kind === 'ash') {
        P.mhp += 35;
        P.hp = Math.min(P.mhp, P.hp + 35);
      }
      this.activeCovenant = { ...COVENANT_META[altar.kind] };
    }

    let resultMsg = '';
    if (rewardKind === 'blessing') {
      const bl = FACTION_BLESSINGS[altar.kind];
      const maxTicks = bl.durationSec * 60;
      this.activeBlessing = {
        kind: altar.kind,
        id: bl.id,
        name: bl.name,
        desc: bl.desc,
        remainingTicks: maxTicks,
        maxTicks,
      };
      resultMsg = `Bendición "${bl.name}" activa durante ${bl.durationSec}s.`;
      this.floatText(altar.x, this.groundY(altar.x) - 36, bl.name, '#ffd060');
    } else {
      P.factionSkills.push(skillId);
      P.sk[skillId] = true;
      const sk = SKILLS.find((s) => s.id === skillId);
      resultMsg = `Habilidad exclusiva aprendida: ${sk ? sk.name : skillId}.`;
      this.floatText(altar.x, this.groundY(altar.x) - 36, sk?.name || '¡Habilidad!', '#ff8a92');
    }

    altar.used = true;
    const pColor = altar.kind === 'ash' ? '#e88b48' : altar.kind === 'dawn' ? '#ffd878' : '#e03448';
    for (let i = 0; i < 18; i++) {
      this.PA.push({
        x: altar.x + (Math.random() - 0.5) * 14,
        y: this.groundY(altar.x) - 18,
        vx: (Math.random() - 0.5) * 3.2,
        vy: -Math.random() * 3.2,
        l: 30,
        c: pColor,
      });
    }
    eclipseAudio.playCovenant();
    this.say(resultMsg);
    this.saveGame();
    this.emitHud();
    return { ok: true, message: resultMsg };
  }

  public resolveNpcChoice(npcId: string, choiceId: string): string {
    if (!this.P) return '';
    const npc = NPCS.find((n) => n.id === npcId);
    if (!npc) return '';
    const choice = npc.choices.find((c) => c.id === choiceId);
    if (!choice || this.story.npcChoices[npcId]) return '';

    this.story.npcChoices[npcId] = choice.alignment;
    if (choice.alignment === 'dawn') {
      this.story.humanity += 1;
      if (this.P.stigma >= 40) {
        this.P.stigma = Math.max(0, this.P.stigma - 30);
        this.P.stigmaHold = 0;
      }
    } else {
      this.story.humanity -= 1;
      if (this.P.stigma >= 55) {
        this.P.fu = Math.min(100, this.P.fu + 25);
        this.P.oro += 20;
      }
    }

    // Apply concrete mechanical consequences
    if (choiceId === 'vael_heal') {
      if (this.P.pot > 0) this.P.pot--;
      this.story.xpBonusMult += 0.2;
      eclipseAudio.playPotion();
    } else if (choiceId === 'vael_take') {
      this.P.oro += 90;
      this.P.str += 3;
      eclipseAudio.playHurt();
    } else if (choiceId === 'sera_temper') {
      this.P.eq.w = {
        ...this.P.eq.w,
        n: this.P.eq.w.n.includes('(Alba)') ? this.P.eq.w.n : `${this.P.eq.w.n} (Alba)`,
        v: this.P.eq.w.v + 5,
        r: Math.min(4, this.P.eq.w.r + 1) as 1 | 2 | 3 | 4,
      };
      eclipseAudio.playLevelUp();
    } else if (choiceId === 'sera_consume') {
      this.P.pts += 2;
      this.story.shopPriceMult = 1.25;
      eclipseAudio.playBossPhase();
    } else if (choiceId === 'cassian_forgive') {
      this.P.mhp += 40;
      this.P.hp = Math.min(this.P.mhp, this.P.hp + 40);
      this.P.pot = Math.min(this.P.maxPot, this.P.pot + 1);
      eclipseAudio.playBonfire();
    } else if (choiceId === 'cassian_rage') {
      this.story.abyssDmgMult += 0.15;
      this.P.fu = 100;
      eclipseAudio.playBossPhase();
    }

    this.saveGame();
    this.emitHud();
    return choice.reply;
  }

  public sootheStigmaAtNpc(npcId: string): boolean {
    if (!this.P || this.story.npcChoices[npcId] !== 'dawn' || this.P.stigma < 35) return false;
    this.P.stigma = 0;
    this.P.stigmaHold = 0;
    this.P.hp = Math.min(this.P.mhp, this.P.hp + 15);
    eclipseAudio.playBonfire();
    this.floatText(this.P.x, this.P.y - 36, 'Estigma purificado', '#8fb4d0');
    this.say('La bendición de tu aliado apacigua el Estigma del Eclipse.');
    this.emitHud();
    return true;
  }

  public consumePendingBossParley(): boolean {
    const bossName = this.pendingBossParley;
    this.pendingBossParley = null;
    if (!bossName || !this.P || !this.callbacks.onOpenBossDialogue) return false;
    if (this.story.bossParleys?.[bossName]) return false;
    const bossEntity = this.EN.find((e) => e.n === bossName && e.hp > 0);
    if (!bossEntity) return false;
    const profile = getBossDialogueProfile(bossName);
    if (!profile) return false;
    this.setPaused(true);
    this.callbacks.onOpenBossDialogue(
      profile,
      {
        ...this.story,
        npcChoices: { ...this.story.npcChoices },
        bossParleys: { ...(this.story.bossParleys || {}) },
        readLore: [...this.story.readLore],
        defeatedMiniBosses: [...this.story.defeatedMiniBosses],
        clearedAmbushes: [...this.story.clearedAmbushes],
        slainBounties: [...this.story.slainBounties],
        unlockedCinematics: [...this.story.unlockedCinematics],
      },
      Math.round(this.P.stigma),
      this.weather.isBloodEclipse(),
      this.activeCovenant?.name || null
    );
    return true;
  }

  public resolveBossParleyChoice(bossName: EnemyArchetype, choiceId: string): string {
    if (!this.P) return '';
    const profile = getBossDialogueProfile(bossName);
    if (!profile) return '';
    const choice = profile.choices.find((c) => c.id === choiceId);
    if (!choice) return '';

    this.story.bossParleys = {
      ...(this.story.bossParleys || {}),
      [bossName]: choice.stance,
    };

    const bossEntity = this.EN.find((e) => e.n === bossName && e.hp > 0);
    if (choice.stance === 'honor') {
      this.P.fu = Math.min(100, this.P.fu + 25);
      if (bossEntity) {
        bossEntity.suddenAttackCd = 280;
        bossEntity.cd = Math.max(bossEntity.cd, 55);
      }
      eclipseAudio.playSwordClash();
      this.say(`Duelo de honor ante ${bossName}: +25 Furia inicial.`);
    } else if (choice.stance === 'stigma') {
      this.P.stigma = Math.min(100, this.P.stigma + 18);
      this.P.stigmaHold = 260;
      this.P.fu = Math.min(100, this.P.fu + 40);
      this.bossStigmaRewardTarget = bossName;
      eclipseAudio.playStigmaSurge(this.P.stigma >= 85);
      this.say(`Provocas a ${bossName}: +18% Estigma, +40 Furia y +20% botín al vencer.`);
    } else {
      this.P.stigma = Math.max(0, this.P.stigma - 20);
      this.P.stigmaHold = 0;
      this.P.hp = Math.min(this.P.mhp, this.P.hp + 12);
      this.bossPostureBonusTarget = bossName;
      this.story.humanity += 1;
      eclipseAudio.playBonfire();
      this.say(`Templanza ante ${bossName}: -20% Estigma, +12 Vida y ruptura de Postura mejorada.`);
    }

    this.speakRuinLine(profile.name, choice.reply, choice.stance === 'stigma' ? 'crimson' : 'gold', 240, profile.role);
    this.saveGame();
    this.emitHud();
    return choice.reply;
  }

  public applyOcarinaBlessing(songId: 'lullaby' | 'dawn' | 'shadow'): string {
    if (!this.P) return 'Melodía entonada en el santuario.';
    const P = this.P;
    if (songId === 'lullaby') {
      P.stigma = Math.max(0, P.stigma - 15);
      P.stigmaHold = 0;
      this.floatText(P.x, P.y - 34, '-15% Estigma', '#8fb4d0');
      this.say('Nana del Santuario: el Estigma del Eclipse se atenúa.');
      this.emitHud();
      return 'Nana del Santuario: -15% de Estigma acumulado.';
    }
    if (songId === 'dawn') {
      const heal = Math.max(8, Math.round(P.mhp * 0.2));
      P.hp = Math.min(P.mhp, P.hp + heal);
      this.floatText(P.x, P.y - 34, `+${heal} Vida`, '#ffd060');
      this.say('Canto del Alba: la melodía restaura tu vitalidad.');
      this.emitHud();
      return `Canto del Alba: +${heal} de Vida restaurada.`;
    }
    P.fu = Math.min(100, P.fu + 30);
    this.floatText(P.x, P.y - 34, '+30 Furia', '#e88b48');
    this.say('Sonata de las Sombras: tu acero arde con +30 de Furia.');
    this.emitHud();
    return 'Sonata de las Sombras: +30 de Furia acumulada.';
  }

  public triggerSkill(index: number): void {
    if (!this.P || this.paused || this.P.dt > 0 || this.clash) return;
    const s = this.activeSkills()[index];
    if (!s || this.P.fu < (s.fury || 0) || this.P.at > 0) return;

    this.P.fu -= s.fury || 0;
    const dur = s.am || (s.id === 'torb' || s.id === 'danza' ? 22 : 16);
    this.P.at = dur;
    this.P.am = dur;
    this.P.fk = s;
    this.addSlashFx(s.id);
    eclipseAudio.playSwing(true);

    // Faction Exclusive Active Skills
    if (s.id === 'pact_ash_nova') {
      this.P.stigma = Math.max(0, this.P.stigma - 15);
      const healAmt = Math.max(1, Math.round(this.P.mhp * 0.12));
      this.P.hp = Math.min(this.P.mhp, this.P.hp + healAmt);
      this.SHK = Math.max(this.SHK, 6);
      this.floatText(this.P.x, this.P.y - 34, `+${healAmt} HP · Ceniza`, '#e88b48');
      for (let i = 0; i < 18; i++) {
        this.PA.push({
          x: this.P.x + (Math.random() - 0.5) * 20,
          y: this.P.y - 12,
          vx: (Math.random() - 0.5) * 4.5,
          vy: -Math.random() * 3.5,
          l: 26,
          c: i % 2 === 0 ? '#ffd060' : '#e8741c',
        });
      }
      this.P.pend = [s.range || 74, true, s.mult || 2.35, true, 0, 3];
      this.emitHud();
      return;
    }

    if (s.id === 'pact_dawn_aegis') {
      this.P.par = Math.max(this.P.par, 18);
      this.P.gd = Math.max(this.P.gd, 90);
      this.SHK = Math.max(this.SHK, 5);
      this.floatText(this.P.x, this.P.y - 34, '¡Juicio del Alba!', '#ffd878');
      this.PRJ.push({
        x: this.P.x + this.P.dir * 12,
        y: this.P.y - 14,
        vx: this.P.dir * 5.6,
        vy: 0,
        l: 50,
        m: 1.4,
        f: this.P.dir,
        h: [],
        r: 18,
      });
      this.P.pend = [s.range || 64, false, s.mult || 2.2, false, 0, 4];
      this.emitHud();
      return;
    }

    if (s.id === 'pact_blood_harvest') {
      this.P.dv = this.P.dir * 7.5;
      this.P.dvt = 10;
      this.P.iv = Math.max(this.P.iv, 14);
      this.SHK = Math.max(this.SHK, 5);
      this.floatText(this.P.x, this.P.y - 34, '¡Cosecha Carmesí!', '#ff4a5a');
      this.P.pend = [s.range || 66, true, s.mult || 2.45, false, 0.22, 4];
      this.emitHud();
      return;
    }

    if (s.dash) {
      this.P.dv = this.P.dir * (s.dv || 5);
      this.P.dvt = s.dt || 8;
    }

    if (s.proj) {
      for (const vy of s.fan || [0]) {
        this.PRJ.push({
          x: this.P.x + this.P.dir * 14,
          y: this.P.y - 14,
          vx: this.P.dir * (s.fan ? 6 : 4.6),
          vy,
          l: s.fan ? 45 : 75,
          m: s.mult || 1,
          f: this.P.dir,
          h: [],
          r: s.fan ? 7 : 16,
        });
      }
    } else if (s.mh) {
      this.P.mh = {
        n: s.hn || 5,
        rg: s.range || 52,
        m: s.mult || 1,
        b: s.both ?? true,
        i: Boolean(s.ign),
      };
    } else if (s.parry) {
      this.P.par = 28;
    } else if (s.guard) {
      this.P.gd = 96;
    } else {
      if (s.tp) this.teleportBehindNearest();
      if (s.fj) this.P.fj = true;
      if (s.leap) {
        this.P.vy = -6.5;
        this.P.on = false;
        this.P.dv = this.P.dir * 3.4;
        this.P.dvt = 16;
      }
      this.P.pend = [
        s.range || 46,
        Boolean(s.both),
        s.mult || 1.5,
        Boolean(s.ign),
        0,
        s.dl || 5,
      ];
    }
    this.emitHud();
  }

  public equipItem(idx: number): void {
    if (!this.P || idx < 0 || idx >= this.P.inv.length) return;
    const it = this.P.inv.splice(idx, 1)[0];
    if (it.k === 'p') {
      this.P.pot++;
    } else {
      const old = this.P.eq[it.k];
      this.P.inv.push(old);
      this.P.eq[it.k] = it;
    }
    this.saveGame();
    this.emitHud();
  }

  public toggleRelic(id: RelicId): void {
    if (!this.P || !this.P.relics.includes(id)) return;
    const eq = this.P.equippedRelics;
    const idx = eq.indexOf(id);
    if (idx >= 0) {
      eq.splice(idx, 1);
      this.say(`Reliquia retirada: ${RELICS[id].name}`);
    } else {
      if (eq.length >= 2) eq.shift();
      eq.push(id);
      this.say(`Reliquia equipada: ${RELICS[id].name}`);
    }
    eclipseAudio.playLevelUp();
    this.saveGame();
    this.emitHud();
  }

  public sellItem(idx: number): void {
    if (!this.P || idx < 0 || idx >= this.P.inv.length) return;
    const it = this.P.inv.splice(idx, 1)[0];
    this.P.oro += Math.max(8, it.v * 3 * it.r);
    this.saveGame();
    this.emitHud();
  }

  public learnSkill(skillId: string): void {
    if (!this.P) return;
    const s = SKILLS.find((q) => q.id === skillId);
    if (!s || this.P.sk[s.id] || this.P.pts < s.cost) return;
    if (s.req && !this.P.sk[s.req]) return;

    this.P.pts -= s.cost;
    this.P.sk[s.id] = true;
    if (s.id === 'carne') {
      this.P.mhp += 40;
      this.P.hp += 40;
    }
    if (s.id === 'voto') {
      this.P.def += 6;
    }
    eclipseAudio.playLevelUp();
    this.saveGame();
    this.emitHud();
  }

  public buyFromSmith(kind: 'w' | 'a' | 'p', index: number): boolean {
    if (!this.P) return false;
    const mult = this.story.shopPriceMult;

    if (kind === 'p') {
      const potCost = Math.round(25 * mult);
      if (this.P.oro < potCost || this.P.pot >= this.P.maxPot) return false;
      this.P.oro -= potCost;
      this.P.pot++;
      eclipseAudio.playPotion();
      this.saveGame();
      this.emitHud();
      return true;
    }

    const catalog = kind === 'w' ? ARMAS : ARMAD;
    const entry = catalog[index];
    if (!entry) return false;
    const cost = Math.round((entry[2] * 60 + entry[1] * 8) * mult);
    if (this.P.oro < cost) return false;

    this.P.oro -= cost;
    this.P.inv.push({
      id: `shop_${kind}_${index}_${Date.now()}`,
      k: kind,
      n: entry[0],
      v: entry[1],
      r: entry[2],
    });
    eclipseAudio.playLevelUp();
    this.saveGame();
    this.emitHud();
    return true;
  }

  public fastTravelBonfire(bonfireId: number): boolean {
    if (!this.P || !this.discoveredBonfires.has(bonfireId)) return false;
    const bon = BONFIRES.find((b) => b.id === bonfireId);
    if (!bon) return false;
    this.P.x = bon.x;
    this.P.y = this.groundY(bon.x);
    this.P.rx = bon.x;
    this.P.hp = this.P.mhp;
    this.P.fu = 0;
    this.P.stigma = 0;
    this.P.stigmaHold = 0;
    this.P.vy = 0;
    this.spawnEnemies();
    this.resetCameraToPlayer();
    this.say(`Viajaste a "${bon.name}".`);
    eclipseAudio.playBonfire();
    this.saveGame();
    this.emitHud();
    return true;
  }

  private resetCameraToPlayer(): void {
    const P = this.P;
    if (!P) {
      this.camX = 0;
      this.lastCamX = 0;
      this.camZoom = 1;
      this.camLeadX = 0;
      this.camFocusY = CANVAS_H * 0.56;
      this.parryZoomTimer = 0;
      return;
    }
    this.camLeadX = P.dir * 22;
    this.camX = clamp(P.x + this.camLeadX - CANVAS_W / 2, 0, WORLD_W - CANVAS_W);
    this.lastCamX = Math.round(this.camX);
    this.camFocusY = clamp(P.y - 18, 44, CANVAS_H - 44);
    this.camZoom = 1;
    this.parryZoomTimer = 0;
  }

  private updateCamera(): void {
    const P = this.P;
    if (!P || this.paused) return;

    if (this.parryZoomTimer > 0) this.parryZoomTimer--;

    const targetLead = P.dir * 22;
    this.camLeadX += (targetLead - this.camLeadX) * 0.085;

    const focusWorldX = this.clash
      ? this.clash.x
      : P.execTimer > 0
        ? P.execTargetX
        : this.parryZoomTimer > 0
          ? this.parryFocusX
          : P.x + this.camLeadX;
    const targetCamX = clamp(focusWorldX - CANVAS_W / 2, 0, WORLD_W - CANVAS_W);
    const followRate = this.clash || P.execTimer > 0 || this.parryZoomTimer > 0 ? 0.16 : 0.11;
    this.camX += (targetCamX - this.camX) * followRate;
    if (Math.abs(targetCamX - this.camX) < 0.05) this.camX = targetCamX;

    const targetFocusY = this.clash
      ? this.clash.y
      : P.execTimer > 0
        ? P.execTargetY
        : this.parryZoomTimer > 0
          ? this.parryFocusY
          : P.y - 18;
    const clampedY = clamp(targetFocusY, 44, CANVAS_H - 44);
    this.camFocusY += (clampedY - this.camFocusY) * 0.12;

    // Estigma del Eclipse subtle claustrophobic zoom scaling with corruption
    let stigmaZoom = 1;
    if (P.stigma >= 18) {
      const norm = Math.min(1, (P.stigma - 18) / 82);
      const stigmaPulse = P.stigma >= 85 ? Math.sin(this.realTick * 0.12) * 0.014 : 0;
      stigmaZoom = 1 + norm * 0.085 + stigmaPulse;
    }

    const eventZoom =
      P.execTimer > 0
        ? 1.24
        : this.clash
          ? 1.16 + Math.min(0.05, this.clash.playerPush * 0.015)
          : this.parryZoomTimer > 0
            ? 1.14
            : this.bossIntro
              ? 1.1
              : 1;

    const targetZoom = Math.max(eventZoom, stigmaZoom);
    const zoomLerp = targetZoom > this.camZoom ? 0.18 : 0.1;
    this.camZoom += (targetZoom - this.camZoom) * zoomLerp;
    if (Math.abs(this.camZoom - 1) < 0.0015 && targetZoom === 1) {
      this.camZoom = 1;
    }
  }

  // ---- Simulation Step ----
  private step(): void {
    if (!this.P || this.paused) {
      this.tm++;
      this.SHK = this.SHK > 0.5 ? this.SHK * 0.85 : 0;
      if (this.lightningFlash > 0) this.lightningFlash--;
      for (const r of this.ravens) {
        r.x = (r.x + r.speed) % (CANVAS_W + 40);
      }
      return;
    }

    this.realTick++;
    this.updateCamera();

    if (this.HS > 0) {
      this.HS--;
      return;
    }

    if (this.clashCooldown > 0) this.clashCooldown--;

    // Real-time 60fps clash sparks & blade ribbon fading even during slow-motion
    for (let i = this.clashSparks.length - 1; i >= 0; i--) {
      const sp = this.clashSparks[i];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.vy += 0.14;
      if (--sp.life <= 0) this.clashSparks.splice(i, 1);
    }
    for (let i = this.bladeTrail.length - 1; i >= 0; i--) {
      if (--this.bladeTrail[i].life <= 0) this.bladeTrail.splice(i, 1);
    }

    // Slow-motion Sword Clash duel (~0.16x surrounding world speed)
    if (this.clash) {
      this.stepSwordClash();
      this.slowAcc += 0.16;
      if (this.slowAcc < 1) {
        this.SHK = this.SHK > 0.5 ? this.SHK * 0.92 : 0;
        return;
      }
      this.slowAcc -= 1;
    }

    this.tm++;
    this.SHK = this.SHK > 0.5 ? this.SHK * 0.85 : 0;
    if (this.lightningFlash > 0) this.lightningFlash--;

    for (const r of this.ravens) {
      r.x = (r.x + r.speed) % (CANVAS_W + 40);
    }

    const P = this.P;
    const z = zoneAt(P.x);
    if (
      (z === 2 ||
        (z === 1 && this.weather.getCurrentKind() === 'rain') ||
        this.weather.isBloodEclipse()) &&
      this.tm % 260 === 0 &&
      Math.random() < 0.55
    ) {
      this.lightningFlash = 6;
    }

    const camX = Math.round(this.camX);
    const camDeltaX = camX - this.lastCamX;
    this.lastCamX = camX;
    const inCombat = this.EN.some((e) => e.hp > 0 && Math.abs(e.x - P.x) < 175);
    const bossPhase2 = this.EN.some((e) => e.boss && e.hp > 0 && Boolean(e.phase2));
    this.weather.step(
      {
        zone: z,
        inCombat,
        bossPhase2,
        humanity: this.story.humanity,
        camDeltaX,
        camX,
        getSurfaceY: (wx) => this.surfaceYAt(wx),
      },
      this.tm
    );

    if (this.trapHurtCooldown > 0) this.trapHurtCooldown--;

    // Active Faction Altar Blessing timer & Ash regeneration
    if (this.activeBlessing) {
      this.activeBlessing.remainingTicks--;
      if (this.activeBlessing.kind === 'ash' && this.tm % 120 === 0 && this.P.hp < this.P.mhp) {
        const regen = Math.max(1, Math.ceil(this.P.mhp * 0.015));
        this.P.hp = Math.min(this.P.mhp, this.P.hp + regen);
      }
      if (this.activeBlessing.remainingTicks <= 0) {
        const expiredName = this.activeBlessing.name;
        this.activeBlessing = null;
        this.say(`La bendición "${expiredName}" se ha desvanecido.`);
        this.emitHud();
      }
    }

    // Update oscillating Moving Platforms
    for (const pl of this.PLATFORMS) {
      if (!pl.moveAxis || !pl.moveRange || !pl.moveSpeed) {
        pl.dx = 0;
        pl.dy = 0;
        continue;
      }
      const oldX = pl.x;
      const oldY = pl.y;
      const offset = Math.sin(this.tm * pl.moveSpeed + (pl.phase || 0)) * pl.moveRange;
      if (pl.moveAxis === 'x') pl.x = (pl.baseX ?? pl.x) + offset;
      else pl.y = (pl.baseY ?? pl.y) + offset;
      pl.dx = pl.x - oldX;
      pl.dy = pl.y - oldY;
    }

    const isBloodEclipse = this.weather.isBloodEclipse();
    if (isBloodEclipse && !this.wasBloodEclipse) {
      this.lightningFlash = 10;
      this.SHK = Math.max(this.SHK, 4.5);
      eclipseAudio.playBloodEclipse();
      this.say('¡Eclipse de Sangre! Enemigos más rápidos y agresivos, pero +75% XP al vencerlos.');
      const nearBoss = this.EN.find((e) => (e.boss || e.miniBoss) && e.hp > 0 && Math.abs(e.x - P.x) < 360);
      if (nearBoss) this.triggerBossBark(nearBoss, 'bloodEclipse', true);
      this.emitHud();
    } else if (!isBloodEclipse && this.wasBloodEclipse) {
      this.say('El Eclipse de Sangre se disipa.');
      this.emitHud();
    }
    this.wasBloodEclipse = isBloodEclipse;

    if (P.dt > 0) {
      if (--P.dt === 0) {
        P.x = P.rx;
        P.y = this.groundY(P.x);
        P.hp = P.mhp;
        P.oro = Math.floor(P.oro * 0.65);
        P.fu = 0;
        P.stigma = 0;
        P.stigmaHold = 0;
        P.rallyHp = 0;
        P.rallyTimer = 0;
        P.styleScore = 0;
        P.styleTimer = 0;
        P.styleRank = 'D';
        P.execTimer = 0;
        P.pot = Math.max(P.pot, 2);
        P.plunging = false;
        this.clash = null;
        this.clashCooldown = 0;
        this.slowAcc = 0;
        this.clashSparks = [];
        this.bladeTrail = [];
        this.playerKb = 0;
        this.standingPlatform = null;
        this.HAZARDS = [];
        this.PRJ = [];
        this.spawnEnemies();
        this.resetCameraToPlayer();
        this.say('Despiertas de nuevo junto a la hoguera.');
        this.emitHud();
      }
      return;
    }

    if (this.bossBarkCooldown > 0) this.bossBarkCooldown--;
    if (this.ruinSpeech && --this.ruinSpeech.timer <= 0) {
      this.ruinSpeech = null;
    }

    if (this.bossIntro && --this.bossIntro.timer <= 0) {
      this.bossIntro = null;
    }

    // Trigger Cathedral arrival 3D cinematic once when entering Zone 2
    if (z === 2 && !this.story.unlockedCinematics.includes('cathedral_arrival')) {
      this.unlockCinematic('cathedral_arrival', true);
      return;
    }

    // Check first-time Boss / Mini-Boss cinematic entry & Ruin Parley
    for (const e of this.EN) {
      if (
        e.hp > 0 &&
        (e.boss || e.miniBoss) &&
        !this.seenBossIntros.has(e.n) &&
        Math.abs(e.x - P.x) < 220
      ) {
        this.seenBossIntros.add(e.n);
        const bossCtrl = getCinematicBoss(e.n);
        const seq = bossCtrl?.buildIntroSequence();
        this.bossIntro = seq
          ? {
              name: seq.name,
              subtitle: seq.subtitle,
              quote: seq.quote,
              isMini: seq.isMini,
              glitchDuration: seq.glitchDuration,
              totalDuration: seq.totalDuration,
              timer: seq.totalDuration,
            }
          : {
              name: e.n,
              subtitle: 'Portador de Hierro',
              isMini: Boolean(e.miniBoss),
              glitchDuration: 72,
              totalDuration: 150,
              timer: 150,
            };
        eclipseAudio.playBossIntro();
        this.SHK = Math.max(this.SHK, 5);
        const cinMap: Partial<Record<EnemyArchetype, CinematicId>> = {
          'Kael el Renegado': 'kael_intro',
          'Vespera, Dama del Relicario': 'vespera_intro',
          'Verdugo Silencioso': 'verdugo_intro',
          'Señor del Eclipse': 'malakor_intro',
        };
        const cinId = cinMap[e.n];
        const triggeredCin = cinId ? this.unlockCinematic(cinId, true) : false;
        const profile = getBossDialogueProfile(e.n);
        const alreadyParleyed = Boolean(this.story.bossParleys?.[e.n]);
        if (profile && !alreadyParleyed && this.callbacks.onOpenBossDialogue) {
          if (triggeredCin) {
            this.pendingBossParley = e.n;
          } else {
            this.setPaused(true);
            this.callbacks.onOpenBossDialogue(
              profile,
              {
                ...this.story,
                npcChoices: { ...this.story.npcChoices },
                bossParleys: { ...(this.story.bossParleys || {}) },
                readLore: [...this.story.readLore],
                defeatedMiniBosses: [...this.story.defeatedMiniBosses],
                clearedAmbushes: [...this.story.clearedAmbushes],
                slainBounties: [...this.story.slainBounties],
                unlockedCinematics: [...this.story.unlockedCinematics],
              },
              Math.round(P.stigma),
              this.weather.isBloodEclipse(),
              this.activeCovenant?.name || null
            );
          }
        }
        this.emitHud();
        break;
      }
    }

    if (P.execTimer > 0) P.execTimer--;

    // Rally (Bloodborne) decay
    if (P.rallyTimer > 0) {
      P.rallyTimer--;
      if (P.rallyTimer <= 0) P.rallyHp = 0;
    } else if (P.rallyHp > 0) {
      P.rallyHp = Math.max(0, P.rallyHp - 0.5);
    }

    // Style rank (Devil May Cry) decay
    if (P.styleTimer > 0) {
      P.styleTimer--;
    } else if (P.styleScore > 0) {
      P.styleScore = Math.max(0, P.styleScore - 1.2);
      P.styleRank = this.styleRankInfo().rank;
    }

    if (P.stigma > 0) {
      if (P.stigmaHold > 0) {
        P.stigmaHold--;
      } else {
        P.stigma = Math.max(0, P.stigma - 0.08);
      }
      if (P.stigma >= 55 && this.tm % 8 === 0) {
        this.PA.push({
          x: P.x + (Math.random() - 0.5) * 14,
          y: P.y - 14 - Math.random() * 10,
          vx: (Math.random() - 0.5) * 0.6,
          vy: -0.6 - Math.random() * 0.8,
          l: 20,
          c: P.stigma >= 85 ? '#ff2a2a' : '#a31616',
        });
      }
    }

    if (!this.clash) {
      if (this.standingPlatform) {
        P.x = clamp(P.x + (this.standingPlatform.dx || 0), 10, WORLD_W - 10);
        P.y += this.standingPlatform.dy || 0;
      }

      const mvx = (this.keys.r ? 1 : 0) - (this.keys.l ? 1 : 0);
      if (mvx !== 0 && !P.plunging) {
        P.dir = mvx as 1 | -1;
        P.fr++;
      }
      if (Math.abs(this.playerKb) > 0.15) {
        this.moveEntity(P, this.playerKb);
        this.playerKb *= 0.82;
        if (Math.abs(this.playerKb) < 0.15) this.playerKb = 0;
        if (this.tm % 2 === 0) {
          this.PA.push({
            x: P.x,
            y: P.y - 1,
            vx: -Math.sign(this.playerKb || P.dir) * 0.6,
            vy: -0.4 - Math.random() * 0.5,
            l: 12,
            c: '#8a7a6a',
          });
        }
      }
      if (P.dvt > 0) {
        this.moveEntity(P, P.dv);
        P.dvt--;
      } else if (mvx !== 0 && P.baseGuard <= 0 && !P.plunging && Math.abs(this.playerKb) < 1.8) {
        this.moveEntity(P, mvx * 1.8 * (P.sk.pies ? 1.25 : 1));
      }

      if (P.on) P.ad = true;
      if (this.keys.j && P.on && !P.plunging) {
        P.vy = -7.8;
        P.on = false;
        this.standingPlatform = null;
      }
      if (!this.keys.j && P.vy < -2.5 && P.dsh <= 0 && !P.plunging) {
        P.vy = -2.5;
      }
      if (P.dropThrough > 0) P.dropThrough--;

      const wasAirborne = !P.on;
      if (P.dsh > 0) {
        P.dsh--;
        P.vy = 0;
        this.standingPlatform = null;
        // Sello del Reloj Roto relic: dash slices enemies passed through
        if (this.hasRelic('sello_reloj')) {
          for (const e of this.EN) {
            if (
              e.hp > 0 &&
              !this.dashHitIds.has(e.id) &&
              Math.abs(e.x - P.x) < 22 &&
              Math.abs(e.y - P.y) < 34
            ) {
              this.dashHitIds.add(e.id);
              const dDmg = Math.max(1, Math.round(this.atkTotal() * 0.65));
              e.hp -= dDmg;
              e.hit = 7;
              this.addPosture(e, dDmg * 0.8);
              this.addStyle(22);
              this.floatText(e.x, e.y - 26, `${dDmg}`, '#8fb4d0');
              eclipseAudio.playHit(false);
              if (e.hp <= 0) this.killEnemy(e);
            }
          }
        }
      } else {
        this.applyPhysics(P, true);
      }

      // Lock player inside any active Ambush arena
      for (const amb of this.AMBUSHES) {
        if (amb.active) {
          P.x = clamp(P.x, amb.minX + 10, amb.maxX - 10);
        }
      }

      // Plunging impact on landing!
      if (wasAirborne && P.on && P.plunging) {
        P.plunging = false;
        this.SHK = Math.max(this.SHK, 7);
        this.SL.push({ id: 'tajo', t: 0, l: 16, f: P.dir });
        this.strikeEnemies(56, true, 1.85, false, 0);
        eclipseAudio.playKill(false);
      }

      if (P.on && P.pogoTimer > 0) {
        P.pogoTimer = 0;
      }
      if (P.pogoTimer > 0) {
        P.pogoTimer--;
        if (P.pogoTimer >= 4) {
          this.checkPogoHits();
        }
      }

      if (this.keys.a && P.cd <= 0 && P.at <= 0) {
        this.triggerAttack();
      }

      if (P.at > 0) P.at--;
      if (P.cd > 0) P.cd--;
      if (P.iv > 0) P.iv--;
      if (P.dcd > 0) P.dcd--;
      if (P.par > 0) P.par--;
      if (P.gd > 0) P.gd--;
      if (P.baseGuard > 0) P.baseGuard--;

      // Record blade ribbon afterimages during active slashes
      if (P.at > 0 || P.plunging || P.pogoTimer > 0) {
        const w = P.eq.w;
        const len = 13 + Math.min(18, w.v / 2);
        const bladeWidth = w.v >= 22 ? 4 : 3;
        const pr = P.pogoTimer > 0 ? 1 - P.pogoTimer / 13 : P.plunging ? 0.85 : 1 - P.at / P.am;
        const atkId = P.fk ? P.fk.id : `b${P.cb}`;
        const isThrust = !P.plunging && P.pogoTimer <= 0 && (atkId === 'b2' || atkId === 'pun' || atkId === 'relamp' || atkId === 'embest');
        const thrust = isThrust && pr >= 0.2 ? Math.sin(Math.min(1, (pr - 0.2) / 0.6) * Math.PI) * 8 : 0;
        const angle = P.pogoTimer > 0 ? 2.4 + pr * 1.25 : P.plunging ? 2.8 : this.swingAngle(pr);
        this.bladeTrail.push({
          x: P.x + (P.pogoTimer > 0 ? 0 : P.dir * (7 + thrust * 0.4)),
          y: P.y - (P.pogoTimer > 0 ? 6 : 13),
          angle: P.dir * angle,
          len,
          width: bladeWidth,
          color: P.pogoTimer > 0 ? '#ffd060' : RARITY_WEAPON_COLORS[w.r],
          life: 6,
          maxLife: 6,
          dir: P.dir,
          thrust,
        });
      }

      for (const bon of BONFIRES) {
        if (!this.discoveredBonfires.has(bon.id) && Math.abs(bon.x - P.x) < 42) {
          this.discoveredBonfires.add(bon.id);
          this.say(`Hoguera descubierta: ${bon.name} (${this.interactKeyLabel} para descansar)`);
        }
      }

      // Dynamic NPC proximity reactions based on Stigma, Blood Eclipse, defeated bosses, and covenant
      for (const npc of NPCS) {
        if ((this.npcBarkCooldowns[npc.id] || 0) > 0) {
          this.npcBarkCooldowns[npc.id]--;
        } else if (Math.abs(npc.x - P.x) < 92) {
          const bark = getNpcAmbientRuinBark(npc, {
            stigma: P.stigma,
            story: this.story,
            bloodEclipseActive: isBloodEclipse,
            covenantName: this.activeCovenant?.name || null,
          });
          if (bark) {
            if (P.stigma >= 25) {
              const tier = getNpcStigmaTier(P.stigma);
              const color =
                tier === 'consumed' ? '#ff4444' : tier === 'fearful' ? '#e87a4a' : '#f0b35a';
              this.floatText(npc.x, this.groundY(npc.x) - 38, bark.text, color);
            }
            this.speakRuinLine(npc.name.split(',')[0], bark.text, bark.tone, 230, npc.role);
            this.npcBarkCooldowns[npc.id] = 380;
          }
        }
      }

      if (P.sk.volun && this.tm % 85 === 0 && P.hp < P.mhp) {
        P.hp = Math.min(P.mhp, P.hp + Math.ceil(P.mhp * 0.025));
      }

      if (P.mh && P.mh.n > 0 && this.tm % 4 === 0) {
        const mh = P.mh;
        mh.n--;
        this.strikeEnemies(mh.rg, mh.b, mh.m, mh.i, 0);
        if (P.mh && P.mh.n <= 0) P.mh = null;
      }

      if (P.pend && P.at <= P.am - (P.pend[5] || 5)) {
        const pend = P.pend;
        const fk = P.fk;
        P.pend = null;
        P.fc = false;
        P.fj = false;
        this.strikeEnemies(pend[0], pend[1], pend[2], pend[3], pend[4]);
        if (fk && fk.stun) {
          for (const e of this.EN) {
            if (
              e.hp > 0 &&
              Math.abs(e.x - P.x) < (fk.range || 50) + 12 &&
              Math.abs(e.y - P.y) < 42
            ) {
              e.stun = e.boss ? 28 : fk.stun;
            }
          }
        }
      }

      if (P.at > P.am - 5 && !P.fk && !P.plunging) {
        this.moveEntity(P, P.dir * 1.35);
      }
    }

    for (const e of this.EN) {
      if (e.hp <= 0) {
        if (e.dt > 0) e.dt--;
        continue;
      }
      if (this.clash && this.clash.enemy.id === e.id) continue;
      this.updateEnemyAI(e);
    }

    // Dynamic Ambush Encounters
    const ambushRoster: Record<EnemyArchetype, [EnemyArchetype, number, number, number, number, number, number]> = {
      'Lobo de ceniza': ['Lobo de ceniza', 50, 8, 0, 16, 10, 0.95],
      Saqueador: ['Saqueador', 68, 11, 2, 22, 13, 0.65],
      Esqueleto: ['Esqueleto', 135, 20, 7, 45, 28, 0.64],
      Espectro: ['Espectro', 100, 21, 3, 48, 30, 0.84],
      'Centinela Anfibio': ['Centinela Anfibio', 155, 22, 8, 56, 36, 0.72],
      'Acólito del Abismo': ['Acólito del Abismo', 130, 24, 5, 60, 40, 0.78],
      'Autómata del Reloj': ['Autómata del Reloj', 205, 29, 12, 80, 52, 0.56],
      Sacrificado: ['Sacrificado', 225, 32, 11, 92, 58, 0.68],
      'Guardia demoníaco': ['Guardia demoníaco', 270, 36, 15, 115, 75, 0.6],
      'Kael el Renegado': ['Kael el Renegado', 300, 19, 5, 120, 100, 0.84],
      'Vespera, Dama del Relicario': ['Vespera, Dama del Relicario', 560, 30, 9, 210, 170, 0.78],
      'Verdugo Silencioso': ['Verdugo Silencioso', 700, 35, 12, 275, 220, 0.68],
      'Señor del Eclipse': ['Señor del Eclipse', 1450, 42, 15, 480, 420, 0.58],
    };

    for (const amb of this.AMBUSHES) {
      if (amb.cleared) continue;
      if (!amb.active && Math.abs(P.x - amb.x) < 48) {
        amb.active = true;
        amb.currentWave = 1;
        eclipseAudio.playAmbushHorn();
        this.SHK = Math.max(this.SHK, 4);
        this.say(`¡${amb.title}! Derrota todas las oleadas.`);
        const w0 = amb.waves[0];
        for (let k = 0; k < w0.count; k++) {
          const sx = clamp(
            amb.x + (k % 2 === 0 ? -70 - k * 14 : 70 + k * 14),
            amb.minX + 18,
            amb.maxX - 18
          );
          const isEl = Boolean(w0.eliteLast && k === w0.count - 1);
          this.EN.push(
            this.createEnemyInstance(ambushRoster[w0.archetype], sx, amb.zone, isEl, {
              ambushId: amb.id,
            })
          );
        }
        this.emitHud();
      } else if (amb.active) {
        const alive = this.EN.filter((e) => e.hp > 0 && e.ambushId === amb.id).length;
        if (alive === 0) {
          if (amb.currentWave < amb.waves.length) {
            amb.currentWave++;
            const wNext = amb.waves[amb.currentWave - 1];
            eclipseAudio.playAmbushHorn();
            this.floatText(P.x, P.y - 36, `¡Oleada ${amb.currentWave}/${amb.waves.length}!`, '#ff6a4a');
            for (let k = 0; k < wNext.count; k++) {
              const sx = clamp(
                amb.x + (k % 2 === 0 ? -75 - k * 14 : 75 + k * 14),
                amb.minX + 18,
                amb.maxX - 18
              );
              const isEl = Boolean(wNext.eliteLast && k === wNext.count - 1);
              this.EN.push(
                this.createEnemyInstance(ambushRoster[wNext.archetype], sx, amb.zone, isEl, {
                  ambushId: amb.id,
                })
              );
            }
          } else {
            amb.active = false;
            amb.cleared = true;
            if (!this.story.clearedAmbushes.includes(amb.id)) {
              this.story.clearedAmbushes.push(amb.id);
            }
            P.oro += amb.goldReward;
            P.pot = Math.min(P.maxPot, P.pot + 1);
            eclipseAudio.playLevelUp();
            this.floatText(P.x, P.y - 36, `+${amb.goldReward} Oro · +1 Poción`, '#ffd060');
            this.say(`¡${amb.title} superada! +${amb.goldReward} Oro y +1 Poción.`);
            this.saveGame();
            this.emitHud();
          }
        }
      }
    }

    // Environmental Traps (Pendulums, Spikes, Ember Vents)
    const trapMult = this.hasRelic('engranaje_eterno') ? 0.5 : 1;
    for (const trap of this.TRAPS) {
      if (trap.kind === 'pendulum') {
        const pivotY = trap.y || 38;
        const len = trap.h || 96;
        const ang = Math.sin((this.tm + trap.phase) * 0.045) * 0.95;
        trap.angle = ang;
        const bx = trap.x + Math.sin(ang) * len;
        const by = pivotY + Math.cos(ang) * len;
        trap.bladeX = bx;
        trap.bladeY = by;
        if (this.trapHurtCooldown === 0 && Math.abs(P.x - bx) < 16 && Math.abs(P.y - 12 - by) < 18) {
          this.trapHurtCooldown = 36;
          this.hurtPlayer(Math.max(1, Math.round(trap.dmg * trapMult)), bx);
        }
        for (const e of this.EN) {
          if (
            e.hp > 0 &&
            !e.boss &&
            !e.miniBoss &&
            e.hit <= 0 &&
            Math.abs(e.x - bx) < 16 &&
            Math.abs(e.y - 12 - by) < 20
          ) {
            const eDmg = Math.max(1, Math.round(trap.dmg * 0.75));
            e.hp -= eDmg;
            e.hit = 16;
            this.floatText(e.x, e.y - 24, `${eDmg}`, '#e87a4a');
            if (e.hp <= 0) this.killEnemy(e);
          }
        }
      } else {
        const cycle = trap.period || 160;
        const activeTicks = Math.round(cycle * 0.42);
        const cyc = (this.tm + trap.phase) % cycle;
        trap.active = cyc < activeTicks;
        if (trap.active) {
          const gy = this.groundY(trap.x);
          const hitH = trap.kind === 'ember_vent' ? 38 : 18;
          if (
            this.trapHurtCooldown === 0 &&
            Math.abs(P.x - trap.x) < trap.w * 0.55 &&
            P.y >= gy - hitH &&
            P.y <= gy + 6
          ) {
            this.trapHurtCooldown = 36;
            this.hurtPlayer(Math.max(1, Math.round(trap.dmg * trapMult)), trap.x);
          }
          for (const e of this.EN) {
            if (
              e.hp > 0 &&
              !e.boss &&
              !e.miniBoss &&
              e.hit <= 0 &&
              Math.abs(e.x - trap.x) < trap.w * 0.55 &&
              e.y >= gy - hitH &&
              e.y <= gy + 6
            ) {
              const eDmg = Math.max(1, Math.round(trap.dmg * 0.75));
              e.hp -= eDmg;
              e.hit = 16;
              this.floatText(e.x, e.y - 24, `${eDmg}`, '#e87a4a');
              if (e.hp <= 0) this.killEnemy(e);
            }
          }
        }
      }
    }

    // Update Boss Ground Hazards (shockwaves & telegraphed blood pillars)
    for (let i = this.HAZARDS.length - 1; i >= 0; i--) {
      const hz = this.HAZARDS[i];
      if (hz.telegraph > 0) {
        hz.telegraph--;
        continue;
      }
      hz.active--;
      if (hz.kind === 'shockwave') {
        hz.x += hz.vx;
        hz.y = this.groundY(hz.x);
        if (!hz.hitPlayer && Math.abs(hz.x - P.x) < hz.radius && Math.abs(hz.y - P.y) < 18) {
          hz.hitPlayer = true;
          this.hurtPlayer(hz.dmg, hz.x);
        }
      } else {
        if (!hz.hitPlayer && hz.active > 10 && Math.abs(hz.x - P.x) < hz.radius && Math.abs(hz.y - P.y) < 56) {
          hz.hitPlayer = true;
          this.hurtPlayer(hz.dmg, hz.x);
        }
      }
      if (hz.active <= 0) this.HAZARDS.splice(i, 1);
    }

    for (let i = this.DR.length - 1; i >= 0; i--) {
      const d = this.DR[i];
      if (Math.abs(P.x - d.x) < 18 && Math.abs(P.y - d.y) < 34) {
        if (d.it.k === 'p') {
          P.pot = Math.min(P.maxPot, P.pot + 1);
          this.say('Recoges una Poción de sangre.');
          eclipseAudio.playPotion();
        } else {
          P.inv.push(d.it);
          this.say(`Botín obtenido: ${d.it.n}`);
          eclipseAudio.playLevelUp();
        }
        this.DR.splice(i, 1);
      }
    }

    for (let i = this.PRJ.length - 1; i >= 0; i--) {
      const pr = this.PRJ[i];
      pr.x += pr.vx;
      pr.y += pr.vy;
      pr.l--;

      if (pr.fromEnemy) {
        if (Math.abs(pr.x - P.x) < 14 && Math.abs(pr.y - (P.y - 14)) < 18) {
          this.hurtPlayer(pr.dmg || 22, pr.x);
          this.PRJ.splice(i, 1);
          continue;
        }
      } else {
        this.hitEnemiesWithProjectile(pr);
      }

      if (pr.l <= 0) this.PRJ.splice(i, 1);
    }

    for (let i = this.PA.length - 1; i >= 0; i--) {
      const pt = this.PA[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vy += 0.15;
      if (--pt.l <= 0) this.PA.splice(i, 1);
    }

    for (let i = this.SL.length - 1; i >= 0; i--) {
      if (++this.SL[i].t >= this.SL[i].l) this.SL.splice(i, 1);
    }

    if (P.dsh > 0 || P.dvt > 0) {
      this.TR.push({ x: P.x, y: P.y, f: P.dir, l: 14 });
    }
    for (let i = this.TR.length - 1; i >= 0; i--) {
      if (--this.TR[i].l <= 0) this.TR.splice(i, 1);
    }

    for (let i = this.FT.length - 1; i >= 0; i--) {
      this.FT[i].y -= 0.4;
      if (--this.FT[i].l <= 0) this.FT.splice(i, 1);
    }

    if (this.msg.t > 0) this.msg.t--;

    this.hudSyncTick++;
    if (this.hudSyncTick >= 5) {
      this.hudSyncTick = 0;
      this.emitHud();
    }
  }

  private moveEntity(e: { x: number; y: number }, dx: number): boolean {
    const nx = e.x + dx;
    if (e.y - this.groundY(nx) > 18) return false;
    e.x = clamp(nx, 10, WORLD_W - 10);
    return true;
  }

  private applyPhysics(
    e: { x: number; y: number; vy: number; on: boolean },
    checkPlatforms: boolean
  ): void {
    const prevY = e.y;
    e.vy += 0.45;
    e.y += e.vy;

    if (checkPlatforms && e === this.P) {
      this.standingPlatform = null;
    }

    if (checkPlatforms && e.vy >= 0 && (!this.P || this.P.dropThrough <= 0)) {
      for (const pl of this.PLATFORMS) {
        if (e.x >= pl.x - 4 && e.x <= pl.x + pl.w + 4) {
          if (prevY <= pl.y + 3 && e.y >= pl.y) {
            e.y = pl.y;
            e.vy = 0;
            e.on = true;
            if (e === this.P) {
              this.standingPlatform = pl;
            }
            return;
          }
        }
      }
    }

    const g = this.groundY(e.x);
    if (e.y >= g) {
      e.y = g;
      e.vy = 0;
      e.on = true;
    } else {
      e.on = false;
    }
  }

  private calcDamage(mult: number, ign: boolean, e: Enemy): [number, boolean] {
    const P = this.P!;
    const { critPct } = this.stigmaTierInfo();
    const critChance =
      (P.cls === 'caz' ? 0.25 : 0.1) +
      (P.sk.ojo ? 0.16 : 0) +
      (P.sk.bers && P.hp < P.mhp * 0.4 ? 0.15 : 0) +
      (this.activeCovenant?.kind === 'blood' ? 0.1 : 0) +
      (this.activeBlessing?.kind === 'blood' ? 0.14 : 0) +
      critPct / 100;
    const isCrit = P.fc || Math.random() < critChance;
    if (isCrit && this.hasRelic('corona_sangre')) {
      this.grantFury(6);
    }
    const base = this.atkTotal() + (P.fj ? this.defTotal() * 3 : 0);
    const berserkMult = P.sk.bers && P.hp < P.mhp * 0.4 ? 1.55 : 1;
    const critMult = isCrit ? (P.sk.ojo ? 2.15 : 1.75) : 1;
    const raw =
      base *
      mult *
      berserkMult *
      this.story.abyssDmgMult *
      (0.88 + Math.random() * 0.24) *
      critMult;
    const mitigated = raw - (ign ? 0 : e.def / 2);
    return [Math.max(1, Math.round(mitigated)), isCrit];
  }

  private addPosture(e: Enemy, rawAmount: number): void {
    if (e.hp <= 0 || e.brokenTimer > 0) return;
    const mult =
      (this.hasRelic('piedra_templada') ? 1.5 : 1) *
      (this.activeCovenant?.kind === 'dawn' ? 1.25 : 1) *
      (this.activeBlessing?.kind === 'dawn' ? 1.4 : 1) *
      (this.bossPostureBonusTarget === e.n ? 1.2 : 1) *
      (this.P?.fk?.id === 'pact_dawn_aegis' ? 1.8 : 1);
    e.posture = Math.min(e.maxPosture, e.posture + rawAmount * mult);
    if (e.posture >= e.maxPosture) {
      e.brokenTimer = e.boss ? 115 : 145;
      e.stun = e.brokenTimer;
      e.wind = 0;
      e.lt = 0;
      e.unblockable = false;
      e.comboHitsLeft = 0;
      e.comboTick = 0;
      e.helmAirborne = false;
      e.whirlTicks = 0;
      e.activePattern = undefined;
      this.HS = Math.max(this.HS, 6);
      this.SHK = Math.max(this.SHK, 7);
      eclipseAudio.playPostureBreak();
      this.floatText(e.x, e.y - 34, '¡POSTURA ROTA!', '#ffd040');
      this.addStyle(65);
      if (e.boss || e.miniBoss) {
        this.triggerBossBark(e, 'postureBreak', true);
      }
    }
  }

  private applyRallyHeal(dmg: number): void {
    const P = this.P;
    if (!P || P.rallyHp <= 0 || P.hp <= 0 || P.hp >= P.mhp) return;
    const ratio = this.hasRelic('colmillo_carmesi') ? 0.55 : 0.35;
    const heal = Math.min(
      Math.ceil(P.rallyHp),
      P.mhp - P.hp,
      Math.max(1, Math.round(dmg * ratio))
    );
    if (heal <= 0) return;
    P.hp += heal;
    P.rallyHp = Math.max(0, P.rallyHp - heal);
    eclipseAudio.playRallyHeal();
    this.floatText(P.x, P.y - 38, `+${heal} Sangre`, '#f0b35a');
  }

  private executeEnemy(e: Enemy): void {
    const P = this.P!;
    const side = e.x >= P.x ? 1 : -1;
    P.dir = side as 1 | -1;
    P.x = clamp(e.x - side * 16, 12, WORLD_W - 12);
    P.y = e.y;
    P.execTimer = 26;
    P.execTargetX = e.x;
    P.execTargetY = e.y - 16;
    P.iv = 36;
    P.at = 16;
    P.am = 16;
    P.cd = 20;
    P.pend = null;
    P.plunging = false;

    const mult = e.boss ? 2.6 : e.miniBoss ? 3.0 : 3.6;
    const dmg = Math.max(1, Math.round(this.atkTotal() * mult));
    e.hp -= dmg;
    e.hit = 12;
    e.posture = 0;
    e.brokenTimer = 0;
    e.stun = 28;
    e.kb = side * (e.boss ? 1.8 : 4.6);

    this.HS = 9;
    this.SHK = 10;
    eclipseAudio.playExecution();
    this.grantFury(30);
    P.stigma = Math.max(0, P.stigma - 14);
    this.applyRallyHeal(dmg);
    if (this.hasRelic('corona_sangre')) {
      const execHeal = Math.max(1, Math.round(P.mhp * 0.18));
      P.hp = Math.min(P.mhp, P.hp + execHeal);
      this.floatText(P.x, P.y - 44, `+${execHeal} Corona`, '#e05064');
    }
    this.addStyle(140);

    this.SL.push({
      id: 'imp',
      fix: true,
      x: e.x,
      y: e.y - 16,
      f: side as 1 | -1,
      t: 0,
      l: 18,
      c: '#ffd040',
      a: 0.25,
    });
    this.SL.push({ id: 'tajo', t: 0, l: 16, f: side as 1 | -1 });
    for (let i = 0; i < 18; i++) {
      this.PA.push({
        x: e.x,
        y: e.y - 16,
        vx: (Math.random() - 0.5) * 4.2,
        vy: -Math.random() * 3.8,
        l: 26,
        c: i % 3 === 0 ? '#ffd040' : '#d01c24',
      });
    }

    this.floatText(e.x, e.y - 36, `¡EJECUCIÓN! -${dmg}`, '#ffd040');
    if (e.hp <= 0) this.killEnemy(e);
    this.emitHud();
  }

  private strikeEnemies(
    range: number,
    both: boolean,
    mult: number,
    ign: boolean,
    healRatio: number
  ): void {
    const P = this.P!;

    // Check destructible Illusory Secret Walls in melee range
    for (const wall of this.WALLS) {
      if (wall.broken) continue;
      const wy = this.groundY(wall.x);
      if (Math.abs(wy - P.y) > 48) continue;
      const dxw = (wall.x - P.x) * P.dir;
      const hitsWall = both ? Math.abs(dxw) < range + 10 : dxw > -8 && dxw < range + 12;
      if (!hitsWall) continue;

      wall.hp -= mult >= 1.5 ? 2 : 1;
      this.SHK = Math.max(this.SHK, 4.5);
      for (let i = 0; i < 8; i++) {
        this.PA.push({
          x: wall.x + (Math.random() - 0.5) * 10,
          y: wy - 16 - Math.random() * 14,
          vx: (Math.random() - 0.5) * 2.8,
          vy: -Math.random() * 2.5,
          l: 24,
          c: i % 2 === 0 ? '#7a7268' : '#c2a05a',
        });
      }
      if (wall.hp <= 0) {
        wall.broken = true;
        P.oro += wall.gold;
        eclipseAudio.playSecretWall();
        if (wall.relicId) {
          const relic = RELICS[wall.relicId];
          if (!P.relics.includes(wall.relicId)) {
            P.relics.push(wall.relicId);
            if (P.equippedRelics.length < 2) {
              P.equippedRelics.push(wall.relicId);
            }
          }
          this.floatText(wall.x, wy - 36, `¡SECRETO! ${relic.name}`, '#ffd040');
          this.say(`Muro ilusorio destruido: obtienes la Reliquia "${relic.name}" (+${wall.gold} Oro).`);
        } else if (wall.bonusItem) {
          P.inv.push({ ...wall.bonusItem });
          this.floatText(wall.x, wy - 36, `¡SECRETO! ${wall.bonusItem.n}`, '#ffd040');
          this.say(`Muro ilusorio destruido: obtienes "${wall.bonusItem.n}" (+${wall.gold} Oro).`);
        } else {
          this.floatText(wall.x, wy - 36, `+${wall.gold} Oro`, '#ffd040');
        }
        this.saveGame();
        this.emitHud();
      } else {
        eclipseAudio.playBlock();
        this.floatText(wall.x, wy - 32, '¡Grieta!', '#c2a05a');
      }
    }

    let hitCount = 0;
    for (const e of this.EN) {
      if (e.hp <= 0 || Math.abs(e.y - P.y) > 40) continue;
      const dx = (e.x - P.x) * P.dir;
      const inRange = both ? Math.abs(dx) < range : dx > -8 && dx < range;
      if (!inRange) continue;

      // Symmetric Sword Clash trigger when crossing blades with an armed enemy mid-swing
      if (
        mult >= 1 &&
        CLASHABLE_ENEMIES.has(e.n) &&
        !e.unblockable &&
        ((e.wind > 0 && e.wind <= 14) ||
          e.lt > 0 ||
          (e.whirlTicks || 0) > 0 ||
          ((e.comboTick || 0) > 0 && (e.comboTick || 0) <= 9)) &&
        !this.clash &&
        this.clashCooldown <= 0
      ) {
        this.startSwordClash(e);
        return;
      }

      hitCount++;
      const [dmg, crit] = this.calcDamage(mult, ign, e);
      const blocked = e.sh > 0 && (P.x - e.x) * P.dir > 0;
      const finalDmg = blocked ? Math.ceil(dmg * 0.2) : dmg;

      this.SL.push({
        id: 'imp',
        fix: true,
        x: e.x,
        y: e.y - 16,
        f: 1,
        t: 0,
        l: 10,
        c: crit ? '#ffd040' : '#ffffff',
        a: Math.random() * 6,
      });

      this.HS = Math.max(this.HS, mult > 1 || crit ? 4 : 2);
      this.SHK = Math.max(this.SHK, mult > 1 ? 6 : crit ? 4.5 : 2);

      e.hp -= finalDmg;
      e.hit = blocked ? 0 : 8;
      e.kb = (e.x > P.x ? 1 : -1) * (e.boss ? 0.7 : e.miniBoss ? 1.5 : 3.5);

      if (blocked) {
        this.floatText(e.x, e.y - 34, 'Bloq.', '#9ab');
        eclipseAudio.playBlock();
        this.addPosture(e, dmg * 0.75);
      } else {
        this.floatText(e.x, e.y - 26, `${finalDmg}${crit ? '!' : ''}`, crit ? '#ffd040' : '#fff');
        eclipseAudio.playHit(crit);
        this.addPosture(e, finalDmg * (crit ? 0.7 : 0.45));
        this.applyRallyHeal(finalDmg);
        this.addStyle((crit ? 32 : 20) + (mult > 1 ? 15 : 0));
      }

      for (let i = 0; i < 5; i++) {
        this.PA.push({
          x: e.x,
          y: e.y - 16,
          vx: (e.x > P.x ? 1 : -1) * Math.random() * 2.5,
          vy: -Math.random() * 2.5,
          l: 20,
          c: '#c22',
        });
      }

      const effectiveHealRatio =
        healRatio + (this.activeBlessing?.kind === 'blood' ? 0.08 : 0);
      if (effectiveHealRatio > 0) {
        P.hp = Math.min(P.mhp, P.hp + Math.max(1, Math.round(finalDmg * effectiveHealRatio)));
      }

      if (e.hp <= 0) this.killEnemy(e);
    }

    if (hitCount > 0 && mult === 1) {
      this.grantFury(P.sk.bers ? 13 : 9);
    }
  }

  private checkPogoHits(): void {
    const P = this.P;
    if (!P || P.on || P.pogoTimer <= 0) return;

    let connected = false;
    const bouncePlayer = (sparkX: number, sparkY: number, label?: string) => {
      if (!this.pogoBouncedThisSwing) {
        this.pogoBouncedThisSwing = true;
        P.vy = -6.35;
        P.ad = true;
        P.dcd = 0;
        this.standingPlatform = null;
        this.HS = Math.max(this.HS, 2);
        this.SHK = Math.max(this.SHK, 3);
        eclipseAudio.playPogoClang();
        if (label) this.floatText(P.x, P.y - 32, label, '#ffd060');
      }
      for (let i = 0; i < 8; i++) {
        this.PA.push({
          x: sparkX + (Math.random() - 0.5) * 10,
          y: sparkY,
          vx: (Math.random() - 0.5) * 3.4,
          vy: -0.6 - Math.random() * 2.2,
          l: 16,
          c: i % 2 === 0 ? '#ffffff' : '#ffd060',
        });
      }
    };

    // 1. Pogo off enemies / bosses beneath the player
    for (const e of this.EN) {
      if (e.hp <= 0 || this.pogoHitIds.has(e.id)) continue;
      const inX = Math.abs(e.x - P.x) < (e.boss ? 36 : 28);
      const inY = e.y >= P.y - 6 && e.y <= P.y + 44;
      if (!inX || !inY) continue;

      this.pogoHitIds.add(e.id);
      connected = true;

      if (
        CLASHABLE_ENEMIES.has(e.n) &&
        !e.unblockable &&
        ((e.wind > 0 && e.wind <= 14) || e.lt > 0 || (e.whirlTicks || 0) > 0) &&
        !this.clash &&
        this.clashCooldown <= 0
      ) {
        this.startSwordClash(e);
        return;
      }

      const [dmg, crit] = this.calcDamage(1.12, false, e);
      e.hp -= dmg;
      e.hit = 8;
      this.addPosture(e, dmg * 0.55);
      this.applyRallyHeal(dmg);
      this.grantFury(10);
      this.addStyle(crit ? 42 : 30);
      this.floatText(e.x, e.y - 28, `${dmg}${crit ? '!' : ''}`, crit ? '#ffd040' : '#ffffff');
      this.SL.push({
        id: 'imp',
        fix: true,
        x: e.x,
        y: Math.min(e.y - 8, P.y + 10),
        f: 1,
        t: 0,
        l: 10,
        c: '#ffd060',
        a: Math.random() * 6,
      });
      if (this.activeBlessing?.kind === 'blood') {
        P.hp = Math.min(P.mhp, P.hp + Math.max(1, Math.round(dmg * 0.08)));
      }
      if (e.hp <= 0) this.killEnemy(e);
      bouncePlayer(e.x, P.y + 6);
    }

    // 2. Pogo off Spikes & Swinging Pendulums (classic Hollow Knight hazard bounce)
    if (!connected) {
      for (const trap of this.TRAPS) {
        if (trap.kind === 'pendulum' && trap.bladeX !== undefined && trap.bladeY !== undefined) {
          if (Math.abs(trap.bladeX - P.x) < 24 && trap.bladeY >= P.y - 4 && trap.bladeY <= P.y + 38) {
            this.trapHurtCooldown = Math.max(this.trapHurtCooldown, 18);
            bouncePlayer(trap.bladeX, trap.bladeY, '¡Rebote!');
            connected = true;
            break;
          }
        } else if (trap.kind === 'spikes' && trap.active) {
          const gy = this.groundY(trap.x);
          if (Math.abs(trap.x - P.x) < trap.w * 0.65 && gy >= P.y - 4 && gy <= P.y + 38) {
            this.trapHurtCooldown = Math.max(this.trapHurtCooldown, 18);
            bouncePlayer(P.x, gy - 10, '¡Rebote!');
            connected = true;
            break;
          }
        }
      }
    }

    // 3. Pogo off Secret Walls
    if (!connected) {
      for (const wall of this.WALLS) {
        if (wall.broken) continue;
        const wy = this.groundY(wall.x);
        if (Math.abs(wall.x - P.x) < 24 && wy >= P.y - 8 && wy - wall.h <= P.y + 36) {
          wall.hp -= 1;
          bouncePlayer(wall.x, P.y + 6);
          if (wall.hp <= 0) {
            wall.broken = true;
            P.oro += wall.gold;
            eclipseAudio.playSecretWall();
            if (wall.relicId) {
              const relic = RELICS[wall.relicId];
              if (!P.relics.includes(wall.relicId)) {
                P.relics.push(wall.relicId);
                if (P.equippedRelics.length < 2) P.equippedRelics.push(wall.relicId);
              }
              this.say(`Muro ilusorio destruido: obtienes la Reliquia "${relic.name}" (+${wall.gold} Oro).`);
            } else if (wall.bonusItem) {
              P.inv.push({ ...wall.bonusItem });
              this.say(`Muro ilusorio destruido: obtienes "${wall.bonusItem.n}" (+${wall.gold} Oro).`);
            }
            this.saveGame();
            this.emitHud();
          }
          break;
        }
      }
    }
  }

  private hitEnemiesWithProjectile(pr: Projectile): void {
    for (const e of this.EN) {
      if (e.hp <= 0 || pr.h.includes(e)) continue;
      if (Math.abs(e.x - pr.x) > 15 || Math.abs(e.y - pr.y) > 34) continue;
      pr.h.push(e);
      const [dmg, crit] = this.calcDamage(pr.m, false, e);
      e.hp -= dmg;
      e.hit = 8;
      e.kb = pr.f * 2.8;
      this.addPosture(e, dmg * 0.35);
      this.addStyle(18);
      this.floatText(e.x, e.y - 26, `${dmg}${crit ? '!' : ''}`, crit ? '#ffd040' : '#fff');
      this.SL.push({
        id: 'imp',
        fix: true,
        x: e.x,
        y: e.y - 16,
        f: 1,
        t: 0,
        l: 10,
        c: crit ? '#ffd040' : '#ffffff',
        a: Math.random() * 6,
      });
      eclipseAudio.playHit(crit);
      this.HS = Math.max(this.HS, 2);
      if (e.hp <= 0) this.killEnemy(e);
    }
  }

  private teleportBehindNearest(): void {
    const P = this.P!;
    let best: Enemy | null = null;
    let bestDist = 240;
    for (const e of this.EN) {
      if (e.hp > 0 && Math.abs(e.y - P.y) < 70) {
        const d = Math.abs(e.x - P.x);
        if (d < bestDist) {
          bestDist = d;
          best = e;
        }
      }
    }
    P.fc = true;
    if (!best) return;
    const s = best.x > P.x ? 1 : -1;
    const spawnSmoke = () => {
      for (let i = 0; i < 12; i++) {
        this.PA.push({
          x: P.x,
          y: P.y - 12,
          vx: (Math.random() - 0.5) * 3,
          vy: -Math.random() * 2,
          l: 24,
          c: '#6b5b8f',
        });
      }
    };
    spawnSmoke();
    P.x = clamp(best.x + s * 22, 10, WORLD_W - 10);
    P.y = best.y;
    P.dir = (-s) as 1 | -1;
    P.vy = 0;
    spawnSmoke();
    P.iv = Math.max(P.iv, 16);
  }

  private rarityForZone(z: number): 1 | 2 | 3 | 4 {
    const r = Math.random();
    const val =
      1 +
      (r < 0.16 + z * 0.06 ? 1 : 0) +
      (r < 0.05 + z * 0.05 ? 1 : 0) +
      (r < 0.01 + z * 0.04 ? 1 : 0) +
      (z > 1 && r < 0.2 ? 1 : 0);
    return clamp(val, 1, 4) as 1 | 2 | 3 | 4;
  }

  private grantXp(rawXp: number): void {
    const P = this.P!;
    const ashXpMult = this.activeCovenant?.kind === 'ash' ? 1.25 : 1;
    const blessXpMult = this.activeBlessing?.kind === 'ash' ? 1.3 : 1;
    const gained = Math.round(rawXp * this.story.xpBonusMult * ashXpMult * blessXpMult);
    P.xp += gained;
    while (P.xp >= P.lv * 45) {
      P.xp -= P.lv * 45;
      P.lv++;
      P.mhp += 14;
      P.str++;
      P.pts++;
      P.hp = P.mhp;
      this.say(`¡Nivel ${P.lv}! Has ganado +1 punto de habilidad (K).`);
      eclipseAudio.playLevelUp();
      this.saveGame();
    }
  }

  private killEnemy(e: Enemy): void {
    const P = this.P!;
    e.dt = 40;
    eclipseAudio.playKill(e.boss || Boolean(e.miniBoss));

    if (P.sk.caza) {
      P.hp = Math.min(P.mhp, P.hp + Math.round(P.mhp * 0.08));
      P.fu = Math.min(100, P.fu + 25);
    }

    for (let i = 0; i < (e.boss ? 28 : 14); i++) {
      this.PA.push({
        x: e.x,
        y: e.y - 14,
        vx: (Math.random() - 0.5) * 3.5,
        vy: -Math.random() * 3.2,
        l: 30,
        c: '#8a1010',
      });
    }

    const { rank } = this.styleRankInfo();
    const styleRewardMult = rank === 'ECLIPSE' ? 1.35 : rank === 'S' ? 1.25 : rank === 'A' ? 1.15 : 1;
    const bloodEclipseActive = this.weather.isBloodEclipse();
    const bloodEclipseXpMult = bloodEclipseActive ? 1.75 : 1;
    const ashXpMult = this.activeCovenant?.kind === 'ash' ? 1.25 : 1;
    const blessXpMult = this.activeBlessing?.kind === 'ash' ? 1.3 : 1;
    const dawnGoldMult =
      (this.activeCovenant?.kind === 'dawn' ? 1.25 : 1) *
      (this.activeBlessing?.kind === 'dawn' ? 1.3 : 1);
    const parleyMult = this.bossStigmaRewardTarget === e.n ? 1.2 : 1;
    const xpEarned = Math.round(
      e.xp * this.story.xpBonusMult * ashXpMult * blessXpMult * styleRewardMult * bloodEclipseXpMult * parleyMult
    );
    P.oro += Math.round(e.oro * styleRewardMult * dawnGoldMult * parleyMult);
    if (e.boss || e.miniBoss) {
      this.triggerBossBark(e, 'defeat', true);
    }
    this.floatText(
      e.x,
      e.y - 36,
      bloodEclipseActive ? `+${xpEarned} XP (Eclipse)` : `+${xpEarned} XP`,
      bloodEclipseActive ? '#ff8e96' : '#8fb4d0'
    );
    if (bloodEclipseActive) {
      for (let i = 0; i < 8; i++) {
        this.PA.push({
          x: e.x + (Math.random() - 0.5) * 14,
          y: e.y - 18,
          vx: (Math.random() - 0.5) * 2.2,
          vy: -1.4 - Math.random() * 1.8,
          l: 24,
          c: i % 2 === 0 ? '#ffd060' : '#ff4455',
        });
      }
    }
    this.grantXp(Math.round(e.xp * styleRewardMult * bloodEclipseXpMult * parleyMult));

    // Elite Bounty unique drop & tracking
    if (e.bountyId) {
      const bounty = ELITE_BOUNTIES.find((b) => b.id === e.bountyId);
      if (bounty && !this.story.slainBounties.includes(bounty.id)) {
        this.story.slainBounties.push(bounty.id);
        this.DR.push({
          x: e.x,
          y: e.y - 10,
          it: { ...bounty.rewardItem },
        });
        this.say(`¡Cacería completada! "${bounty.title}" abatido · Suelta ${bounty.rewardItem.n}.`);
        this.saveGame();
      }
    }

    if (e.miniBoss && !this.story.defeatedMiniBosses.includes(e.n)) {
      this.story.defeatedMiniBosses.push(e.n);
      if (e.n === 'Kael el Renegado' && !P.relics.includes('piedra_templada')) {
        P.relics.push('piedra_templada');
        if (P.equippedRelics.length < 2) P.equippedRelics.push('piedra_templada');
        this.say(`${e.n} ha caído. Obtienes la Reliquia "${RELICS.piedra_templada.name}".`);
      } else if (e.n === 'Vespera, Dama del Relicario') {
        P.maxPot += 1;
        P.pot = Math.min(P.maxPot, P.pot + 1);
        this.DR.push({
          x: e.x - 10,
          y: e.y - 8,
          it: {
            id: 'drop_vespera_lance',
            k: 'w',
            n: 'Lanza de Vitral Carmesí',
            v: 30,
            r: 3,
          },
        });
        this.say(`${e.n} ha caído. +1 capacidad máxima de Pociones.`);
      } else if (e.n === 'Verdugo Silencioso') {
        this.DR.push({
          x: e.x - 10,
          y: e.y - 8,
          it: {
            id: 'drop_verdugo_guillotine',
            k: 'w',
            n: 'Guillotina del Reloj',
            v: 36,
            r: 4,
          },
        });
        this.say(`${e.n} ha caído. El umbral del Nexo del Eclipse está abierto.`);
      } else {
        this.say(`${e.n} ha caído. El camino hacia el siguiente umbral está abierto.`);
      }
      this.saveGame();
    }

    if (e.boss) {
      this.bossDefeated = true;
      this.HAZARDS = [];
      this.saveGame();
      this.setPaused(true);
      this.callbacks.onBossDefeatedChoice(P.nom, {
        ...this.story,
        npcChoices: { ...this.story.npcChoices },
        readLore: [...this.story.readLore],
        defeatedMiniBosses: [...this.story.defeatedMiniBosses],
        clearedAmbushes: [...this.story.clearedAmbushes],
        slainBounties: [...this.story.slainBounties],
        unlockedCinematics: [...this.story.unlockedCinematics],
      });
      return;
    }

    if (Math.random() < (e.miniBoss ? 1 : e.isElite ? 0.85 : 0.42)) {
      const k: 'w' | 'a' = Math.random() < 0.5 ? 'w' : 'a';
      const r = clamp(this.rarityForZone(e.z) + (e.miniBoss || e.isElite ? 1 : 0), 1, 4) as
        | 1
        | 2
        | 3
        | 4;
      const pool = (k === 'w' ? ARMAS : ARMAD).filter(
        (t) => t[2] <= r && t[2] >= Math.max(1, r - 1) && t[1] > 0
      );
      const picked = pool[rnd(0, pool.length - 1)] || (k === 'w' ? ARMAS[1] : ARMAD[1]);
      this.DR.push({
        x: e.x,
        y: e.y - 8,
        it: {
          id: `drop_${Date.now()}_${Math.random()}`,
          k,
          n: picked[0],
          v: picked[1] + rnd(0, 2),
          r: picked[2],
        },
      });
    }

    if (Math.random() < 0.25) {
      this.DR.push({
        x: e.x + 8,
        y: e.y - 8,
        it: { id: `pot_${Date.now()}_${Math.random()}`, k: 'p', n: 'Poción de sangre', v: 0, r: 1 },
      });
    }
  }

  private hurtPlayer(rawAtk: number, sourceX: number, attacker?: Enemy): void {
    const P = this.P!;
    if (P.iv > 0 || P.dt > 0) return;

    if (P.sk.paso && Math.random() < 0.2) {
      this.floatText(P.x, P.y - 30, 'Esquiva', '#aaa');
      return;
    }

    if (P.par > 0) {
      P.par = 0;
      P.baseGuard = 0;
      P.iv = 32;
      this.grantFury(24);
      P.stigma = Math.max(0, P.stigma - 12);
      this.addStyle(75);
      this.floatText(P.x, P.y - 32, '¡PARRY!', '#cfe8ff');
      eclipseAudio.playParry();
      this.HS = 8;
      this.SHK = 9;
      this.parryZoomTimer = 28;
      this.parryFocusX = attacker ? (P.x + attacker.x) / 2 : P.x + P.dir * 10;
      this.parryFocusY = P.y - 16;
      if (attacker) {
        attacker.stun = attacker.boss ? 35 : 85;
        attacker.unblockable = false;
        const counterMult = P.sk.parry ? 3.2 : 2.1;
        const counterDmg = Math.round(this.atkTotal() * counterMult);
        attacker.hp -= counterDmg;
        attacker.hit = 8;
        this.addPosture(attacker, attacker.maxPosture * 0.55);
        this.applyRallyHeal(counterDmg);
        this.floatText(attacker.x, attacker.y - 28, `${counterDmg}!`, '#ffd040');
        this.SL.push({
          id: 'imp',
          fix: true,
          x: (P.x + attacker.x) / 2,
          y: P.y - 16,
          f: 1,
          t: 0,
          l: 14,
          c: '#cfe8ff',
          a: 0,
        });
        if (attacker.hp <= 0) this.killEnemy(attacker);
      }
      return;
    }

    const isUnblockable = Boolean(attacker?.unblockable);
    let d = Math.max(1, Math.round(rawAtk * (0.85 + Math.random() * 0.3) - this.defTotal() / 2));

    if (!isUnblockable && P.gd > 0) {
      this.floatText(P.x, P.y - 36, 'Muro', '#9ab');
      d = Math.max(1, Math.round(d * 0.2));
      eclipseAudio.playBlock();
    } else if (!isUnblockable && P.baseGuard > 0) {
      this.floatText(P.x, P.y - 36, 'Bloq.', '#9ab');
      d = Math.max(1, Math.round(d * 0.35));
      eclipseAudio.playBlock();
    } else {
      if (isUnblockable && (P.gd > 0 || P.baseGuard > 0)) {
        d = Math.round(d * 1.15);
        this.floatText(P.x, P.y - 42, '¡IMBLOQUEABLE!', '#ff3b3b');
      }
      P.styleScore = Math.floor(P.styleScore * 0.6);
      P.styleRank = this.styleRankInfo().rank;
      eclipseAudio.playHurt();
    }

    if (P.sk.volun) d = Math.max(1, Math.round(d * 0.88));
    if (P.stigma >= 85) d = Math.max(1, Math.round(d * 1.15));
    if (this.activeCovenant?.kind === 'blood') d = Math.max(1, Math.round(d * 1.18));

    P.hp -= d;

    // Rally (Bloodborne) recoverable blood portion
    if (P.hp > 0 && !isUnblockable && P.gd <= 0 && P.baseGuard <= 0) {
      const hasColmillo = this.hasRelic('colmillo_carmesi');
      P.rallyHp = Math.min(P.mhp - P.hp, Math.round(d * (hasColmillo ? 0.85 : 0.65)));
      P.rallyTimer = hasColmillo ? 270 : 180;
    }

    if (P.sk.espinas && attacker && attacker.hp > 0) {
      const reflected = Math.round(d * 0.4) + 2;
      attacker.hp -= reflected;
      this.floatText(attacker.x, attacker.y - 30, String(reflected), '#c8a');
      if (attacker.hp <= 0) this.killEnemy(attacker);
    }

    // Accumulate Estigma del Eclipse corruption on taking damage
    const prevTier = this.stigmaTierInfo().atkPct;
    let stigmaGain =
      !isUnblockable && P.gd > 0
        ? 7
        : !isUnblockable && P.baseGuard > 0
          ? 10
          : Math.min(28, 14 + Math.round(d * 0.35));
    if (this.hasRelic('velo_sombra')) stigmaGain = Math.max(2, Math.round(stigmaGain * 0.7));
    if (this.activeBlessing?.kind === 'ash') stigmaGain = Math.max(2, Math.round(stigmaGain * 0.8));
    if (this.activeCovenant?.kind === 'blood') stigmaGain = Math.round(stigmaGain * 1.25);
    P.stigma = Math.min(100, P.stigma + stigmaGain);
    P.stigmaHold = 240;
    const nextInfo = this.stigmaTierInfo();
    if (nextInfo.atkPct > prevTier) {
      eclipseAudio.playStigmaSurge(P.stigma >= 85);
      this.say(
        `${nextInfo.name}: +${nextInfo.atkPct}% ATQ y +${nextInfo.critPct}% Crít.${
          P.stigma >= 85 ? ' (+15% daño recibido)' : ''
        }`
      );
      this.floatText(P.x, P.y - 42, nextInfo.name, '#ff4040');
    }

    for (let i = 0; i < 6; i++) {
      this.PA.push({
        x: P.x + (Math.random() - 0.5) * 10,
        y: P.y - 16,
        vx: (Math.random() - 0.5) * 2.2,
        vy: -Math.random() * 2.2,
        l: 22,
        c: '#d01c24',
      });
    }

    P.iv = 35;
    P.vy = -2.8;
    P.plunging = false;
    this.moveEntity(P, (P.x > sourceX ? 1 : -1) * 14);
    this.grantFury(P.sk.voto ? 24 : 12);
    this.floatText(P.x, P.y - 30, `-${d}`, '#e33');

    if (P.hp <= 0) {
      P.hp = 0;
      P.rallyHp = 0;
      P.dt = 140;
      eclipseAudio.playKill(true);
    } else if (attacker && (attacker.boss || attacker.miniBoss) && Math.random() < 0.55) {
      this.triggerBossBark(attacker, 'playerHurt');
    }
    this.emitHud();
  }

  private updateEnemyAI(e: Enemy): void {
    const P = this.P!;
    const dx = P.x - e.x;
    const ad = Math.abs(dx);
    const dy = Math.abs(P.y - e.y);
    const n = e.n;
    const sd = (dx > 0 ? 1 : -1) as 1 | -1;
    const T = ++e.t;
    const B = e.boss;
    const MB = Boolean(e.miniBoss);
    const go = (v: number) => {
      if (!this.moveEntity(e, v) && e.on) e.vy = -6.8;
    };
    const reach = n === 'Esqueleto' || MB ? 40 : B ? 44 : 24;

    const bloodEclipse = this.weather.isBloodEclipse();
    if (e.hit > 0) e.hit--;
    if (e.suddenComboFlash && e.suddenComboFlash > 0) e.suddenComboFlash--;
    if (e.suddenAttackCd && e.suddenAttackCd > 0) e.suddenAttackCd--;
    if (e.cd > 0) {
      e.cd--;
      if (bloodEclipse && e.cd > 0 && T % 3 === 0) e.cd--;
    }
    if (e.sh > 0) e.sh--;
    if (e.bk > 0) e.bk--;

    const bossCtrl = getCinematicBoss(n);
    const bossPhase = bossCtrl?.getPhaseForHp(e);
    if (bossCtrl) {
      const nextPhase = bossCtrl.checkPhaseTransition(e);
      if (nextPhase) {
        this.SHK = 10;
        this.lightningFlash = 10;
        eclipseAudio.playBossPhase();
        if (nextPhase.transitionAnnouncement) {
          this.say(nextPhase.transitionAnnouncement);
        }
        this.triggerBossBark(e, 'phase2', true);
      }
    }

    // Apply knockback immediately (even if stunned or posture-broken) so clash & hit recoil are instant
    if (e.kb && e.wind <= 0 && e.lt <= 0 && !e.helmAirborne) {
      this.moveEntity(e, e.kb);
      e.kb *= 0.82;
      if (Math.abs(e.kb) < 0.2) e.kb = 0;
      if (this.tm % 2 === 0 && Math.abs(e.kb) > 1) {
        this.PA.push({
          x: e.x,
          y: e.y - 1,
          vx: -Math.sign(e.kb) * 0.6,
          vy: -0.4 - Math.random() * 0.5,
          l: 12,
          c: '#8a7a6a',
        });
      }
    }

    if (e.brokenTimer > 0) {
      e.brokenTimer--;
      e.stun = Math.max(0, e.brokenTimer);
      if (e.brokenTimer === 0) e.posture = Math.round(e.maxPosture * 0.35);
      e.wind = 0;
      e.lt = 0;
      e.unblockable = false;
      e.comboHitsLeft = 0;
      e.comboTick = 0;
      e.helmAirborne = false;
      e.whirlTicks = 0;
      e.activePattern = undefined;
      if (n !== 'Espectro' && n !== 'Acólito del Abismo') this.applyPhysics(e, false);
      return;
    }

    if (e.stun > 0) {
      e.stun--;
      e.wind = 0;
      e.lt = 0;
      e.unblockable = false;
      e.comboHitsLeft = 0;
      e.comboTick = 0;
      e.helmAirborne = false;
      e.whirlTicks = 0;
      e.activePattern = undefined;
      if (n !== 'Espectro' && n !== 'Acólito del Abismo') this.applyPhysics(e, false);
      return;
    }

    // Gradual posture recovery when enemy is not pressured
    if (e.posture > 0 && e.hit <= 0 && e.wind <= 0 && T % 5 === 0) {
      e.posture = Math.max(0, e.posture - (B ? 0.35 : 0.5));
    }

    if (n === 'Guardia demoníaco' && T % 180 === 0) e.sh = 80;

    // Kael's airborne Helm-Breaker sword cleave
    if (e.helmAirborne) {
      this.moveEntity(e, e.lx);
      if (e.lt > 0) e.lt--;
      this.applyPhysics(e, false);

      if (
        !e.dn &&
        ad < 34 &&
        dy < 38 &&
        (P.at > 0 || P.plunging) &&
        !this.clash &&
        this.clashCooldown <= 0
      ) {
        this.startSwordClash(e);
        return;
      }

      if (e.on || e.lt <= 0) {
        e.helmAirborne = false;
        e.lt = 0;
        e.lx = 0;
        e.activePattern = undefined;
        this.SHK = Math.max(this.SHK, 6);
        this.SL.push({ id: 'tajo', fix: true, x: e.x, y: e.y - 14, f: e.dir, t: 0, l: 16 });
        this.SL.push({
          id: 'imp',
          fix: true,
          x: e.x + e.dir * 16,
          y: e.y - 4,
          f: e.dir,
          t: 0,
          l: 12,
          c: '#ffd040',
          a: 0.4,
        });
        for (let i = 0; i < 10; i++) {
          this.PA.push({
            x: e.x + e.dir * 14 + (Math.random() - 0.5) * 10,
            y: e.y - 2,
            vx: (Math.random() - 0.5) * 3.2,
            vy: -Math.random() * 2.4,
            l: 18,
            c: i % 2 === 0 ? '#ffd060' : '#9aa4ac',
          });
        }
        eclipseAudio.playSwing(true);
        if (ad < reach + 18 && dy < 38) {
          if (
            (P.at > 0 || P.plunging) &&
            !this.clash &&
            this.clashCooldown <= 0
          ) {
            this.startSwordClash(e);
            return;
          }
          this.hurtPlayer(Math.round(e.atk * 1.25), e.x, e);
        }
      }
      return;
    }

    // Kael's Spinning Steel Whirlwind sword skill
    if (e.whirlTicks && e.whirlTicks > 0) {
      e.whirlTicks--;
      go(sd * (e.phase2 ? 1.8 : 1.35));
      if (e.whirlTicks % 3 === 0) {
        this.PA.push({
          x: e.x + (Math.random() - 0.5) * 36,
          y: e.y - 14 + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 2.4,
          vy: -0.6 - Math.random(),
          l: 14,
          c: '#ffd060',
        });
      }
      if ((e.whirlTicks === 18 || e.whirlTicks === 6) && ad < 50 && dy < 34) {
        if ((P.at > 0 || P.plunging) && !this.clash && this.clashCooldown <= 0) {
          this.startSwordClash(e);
          return;
        }
        this.hurtPlayer(Math.round(e.atk * 0.85), e.x, e);
      }
      if (e.whirlTicks === 0) {
        e.activePattern = undefined;
      }
      this.applyPhysics(e, false);
      return;
    }

    // Boss / Warrior Multi-hit Combo Chain (animated step-by-step strikes)
    if (e.comboHitsLeft && e.comboHitsLeft > 0) {
      e.dir = sd;
      go(sd * (e.boss ? 1.25 : 1.15));
      if (e.comboTick && --e.comboTick <= 0) {
        const strikeKind: ComboStrikeKind =
          e.comboSeq && e.comboSeq.length > 0
            ? e.comboSeq.shift()!
            : e.comboHitsLeft === 1 && e.phase2
              ? 'thrust'
              : 'slash_down';
        e.comboHitsLeft--;
        const isFinisher = e.comboHitsLeft === 0;
        const isUnblockableFinisher =
          isFinisher && e.activePattern === 'sudden_blitz' && Boolean(e.phase2);
        e.unblockable = isUnblockableFinisher;

        const stepDist = strikeKind === 'thrust' ? 16 : strikeKind === 'slam' ? 12 : 9;
        this.moveEntity(e, e.dir * stepDist);

        const fxId =
          strikeKind === 'thrust'
            ? 'pun'
            : strikeKind === 'spin'
              ? 'torb'
              : strikeKind === 'slam'
                ? 'tajo'
                : strikeKind === 'slash_up'
                  ? 'b1'
                  : 'b0';
        this.SL.push({
          id: fxId,
          fix: true,
          x: e.x,
          y: e.y - (e.boss ? 24 : 15),
          f: e.dir,
          t: 0,
          l: strikeKind === 'spin' ? 16 : 12,
          c: isUnblockableFinisher ? '#ff3b3b' : undefined,
        });
        eclipseAudio.playSwing(isFinisher || strikeKind === 'slam');

        if (strikeKind === 'slam') {
          this.SHK = Math.max(this.SHK, 5);
          if (e.boss || e.n === 'Verdugo Silencioso') {
            this.HAZARDS.push({
              kind: 'shockwave',
              x: e.x + e.dir * 16,
              y: this.groundY(e.x),
              vx: e.dir * (e.boss ? 3.6 : 3.0),
              radius: 13,
              dmg: Math.round(e.atk * 0.8),
              telegraph: 0,
              active: 52,
              hitPlayer: false,
            });
          }
        }

        const comboReach = reach + (strikeKind === 'thrust' || isFinisher ? 16 : 10);
        if (ad < comboReach && dy < 38) {
          if (
            !isUnblockableFinisher &&
            CLASHABLE_ENEMIES.has(e.n) &&
            (P.at > 0 || P.pogoTimer > 0) &&
            !this.clash &&
            this.clashCooldown <= 0
          ) {
            this.startSwordClash(e);
            return;
          }
          const dmgMult =
            e.activePattern === 'sudden_blitz'
              ? strikeKind === 'slam'
                ? 1.02
                : isFinisher
                  ? 0.94
                  : 0.68
              : strikeKind === 'slam'
                ? 1.15
                : isFinisher
                  ? 1.08
                  : 0.82;
          this.hurtPlayer(Math.round(e.atk * dmgMult), e.x, e);
        }

        e.unblockable = false;
        if (e.comboHitsLeft > 0) {
          e.comboTick = strikeKind === 'spin' ? 13 : 11;
        } else {
          e.comboSeq = undefined;
          e.activePattern = undefined;
        }
      }
      this.applyPhysics(e, false);
      return;
    }

    if (e.wind > 0) {
      if (--e.wind === 0) {
        if (e.lg > 0) {
          const cfg = [
            [0, 0, 0],
            [5.2, -5, 20],
            [6.5, 0, 18],
            [6.8, 0, 26],
          ][e.lg];
          e.lx = e.dir * cfg[0];
          e.vy = cfg[1];
          e.lt = cfg[2];
          e.dn = false;
          e.lg = 0;
        } else if (e.n === 'Kael el Renegado') {
          const pat = e.activePattern || 'sword_combo';
          if (pat === 'sword_dash_thrust') {
            e.lx = e.dir * (e.phase2 ? 8.2 : 7.2);
            e.lt = 16;
            e.dn = false;
            this.SL.push({ id: 'pun', fix: true, x: e.x, y: e.y - 14, f: e.dir, t: 0, l: 14 });
            eclipseAudio.playDash();
          } else if (pat === 'sword_iaido') {
            e.lx = e.dir * 9.8;
            e.lt = 13;
            e.dn = false;
            this.SL.push({ id: 'danza', fix: true, x: e.x, y: e.y - 15, f: e.dir, t: 0, l: 18 });
            this.SL.push({ id: 'pun', fix: true, x: e.x, y: e.y - 14, f: e.dir, t: 0, l: 14 });
            eclipseAudio.playSwing(true);
          } else if (pat === 'sword_helm_breaker') {
            e.vy = -7.0;
            e.on = false;
            e.lx = e.dir * clamp(ad / 22, 1.8, 4.2);
            e.lt = 34;
            e.helmAirborne = true;
            e.dn = false;
            eclipseAudio.playSwing(true);
          } else if (pat === 'sword_whirlwind') {
            e.whirlTicks = 24;
            e.dn = false;
            this.SL.push({ id: 'torb', fix: true, x: e.x, y: e.y - 15, f: e.dir, t: 0, l: 22 });
            eclipseAudio.playSwing(true);
          } else if (pat === 'unblockable_cleave') {
            this.moveEntity(e, e.dir * 8);
            this.SL.push({ id: 'tajo', fix: true, x: e.x, y: e.y - 15, f: e.dir, t: 0, l: 16 });
            this.SL.push({
              id: 'imp',
              fix: true,
              x: e.x + e.dir * 20,
              y: e.y - 12,
              f: e.dir,
              t: 0,
              l: 12,
              c: '#ff3b3b',
              a: 0.3,
            });
            this.SHK = Math.max(this.SHK, 5);
            eclipseAudio.playSwing(true);
            if (ad < reach + 16 && dy < 36) {
              this.hurtPlayer(Math.round(e.atk * 1.3), e.x, e);
            }
            e.activePattern = undefined;
          } else {
            // sword_combo: rapid 2-hit (Phase 1) or 3-hit (Phase 2) sword flurry
            this.moveEntity(e, e.dir * 7);
            this.SL.push({ id: 'b0', fix: true, x: e.x, y: e.y - 15, f: e.dir, t: 0, l: 12 });
            eclipseAudio.playSwing(false);
            if (ad < reach + 10 && dy < 36) {
              if ((P.at > 0 || P.plunging || P.pogoTimer > 0) && !this.clash && this.clashCooldown <= 0) {
                this.startSwordClash(e);
                return;
              }
              this.hurtPlayer(Math.round(e.atk * 0.85), e.x, e);
            }
            e.comboHitsLeft = e.phase2 ? 2 : 1;
            e.comboTick = 11;
          }
          e.unblockable = false;
        } else if (e.n === 'Vespera, Dama del Relicario' && e.activePattern === 'sword_dash_thrust') {
          e.lx = e.dir * (e.phase2 ? 7.8 : 6.6);
          e.lt = 15;
          e.dn = false;
          this.SL.push({ id: 'pun', fix: true, x: e.x, y: e.y - 14, f: e.dir, t: 0, l: 14 });
          eclipseAudio.playDash();
          e.unblockable = false;
        } else if (e.n === 'Vespera, Dama del Relicario' && e.activePattern === 'sword_whirlwind') {
          e.whirlTicks = 22;
          e.dn = false;
          this.SL.push({ id: 'torb', fix: true, x: e.x, y: e.y - 15, f: e.dir, t: 0, l: 22 });
          eclipseAudio.playSwing(true);
          e.unblockable = false;
        } else if (e.activePattern === 'sudden_blitz' && bossCtrl) {
          const seq = e.comboSeq && e.comboSeq.length > 0 ? e.comboSeq : bossCtrl.getSuddenCombo(e).sequence;
          const first = seq[0] || 'slash_down';
          const remaining = seq.slice(1);
          this.moveEntity(e, e.dir * (first === 'thrust' ? 14 : 9));
          this.SL.push({
            id: first === 'thrust' ? 'pun' : first === 'spin' ? 'torb' : 'b0',
            fix: true,
            x: e.x,
            y: e.y - (B ? 24 : 15),
            f: e.dir,
            t: 0,
            l: 12,
          });
          eclipseAudio.playSwing(false);
          if (ad < reach + 12 && dy < 38) {
            if (
              CLASHABLE_ENEMIES.has(e.n) &&
              (P.at > 0 || P.pogoTimer > 0) &&
              !this.clash &&
              this.clashCooldown <= 0
            ) {
              this.startSwordClash(e);
              return;
            }
            this.hurtPlayer(Math.round(e.atk * 0.68), e.x, e);
          }
          e.comboSeq = remaining;
          e.comboHitsLeft = remaining.length;
          e.comboTick = 11;
          e.unblockable = false;
        } else {
          const hitRange = e.unblockable ? reach + 16 : reach + 8;
          this.SL.push({
            id: e.unblockable ? 'tajo' : 'b0',
            fix: true,
            x: e.x,
            y: e.y - (B ? 24 : 15),
            f: e.dir,
            t: 0,
            l: 13,
          });
          if (ad < hitRange && dy < 36) {
            if (
              CLASHABLE_ENEMIES.has(e.n) &&
              !e.unblockable &&
              (P.at > 0 || P.plunging || P.pogoTimer > 0) &&
              !this.clash &&
              this.clashCooldown <= 0
            ) {
              this.startSwordClash(e);
              return;
            }
            this.hurtPlayer(e.unblockable ? Math.round(e.atk * 1.25) : e.atk, e.x, e);
          }

          // CinematicBoss HP-phase pattern execution
          if (bossCtrl) {
            const pat = e.activePattern || 'slash';
            const minArenaX = B ? 6720 : 100;
            if (pat === 'shockwave' || pat === 'twin_pillars') {
              this.HAZARDS.push({
                kind: 'shockwave',
                x: e.x + e.dir * 14,
                y: this.groundY(e.x),
                vx: e.dir * (B ? 3.5 : 3.1),
                radius: B ? 15 : 13,
                dmg: Math.round(e.atk * 0.85),
                telegraph: 0,
                active: B ? 65 : 58,
                hitPlayer: false,
              });
            }
            if (pat === 'crimson_pillars' || pat === 'twin_pillars') {
              const offsets = pat === 'twin_pillars' ? [-28, 28] : [0];
              for (const off of offsets) {
                const pxTarget = clamp(P.x + off, minArenaX, WORLD_W - 24);
                this.HAZARDS.push({
                  kind: 'pillar',
                  x: pxTarget,
                  y: this.groundY(pxTarget),
                  vx: 0,
                  radius: 14,
                  dmg: Math.round(e.atk * 0.9),
                  telegraph: 42,
                  active: 22,
                  hitPlayer: false,
                });
              }
            }
            if (pat === 'eclipse_barrage') {
              for (const dirMul of [-1, 1]) {
                this.PRJ.push({
                  x: e.x,
                  y: e.y - 24,
                  vx: dirMul * 3.8,
                  vy: -0.35,
                  l: 95,
                  m: 1,
                  f: dirMul as 1 | -1,
                  h: [],
                  r: 8,
                  fromEnemy: true,
                  dmg: 24,
                });
              }
            }
            e.activePattern = undefined;
          }

          e.unblockable = false;
          if (n === 'Saqueador') e.bk = 45;
        }
      }
    } else if (e.lt > 0) {
      e.lt--;
      go(bloodEclipse ? e.lx * 1.15 : e.lx);
      if (e.n === 'Kael el Renegado' && e.lt % 2 === 0) {
        this.PA.push({
          x: e.x - e.dir * 8,
          y: e.y - 10,
          vx: -e.dir * 0.8,
          vy: (Math.random() - 0.5) * 0.6,
          l: 10,
          c: e.activePattern === 'sword_iaido' ? '#ffd040' : '#cfe8ff',
        });
      }
      if (!e.dn && ad < 30 && dy < 36) {
        if (
          CLASHABLE_ENEMIES.has(e.n) &&
          !e.unblockable &&
          (P.at > 0 || P.plunging) &&
          !this.clash &&
          this.clashCooldown <= 0
        ) {
          this.startSwordClash(e);
          return;
        }
        e.dn = true;
        const lungeDmg =
          e.n === 'Kael el Renegado'
            ? Math.round(e.atk * (e.activePattern === 'sword_iaido' ? 1.2 : 1.05))
            : e.atk;
        this.hurtPlayer(lungeDmg, e.x, e);
      }
      if (e.lt <= 0) e.activePattern = undefined;
    } else if (e.kb) {
      // Knockback already processed above; skip forward movement while skidding
    } else if (ad < (bloodEclipse ? 440 : 320)) {
      e.dir = sd;
      const eclipseSpeedMult = bloodEclipse ? 1.32 : 1;
      const eclipseCdMult = bloodEclipse ? 0.72 : 1;
      const eclipseWindMult = bloodEclipse ? 0.85 : 1;
      let sp = e.sp * (bossPhase ? bossPhase.speedMult : 1) * eclipseSpeedMult;

      if (n === 'Lobo de ceniza') {
        if (ad > 130) go(sd * sp);
        else if (ad < 80) this.moveEntity(e, -sd * sp * 0.7);
        else go(sd * Math.sin(T * 0.06) * 0.9);
        if (ad < 150 && ad > 60 && e.on && e.cd <= 0) {
          e.wind = Math.max(8, Math.round(14 * eclipseWindMult));
          e.lg = 1;
          e.cd = Math.round(100 * eclipseCdMult);
        }
      } else if (n === 'Saqueador') {
        if (e.bk > 0) this.moveEntity(e, -sd * sp * 1.3);
        else if (ad > 22) go(sd * sp * (1 + Math.sin(T * 0.1) * 0.4));
      } else if (n === 'Esqueleto') {
        if (ad > reach - 6) go(sd * sp * (0.4 + Math.abs(Math.sin(T * 0.05))));
      } else if (n === 'Espectro') {
        e.x = clamp(e.x + sd * sp * (0.9 + Math.sin(T * 0.04) * 0.4), 10, WORLD_W - 10);
        e.y += (P.y - 16 + Math.sin(T * 0.07) * 10 - e.y) * (bloodEclipse ? 0.075 : 0.05);
      } else if (n === 'Acólito del Abismo') {
        if (ad > 145) {
          e.x = clamp(e.x + sd * sp * 0.85, 10, WORLD_W - 10);
        } else if (ad < 95) {
          e.x = clamp(e.x - sd * sp * 0.7, 10, WORLD_W - 10);
        }
        e.y += (P.y - 24 + Math.sin(T * 0.06) * 8 - e.y) * 0.06;
        if (ad < 230 && e.cd <= 0) {
          e.cd = Math.round(95 * eclipseCdMult);
          const ang = Math.atan2(P.y - 14 - (e.y - 16), P.x - e.x);
          this.PRJ.push({
            x: e.x + sd * 8,
            y: e.y - 16,
            vx: Math.cos(ang) * 3.1,
            vy: Math.sin(ang) * 3.1,
            l: 90,
            m: 1,
            f: sd,
            h: [],
            r: 6,
            fromEnemy: true,
            dmg: e.atk,
          });
        }
      } else if (n === 'Centinela Anfibio') {
        if (ad > 28) go(sd * sp);
        if (ad > 95 && ad < 190 && e.on && e.cd <= 0) {
          e.wind = Math.max(9, Math.round(15 * eclipseWindMult));
          e.lg = 2;
          e.cd = Math.round(105 * eclipseCdMult);
        }
      } else if (n === 'Autómata del Reloj') {
        if (ad > 32) go(sd * sp);
      } else if (n === 'Sacrificado') {
        sp *= e.hp < e.mhp / 2 ? 1.75 : 1;
        if (ad > 22) go(sd * sp);
        if (ad > 110 && ad < 220 && e.cd <= 0) {
          e.wind = Math.max(10, Math.round(18 * eclipseWindMult));
          e.lg = 2;
          e.cd = Math.round(130 * eclipseCdMult);
        }
      } else if (n === 'Guardia demoníaco') {
        if (ad > 26) go(sd * sp * (e.sh > 0 ? 0.5 : 1));
      } else if (n === 'Kael el Renegado' && bossPhase) {
        if (ad > 28) go(sd * sp);
        if (ad >= reach && ad < 205 && dy < 44 && e.cd <= 0 && e.wind <= 0) {
          e.patternStep = (e.patternStep || 0) + 1;
          const gapSkill =
            e.phase2 && e.patternStep % 2 === 0
              ? 'sword_iaido'
              : e.patternStep % 2 === 1
                ? 'sword_dash_thrust'
                : 'sword_helm_breaker';
          e.activePattern = gapSkill;
          e.unblockable = false;
          const baseWind =
            gapSkill === 'sword_iaido'
              ? bossPhase.windupTicks + 5
              : gapSkill === 'sword_helm_breaker'
                ? bossPhase.windupTicks + 2
                : bossPhase.windupTicks;
          e.wind = Math.max(9, Math.round(baseWind * eclipseWindMult));
          e.cd = Math.round(bossPhase.lungeCooldown * eclipseCdMult);
          const skillCallout =
            gapSkill === 'sword_iaido'
              ? 'Corte de Desenvaine'
              : gapSkill === 'sword_helm_breaker'
                ? 'Tajo Hendeyelmos'
                : 'Estocada Relámpago';
          this.floatText(e.x, e.y - 34, skillCallout, '#ffd060');
        }
      } else if (bossPhase) {
        if (ad > (B ? 34 : 28)) go(sd * sp);
        if (ad > (B ? 110 : 95) && (B || ad < 200) && e.cd <= 0) {
          e.wind = Math.max(10, Math.round((B ? 20 : 16) * eclipseWindMult));
          e.lg = B ? 3 : 2;
          e.cd = Math.round(bossPhase.lungeCooldown * eclipseCdMult);
        }
      } else {
        if (ad > 34) go(sd * sp);
        if (ad > 110 && e.cd <= 0) {
          e.wind = Math.max(10, Math.round(20 * eclipseWindMult));
          e.lg = 3;
          e.cd = Math.round(120 * eclipseCdMult);
        }
      }

      // Sudden Unpredictable Boss Combo ("combo así de la nada"): can cancel mid-cooldown!
      if (
        bossCtrl &&
        bossPhase &&
        e.wind <= 0 &&
        e.lg === 0 &&
        ad < reach + 88 &&
        dy < 44 &&
        (e.suddenAttackCd || 0) <= 0 &&
        ((e.cd > 0 && e.cd < Math.round(bossPhase.cooldownTicks * 0.6) && Math.random() < (e.phase2 ? 0.045 : 0.025)) ||
          (e.cd <= 0 && Math.random() < (e.phase2 ? 0.45 : 0.3)))
      ) {
        const sudden = bossCtrl.getSuddenCombo(e);
        e.activePattern = 'sudden_blitz';
        e.comboSeq = [...sudden.sequence];
        e.unblockable = false;
        e.suddenComboFlash = 14;
        e.suddenAttackCd = e.phase2 ? 185 : 245;
        e.wind = Math.max(10, Math.round(sudden.windupTicks * eclipseWindMult));
        e.cd = Math.max(24, Math.round(sudden.cooldownTicks * eclipseCdMult));
        eclipseAudio.playSuddenComboGlint();
        this.floatText(e.x, e.y - (B ? 44 : 34), sudden.label, '#ff5a5a');
        this.triggerBossBark(e, 'suddenCombo');
      } else if (ad < reach && dy < 34 && e.cd <= 0 && e.wind <= 0 && e.lg === 0) {
        e.patternStep = (e.patternStep || 0) + 1;
        if (bossCtrl) {
          const atkChoice = bossCtrl.selectAttack(e);
          e.unblockable = atkChoice.unblockable;
          e.activePattern = atkChoice.pattern;
          if (atkChoice.unblockable) {
            eclipseAudio.playUnblockableAlert();
          }
          if (n === 'Kael el Renegado') {
            const labels: Record<string, string> = {
              sword_combo: 'Danza de Acero',
              sword_dash_thrust: 'Estocada Relámpago',
              sword_helm_breaker: 'Tajo Hendeyelmos',
              sword_whirlwind: 'Torbellino de Acero',
              sword_iaido: 'Corte de Desenvaine',
              unblockable_cleave: '¡Tajo Carmesí!',
            };
            const label = labels[atkChoice.pattern];
            if (label) {
              this.floatText(
                e.x,
                e.y - 34,
                label,
                atkChoice.unblockable ? '#ff4444' : '#ffd060'
              );
            }
          }
          e.wind = Math.max(8, Math.round(atkChoice.windupTicks * eclipseWindMult));
          e.cd = Math.max(20, Math.round(atkChoice.cooldownTicks * eclipseCdMult));
        } else {
          const canUnblockable = n === 'Guardia demoníaco' || Boolean(e.isElite);
          const triggersUnblockable = canUnblockable && e.patternStep % 4 === 0;
          e.unblockable = triggersUnblockable;
          if (triggersUnblockable) {
            eclipseAudio.playUnblockableAlert();
          }
          const rawWind = triggersUnblockable ? 26 : n === 'Guardia demoníaco' ? 28 : 16;
          const rawCd = n === 'Esqueleto' ? 88 : 68;
          e.wind = Math.max(9, Math.round(rawWind * eclipseWindMult));
          e.cd = Math.max(24, Math.round(rawCd * eclipseCdMult));
        }
      }
    }

    if (n !== 'Espectro' && n !== 'Acólito del Abismo') this.applyPhysics(e, false);
  }

  private startSwordClash(e: Enemy): void {
    const P = this.P!;
    const midX = (P.x + e.x) / 2;
    const faceDir = (e.x >= P.x ? 1 : -1) as 1 | -1;
    P.dir = faceDir;
    e.dir = (-faceDir) as 1 | -1;
    P.x = clamp(midX - faceDir * 13, 12, WORLD_W - 12);
    e.x = clamp(midX + faceDir * 13, 12, WORLD_W - 12);
    P.at = 0;
    P.pend = null;
    P.plunging = false;
    P.mh = null;
    P.dvt = 0;
    P.dsh = 0;
    this.playerKb = 0;
    e.wind = 0;
    e.lt = 0;
    e.kb = 0;
    e.comboHitsLeft = 0;
    e.comboTick = 0;
    e.helmAirborne = false;
    e.whirlTicks = 0;
    e.activePattern = undefined;
    if (e.y < this.groundY(e.x)) {
      e.y = this.groundY(e.x);
      e.vy = 0;
      e.on = true;
    }

    const clashX = (P.x + e.x) / 2;
    const clashY = Math.min(P.y, e.y) - 16;
    this.clash = {
      enemy: e,
      timer: 46,
      maxTimer: 46,
      playerPush: 0,
      x: clashX,
      y: clashY,
      ringRadius: 4,
    };
    this.slowAcc = 0;
    this.HS = 0;
    this.SHK = 5;

    for (let i = 0; i < 16; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.4 + Math.random() * 3.4;
      this.clashSparks.push({
        x: clashX,
        y: clashY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.8,
        life: 16 + rnd(0, 10),
        color: i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? '#ffd040' : '#ff8c3a',
      });
    }

    eclipseAudio.playSwordClash();
    this.floatText(clashX, clashY - 22, '¡CHOQUE DE ACERO!', '#ffd040');
    if (e.boss || e.miniBoss) {
      this.triggerBossBark(e, 'clash', true);
    }
    this.emitHud();
  }

  private stepSwordClash(): void {
    const clash = this.clash;
    if (!clash || clash.enemy.hp <= 0) {
      if (clash) this.resolveSwordClash();
      return;
    }

    clash.ringRadius += 2.1;
    this.SHK = Math.max(this.SHK, 1.8 + clash.playerPush * 0.7);

    // Continuous sparring steel sparks
    if (clash.timer % 2 === 0) {
      const count = 2 + clash.playerPush;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.2 + Math.random() * 2.8;
        this.clashSparks.push({
          x: clash.x + (Math.random() - 0.5) * 3,
          y: clash.y + (Math.random() - 0.5) * 3,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.9,
          life: 14 + rnd(0, 8),
          color: i === 0 ? '#ffffff' : Math.random() < 0.55 ? '#ffd040' : '#ff7b2a',
        });
      }
    }

    clash.timer--;
    if (clash.timer <= 0) {
      this.resolveSwordClash();
    }
  }

  private resolveSwordClash(): void {
    const clash = this.clash;
    const P = this.P;
    if (!clash || !P) {
      this.clash = null;
      this.slowAcc = 0;
      return;
    }

    const e = clash.enemy;
    P.iv = Math.max(P.iv, 26);
    this.grantFury(22);
    P.stigma = Math.max(0, P.stigma - 8);
    this.clashCooldown = 145;

    const spawnClashRecoilDust = (x: number, y: number, dir: number) => {
      for (let i = 0; i < 6; i++) {
        this.PA.push({
          x: x + (Math.random() - 0.5) * 8,
          y: y - 1,
          vx: dir * (0.8 + Math.random() * 1.4),
          vy: -0.5 - Math.random() * 1.2,
          l: 16,
          c: i % 2 === 0 ? '#ffd060' : '#8a7a6a',
        });
      }
    };

    if (clash.playerPush > 0 && e.hp > 0) {
      eclipseAudio.playClashWin();
      const mult = 1.25 + clash.playerPush * 0.25;
      const dmg = Math.max(1, Math.round(this.atkTotal() * mult));
      e.hp -= dmg;
      e.hit = 8;
      e.stun = e.boss ? 28 : 55;
      e.kb = P.dir * (e.boss ? 4.6 : e.miniBoss ? 5.2 : 6.2);
      e.vy = Math.min(e.vy, -1.8);
      e.cd = Math.max(e.cd, 40);
      this.addPosture(e, e.maxPosture * (0.45 + clash.playerPush * 0.12));
      this.applyRallyHeal(dmg);
      this.addStyle(70 + clash.playerPush * 20);
      this.playerKb = -P.dir * 3.2;
      P.vy = Math.min(P.vy, -1.2);
      spawnClashRecoilDust(P.x, P.y, -P.dir);
      spawnClashRecoilDust(e.x, e.y, P.dir);
      this.SHK = 8;
      this.SL.push({
        id: 'imp',
        fix: true,
        x: clash.x,
        y: clash.y,
        f: P.dir,
        t: 0,
        l: 14,
        c: '#ffd040',
        a: 0.4,
      });
      this.floatText(e.x, e.y - 30, `¡GUARDIA ROTA! -${dmg}`, '#ffd040');
      if (e.hp <= 0) this.killEnemy(e);
    } else {
      eclipseAudio.playBlock();
      this.addPosture(e, e.maxPosture * 0.2);
      this.addStyle(25);
      this.playerKb = -P.dir * 4.8;
      P.vy = Math.min(P.vy, -1.6);
      spawnClashRecoilDust(P.x, P.y, -P.dir);
      if (e.hp > 0) {
        e.kb = P.dir * (e.boss ? 4.2 : e.miniBoss ? 4.6 : 5.0);
        e.vy = Math.min(e.vy, -1.4);
        e.cd = Math.max(e.cd, 28);
        spawnClashRecoilDust(e.x, e.y, P.dir);
      }
      this.SHK = 4.5;
      this.floatText(clash.x, clash.y - 20, 'Empate de acero', '#cfe8ff');
    }

    this.clash = null;
    this.slowAcc = 0;
    this.emitHud();
  }

  private addSlashFx(rawId: string): void {
    const mapped =
      (
        {
          onda: 'b0',
          fantasma: 'pun',
          juicio: 'tajo',
          salto: 'tajo',
          relamp: 'pun',
          dagas: 'b2',
          embest: 'pun',
        } as Record<string, string>
      )[rawId] || rawId;

    this.SL.push({
      id: mapped,
      t: 0,
      l: mapped === 'torb' || mapped === 'danza' ? 22 : mapped === 'tajo' || mapped === 'marca' || mapped === 'fren' ? 18 : 12,
      f: this.P!.dir,
    });
  }

  private swingAngle(p: number): number {
    const P = this.P!;
    const id = P.fk ? P.fk.id : `b${P.cb}`;
    const map: Record<string, [number, number]> = {
      b0: [-1.5, 1.6],
      b1: [1.7, -1.2],
      b2: [1.45, 1.55],
      tajo: [-2.6, 1.3],
      torb: [0, 6.28],
      fren: [-1.3, 1.6],
      pun: [1.5, 1.55],
      marca: [-2.8, 1.5],
      parry: [0.2, 0.2],
      escudo: [1.3, 1.3],
      salto: [-2.6, 1.4],
      embest: [1.5, 1.55],
      relamp: [1.5, 1.55],
    };
    const [a0, a1] = map[id] || [-1, 1.5];
    const sg = a1 > a0 ? 1 : -1;
    if (p < 0.2) return a0 - sg * 0.45 * (p / 0.2);
    return a0 - sg * 0.45 + (a1 - a0 + sg * 0.45) * easeOutCubic((p - 0.2) / 0.8);
  }

  // ---- Rendering ----
  private render(): void {
    const cx = this.ctx;
    const P = this.P;
    const shake = this.SHK > 0 ? Math.round((Math.random() - 0.5) * this.SHK) : 0;
    const camX = clamp(Math.round(this.camX) + shake, 0, WORLD_W - CANVAS_W);
    const z = P ? zoneAt(P.x) : 0;

    const bossPhase2 = this.EN.some((e) => e.boss && e.hp > 0 && Boolean(e.phase2));

    // Dynamic camera zoom focal point (zero black borders since zoom >= 1)
    const zoom = this.camZoom;
    let zoomFocusX = P ? clamp(P.x - camX, 40, CANVAS_W - 40) : CANVAS_W / 2;
    let zoomFocusY = this.camFocusY;
    if (P && P.execTimer > 0) {
      zoomFocusX = clamp(P.execTargetX - camX, 40, CANVAS_W - 40);
      zoomFocusY = clamp(P.execTargetY, 40, CANVAS_H - 40);
    } else if (this.clash) {
      zoomFocusX = clamp(this.clash.x - camX, 40, CANVAS_W - 40);
      zoomFocusY = clamp(this.clash.y, 40, CANVAS_H - 40);
    } else if (P && this.parryZoomTimer > 0) {
      zoomFocusX = clamp(this.parryFocusX - camX, 40, CANVAS_W - 40);
      zoomFocusY = clamp(this.parryFocusY, 40, CANVAS_H - 40);
    }

    cx.save();
    if (zoom > 1.002) {
      cx.translate(zoomFocusX, zoomFocusY);
      cx.scale(zoom, zoom);
      cx.translate(-zoomFocusX, -zoomFocusY);
    }

    // 1–4. Rich Layered Sky, Crimson Eclipse, Halted Clock Gears & 3-Tier Baked Parallax
    this.envRenderer.drawSkyAndParallax(
      cx,
      camX,
      z,
      this.tm,
      this.lightningFlash,
      this.story.humanity,
      bossPhase2,
      this.weather.getBloodEclipseLevel()
    );

    // Distant Ravens in Zones 0 & 1
    if (z < 2) {
      cx.fillStyle = '#0c080c';
      for (const r of this.ravens) {
        const wing = Math.sin(this.tm * 0.16 + r.phase) > 0 ? -1 : 1;
        const rx = Math.round(r.x - 20);
        const ry = Math.round(r.y);
        cx.fillRect(rx, ry, 3, 1);
        cx.fillRect(rx - 2, ry + wing, 2, 1);
        cx.fillRect(rx + 3, ry + wing, 2, 1);
      }
    }

    // 5. Lush Pixel-Art Terrain & Ground Props
    const i0 = Math.floor(camX / TILE);
    const iEnd = Math.min(this.terrain.length - 1, i0 + 32);

    for (let i = i0; i <= iEnd; i++) {
      const gx = this.terrain[i] * TILE;
      const px = i * TILE - camX;
      const zz = zoneAt(i * TILE);
      this.envRenderer.drawTerrainTile(cx, i, px, gx, zz, this.tm);
    }

    // Background fog bank rolling behind characters & props
    this.weather.drawBackgroundFog(cx, z);

    // 6. Platforms (static and moving)
    for (const pl of this.PLATFORMS) {
      const px = pl.x - camX;
      if (px + pl.w < -10 || px > CANVAS_W + 10) continue;
      cx.fillStyle =
        pl.style === 'wood' ? '#5a3a22' : pl.style === 'stone' ? '#4e525d' : '#3a1a24';
      cx.fillRect(px, pl.y, pl.w, 6);
      cx.fillStyle =
        pl.style === 'wood'
          ? '#8c6239'
          : pl.style === 'stone'
            ? pl.moveAxis
              ? '#c2a05a'
              : '#7b808c'
            : pl.moveAxis
              ? '#d06a4a'
              : '#7a1c28';
      cx.fillRect(px, pl.y, pl.w, 2);
      if (pl.moveAxis) {
        cx.fillStyle = '#ffd060';
        cx.fillRect(px + 2, pl.y + 2, 3, 2);
        cx.fillRect(px + pl.w - 5, pl.y + 2, 3, 2);
      } else {
        cx.fillStyle = 'rgba(0,0,0,0.35)';
        cx.fillRect(px + 6, pl.y + 6, 4, 10);
        cx.fillRect(px + pl.w - 10, pl.y + 6, 4, 10);
      }
    }

    // 6b. Covenant Altars
    for (const altar of this.ALTARS) {
      const px = altar.x - camX;
      if (px < -24 || px > CANVAS_W + 24) continue;
      drawCovenantAltarSprite(cx, altar, px, this.groundY(altar.x), this.tm, this.activeCovenant?.kind);
    }

    // 6c. Environmental Traps
    for (const trap of this.TRAPS) {
      const px = trap.x - camX;
      if (px < -140 || px > CANVAS_W + 140) continue;
      drawEnvTrapSprite(cx, trap, px, this.groundY(trap.x), this.tm);
    }

    // 6d. Active Ambush Arena Barriers
    for (const amb of this.AMBUSHES) {
      if (!amb.active) continue;
      for (const bx of [amb.minX, amb.maxX]) {
        const sx = bx - camX;
        if (sx < -16 || sx > CANVAS_W + 16) continue;
        const gy = this.groundY(bx);
        const alpha = 0.55 + 0.25 * Math.sin(this.tm * 0.16);
        cx.fillStyle = `rgba(216, 36, 44, ${alpha.toFixed(2)})`;
        cx.fillRect(sx - 2, gy - 110, 4, 110);
        cx.fillStyle = '#ffd060';
        cx.fillRect(sx - 1, gy - 108, 2, 108);
      }
    }

    // 7. Lore Stones
    for (const ls of LORE_STONES) {
      const px = ls.x - camX;
      if (px < -20 || px > CANVAS_W + 20) continue;
      drawLoreStoneSprite(cx, px, ls.y, this.tm, this.story.readLore.includes(ls.id));
    }

    // 8. Bonfires
    for (const b of BONFIRES) {
      const px = b.x - camX;
      if (px < -24 || px > CANVAS_W + 24) continue;
      const y = this.groundY(b.x);
      cx.fillStyle = '#9aa4ac';
      cx.fillRect(px - 1, y - 20, 2, 18);
      cx.fillStyle = '#5a4a30';
      cx.fillRect(px - 4, y - 16, 8, 2);
      cx.fillStyle = '#4a3426';
      cx.fillRect(px - 8, y - 4, 16, 4);
      const f = Math.sin(this.tm * 0.3) * 2;
      cx.fillStyle = '#e8741c';
      cx.fillRect(px - 5, y - 14 - f, 10, 10 + f);
      cx.fillStyle = '#ffd060';
      cx.fillRect(px - 2, y - 10, 4, 6);
      cx.fillStyle = 'rgba(232, 116, 28, 0.16)';
      cx.beginPath();
      cx.arc(px, y - 8, 28, 0, Math.PI * 2);
      cx.fill();
    }

    // 9. NPCs (react physically & expressively to player Stigma when nearby)
    for (const npc of NPCS) {
      const px = npc.x - camX;
      if (px < -30 || px > CANVAS_W + 30) continue;
      const y = this.groundY(npc.x);
      const nearNpc = P ? Math.abs(npc.x - P.x) < 92 : false;
      drawNpcSprite(
        cx,
        npc,
        px,
        y,
        this.tm,
        this.story.npcChoices[npc.id],
        2,
        P ? P.stigma : 0,
        nearNpc
      );
    }

    // 10. Chests
    for (const ch of this.CHESTS) {
      const px = ch.x - camX;
      if (px < -20 || px > CANVAS_W + 20) continue;
      cx.fillStyle = ch.opened ? '#3a2b1d' : '#5e3c20';
      cx.fillRect(px - 7, ch.y - 10, 14, 10);
      cx.strokeStyle = ch.opened ? '#5a4a3a' : '#c2a05a';
      cx.lineWidth = 1;
      cx.strokeRect(px - 7, ch.y - 10, 14, 10);
      if (!ch.opened) {
        cx.fillStyle = '#ffd040';
        cx.fillRect(px - 1, ch.y - 6, 2, 3);
      }
    }

    // 10b. Illusory Cracked Secret Walls
    for (const wall of this.WALLS) {
      const px = wall.x - camX;
      if (px < -24 || px > CANVAS_W + 24) continue;
      const wy = this.groundY(wall.x);
      if (wall.broken) {
        // Discovered rubble & faint relic sigil imprint
        cx.fillStyle = '#3a3430';
        cx.fillRect(px - 8, wy - 4, 16, 4);
        cx.fillStyle = '#5a5048';
        cx.fillRect(px - 6, wy - 6, 5, 3);
        cx.fillRect(px + 2, wy - 5, 4, 2);
      } else {
        const shimmer = 0.25 + 0.25 * Math.sin(this.tm * 0.08 + wall.x);
        cx.fillStyle = wall.zone === 2 ? '#2c222e' : wall.zone === 1 ? '#3c3f4a' : '#3a3228';
        cx.fillRect(px - 8, wy - wall.h, wall.w, wall.h);
        cx.strokeStyle = `rgba(194, 160, 90, ${shimmer.toFixed(2)})`;
        cx.lineWidth = 1;
        cx.strokeRect(px - 8, wy - wall.h, wall.w, wall.h);
        // Tell-tale cracks (fewer = intact, deeper = damaged)
        cx.fillStyle = wall.hp < wall.maxHp ? '#ffd040' : '#181412';
        cx.fillRect(px - 2, wy - wall.h + 8, 2, 10);
        cx.fillRect(px, wy - wall.h + 16, 4, 2);
        cx.fillRect(px + 2, wy - wall.h + 18, 2, 12);
      }
    }

    // 11. Loot Drops
    for (const d of this.DR) {
      const px = d.x - camX;
      const y = d.y + Math.sin(this.tm * 0.1) * 2;
      cx.fillStyle = d.it.k === 'p' ? '#c22' : RARITY_WEAPON_COLORS[d.it.r];
      cx.fillRect(px - 4, y - 6, 8, 8);
      cx.strokeStyle = '#000';
      cx.strokeRect(px - 4, y - 6, 8, 8);
    }

    // 11b. Boss Ground Hazards (Shockwaves & Crimson Pillars)
    for (const hz of this.HAZARDS) {
      const hx = Math.round(hz.x - camX);
      const hy = Math.round(hz.y);
      if (hz.telegraph > 0) {
        const pulse = 0.4 + 0.4 * Math.sin(this.realTick * 0.45);
        cx.fillStyle = `rgba(224, 38, 44, ${pulse.toFixed(2)})`;
        cx.fillRect(hx - hz.radius, hy - 3, hz.radius * 2, 3);
        cx.strokeStyle = '#ffd060';
        cx.lineWidth = 1;
        cx.beginPath();
        cx.moveTo(hx, hy - 4);
        cx.lineTo(hx, hy - 28);
        cx.stroke();
      } else if (hz.kind === 'shockwave') {
        cx.fillStyle = '#e04a3a';
        cx.fillRect(hx - 6, hy - 14, 12, 14);
        cx.fillStyle = '#ffd060';
        cx.fillRect(hx - 2, hy - 18, 4, 18);
      } else {
        cx.fillStyle = 'rgba(180, 18, 28, 0.78)';
        cx.fillRect(hx - hz.radius + 2, hy - 72, (hz.radius - 2) * 2, 72);
        cx.fillStyle = '#ff9c60';
        cx.fillRect(hx - 2, hy - 72, 4, 72);
      }
    }

    // 12. Enemies
    const bloodEclipseRender = this.weather.isBloodEclipse();
    for (const e of this.EN) {
      const px = e.x - camX;
      if (px < -64 || px > CANVAS_W + 64) continue;
      const isClashing = this.clash?.enemy.id === e.id;
      drawEnemySprite(cx, e, px, this.tm, isClashing, bloodEclipseRender);
    }

    // 13. Player & Upgraded Blade Rendering
    if (P) {
      const px = P.x - camX;
      const f = P.dir;

      for (const tr of this.TR) {
        cx.globalAlpha = (tr.l / 14) * 0.45;
        drawPlayerSprite(cx, P, tr.x - camX, tr.y, 2, tr.f, 1, true, this.tm);
      }
      cx.globalAlpha = 1;

      if (P.dt > 0) {
        cx.save();
        cx.translate(px, P.y);
        cx.rotate(1.5);
        drawPlayerSprite(cx, P, 0, 0, 2, f, 0, false, this.tm);
        cx.restore();
      } else if (!(P.iv > 0 && P.execTimer <= 0 && this.tm % 4 < 2)) {
        if (P.dsh > 0) {
          cx.save();
          cx.translate(px, P.y - 12);
          cx.rotate(f * (10 - P.dsh) * 0.63);
          cx.translate(-px, 12 - P.y);
        }
        const pr = P.pogoTimer > 0 ? 1 - P.pogoTimer / 13 : P.plunging ? 0.85 : P.at > 0 ? 1 - P.at / P.am : -1;
        const walkFrame = P.on ? (this.keys.l || this.keys.r ? 1 + ((P.fr >> 3) % 4) : 0) : 5;
        drawPlayerSprite(cx, P, px, P.y, 2, f, walkFrame, false, this.tm, {
          progress: pr,
          combo: P.cb,
          plunging: P.plunging,
          pogo: P.pogoTimer > 0,
          guarding: P.gd > 0 || P.baseGuard > 0,
          clashing: Boolean(this.clash),
        });
        if (P.dsh > 0) cx.restore();

        const w = P.eq.w;
        const len = 13 + Math.min(18, w.v / 2);
        const bladeWidth = w.v >= 22 ? 4 : 3;

        // Fading blade ribbon afterimages when not in clash lock
        if (!this.clash) {
          for (const bt of this.bladeTrail) {
            const alpha = (bt.life / bt.maxLife) * 0.34;
            cx.save();
            cx.globalAlpha = alpha;
            cx.translate(bt.x - camX, bt.y);
            cx.rotate(bt.angle);
            cx.fillStyle = bt.color;
            cx.fillRect(-1, -bt.len - bt.thrust, bt.width, bt.len);
            cx.restore();
          }
          cx.globalAlpha = 1;
        }

        // Draw detailed sword (held idle, swinging, pogo, guarding, or locked in clash)
        cx.save();
        if (this.clash) {
          const jitterY = Math.sin(this.realTick * 2.4) * 0.9;
          const jitterAng = Math.sin(this.realTick * 2.9) * 0.05;
          cx.translate(px + f * 8, P.y - 14 + jitterY);
          cx.rotate(f * (0.68 + jitterAng));
        } else if (P.pogoTimer > 0) {
          cx.translate(px, P.y - 5);
          cx.rotate(f * (2.4 + pr * 1.25));
        } else if (P.gd > 0 || P.baseGuard > 0) {
          cx.translate(px + f * 9, P.y - 14);
          cx.rotate(f * 0.22);
        } else {
          const atkId = P.fk ? P.fk.id : `b${P.cb}`;
          const isThrust =
            !P.plunging &&
            pr >= 0.2 &&
            (atkId === 'b2' || atkId === 'pun' || atkId === 'relamp' || atkId === 'embest');
          const thrust = isThrust
            ? Math.sin(Math.min(1, (pr - 0.2) / 0.6) * Math.PI) * 8
            : 0;
          const coilBack = pr >= 0 && pr < 0.22 ? -f * 2 : pr >= 0.22 ? f * 2 : 0;
          cx.translate(px + f * (7 + thrust * 0.4) + coilBack, P.y - 13);
          cx.rotate(f * (pr < 0 ? 0.52 : P.plunging ? 2.8 : this.swingAngle(pr)));
        }

        const bladeColor = RARITY_WEAPON_COLORS[w.r];
        // Pommel & leather grip
        cx.fillStyle = '#3c2a1e';
        cx.fillRect(0, 1, 2, 4);
        cx.fillStyle = '#b9975b';
        cx.fillRect(0, 5, 2, 2);
        // Crossguard
        cx.fillStyle = '#6c5a40';
        cx.fillRect(-3, -2, bladeWidth + 4, 3);
        cx.fillStyle = '#b8a074';
        cx.fillRect(-2, -2, bladeWidth + 2, 1);
        // Blade body & tip
        cx.fillStyle = bladeColor;
        cx.fillRect(-1, -len, bladeWidth, len);
        cx.fillRect(0, -len - 2, Math.max(1, bladeWidth - 1), 2);
        // Razor edge highlight
        cx.fillStyle = '#f4f8ff';
        cx.fillRect(bladeWidth - 2, -len + 1, 1, len - 2);
        // Fuller / spine groove
        cx.fillStyle = 'rgba(0,0,0,0.35)';
        cx.fillRect(0, -len + 3, 1, len - 5);
        cx.restore();
      }
    }

    if (this.clash) {
      this.drawSwordClashOverlay(cx, camX);
    }

    this.drawSlashEffects(camX);
    for (const p of this.PA) {
      cx.fillStyle = p.c;
      cx.fillRect(p.x - camX, p.y, 2, 2);
    }

    // End zoomed world space transform before screen-space weather/vignette/HUD prompts
    cx.restore();

    const scaleX = (x: number) => (zoom > 1.002 ? (x - zoomFocusX) * zoom + zoomFocusX : x);
    const scaleY = (y: number) => (zoom > 1.002 ? (y - zoomFocusY) * zoom + zoomFocusY : y);

    const bonfireScreenXs = BONFIRES.map((b) => ({
      x: scaleX(b.x - camX),
      y: scaleY(this.groundY(b.x)),
    }));
    const playerScreenX = P ? scaleX(P.x - camX) : CANVAS_W / 2;
    const playerScreenY = P ? scaleY(P.y) : CANVAS_H * 0.65;

    this.weather.drawForegroundAndVisibility(
      cx,
      z,
      playerScreenX,
      playerScreenY,
      this.story.humanity,
      bonfireScreenXs,
      this.tm
    );

    if (P && P.stigma >= 18) {
      this.drawStigmaCorruptionOverlay(cx, P.stigma);
    }

    cx.font = 'bold 8px monospace';
    cx.textAlign = 'center';
    for (const ft of this.FT) {
      cx.fillStyle = ft.c;
      cx.fillText(ft.t, ft.x - camX, ft.y);
    }

    if (P && !this.paused) {
      const canExec = this.EN.some(
        (e) => e.hp > 0 && e.brokenTimer > 0 && Math.abs(e.x - P.x) < 52 && Math.abs(e.y - P.y) < 42
      );
      const nearLore = LORE_STONES.find(
        (ls) => Math.abs(ls.x - P.x) < 28 && Math.abs(ls.y - P.y) < 38
      );
      const nearNpc = NPCS.find((n) => Math.abs(n.x - P.x) < 34);
      const nearAltar = this.ALTARS.find(
        (a) => Math.abs(a.x - P.x) < 34 && Math.abs(this.groundY(a.x) - P.y) < 38
      );
      const nearBon = BONFIRES.some((b) => Math.abs(b.x - P.x) < 34);
      const nearCh = this.CHESTS.some(
        (c) => !c.opened && Math.abs(c.x - P.x) < 26 && Math.abs(c.y - P.y) < 34
      );

      cx.fillStyle = '#ffd060';
      if (canExec) {
        cx.fillStyle = '#ff4040';
        cx.fillText('¡POSTURA ROTA! Pulsa ATACAR para Ejecución', CANVAS_W / 2, 42);
      } else if (nearLore) {
        cx.fillText(`Pulsa ${this.interactKeyLabel} para leer Crónica`, CANVAS_W / 2, 42);
      } else if (nearNpc) {
        cx.fillText(
          `Pulsa ${this.interactKeyLabel} para hablar con ${nearNpc.name.split(',')[0]}`,
          CANVAS_W / 2,
          42
        );
      } else if (nearAltar) {
        cx.fillText(
          `Pulsa ${this.interactKeyLabel} para ofrendar en ${nearAltar.name}`,
          CANVAS_W / 2,
          42
        );
      } else if (nearCh) {
        cx.fillText(`Pulsa ${this.interactKeyLabel} para abrir cofre`, CANVAS_W / 2, 42);
      } else if (nearBon) {
        cx.fillText(`Pulsa ${this.interactKeyLabel} para descansar y guardar`, CANVAS_W / 2, 42);
      }
    }
  }



  private drawSlashEffects(camX: number): void {
    const cx = this.ctx;
    const P = this.P;

    if (P && (P.par > 0 || P.gd > 0 || P.baseGuard > 0)) {
      cx.strokeStyle = P.par > 0 ? '#cfe8ff' : '#8a94a4';
      cx.lineWidth = 3;
      cx.beginPath();
      const a = P.dir > 0 ? -1 : Math.PI - 1;
      cx.arc(P.x - camX, P.y - 14, 19, a, a + 2);
      cx.stroke();
    }

    for (const p of this.PRJ) {
      cx.save();
      cx.translate(Math.round(p.x - camX), Math.round(p.y));
      cx.scale(p.f, 1);
      cx.globalAlpha = Math.min(1, p.l / 15);
      if (p.fromEnemy) {
        cx.fillStyle = '#a31616';
        cx.beginPath();
        cx.arc(0, 0, p.r, 0, Math.PI * 2);
        cx.fill();
        cx.fillStyle = '#ffd060';
        cx.beginPath();
        cx.arc(0, 0, p.r * 0.45, 0, Math.PI * 2);
        cx.fill();
      } else {
        for (const [w, c] of [
          [6, 'rgba(160,20,20,0.6)'],
          [3, '#e8c070'],
          [1, '#fff'],
        ] as [number, string][]) {
          cx.lineWidth = w;
          cx.strokeStyle = c;
          cx.beginPath();
          cx.arc(-8, 0, p.r || 16, -1.1, 1.1);
          cx.stroke();
        }
      }
      cx.restore();
    }

    const ARC: Record<string, [number, number, number]> = {
      b0: [-1.5, 1.4, 30],
      b1: [1.5, -1.3, 30],
      tajo: [-2.4, 1.2, 46],
      fren: [-1.3, 1.5, 34],
      marca: [-2.6, 1.4, 62],
    };

    const drawArc = (id: string, p: number, r: number, rot: number) => {
      const A = ARC[id];
      if (!A) return;
      const q = p * 1.7;
      const hd = A[0] + (A[1] - A[0]) * easeOutCubic(Math.min(1, q));
      const tl = A[0] + (A[1] - A[0]) * easeOutCubic(Math.max(0, q - 0.6));
      for (const [w, c] of [
        [7, 'rgba(160,20,20,0.55)'],
        [4, 'rgba(232,192,112,0.85)'],
        [1.5, '#fff'],
      ] as [number, string][]) {
        cx.lineWidth = w;
        cx.strokeStyle = c;
        cx.beginPath();
        cx.arc(0, 0, r, tl + rot, hd + rot, hd < tl);
        cx.stroke();
      }
    };

    for (const s of this.SL) {
      const p = s.t / s.l;
      const x = (s.fix ? s.x || 0 : P ? P.x : 0) - camX;
      const y = s.fix ? s.y || 0 : P ? P.y - 14 : 0;
      const id = s.id;

      cx.save();
      cx.translate(Math.round(x), Math.round(y));
      cx.scale(s.f, 1);
      cx.lineCap = 'round';
      cx.globalAlpha = Math.max(0, 1 - p * p);

      if (id === 'imp') {
        cx.strokeStyle = s.c || '#fff';
        for (let i = 0; i < 8; i++) {
          const a = i * 0.785 + (s.a || 0);
          const r0 = 3 + p * 12;
          const r1 = r0 + 9 * (1 - p);
          cx.lineWidth = 2 * (1 - p) + 0.5;
          cx.beginPath();
          cx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
          cx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
          cx.stroke();
        }
      } else if (id === 'b2' || id === 'pun') {
        for (let i = 0; i < 4; i++) {
          cx.fillStyle = i ? '#c8d8ff' : '#fff';
          cx.fillRect(10 + p * 26 - i * 3, -3 + i * 2, 34 * (1 - p) + 8, i ? 1 : 2);
        }
      } else if (id === 'danza') {
        for (let k = 0; k < 5; k++) {
          const q = (p * 22) / 4 - k;
          if (q > 0 && q < 1.3) {
            cx.globalAlpha = Math.max(0, 1.3 - q);
            cx.strokeStyle = k % 2 ? '#fff' : '#e8c070';
            cx.lineWidth = 2;
            cx.beginPath();
            cx.moveTo(6, k % 2 ? -22 : 22);
            cx.lineTo(48, k % 2 ? 22 : -22);
            cx.stroke();
          }
        }
      } else if (id === 'torb') {
        for (let k = 0; k < 2; k++) {
          cx.strokeStyle = k ? '#ffd9a0' : '#c33';
          cx.lineWidth = k ? 2 : 5;
          cx.beginPath();
          cx.ellipse(0, 0, 34 + k * 8 + p * 14, 18 + k * 4, 0, s.t * 0.9, s.t * 0.9 + 4.2);
          cx.stroke();
        }
      } else if (id === 'pogo') {
        const q = p * 1.6;
        const hd = 0.25 + 2.64 * easeOutCubic(Math.min(1, q));
        const tl = 0.25 + 2.64 * easeOutCubic(Math.max(0, q - 0.55));
        for (const [w, c] of [
          [7, 'rgba(255, 208, 96, 0.5)'],
          [4, 'rgba(255, 232, 168, 0.9)'],
          [1.5, '#ffffff'],
        ] as [number, string][]) {
          cx.lineWidth = w;
          cx.strokeStyle = c;
          cx.beginPath();
          cx.arc(0, 12, 24, tl, hd);
          cx.stroke();
        }
      } else if (id === 'fren') {
        for (let k = 0; k < 3; k++) {
          const q = p * 1.8 - k * 0.3;
          if (q > 0 && q < 1) drawArc('fren', q, 30 + k * 4, (k - 1) * 0.5);
        }
      } else if (ARC[id]) {
        drawArc(id, p, ARC[id][2], 0);
        if (id === 'tajo' && p > 0.45) {
          cx.fillStyle = '#e8c070';
          cx.fillRect(22 + (p - 0.45) * 100, 12, 18 * (1 - p), 3);
        }
      }
      cx.restore();
    }
  }

  private drawSwordClashOverlay(cx: CanvasRenderingContext2D, camX: number): void {
    const clash = this.clash;
    const P = this.P;
    if (!clash || !P) return;

    const sx = Math.round(clash.x - camX);
    const sy = Math.round(clash.y);

    // Subtle slow-motion dramatic vignette focus around the duel
    const grad = cx.createRadialGradient(sx, sy, 28, sx, sy, 220);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, 'rgba(8, 5, 10, 0.36)');
    cx.fillStyle = grad;
    cx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Sonic shockwave rings
    const ringR = clash.ringRadius % 52;
    const ringAlpha = Math.max(0, 0.55 * (1 - ringR / 52));
    cx.strokeStyle = `rgba(255, 220, 128, ${ringAlpha.toFixed(3)})`;
    cx.lineWidth = 1.5;
    cx.beginPath();
    cx.arc(sx, sy, 8 + ringR, 0, Math.PI * 2);
    cx.stroke();

    // Vibrating enemy blade crossing the player's blade at the lock point
    const vib = Math.sin(this.realTick * 2.7) * 0.07;
    cx.save();
    cx.translate(sx + -P.dir * 3, sy + 6);
    cx.rotate(-P.dir * (0.72 + vib));
    cx.fillStyle = clash.enemy.boss ? '#c23438' : '#b2bcc6';
    cx.fillRect(-1, -22, 3, 22);
    cx.fillStyle = '#ffffff';
    cx.fillRect(-1, -21, 1, 19);
    cx.fillStyle = '#4e3f32';
    cx.fillRect(-3, -2, 7, 3);
    cx.restore();

    // Central steel contact flare (X glint)
    const flare = 5 + Math.sin(this.realTick * 1.9) * 2 + clash.playerPush * 1.5;
    cx.strokeStyle = '#ffffff';
    cx.lineWidth = 1.5;
    cx.beginPath();
    cx.moveTo(sx - flare, sy - flare);
    cx.lineTo(sx + flare, sy + flare);
    cx.moveTo(sx + flare, sy - flare);
    cx.lineTo(sx - flare, sy + flare);
    cx.stroke();

    cx.fillStyle = '#ffd060';
    cx.beginPath();
    cx.arc(sx, sy, 2.5 + clash.playerPush * 0.5, 0, Math.PI * 2);
    cx.fill();

    // Continuous sparring sparks
    for (const sp of this.clashSparks) {
      cx.fillStyle = sp.color;
      cx.fillRect(Math.round(sp.x - camX), Math.round(sp.y), 2, 2);
    }

    // Diegetic clash prompt
    cx.font = 'bold 8px monospace';
    cx.textAlign = 'center';
    cx.fillStyle = clash.playerPush > 0 ? '#ffd040' : '#f4e6c8';
    cx.fillText(
      clash.playerPush > 0
        ? `¡VENTAJA DE ACERO! (x${clash.playerPush + 1})`
        : '¡CHOQUE DE ACERO! · Pulsa ATACAR',
      CANVAS_W / 2,
      54
    );
  }

  private drawStigmaCorruptionOverlay(cx: CanvasRenderingContext2D, stigma: number): void {
    const norm = clamp(stigma / 100, 0, 1);

    // 1. Reality-tear horizontal scanline distortion on live frame when Stigma >= 40
    if (stigma >= 40) {
      const sliceCount = stigma >= 85 ? 6 : 3;
      const maxShift = stigma >= 85 ? 3 : 2;
      for (let k = 0; k < sliceCount; k++) {
        const phase = this.tm * 0.22 + k * 2.1;
        const sy = Math.floor(((Math.sin(phase * 0.37) * 0.5 + 0.5) * (CANVAS_H - 12)) + 4);
        const sh = 2 + (k % 2);
        const shiftX = Math.round(Math.sin(phase * 2.7) * maxShift);
        if (shiftX !== 0) {
          cx.drawImage(this.canvas, 0, sy, CANVAS_W, sh, shiftX, sy, CANVAS_W, sh);
          cx.fillStyle = `rgba(200, 20, 30, ${(0.08 + norm * 0.08).toFixed(3)})`;
          cx.fillRect(0, sy, CANVAS_W, 1);
        }
      }
    }

    // 2. Crimson chromatic tint wash at high corruption
    if (stigma >= 55) {
      const tintAlpha = (norm - 0.45) * 0.22;
      cx.fillStyle = `rgba(110, 10, 16, ${Math.max(0, tintAlpha).toFixed(3)})`;
      cx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }

    // 3. Throbbing crimson blood vignette around edges
    const pulse = 0.5 + 0.5 * Math.sin(this.tm * (0.07 + norm * 0.14));
    const innerR = Math.max(70, 162 - norm * 72 - pulse * 10);
    const outerR = 295;
    const edgeAlpha = Math.min(0.72, 0.16 + norm * 0.42 + pulse * (0.08 + norm * 0.1));

    const grad = cx.createRadialGradient(
      CANVAS_W / 2,
      CANVAS_H / 2,
      innerR,
      CANVAS_W / 2,
      CANVAS_H / 2,
      outerR
    );
    grad.addColorStop(0, 'rgba(130, 8, 12, 0)');
    grad.addColorStop(0.6, `rgba(135, 10, 14, ${(edgeAlpha * 0.38).toFixed(3)})`);
    grad.addColorStop(1, `rgba(155, 8, 14, ${edgeAlpha.toFixed(3)})`);
    cx.fillStyle = grad;
    cx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }

  private emitHud(): void {
    if (!this.P) return;
    const P = this.P;
    const z = zoneAt(P.x);
    const nearBonfire = BONFIRES.find((b) => Math.abs(b.x - P.x) < 34) || null;
    const nearChest =
      this.CHESTS.find(
        (c) => !c.opened && Math.abs(c.x - P.x) < 26 && Math.abs(c.y - P.y) < 34
      ) || null;
    const nearNpc = NPCS.find((n) => Math.abs(n.x - P.x) < 34) || null;
    const nearLore =
      LORE_STONES.find((ls) => Math.abs(ls.x - P.x) < 28 && Math.abs(ls.y - P.y) < 38) || null;
    const nearAltar =
      this.ALTARS.find(
        (a) => Math.abs(a.x - P.x) < 34 && Math.abs(this.groundY(a.x) - P.y) < 38
      ) || null;
    const activeAmb = this.AMBUSHES.find((a) => a.active);
    const activeAmbush = activeAmb
      ? {
          title: activeAmb.title,
          wave: activeAmb.currentWave,
          totalWaves: activeAmb.waves.length,
          remaining: this.EN.filter((e) => e.hp > 0 && e.ambushId === activeAmb.id).length,
        }
      : null;

    const bossEntity = this.EN.find(
      (e) => (e.boss || e.miniBoss) && e.hp > 0 && Math.abs(e.x - P.x) < 380
    );

    const stigmaAlert = this.EN.some(
      (e) => e.hp > 0 && Math.abs(e.x - P.x) < 160 && (e.z >= 1 || e.boss || e.miniBoss || e.isElite)
    );

    const dashMax =
      (P.sk.pies ? 22 : 38) * (this.hasRelic('engranaje_eterno') ? 0.8 : 1);
    const styleInfo = this.styleRankInfo();
    const canExecute = this.EN.some(
      (e) =>
        e.hp > 0 &&
        e.brokenTimer > 0 &&
        Math.abs(e.x - P.x) < 52 &&
        Math.abs(e.y - P.y) < 42
    );

    this.callbacks.onHudUpdate({
      nom: P.nom,
      cls: P.cls,
      lv: P.lv,
      xp: P.xp,
      xpNext: P.lv * 45,
      hp: Math.ceil(P.hp),
      mhp: P.mhp,
      rallyHp: Math.ceil(P.rallyHp),
      fu: Math.floor(P.fu),
      oro: P.oro,
      pot: P.pot,
      pts: P.pts,
      atkTotal: this.atkTotal(),
      defTotal: this.defTotal(),
      zone: z,
      zoneName: ZONE_NAMES[z],
      weatherLabel: this.weather.getLabel(),
      bloodEclipseActive: this.weather.isBloodEclipse(),
      worldProgress: clamp(P.x / WORLD_W, 0, 1),
      dashReadyRatio: P.dcd > 0 ? 1 - P.dcd / dashMax : 1,
      activeSkills: this.activeSkills(),
      unlockedSkills: { ...P.sk },
      eq: { ...P.eq },
      inv: [...P.inv],
      relics: [...P.relics],
      equippedRelics: [...P.equippedRelics],
      discoveredWalls: this.WALLS.filter((w) => w.broken).length,
      totalWalls: this.WALLS.length,
      nearBonfire,
      nearChest,
      nearNpc,
      nearLore,
      nearAltar,
      activeCovenant: this.activeCovenant ? { ...this.activeCovenant } : null,
      activeBlessing: this.activeBlessing
        ? {
            kind: this.activeBlessing.kind,
            name: this.activeBlessing.name,
            desc: this.activeBlessing.desc,
            remainingSec: Math.ceil(this.activeBlessing.remainingTicks / 60),
            totalSec: Math.ceil(this.activeBlessing.maxTicks / 60),
          }
        : null,
      unlockedFactionSkills: [...P.factionSkills],
      activeAmbush,
      discoveredBonfires: Array.from(this.discoveredBonfires),
      boss: bossEntity
        ? {
            name: bossEntity.n,
            hp: Math.max(0, Math.ceil(bossEntity.hp)),
            mhp: bossEntity.mhp,
            posture: Math.round(bossEntity.posture),
            maxPosture: bossEntity.maxPosture,
            broken: bossEntity.brokenTimer > 0,
            phase2: Boolean(bossEntity.phase2),
            phaseLabel: getCinematicBoss(bossEntity.n)?.getPhaseForHp(bossEntity).label,
            isMini: Boolean(bossEntity.miniBoss),
          }
        : null,
      bossIntro: this.bossIntro
        ? {
            name: this.bossIntro.name,
            subtitle: this.bossIntro.subtitle,
            quote: this.bossIntro.quote,
            isMini: this.bossIntro.isMini,
            glitchActive:
              this.bossIntro.totalDuration - this.bossIntro.timer < this.bossIntro.glitchDuration,
            glitchProgress: Math.min(
              1,
              Math.max(0, (this.bossIntro.totalDuration - this.bossIntro.timer) / this.bossIntro.totalDuration)
            ),
          }
        : null,
      canExecute,
      styleRank: styleInfo.rank,
      styleScore: Math.round(P.styleScore),
      styleFuryBonusPct: styleInfo.furyPct,
      message: this.msg.t > 0 ? this.msg.s : '',
      ruinSpeech: this.ruinSpeech
        ? {
            speaker: this.ruinSpeech.speaker,
            role: this.ruinSpeech.role,
            text: this.ruinSpeech.text,
            tone: this.ruinSpeech.tone,
          }
        : null,
      stigmaAlert,
      stigma: Math.round(P.stigma),
      stigmaTierName: this.stigmaTierInfo().name,
      stigmaAtkBonusPct: this.stigmaTierInfo().atkPct,
      stigmaCritBonusPct: this.stigmaTierInfo().critPct,
      dead: P.dt > 0,
      bossDefeated: this.bossDefeated,
      story: {
        ...this.story,
        npcChoices: { ...this.story.npcChoices },
        readLore: [...this.story.readLore],
        defeatedMiniBosses: [...this.story.defeatedMiniBosses],
        clearedAmbushes: [...this.story.clearedAmbushes],
        slainBounties: [...this.story.slainBounties],
        unlockedCinematics: [...this.story.unlockedCinematics],
      },
    });
  }
}

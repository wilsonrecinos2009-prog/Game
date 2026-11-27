import { CovenantAltar, Enemy, EnvTrap, NpcDef, PlayerState } from './types';
import { CAPA, PELO } from './worldData';

const RARITY_ARMOR_COLORS = ['', '#5a4a3a', '#8a949c', '#3a3a44', '#6a1020'];
export const RARITY_WEAPON_COLORS = ['', '#aab0b5', '#bcd4e8', '#c2a05a', '#e04a3a'];

function shadeHex(hex: string, factor: number): string {
  const vals = [1, 3, 5].map((i) =>
    Math.min(255, Math.round(parseInt(hex.substring(i, i + 2), 16) * factor))
      .toString(16)
      .padStart(2, '0')
  );
  return `#${vals.join('')}`;
}

const OUTLINE_PAL = new Proxy<Record<string, string>>(
  {},
  { get: () => '#0a0608' }
);

export function drawPixelSprite(
  ctx: CanvasRenderingContext2D,
  rows: string[],
  pal: Record<string, string>,
  x: number,
  y: number,
  scale: number,
  facing: number,
  isOutline = false
): void {
  if (!isOutline) {
    for (const [ox, oy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      drawPixelSprite(ctx, rows, OUTLINE_PAL, x + ox, y + oy, scale, facing, true);
    }
  }
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(facing, 1);
  const w = rows[0].length;
  for (let j = 0; j < rows.length; j++) {
    const r = rows[j];
    for (let i = 0; i < w; i++) {
      const ch = r[i];
      if (ch !== '.') {
        ctx.fillStyle = pal[ch] || '#fff';
        ctx.fillRect((i - w / 2) * scale, (j - rows.length) * scale, scale, scale);
      }
    }
  }
  ctx.restore();
}

const PLAYER_UPPER = [
  '...hhhhh....',
  '..hhHhhhh...',
  '.hhhssssh...',
  '.hhssessS...',
  '..hsxsssS...',
  '...SSsSS....',
  '..cbggbb....',
  '.ccbbbbbb...',
  '.cCbtttbb...',
  '.cCbbbbbB...',
  '..CBBbbBB...',
];

const PLAYER_LEGS = [
  ['...ll..ll...', '...ll..ll...', '...kk..kk...', '..kkk..kkk..'],
  ['..ll....ll..', '..ll....ll..', '..kk....kk..', '.kkk....kkk.'],
  ['....ll.ll...', '....ll.l....', '....kk.kk...', '...kkk.kkk..'],
  ['..ll....ll..', '..ll....ll..', '..kk....kk..', '.kkk....kkk.'],
  ['....ll.ll...', '...ll...l...', '...kk...kk..', '...kkk..kkk.'],
  ['...llll.....', '..ll..ll....', '..kk..kk....', '............'],
];

export interface PlayerPreviewData {
  pelo: number;
  capa: number;
  cic: boolean;
  eq: { a: { r: number } };
  sk?: Record<string, boolean>;
  hp?: number;
  mhp?: number;
  stigma?: number;
}

export interface AttackPose {
  progress: number; // -1 if idle, 0..1 during swing
  combo: number;
  plunging?: boolean;
  pogo?: boolean;
  guarding?: boolean;
  clashing?: boolean;
}

export function drawPlayerSprite(
  ctx: CanvasRenderingContext2D,
  p: PlayerPreviewData | PlayerState,
  x: number,
  y: number,
  scale: number,
  facing: number,
  walkFrame: number,
  flashWhite: boolean,
  tick: number,
  attackPose?: AttackPose
): void {
  const armorHex = RARITY_ARMOR_COLORS[p.eq.a.r] || '#5a4a3a';
  const hairHex = PELO[p.pelo]?.[1] || '#1a1414';
  const capeHex = CAPA[p.capa]?.[1] || '#7a1010';
  const stigma = p.stigma || 0;
  const berserkActive = Boolean(
    p.sk?.bers && p.hp !== undefined && p.mhp && p.hp < p.mhp * 0.4
  );

  const pal: Record<string, string> = {
    h: hairHex,
    H: shadeHex(hairHex, 1.55),
    s: '#c9a98c',
    S: '#a8866c',
    e: berserkActive || stigma >= 75 ? '#ff2424' : '#111',
    x: p.cic ? '#a31616' : '#c9a98c',
    c: capeHex,
    C: shadeHex(capeHex, 0.6),
    b: berserkActive ? '#26141a' : armorHex,
    B: shadeHex(armorHex, 0.6),
    g: berserkActive ? '#b82424' : shadeHex(armorHex, 1.65),
    t: '#5a4a30',
    l: '#2b2626',
    k: '#111',
  };

  if (flashWhite) {
    for (const k of Object.keys(pal)) pal[k] = '#ffffff';
  }

  let effectiveWalk = walkFrame;
  let lean = 0;
  let lungeX = 0;
  let crouchY = 0;
  let capeSnap = 1;

  if (attackPose) {
    if (attackPose.clashing) {
      effectiveWalk = 3;
      lean = facing * 0.16;
      lungeX = facing * scale;
      crouchY = scale;
      capeSnap = 2.1;
    } else if (attackPose.pogo) {
      effectiveWalk = 5;
      lean = facing * 0.14;
      crouchY = -scale;
      capeSnap = 2.4;
    } else if (attackPose.plunging) {
      effectiveWalk = 5;
      lean = facing * 0.28;
      capeSnap = 2.3;
    } else if (attackPose.guarding) {
      effectiveWalk = 3;
      lean = -facing * 0.08;
      crouchY = scale;
      capeSnap = 1.25;
    } else if (attackPose.progress >= 0) {
      const pr = attackPose.progress;
      if (pr < 0.22) {
        lean = -facing * 0.18;
        lungeX = -facing * scale;
        capeSnap = 0.85;
      } else {
        effectiveWalk = 3;
        lean = facing * (attackPose.combo === 2 ? 0.3 : attackPose.combo === 1 ? 0.12 : 0.2);
        lungeX = facing * (attackPose.combo === 2 ? scale * 2 : scale);
        crouchY = scale;
        capeSnap = 2.25;
      }
    }
  }

  const legs = PLAYER_LEGS[effectiveWalk] || PLAYER_LEGS[0];
  const dy =
    effectiveWalk === 0
      ? (tick >> 5) & 1
      : effectiveWalk === 1 || effectiveWalk === 3
        ? scale
        : 0;
  const top = y - 15 * scale + dy + crouchY;
  const capeSpread = (effectiveWalk > 0 ? 1.5 : 1) * capeSnap;

  if (berserkActive || stigma >= 30) {
    const auraRadius =
      (berserkActive ? 12 : 9) * scale +
      (stigma / 100) * 5 +
      Math.sin(tick * (stigma >= 75 ? 0.34 : 0.22)) * 2;
    const auraAlpha = Math.min(0.42, (berserkActive ? 0.25 : 0.1) + (stigma / 100) * 0.22);
    ctx.save();
    ctx.fillStyle = `rgba(180, 18, 22, ${auraAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y - 10 * scale, auraRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Desenterrador sin sombra: intentionally NO ground shadow!

  ctx.save();
  if (lean !== 0 || lungeX !== 0) {
    ctx.translate(Math.round(x + lungeX), Math.round(y));
    ctx.rotate(lean);
    ctx.translate(-Math.round(x), -Math.round(y));
  }

  for (let j = 0; j < 4; j++) {
    ctx.fillStyle = j & 1 ? pal.C : pal.c;
    ctx.fillRect(
      Math.round(
        x - facing * (5 * scale + (j + 1) * scale * capeSpread + Math.sin(tick * 0.2 + j) * scale * 0.7)
      ),
      Math.round(top + (7 + j) * scale),
      scale,
      2 * scale
    );
  }

  drawPixelSprite(ctx, legs, pal, x, y, scale, facing);
  drawPixelSprite(ctx, PLAYER_UPPER, pal, x, y - 4 * scale + dy + crouchY, scale, facing);
  ctx.restore();
}

export function drawNpcSprite(
  ctx: CanvasRenderingContext2D,
  npc: NpcDef,
  px: number,
  y: number,
  tick: number,
  choiceMade?: 'dawn' | 'abyss',
  scale = 2,
  playerStigma = 0,
  nearPlayer = false
): void {
  const rows = [
    '...hhhhh....',
    '..hhHhhhh...',
    '.hhhssssh...',
    '.hhssbssS...',
    '...sssss....',
    '..ccbbbbcc..',
    '.cccbbbbcc..',
    '.ccbbttbb...',
    '..cbbbbb....',
    '...ll..ll...',
    '...kk..kk...',
  ];

  const pal: Record<string, string> = {
    h: npc.id === 'seraphina' ? '#d8d0c4' : npc.id === 'cassian' ? '#2c181a' : '#7a7068',
    H: npc.id === 'seraphina' ? '#ffffff' : '#9c8c80',
    s: '#bfa086',
    S: '#987a64',
    b: npc.id === 'vael' ? '#d8d0c4' : npc.accent,
    c: npc.color,
    t: '#5a4a30',
    l: '#241e1e',
    k: '#111',
  };

  const fearful = nearPlayer && playerStigma >= 55;
  const consumed = nearPlayer && playerStigma >= 85;
  const flinchX = consumed
    ? Math.round(Math.sin(tick * 0.7) * 1.3)
    : fearful && tick % 20 < 4
      ? 1
      : 0;
  const drawX = px + flinchX;

  // Shadow (Seraphina famously has NO shadow!)
  if (npc.id !== 'seraphina') {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(drawX, y, scale * 5, scale * 1.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Anvil with white flame beside Seraphina (tints crimson near high Stigma)
    ctx.fillStyle = '#4e525d';
    ctx.fillRect(px + 14, y - 7, 12, 7);
    ctx.fillStyle = '#33363d';
    ctx.fillRect(px + 12, y - 9, 16, 3);
    if (choiceMade !== 'abyss') {
      const f = Math.sin(tick * 0.25) * 1.5;
      ctx.fillStyle = consumed ? '#ff4a4a' : fearful ? '#e88a90' : '#d8ecff';
      ctx.fillRect(px + 18, y - 14 - f, 4, 5 + f);
    }
  }

  // Subtle aura beacon (shifts warning hue when reacting to Stigma)
  if (!choiceMade || fearful) {
    ctx.fillStyle = consumed
      ? 'rgba(220, 38, 38, 0.28)'
      : fearful
        ? 'rgba(224, 90, 60, 0.22)'
        : `${npc.accent}28`;
    ctx.beginPath();
    ctx.arc(drawX, y - 12 * scale, 15 + Math.sin(tick * 0.1) * 2, 0, Math.PI * 2);
    ctx.fill();
  }

  drawPixelSprite(ctx, rows, pal, drawX, y, scale, -1);

  // Expressive attitude marker above NPC head when player approaches with Stigma >= 25
  if (nearPlayer && playerStigma >= 25 && scale === 2) {
    const markerY = y - 11 * scale - 6 + Math.round(Math.sin(tick * 0.18));
    ctx.fillStyle = consumed ? '#ff3b3b' : fearful ? '#ff7c40' : '#f0b35a';
    if (playerStigma >= 55) {
      ctx.fillRect(drawX - 1, markerY - 5, 2, 4);
      ctx.fillRect(drawX - 1, markerY, 2, 2);
      if (consumed) {
        ctx.fillRect(drawX + 3, markerY - 5, 2, 4);
        ctx.fillRect(drawX + 3, markerY, 2, 2);
      }
    } else {
      ctx.fillRect(drawX - 1, markerY - 4, 2, 2);
      ctx.fillRect(drawX, markerY - 2, 1, 2);
      ctx.fillRect(drawX - 1, markerY + 1, 2, 1);
    }
  }
}

export function drawLoreStoneSprite(
  ctx: CanvasRenderingContext2D,
  px: number,
  y: number,
  tick: number,
  isRead: boolean
): void {
  ctx.fillStyle = '#2d282e';
  ctx.fillRect(px - 6, y - 18, 12, 18);
  ctx.fillStyle = '#4a434d';
  ctx.fillRect(px - 5, y - 17, 10, 2);

  // Glowing rune glyph
  const pulse = isRead ? 0.35 : 0.65 + 0.35 * Math.sin(tick * 0.12);
  ctx.fillStyle = isRead ? `rgba(143, 180, 208, ${pulse})` : `rgba(216, 175, 96, ${pulse})`;
  ctx.fillRect(px - 2, y - 13, 4, 2);
  ctx.fillRect(px - 1, y - 11, 2, 6);
  ctx.fillRect(px - 3, y - 8, 6, 1);
}

interface EnemySpriteDef {
  s: number;
  fl?: boolean;
  p: Record<string, string>;
  u: string[];
  l?: string[][];
  t?: string[][];
  extra?: (
    ctx: CanvasRenderingContext2D,
    px: number,
    y: number,
    f: number,
    e: Enemy,
    tick: number
  ) => void;
}

const HUMANOID_LEGS = [
  ['..aa..aa...', '..bb..bb...', '.bbb..bbb..'],
  ['...aaaa....', '...bbbb....', '..bbbbbb...'],
];

const ENEMY_SPRITES: Record<string, EnemySpriteDef> = {
  'Lobo de ceniza': {
    s: 2,
    p: { a: '#6a6a74', b: '#3a3a44', e: '#ff4040', w: '#e8e0d0' },
    u: [
      'a.....b.a...',
      '.a....baaa..',
      '.aaaaaaaaeaa',
      'aaaaaaaaaaaw',
      'baaaaaaaaaa.',
      '.bbbbbbbbb..',
    ],
    l: [
      ['.aa..aa.aa.a', '.bb..bb.bb.b'],
      ['..aaaa...aaa', '..bbbb...bbb'],
    ],
  },
  Saqueador: {
    s: 2,
    p: { a: '#6b5a3a', b: '#2e2418', f: '#8a7550', n: '#5a3a22', m: '#aab0b5', e: '#ff3030' },
    u: [
      '...bbbb....',
      '..bbbbbb...',
      '..bebbeb...',
      '..bbffbb...',
      '.aaaaaaa.nm',
      '.afaaaaa.nm',
      '.aaaaaaa.n.',
      '..bbbbbb.n.',
    ],
    l: HUMANOID_LEGS,
  },
  'Kael el Renegado': {
    s: 2,
    p: { a: '#6e1d20', b: '#2b2f3a', f: '#c2a05a', c: '#4c1418', m: '#dce4ee', e: '#ffd040' },
    u: [
      '...ffbbbb..',
      '..fbbbbbb..',
      '..bbmbbmb..',
      '..bbeebbb..',
      '.caaaaaaam.',
      '.cfafaaafm.',
      '.caaaaaaac.',
      '..bbbbbbc..',
    ],
    l: HUMANOID_LEGS,
    extra: (ctx, px, y, f, e, tick) => {
      const pat = e.activePattern || '';
      const isWhirl = (e.whirlTicks || 0) > 0;
      const isHelm = Boolean(e.helmAirborne);
      const comboStep = e.comboSeq?.[0];
      const isThrust =
        (e.lt > 0 && !isHelm) ||
        comboStep === 'thrust' ||
        (e.wind > 0 && (pat === 'sword_dash_thrust' || pat === 'sword_iaido'));

      let angle = f * 0.42 + Math.sin(tick * 0.12) * 0.04;
      let ox = f * 8;
      let oy = -14;
      let glint = Boolean(e.suddenComboFlash && e.suddenComboFlash > 0);

      if (isWhirl || comboStep === 'spin') {
        angle = tick * 0.85 * f;
        ox = 0;
        oy = -15;
      } else if (isHelm) {
        angle = f * (e.vy < 0 ? -0.55 : 2.35);
        ox = f * 7;
        oy = e.vy < 0 ? -20 : -12;
      } else if (e.wind > 0) {
        if (pat === 'sword_iaido' || pat === 'sudden_blitz') {
          angle = -f * 1.45;
          ox = -f * 3;
          oy = -11;
          glint = glint || e.wind % 4 < 2;
        } else if (pat === 'sword_dash_thrust') {
          angle = -f * 1.62;
          ox = f * 3;
          oy = -12;
          glint = glint || e.wind <= 7;
        } else if (pat === 'sword_helm_breaker' || e.unblockable) {
          angle = -f * 0.72;
          ox = f * 5;
          oy = -18;
          glint = glint || e.wind <= 8;
        } else {
          angle = -f * 0.95;
          ox = f * 5;
          oy = -16;
        }
      } else if (isThrust) {
        angle = f * 1.56;
        ox = f * 12;
        oy = -13;
      } else if ((e.comboHitsLeft || 0) > 0 || (e.comboTick || 0) > 0) {
        if (comboStep === 'slash_up') angle = -f * 0.85;
        else if (comboStep === 'slash_down' || comboStep === 'slam') angle = f * 1.35;
        else angle = f * ((e.comboHitsLeft || 0) % 2 === 1 ? 1.25 : -0.75);
        ox = f * 10;
        oy = -14;
      }

      const len = 22;
      ctx.save();
      ctx.translate(px + ox, y + oy);
      ctx.rotate(angle);

      // Warrior sword pommel & grip
      ctx.fillStyle = '#3c2a1e';
      ctx.fillRect(-1, 1, 2, 4);
      ctx.fillStyle = '#c2a05a';
      ctx.fillRect(-1, 5, 2, 2);
      // Crossguard
      ctx.fillStyle = '#8b6f3d';
      ctx.fillRect(-4, -2, 8, 3);
      ctx.fillStyle = '#ffd060';
      ctx.fillRect(-3, -2, 6, 1);
      // Longsword blade
      ctx.fillStyle = e.unblockable
        ? '#e04a3a'
        : e.phase2
          ? '#e8d8b0'
          : '#d6e0ea';
      ctx.fillRect(-1, -len, 3, len);
      ctx.fillRect(0, -len - 3, 2, 3);
      // Edge highlight
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(1, -len + 1, 1, len - 2);
      // Crimson fuller
      ctx.fillStyle = e.phase2 ? '#b82424' : '#586472';
      ctx.fillRect(0, -len + 4, 1, len - 6);

      if (glint) {
        ctx.fillStyle = pat === 'sword_iaido' ? '#ffd040' : '#ffffff';
        ctx.fillRect(-5, -2, 10, 1);
        ctx.fillRect(0, -7, 1, 10);
      }
      ctx.restore();
    },
  },
  Esqueleto: {
    s: 2,
    p: { w: '#d8d0b8', k: '#2a2420', m: '#aab0b5', e: '#ff3030' },
    u: [
      '..wwwww....',
      '.wwewwew...',
      '..wkkkw....',
      '.wwwwwww.m.',
      '..wkwkw..m.',
      '.wwwwwww.m.',
      '...wkw...m.',
    ],
    l: [
      ['..ww..ww...', '..ww..ww...', '.www..www..'],
      ['...wwww....', '...wkkw....', '..wwwwww...'],
    ],
  },
  'Verdugo Silencioso': {
    s: 2,
    p: { a: '#2c303a', b: '#14161c', f: '#8a94a4', w: '#e0d6c8', r: '#a31616', m: '#c8d0d8', e: '#ff2828' },
    u: [
      '...bbbbbb..',
      '..bbwbbwbb.',
      '..bbeebbbb.',
      '..bbbbbbbb.',
      '.faaaaaaaff',
      '.baaarraab.',
      '.b.aaaaaa.m',
      '...aaaaaa.m',
    ],
    l: HUMANOID_LEGS,
    extra: (ctx, px, y, f, e, tick) => {
      const comboStep = e.comboSeq?.[0];
      const isSpin = (e.whirlTicks || 0) > 0 || comboStep === 'spin';
      let rot = 0.25 + Math.sin(tick * 0.08) * 0.05;
      let ox = f * 11;
      let oy = -15;
      if (isSpin) {
        rot = tick * 0.72;
        ox = 0;
      } else if (e.wind > 0) {
        rot = e.activePattern === 'sudden_blitz' ? -1.45 : -0.95;
        ox = f * 5;
        oy = -18;
      } else if (e.lt > 0 || comboStep === 'thrust') {
        rot = 1.52;
        ox = f * 14;
      } else if ((e.comboHitsLeft || 0) > 0 || (e.comboTick || 0) > 0) {
        rot = comboStep === 'slash_up' ? -0.95 : 1.38;
        ox = f * 13;
      }

      ctx.save();
      ctx.translate(px + ox, y + oy);
      ctx.rotate(f * rot);
      // Heavy executioner cleaver
      ctx.fillStyle = '#3b2e26';
      ctx.fillRect(-1, 0, 2, 7);
      ctx.fillStyle = e.unblockable ? '#ff4a4a' : '#c8d0d8';
      ctx.fillRect(-2, -24, 5, 24);
      ctx.fillStyle = '#a31616';
      ctx.fillRect(-1, -24, 2, 22);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, -23, 1, 21);
      if (e.suddenComboFlash && e.suddenComboFlash > 0) {
        ctx.fillStyle = '#ffd040';
        ctx.fillRect(-6, -12, 12, 2);
        ctx.fillRect(-1, -17, 2, 12);
      }
      ctx.restore();
    },
  },
  Espectro: {
    s: 2,
    fl: true,
    p: { a: '#8a9ac0', e: '#fff', k: '#1a1a30' },
    u: [
      '...aaaa...',
      '..aaaaaa..',
      '.aaeaaeaa.',
      '.aaakkaaa.',
      '.aaaaaaaa.',
      '..aaaaaa..',
    ],
    t: [
      ['.aaa.aaa..', '..aa..aa..', '...a..a...'],
      ['..aaa.aaa.', '...aa..aa.', '....a..a..'],
    ],
  },
  Sacrificado: {
    s: 2,
    p: { a: '#a06a5a', b: '#4a2a2a', r: '#c01818', k: '#200', e: '#ffd040' },
    u: [
      '...aaaa....',
      '..aeaaea...',
      '..aakkaa...',
      '.aaaaaaaa..',
      'aabrbaaaaa.',
      'a.bbbbbaa..',
      '..bbbbbb...',
    ],
    l: HUMANOID_LEGS,
  },
  'Guardia demoníaco': {
    s: 2,
    p: { a: '#3a2a3a', b: '#241824', f: '#6a5a6a', w: '#d8d0b8', r: '#c01818', m: '#aab0b5', e: '#ff3030' },
    u: [
      '.w..bbb..w.',
      '.w.bbbbb.w.',
      '..bbeebbb..',
      '..bbbbbbb..',
      '.fbaaaaabf.',
      '.bbaarraab.',
      '.b.aaaaa.bm',
      '...aaaaa..m',
    ],
    l: HUMANOID_LEGS,
  },
  'Centinela Anfibio': {
    s: 2,
    p: { a: '#1e4e58', b: '#102a30', f: '#4fa8b8', w: '#d4e8ec', m: '#7ec8d6', e: '#60fff0' },
    u: [
      '...bbbbb...',
      '..bfaaaab..',
      '..baeaeab..',
      '..bbbbbbb..',
      '.faaaaaaaff',
      '.bawwwwwab.',
      '.b.aaaaa.m.',
      '...aaaaa.m.',
    ],
    l: HUMANOID_LEGS,
    extra: (ctx, px, y, f, e) => {
      const ang = e.wind > 0 ? -0.75 : e.lt > 0 ? 1.0 : 0.25;
      ctx.save();
      ctx.translate(px + f * 10, y - 14);
      ctx.rotate(f * ang);
      ctx.fillStyle = '#38464e';
      ctx.fillRect(-1, -18, 2, 22);
      ctx.fillStyle = e.unblockable ? '#ff4a4a' : '#7ec8d6';
      ctx.fillRect(-3, -22, 6, 4);
      ctx.fillRect(-3, -25, 1, 3);
      ctx.fillRect(0, -26, 2, 4);
      ctx.fillRect(2, -25, 1, 3);
      ctx.restore();
    },
  },
  'Acólito del Abismo': {
    s: 2,
    fl: true,
    p: { a: '#241838', b: '#120a1e', f: '#5a3a82', e: '#6cf0ff', r: '#b82444' },
    u: [
      '...bbbbb...',
      '..bbfbfbb..',
      '..beabaeb..',
      '..bbbbbbb..',
      '.faaaaaaaf.',
      '.f.aarra.f.',
      '...aaaaa...',
    ],
    t: [
      ['..aaa.aaa..', '...aa..aa..', '....a..a...'],
      ['...aaa.aaa.', '....aa..aa.', '.....a..a..'],
    ],
  },
  'Autómata del Reloj': {
    s: 2,
    p: { a: '#6e5232', b: '#2b2420', f: '#c29a58', c: '#ff7b2a', m: '#b4bcc4', e: '#ffd040' },
    u: [
      '..fffffff..',
      '.bbbaaaabb.',
      '.bbbeeeebb.',
      '.ffbaaaabf.',
      'ffaaaccaaaff',
      '.bbaaaaaabb.',
      '.b.aaaaa.bm.',
      '...aaaaa..m.',
    ],
    l: HUMANOID_LEGS,
    extra: (ctx, px, y, f, e, tick) => {
      ctx.save();
      ctx.translate(px - f * 5, y - 16);
      ctx.rotate(tick * 0.06);
      ctx.strokeStyle = '#c29a58';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const swing = e.wind > 0 ? -0.95 : e.lt > 0 ? 1.05 : 0.28;
      ctx.save();
      ctx.translate(px + f * 10, y - 14);
      ctx.rotate(f * swing);
      ctx.fillStyle = e.unblockable ? '#ff3b3b' : '#b4bcc4';
      ctx.fillRect(-1, -20, 4, 20);
      ctx.fillStyle = '#c29a58';
      ctx.fillRect(-3, -4, 7, 3);
      ctx.restore();
    },
  },
  'Vespera, Dama del Relicario': {
    s: 2,
    p: {
      a: '#2b2236',
      b: '#140f1c',
      f: '#786292',
      w: '#ebe4f0',
      r: '#c8203c',
      e: '#ff5268',
      g: '#d8b468',
    },
    u: [
      '....gggg....',
      '...bwwwwb...',
      '..bbeeeebb..',
      '..bwwwwwwb..',
      '.ffaaaaaaaf.',
      '.bfaarraafb.',
      '..baaaaaab..',
      '..bbggggbb..',
    ],
    l: HUMANOID_LEGS,
    extra: (ctx, px, y, f, e, tick) => {
      const whirl = (e.whirlTicks && e.whirlTicks > 0) || e.comboSeq?.[0] === 'spin';
      const comboStep = e.comboSeq?.[0];
      let rot = 0.42 + Math.sin(tick * 0.09) * 0.04;
      if (whirl) rot = (tick * 0.65) % (Math.PI * 2);
      else if (e.wind > 0) rot = e.activePattern === 'sudden_blitz' ? -1.45 : -1.05;
      else if (e.lt > 0 || comboStep === 'thrust') rot = 1.54;
      else if ((e.comboHitsLeft || 0) > 0 || (e.comboTick || 0) > 0) {
        rot = comboStep === 'slash_up' ? -0.9 : 1.32;
      }

      ctx.save();
      ctx.translate(px + (whirl ? 0 : f * 8), y - 15);
      ctx.rotate(f * rot);
      // Silver-crimson reliquary lance
      ctx.fillStyle = '#5a4430';
      ctx.fillRect(-1, -12, 2, 24);
      ctx.fillStyle = e.unblockable ? '#ff3b3b' : e.phase2 ? '#f4d8e0' : '#dce6f2';
      ctx.fillRect(-2, -30, 4, 18);
      ctx.fillStyle = '#c8203c';
      ctx.fillRect(-1, -28, 1, 14);
      ctx.fillStyle = '#d8b468';
      ctx.fillRect(-4, -12, 8, 2);
      if (e.suddenComboFlash && e.suddenComboFlash > 0) {
        ctx.fillStyle = '#ffd040';
        ctx.fillRect(-6, -20, 12, 2);
      }
      ctx.restore();
    },
  },
  'Señor del Eclipse': {
    s: 3,
    p: { a: '#2a1a34', b: '#140a1c', f: '#5a3a6a', w: '#d8d0b8', c: '#6a0a14', r: '#c01818', e: '#ff4040' },
    u: [
      '.w..bbbbbb..w.',
      '.ww.bbbbbb.ww.',
      '..wbbeebbeew..',
      '...bbbbbbbb...',
      '..ffbbbbbbff..',
      '.fffbaaaabfff.',
      'ccfbaarraabfcc',
      'cc.baaaaaab.cc',
      'cc.baaaaaab.cc',
      'cc..baaaab..cc',
    ],
    l: [
      ['...bbb..bbb...', '...baa..aab...', '...bbb..bbb...', '..bbbb..bbbb..'],
      ['....bb..bb....', '....ba..ab....', '....bb..bb....', '...bbbb.bbbb..'],
    ],
    extra: (ctx, px, y, f, e, tick) => {
      const comboStep = e.comboSeq?.[0];
      const isSpin = (e.whirlTicks || 0) > 0 || comboStep === 'spin';
      let rot = 0.28 + Math.sin(tick * 0.08) * 0.04;
      let ox = f * 20;
      let oy = -24;

      if (isSpin) {
        rot = tick * 0.72;
        ox = 0;
      } else if (e.wind > 0) {
        rot = e.activePattern === 'sudden_blitz' ? -1.45 : -0.95;
        ox = f * 10;
        oy = -28;
      } else if (e.lt > 0 || comboStep === 'thrust') {
        rot = 1.54;
        ox = f * 24;
      } else if ((e.comboHitsLeft || 0) > 0 || (e.comboTick || 0) > 0) {
        rot = comboStep === 'slash_up' ? -0.92 : 1.38;
        ox = f * 22;
      }

      // Phase 2/3 crimson eclipse wing flare
      if (e.phase2) {
        ctx.save();
        ctx.strokeStyle = 'rgba(224, 42, 42, 0.55)';
        ctx.lineWidth = 2;
        const flare = Math.sin(tick * 0.22) * 4;
        ctx.beginPath();
        ctx.moveTo(px - f * 8, y - 34);
        ctx.lineTo(px - f * (26 + flare), y - 52);
        ctx.moveTo(px - f * 6, y - 26);
        ctx.lineTo(px - f * (22 + flare), y - 34);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(px + ox, y + oy);
      ctx.rotate(f * rot);
      // Colossal Eclipse Greatsword
      ctx.fillStyle = '#4a3525';
      ctx.fillRect(-1, 0, 3, 9);
      ctx.fillStyle = '#c2a05a';
      ctx.fillRect(-5, -3, 10, 4);
      ctx.fillStyle = e.unblockable ? '#ff3b3b' : e.phase2 ? '#e04a3a' : '#9aa4ac';
      ctx.fillRect(-2, -44, 5, 42);
      ctx.fillStyle = e.phase2 ? '#ffd040' : '#a31616';
      ctx.fillRect(0, -42, 2, 38);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, -42, 1, 38);
      if (e.suddenComboFlash && e.suddenComboFlash > 0) {
        ctx.fillStyle = '#ffd040';
        ctx.fillRect(-8, -22, 16, 2);
        ctx.fillRect(-1, -29, 2, 16);
      }
      ctx.restore();
    },
  },
};

export function drawEnemySprite(
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  px: number,
  tick: number,
  clashing = false,
  bloodEclipse = false
): void {
  if (e.hp <= 0 && e.dt <= 0) return;

  const def = ENEMY_SPRITES[e.n] || ENEMY_SPRITES['Señor del Eclipse'];
  const s = def.s;
  const f = e.dir > 0 ? 1 : -1;
  const pal: Record<string, string> = { ...def.p };

  if (e.hit > 0 || (e.wind > 0 && e.wind % 4 < 2)) {
    for (const k of Object.keys(pal)) pal[k] = '#ffffff';
  }

  const L = def.l
    ? def.l[((e.x / 6) | 0) & 1]
    : def.t
      ? def.t[(tick >> 3) & 1]
      : null;
  const lh = L ? L.length : 0;
  const dy = def.fl ? Math.round(Math.sin(tick * 0.12 + e.x) * 3) - 9 : 0;
  const top = e.y + dy - (lh + def.u.length) * s;

  ctx.save();
  if (e.brokenTimer > 0) {
    // Kneeling / posture-broken vulnerability stance
    ctx.translate(px, e.y);
    ctx.scale(1.06, 0.86);
    ctx.translate(-px, -e.y);
  } else if (e.hit > 4) {
    ctx.translate(px, e.y);
    ctx.scale(1.15, 0.85);
    ctx.translate(-px, -e.y);
  }
  if (e.wind > 0) {
    ctx.translate(px, e.y);
    ctx.rotate(-f * (e.unblockable ? 0.2 : 0.14));
    ctx.translate(-px, -e.y);
  } else if (
    (e.lt > 0 || clashing || (e.comboHitsLeft || 0) > 0) &&
    !(e.whirlTicks && e.whirlTicks > 0)
  ) {
    ctx.translate(px, e.y);
    ctx.rotate(f * (clashing ? 0.14 : (e.comboHitsLeft || 0) > 0 ? 0.22 : 0.25));
    ctx.translate(-px, -e.y);
  }
  if (e.hp <= 0) {
    ctx.globalAlpha = Math.max(0, e.dt / 40);
    ctx.translate(px, e.y);
    ctx.rotate(f * (1 - e.dt / 40) * 1.3);
    ctx.translate(-px, -e.y);
  } else if (def.fl) {
    ctx.globalAlpha = 0.84;
  }

  if (bloodEclipse && e.hp > 0 && !e.boss && !e.miniBoss) {
    ctx.fillStyle = 'rgba(205, 22, 34, 0.24)';
    ctx.beginPath();
    ctx.arc(px, e.y - 14, 17 + Math.sin(tick * 0.18 + e.id) * 2, 0, Math.PI * 2);
    ctx.fill();
  }

  if (e.boss) {
    ctx.fillStyle = e.phase2 || bloodEclipse ? 'rgba(200, 25, 25, 0.35)' : 'rgba(163, 22, 22, 0.2)';
    ctx.beginPath();
    ctx.arc(px, e.y - 24, (e.phase2 ? 40 : 34) + Math.sin(tick * 0.12) * 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.miniBoss) {
    ctx.fillStyle = e.phase2 || bloodEclipse ? 'rgba(220, 60, 40, 0.3)' : 'rgba(194, 160, 90, 0.24)';
    ctx.beginPath();
    ctx.arc(px, e.y - 18, 25 + Math.sin(tick * 0.1) * 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.bountyId) {
    ctx.fillStyle = 'rgba(255, 198, 72, 0.22)';
    ctx.beginPath();
    ctx.arc(px, e.y - 18, 22 + Math.sin(tick * 0.12) * 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.isElite) {
    ctx.fillStyle = 'rgba(194, 160, 90, 0.18)';
    ctx.beginPath();
    ctx.arc(px, e.y - 16, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(px, e.y, s * 5, s * 1.3, 0, 0, Math.PI * 2);
  ctx.fill();

  if (L) drawPixelSprite(ctx, L, pal, px, e.y + dy, s, f);
  drawPixelSprite(ctx, def.u, pal, px, e.y + dy - lh * s + ((tick >> 5) & 1), s, f);

  if (e.sh > 0) {
    ctx.fillStyle = '#8a94a4';
    ctx.fillRect(px + f * 9 - 2, e.y - 24, 4, 18);
  }

  // Animated weapon pose for armed enemies when winding up or clashing
  if (
    !clashing &&
    (e.wind > 0 || e.lt > 0) &&
    def.extra === undefined &&
    e.n !== 'Lobo de ceniza' &&
    e.n !== 'Espectro' &&
    e.n !== 'Sacrificado' &&
    e.n !== 'Acólito del Abismo'
  ) {
    ctx.save();
    ctx.translate(px + f * 8, e.y - 14);
    ctx.rotate(f * (e.wind > 0 ? -0.9 : 1.1));
    ctx.fillStyle = e.unblockable ? '#e04a3a' : '#c8d0d8';
    ctx.fillRect(-1, -16, 2, 16);
    ctx.fillStyle = '#5a4a30';
    ctx.fillRect(-3, -2, 6, 2);
    ctx.restore();
  }

  if (def.extra && !clashing) def.extra(ctx, px, e.y, f, e, tick);
  ctx.restore();

  if (e.hp <= 0) return;

  // Bounty Hunt golden crown marker
  if (e.bountyId && !e.wind) {
    const cy = top - 13 + Math.round(Math.sin(tick * 0.14) * 1.5);
    ctx.fillStyle = '#ffd060';
    ctx.fillRect(px - 4, cy, 8, 2);
    ctx.fillRect(px - 4, cy - 3, 2, 3);
    ctx.fillRect(px - 1, cy - 4, 2, 4);
    ctx.fillRect(px + 2, cy - 3, 2, 3);
  }

  // Unblockable attack warning sigil vs parry/clash windup glint
  if (e.wind > 0 && !clashing) {
    if (e.unblockable) {
      const pulse = 1 + Math.sin(tick * 0.45) * 0.2;
      ctx.save();
      ctx.translate(px, top - 11);
      ctx.scale(pulse, pulse);
      ctx.strokeStyle = '#ff2626';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-3.5, -3.5);
      ctx.lineTo(3.5, 3.5);
      ctx.moveTo(3.5, -3.5);
      ctx.lineTo(-3.5, 3.5);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.fillStyle = e.wind <= 6 ? '#ffd040' : '#ff3333';
      ctx.fillRect(px - 2, top - 10, 4, 6);
      if (e.wind <= 8) {
        ctx.fillStyle = 'rgba(255, 70, 50, 0.55)';
        ctx.fillRect(px - 5, top - 8, 10, 1);
      }
    }
  }

  // Posture-broken Execution Deathblow seal (◆) pulsing on enemy chest
  if (e.brokenTimer > 0) {
    const cy = e.y - (e.boss ? 24 : 15);
    const r = 5 + Math.sin(tick * 0.35) * 1.5;
    ctx.save();
    ctx.translate(px, cy);
    ctx.fillStyle = 'rgba(220, 28, 36, 0.85)';
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffd060';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  } else if (e.stun > 0) {
    ctx.fillStyle = '#ffd040';
    const o = Math.round(Math.sin(tick * 0.3) * 4);
    ctx.fillRect(px - 5 + o, top - 9, 2, 2);
    ctx.fillRect(px + 3 - o, top - 9, 2, 2);
  }

  // HP & Posture bar for regular / elite / bounty enemies
  if (!e.boss && !e.miniBoss && (e.hp < e.mhp || e.posture > 0 || e.brokenTimer > 0 || e.bountyId)) {
    const bw = e.bountyId ? 28 : 20;
    ctx.fillStyle = '#000';
    ctx.fillRect(px - bw / 2, top - 7, bw, 3);
    ctx.fillStyle = e.bountyId ? '#ffd060' : e.isElite ? '#c2a05a' : '#a31616';
    ctx.fillRect(px - bw / 2, top - 7, (bw * e.hp) / e.mhp, 3);

    if (e.posture > 0 || e.brokenTimer > 0) {
      const pRatio = e.brokenTimer > 0 ? 1 : Math.min(1, e.posture / Math.max(1, e.maxPosture));
      ctx.fillStyle = '#18120c';
      ctx.fillRect(px - bw / 2, top - 3, bw, 2);
      ctx.fillStyle = e.brokenTimer > 0 ? '#ff3b3b' : '#e0a93a';
      ctx.fillRect(px - bw / 2, top - 3, bw * pRatio, 2);
    }
  }
}

export function drawCovenantAltarSprite(
  ctx: CanvasRenderingContext2D,
  altar: CovenantAltar,
  px: number,
  y: number,
  tick: number,
  activeCovenantKind?: string
): void {
  const isActive = activeCovenantKind === altar.kind;
  const glowColor =
    altar.kind === 'ash' ? '#e88b48' : altar.kind === 'dawn' ? '#ffd878' : '#e03448';

  ctx.save();
  // Pedestal base
  ctx.fillStyle = '#2c2529';
  ctx.fillRect(px - 10, y - 6, 20, 6);
  ctx.fillStyle = '#40363b';
  ctx.fillRect(px - 7, y - 18, 14, 12);
  ctx.fillStyle = '#5a4e52';
  ctx.fillRect(px - 9, y - 21, 18, 3);

  // Floating covenant sigil crystal
  const hover = Math.sin(tick * 0.08 + altar.x) * 2;
  ctx.fillStyle = altar.used && !isActive ? '#635650' : glowColor;
  ctx.beginPath();
  ctx.moveTo(px, y - 34 + hover);
  ctx.lineTo(px + 5, y - 27 + hover);
  ctx.lineTo(px, y - 20 + hover);
  ctx.lineTo(px - 5, y - 27 + hover);
  ctx.closePath();
  ctx.fill();

  if (isActive || !altar.used) {
    ctx.strokeStyle = glowColor;
    ctx.globalAlpha = isActive ? 0.55 : 0.25 + 0.12 * Math.sin(tick * 0.1);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px, y - 27 + hover, isActive ? 14 : 10, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawEnvTrapSprite(
  ctx: CanvasRenderingContext2D,
  trap: EnvTrap,
  px: number,
  groundY: number,
  tick: number
): void {
  ctx.save();
  if (trap.kind === 'pendulum') {
    const pivotY = trap.y || 38;
    const len = trap.h || 96;
    const ang = trap.angle ?? Math.sin((tick + trap.phase) * 0.045) * 0.95;
    const bx = px + Math.sin(ang) * len;
    const by = pivotY + Math.cos(ang) * len;

    // Ceiling anchor & chain
    ctx.fillStyle = '#3a3236';
    ctx.fillRect(px - 4, pivotY - 6, 8, 6);
    ctx.strokeStyle = '#6d6870';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, pivotY);
    ctx.lineTo(bx, by);
    ctx.stroke();

    // Crescent executioner pendulum blade
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(-ang);
    ctx.fillStyle = '#9aa4ac';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2f6fa';
    ctx.fillRect(-10, 8, 20, 2);
    ctx.restore();
  } else if (trap.kind === 'spikes') {
    const active = Boolean(trap.active);
    const cycle = trap.period || 160;
    const cyc = (tick + trap.phase) % cycle;
    const warn = !active && cyc >= cycle - 30;
    ctx.fillStyle = '#241e22';
    ctx.fillRect(px - 14, groundY - 3, 28, 3);
    if (active) {
      ctx.fillStyle = '#c8d0d8';
      for (let i = -10; i <= 10; i += 5) {
        ctx.beginPath();
        ctx.moveTo(px + i - 2, groundY - 3);
        ctx.lineTo(px + i, groundY - 17);
        ctx.lineTo(px + i + 2, groundY - 3);
        ctx.fill();
      }
      ctx.fillStyle = '#a31616';
      ctx.fillRect(px - 11, groundY - 14, 22, 2);
    } else if (warn) {
      const p = 0.4 + 0.4 * Math.sin(tick * 0.5);
      ctx.fillStyle = `rgba(255, 80, 50, ${p.toFixed(2)})`;
      ctx.fillRect(px - 12, groundY - 5, 24, 2);
    }
  } else {
    // ember_vent
    const active = Boolean(trap.active);
    const cycle = trap.period || 150;
    const cyc = (tick + trap.phase) % cycle;
    const warn = !active && cyc >= cycle - 28;
    ctx.fillStyle = '#331a18';
    ctx.fillRect(px - 11, groundY - 4, 22, 4);
    if (active) {
      const h = 38 + Math.sin(tick * 0.6) * 6;
      ctx.fillStyle = 'rgba(232, 92, 28, 0.78)';
      ctx.fillRect(px - 8, groundY - h, 16, h);
      ctx.fillStyle = '#ffd060';
      ctx.fillRect(px - 4, groundY - h + 4, 8, h - 4);
    } else if (warn) {
      ctx.fillStyle = '#ff6a28';
      ctx.fillRect(px - 8, groundY - 6, 16, 2);
    }
  }
  ctx.restore();
}


import { Enemy, EnemyArchetype } from './types';

export type BossAttackPattern =
  | 'slash'
  | 'unblockable_cleave'
  | 'shockwave'
  | 'crimson_pillars'
  | 'twin_pillars'
  | 'eclipse_barrage'
  | 'sword_combo'
  | 'sword_dash_thrust'
  | 'sword_helm_breaker'
  | 'sword_whirlwind'
  | 'sword_iaido'
  | 'sudden_blitz';

export type ComboStrikeKind = 'slash_down' | 'slash_up' | 'thrust' | 'spin' | 'slam';

export interface SuddenComboConfig {
  label: string;
  sequence: ComboStrikeKind[];
  windupTicks: number;
  cooldownTicks: number;
  unblockableFinisher: boolean;
}

export interface BossPhaseConfig {
  phaseNumber: number;
  hpThreshold: number; // 1.0 = Phase 1, 0.5 = <=50% HP, etc.
  label: string;
  speedMult: number;
  cooldownTicks: number;
  windupTicks: number;
  lungeCooldown: number;
  patternCycle: BossAttackPattern[];
  transitionAnnouncement?: string;
}

export interface BossIntroSequence {
  name: EnemyArchetype;
  subtitle: string;
  quote: string;
  isMini: boolean;
  glitchDuration: number;
  totalDuration: number;
}

export abstract class CinematicBoss {
  abstract readonly name: EnemyArchetype;
  abstract readonly subtitle: string;
  abstract readonly quote: string;
  abstract readonly isMini: boolean;
  abstract readonly phases: BossPhaseConfig[];

  public getPhaseForHp(enemy: Enemy): BossPhaseConfig {
    const ratio = enemy.hp / Math.max(1, enemy.mhp);
    let selected = this.phases[0];
    for (const ph of this.phases) {
      if (ratio <= ph.hpThreshold && ph.hpThreshold <= selected.hpThreshold) {
        selected = ph;
      }
    }
    return selected;
  }

  public checkPhaseTransition(enemy: Enemy): BossPhaseConfig | null {
    const nextPhase = this.getPhaseForHp(enemy);
    const currentPhaseNum = enemy.bossPhase || 1;
    if (nextPhase.phaseNumber > currentPhaseNum) {
      enemy.bossPhase = nextPhase.phaseNumber;
      if (nextPhase.phaseNumber >= 2) {
        enemy.phase2 = true;
      }
      return nextPhase;
    }
    return null;
  }

  public selectAttack(enemy: Enemy): {
    pattern: BossAttackPattern;
    unblockable: boolean;
    windupTicks: number;
    cooldownTicks: number;
    phase: BossPhaseConfig;
  } {
    const phase = this.getPhaseForHp(enemy);
    const step = (enemy.patternStep || 0) % phase.patternCycle.length;
    const pattern = phase.patternCycle[step];
    const unblockable =
      pattern === 'unblockable_cleave' || pattern === 'twin_pillars';
    const extraWindup = unblockable
      ? 8
      : pattern === 'sword_iaido'
        ? 5
        : pattern === 'sword_helm_breaker'
          ? 2
          : 0;
    return {
      pattern,
      unblockable,
      windupTicks: phase.windupTicks + extraWindup,
      cooldownTicks: phase.cooldownTicks,
      phase,
    };
  }

  public buildIntroSequence(): BossIntroSequence {
    return {
      name: this.name,
      subtitle: this.subtitle,
      quote: this.quote,
      isMini: this.isMini,
      glitchDuration: 72,
      totalDuration: 155,
    };
  }

  public abstract getSuddenCombo(enemy: Enemy): SuddenComboConfig;
}

export class KaelRenegadoBoss extends CinematicBoss {
  readonly name: EnemyArchetype = 'Kael el Renegado';
  readonly subtitle = 'Maestro Espadachín Renegado';
  readonly quote = 'Sin hechizos ni escudos: aquí solo habla el filo del acero.';
  readonly isMini = true;
  readonly phases: BossPhaseConfig[] = [
    {
      phaseNumber: 1,
      hpThreshold: 1,
      label: 'Guardia del Acero',
      speedMult: 1.08,
      cooldownTicks: 54,
      windupTicks: 16,
      lungeCooldown: 88,
      patternCycle: [
        'sword_combo',
        'sword_dash_thrust',
        'sword_helm_breaker',
        'unblockable_cleave',
      ],
    },
    {
      phaseNumber: 2,
      hpThreshold: 0.55,
      label: 'Danza de la Hoja Desatada',
      speedMult: 1.32,
      cooldownTicks: 42,
      windupTicks: 14,
      lungeCooldown: 70,
      patternCycle: [
        'sword_iaido',
        'sword_combo',
        'sword_whirlwind',
        'sword_helm_breaker',
        'unblockable_cleave',
      ],
      transitionAnnouncement: 'Kael desata su estilo supremo de espada.',
    },
  ];

  public getSuddenCombo(enemy: Enemy): SuddenComboConfig {
    return enemy.phase2
      ? {
          label: '¡Tempestad de Mandoble!',
          sequence: ['thrust', 'slash_up', 'spin', 'slash_down'],
          windupTicks: 11,
          cooldownTicks: 40,
          unblockableFinisher: true,
        }
      : {
          label: '¡Ráfaga de Acero!',
          sequence: ['slash_down', 'slash_up', 'thrust'],
          windupTicks: 12,
          cooldownTicks: 48,
          unblockableFinisher: false,
        };
  }
}

export class VesperaRelicarioBoss extends CinematicBoss {
  readonly name: EnemyArchetype = 'Vespera, Dama del Relicario';
  readonly subtitle = 'Custodia de la Catedral Sumergida';
  readonly quote = 'Bajo el agua negra, los vitrales guardan la última plegaria.';
  readonly isMini = true;
  readonly phases: BossPhaseConfig[] = [
    {
      phaseNumber: 1,
      hpThreshold: 1,
      label: 'Guardia del Relicario',
      speedMult: 1.05,
      cooldownTicks: 58,
      windupTicks: 17,
      lungeCooldown: 95,
      patternCycle: ['sword_dash_thrust', 'slash', 'shockwave', 'unblockable_cleave'],
    },
    {
      phaseNumber: 2,
      hpThreshold: 0.5,
      label: 'Danza del Vitral Roto',
      speedMult: 1.32,
      cooldownTicks: 44,
      windupTicks: 15,
      lungeCooldown: 74,
      patternCycle: ['sword_whirlwind', 'crimson_pillars', 'sword_dash_thrust', 'unblockable_cleave'],
      transitionAnnouncement: 'Vespera quiebra el relicario y desata el filo abisal.',
    },
  ];

  public getSuddenCombo(enemy: Enemy): SuddenComboConfig {
    return enemy.phase2
      ? {
          label: '¡Danza del Relicario!',
          sequence: ['spin', 'thrust', 'slash_down', 'spin'],
          windupTicks: 12,
          cooldownTicks: 42,
          unblockableFinisher: true,
        }
      : {
          label: '¡Asalto de Vitral!',
          sequence: ['thrust', 'slash_down', 'slash_up'],
          windupTicks: 13,
          cooldownTicks: 50,
          unblockableFinisher: false,
        };
  }
}

export class VerdugoSilenciosoBoss extends CinematicBoss {
  readonly name: EnemyArchetype = 'Verdugo Silencioso';
  readonly subtitle = 'Cuchilla del Reloj Detenido';
  readonly quote = 'El silencio precede al tajo que parte la ceniza.';
  readonly isMini = true;
  readonly phases: BossPhaseConfig[] = [
    {
      phaseNumber: 1,
      hpThreshold: 1,
      label: 'Sentencia Fría',
      speedMult: 1,
      cooldownTicks: 62,
      windupTicks: 19,
      lungeCooldown: 108,
      patternCycle: ['slash', 'unblockable_cleave'],
    },
    {
      phaseNumber: 2,
      hpThreshold: 0.45,
      label: 'Ejecución Implacable',
      speedMult: 1.28,
      cooldownTicks: 48,
      windupTicks: 17,
      lungeCooldown: 85,
      patternCycle: ['unblockable_cleave', 'shockwave', 'crimson_pillars'],
      transitionAnnouncement: 'El Verdugo Silencioso desata la sentencia de hierro.',
    },
  ];

  public getSuddenCombo(enemy: Enemy): SuddenComboConfig {
    return enemy.phase2
      ? {
          label: '¡Guillotina Incesante!',
          sequence: ['slash_up', 'slash_down', 'spin', 'slam'],
          windupTicks: 13,
          cooldownTicks: 46,
          unblockableFinisher: true,
        }
      : {
          label: '¡Doble Sentencia!',
          sequence: ['slash_down', 'thrust', 'slam'],
          windupTicks: 14,
          cooldownTicks: 54,
          unblockableFinisher: false,
        };
  }
}

export class SenorDelEclipseBoss extends CinematicBoss {
  readonly name: EnemyArchetype = 'Señor del Eclipse';
  readonly subtitle = 'Malakor, Cerradura del Sol Negro';
  readonly quote = 'Contempla el ocaso eterno donde muere toda voluntad.';
  readonly isMini = false;
  readonly phases: BossPhaseConfig[] = [
    {
      phaseNumber: 1,
      hpThreshold: 1,
      label: 'Soberano del Ocaso',
      speedMult: 1,
      cooldownTicks: 74,
      windupTicks: 20,
      lungeCooldown: 120,
      patternCycle: ['shockwave', 'slash', 'unblockable_cleave', 'crimson_pillars'],
    },
    {
      phaseNumber: 2,
      hpThreshold: 0.6,
      label: 'Forma de Apóstol',
      speedMult: 1.32,
      cooldownTicks: 58,
      windupTicks: 18,
      lungeCooldown: 96,
      patternCycle: ['shockwave', 'eclipse_barrage', 'unblockable_cleave', 'crimson_pillars'],
      transitionAnnouncement: 'Malakor libera su Forma de Apóstol.',
    },
    {
      phaseNumber: 3,
      hpThreshold: 0.28,
      label: 'Eclipse Desatado',
      speedMult: 1.5,
      cooldownTicks: 46,
      windupTicks: 16,
      lungeCooldown: 76,
      patternCycle: ['twin_pillars', 'eclipse_barrage', 'unblockable_cleave', 'shockwave'],
      transitionAnnouncement: 'El Sol Negro sangra: Malakor entra en frenesí final.',
    },
  ];

  public getSuddenCombo(enemy: Enemy): SuddenComboConfig {
    const phase = this.getPhaseForHp(enemy).phaseNumber;
    if (phase >= 3) {
      return {
        label: '¡Frenesí del Sol Negro!',
        sequence: ['thrust', 'slash_down', 'spin', 'slam'],
        windupTicks: 12,
        cooldownTicks: 44,
        unblockableFinisher: true,
      };
    }
    if (phase === 2) {
      return {
        label: '¡Acometida del Apóstol!',
        sequence: ['slash_down', 'slash_up', 'thrust', 'slam'],
        windupTicks: 13,
        cooldownTicks: 50,
        unblockableFinisher: true,
      };
    }
    return {
      label: '¡Emboscada del Ocaso!',
      sequence: ['slash_down', 'slash_up', 'slam'],
      windupTicks: 14,
      cooldownTicks: 56,
      unblockableFinisher: false,
    };
  }
}

const BOSS_REGISTRY: Partial<Record<EnemyArchetype, CinematicBoss>> = {
  'Kael el Renegado': new KaelRenegadoBoss(),
  'Vespera, Dama del Relicario': new VesperaRelicarioBoss(),
  'Verdugo Silencioso': new VerdugoSilenciosoBoss(),
  'Señor del Eclipse': new SenorDelEclipseBoss(),
};

export function getCinematicBoss(archetype: EnemyArchetype): CinematicBoss | null {
  return BOSS_REGISTRY[archetype] || null;
}

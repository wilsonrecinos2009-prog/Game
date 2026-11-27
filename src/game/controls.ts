export type ControlActionId =
  | 'moveLeft'
  | 'moveRight'
  | 'jump'
  | 'down'
  | 'attack'
  | 'parry'
  | 'dash'
  | 'potion'
  | 'interact'
  | 'skill1'
  | 'skill2'
  | 'skill3'
  | 'skill4'
  | 'skill5'
  | 'skill6'
  | 'menuInv'
  | 'menuSkills'
  | 'menuCodex'
  | 'pause'
  | 'mute';

export type ControlBindings = Record<ControlActionId, string>;

export interface ControlActionMeta {
  id: ControlActionId;
  label: string;
  group: 'combat' | 'skills' | 'menus';
}

export const CONTROLS_STORAGE_KEY = 'eclipse_de_hierro_controls_v1';

export const DEFAULT_CONTROLS: ControlBindings = {
  moveLeft: 'a',
  moveRight: 'd',
  jump: 'w',
  down: 's',
  attack: 'j',
  parry: 'f',
  dash: 'Shift',
  potion: 'q',
  interact: 'e',
  skill1: '1',
  skill2: '2',
  skill3: '3',
  skill4: '4',
  skill5: '5',
  skill6: '6',
  menuInv: 'i',
  menuSkills: 'k',
  menuCodex: 'c',
  pause: 'p',
  mute: 'm',
};

export const CONTROL_ACTIONS: ControlActionMeta[] = [
  { id: 'moveLeft', label: 'Mover izquierda', group: 'combat' },
  { id: 'moveRight', label: 'Mover derecha', group: 'combat' },
  { id: 'jump', label: 'Saltar', group: 'combat' },
  { id: 'down', label: 'Bajar plataforma / Golpe aéreo', group: 'combat' },
  { id: 'attack', label: 'Atacar / Ejecutar', group: 'combat' },
  { id: 'parry', label: 'Guardia / Parry', group: 'combat' },
  { id: 'dash', label: 'Dash / Esquivar', group: 'combat' },
  { id: 'potion', label: 'Usar poción', group: 'combat' },
  { id: 'interact', label: 'Interactuar / Hoguera', group: 'combat' },
  { id: 'skill1', label: 'Habilidad 1', group: 'skills' },
  { id: 'skill2', label: 'Habilidad 2', group: 'skills' },
  { id: 'skill3', label: 'Habilidad 3', group: 'skills' },
  { id: 'skill4', label: 'Habilidad 4', group: 'skills' },
  { id: 'skill5', label: 'Habilidad 5', group: 'skills' },
  { id: 'skill6', label: 'Habilidad 6', group: 'skills' },
  { id: 'menuInv', label: 'Abrir Mochila', group: 'menus' },
  { id: 'menuSkills', label: 'Abrir Habilidades', group: 'menus' },
  { id: 'menuCodex', label: 'Abrir Códice', group: 'menus' },
  { id: 'pause', label: 'Pausar partida', group: 'menus' },
  { id: 'mute', label: 'Silenciar sonido', group: 'menus' },
];

export function normalizeKey(raw: string): string {
  if (raw === ' ') return ' ';
  if (raw.length === 1) return raw.toLowerCase();
  return raw;
}

export function formatKeyLabel(key: string): string {
  const map: Record<string, string> = {
    ' ': 'Espacio',
    Shift: 'Shift',
    Control: 'Ctrl',
    Alt: 'Alt',
    Enter: 'Enter',
    Tab: 'Tab',
    Backspace: 'Retroceso',
    ArrowLeft: '←',
    ArrowRight: '→',
    ArrowUp: '↑',
    ArrowDown: '↓',
  };
  if (map[key]) return map[key];
  return key.length === 1 ? key.toUpperCase() : key;
}

export function loadControlBindings(): ControlBindings {
  try {
    const raw = localStorage.getItem(CONTROLS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CONTROLS };
    const parsed = JSON.parse(raw) as Partial<Record<ControlActionId, string>>;
    const next: ControlBindings = { ...DEFAULT_CONTROLS };
    for (const meta of CONTROL_ACTIONS) {
      const val = parsed[meta.id];
      if (typeof val === 'string' && val.length > 0) {
        next[meta.id] = normalizeKey(val);
      }
    }
    return next;
  } catch {
    return { ...DEFAULT_CONTROLS };
  }
}

export function saveControlBindings(bindings: ControlBindings): void {
  try {
    localStorage.setItem(CONTROLS_STORAGE_KEY, JSON.stringify(bindings));
  } catch {
    // Ignore storage quota errors
  }
}

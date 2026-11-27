import { useEffect, useState } from 'react';
import {
  CONTROL_ACTIONS,
  ControlActionId,
  ControlBindings,
  DEFAULT_CONTROLS,
  formatKeyLabel,
  normalizeKey,
} from '../game/controls';

interface ControlsEditorProps {
  controls: ControlBindings;
  onUpdateControls: (next: ControlBindings) => void;
}

export function ControlsEditor({ controls, onUpdateControls }: ControlsEditorProps) {
  const [listening, setListening] = useState<ControlActionId | null>(null);
  const [statusMsg, setStatusMsg] = useState<string>('');

  useEffect(() => {
    if (!listening) return;

    const onCaptureKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopImmediatePropagation();

      if (e.key === 'Escape') {
        setListening(null);
        setStatusMsg('Asignación cancelada.');
        return;
      }

      if (e.key === 'Meta' || e.key === 'Dead' || e.key === 'Unidentified') {
        return;
      }

      const newKey = normalizeKey(e.key);
      const prevKey = controls[listening];
      const next: ControlBindings = { ...controls };

      let swappedWith: string | null = null;
      for (const meta of CONTROL_ACTIONS) {
        if (meta.id !== listening && next[meta.id] === newKey) {
          next[meta.id] = prevKey;
          swappedWith = meta.label;
        }
      }

      next[listening] = newKey;
      onUpdateControls(next);
      setListening(null);

      const actionLabel = CONTROL_ACTIONS.find((a) => a.id === listening)?.label || '';
      setStatusMsg(
        swappedWith
          ? `${actionLabel}: "${formatKeyLabel(newKey)}" (intercambiada con ${swappedWith}).`
          : `${actionLabel} asignada a "${formatKeyLabel(newKey)}".`
      );
    };

    window.addEventListener('keydown', onCaptureKey, true);
    return () => window.removeEventListener('keydown', onCaptureKey, true);
  }, [listening, controls, onUpdateControls]);

  const combatActions = CONTROL_ACTIONS.filter((a) => a.group === 'combat');
  const skillActions = CONTROL_ACTIONS.filter((a) => a.group === 'skills');
  const menuActions = CONTROL_ACTIONS.filter((a) => a.group === 'menus');

  const renderGroup = (title: string, items: typeof CONTROL_ACTIONS) => (
    <div className="space-y-2">
      <h4 className="font-display text-sm font-bold text-[#c2a05a] border-b border-[#2b201e] pb-1">
        {title}
      </h4>
      <div className="space-y-1.5">
        {items.map((item) => {
          const isListening = listening === item.id;
          return (
            <div
              key={item.id}
              className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-3 transition-colors ${
                isListening
                  ? 'border-[#c2a05a] bg-[#241c11]'
                  : 'border-[#2b201e] bg-[#0e0b0b]'
              }`}
            >
              <span className="text-xs sm:text-sm text-[#e6ddd2]">{item.label}</span>
              <button
                type="button"
                onClick={() => {
                  setListening(isListening ? null : item.id);
                  setStatusMsg(
                    isListening
                      ? ''
                      : 'Pulsa la nueva tecla deseada (Esc para cancelar).'
                  );
                }}
                className={`min-h-[34px] min-w-[92px] px-3 py-1 rounded-lg border font-mono text-xs font-semibold whitespace-nowrap transition-colors ${
                  isListening
                    ? 'border-[#ffd060] bg-[#3a2a12] text-[#ffd88a]'
                    : 'border-[#3a2a28] bg-[#1a1414] hover:border-[#c2a05a] text-[#efe7dd]'
                }`}
              >
                {isListening ? 'Pulsa tecla...' : formatKeyLabel(controls[item.id])}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#9e8d82]">
          Haz clic en cualquier tecla para reasignarla. Si eliges una tecla ya usada, se intercambiará automáticamente. También puedes atacar con clic izquierdo y usar Parry con clic derecho.
        </p>
        <button
          type="button"
          onClick={() => {
            setListening(null);
            onUpdateControls({ ...DEFAULT_CONTROLS });
            setStatusMsg('Controles restablecidos a los valores predeterminados.');
          }}
          className="min-h-[36px] px-3.5 py-1.5 rounded-lg border border-[#3a2a28] bg-[#1d1514] hover:border-[#c2a05a] text-xs font-semibold text-[#e6ddd2] whitespace-nowrap"
        >
          Restablecer predeterminados
        </button>
      </div>

      {statusMsg && (
        <p className="text-xs font-mono text-[#c2a05a] bg-[#1b150e] border border-[#4a381d] rounded-lg px-3 py-2">
          {statusMsg}
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {renderGroup('Movimiento y Combate', combatActions)}
        <div className="space-y-5">
          {renderGroup('Habilidades', skillActions)}
          {renderGroup('Menús y Sistema', menuActions)}
        </div>
      </div>
    </div>
  );
}

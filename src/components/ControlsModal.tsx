import { ControlBindings } from '../game/controls';
import { ControlsEditor } from './ControlsEditor';

interface ControlsModalProps {
  controls: ControlBindings;
  onUpdateControls: (next: ControlBindings) => void;
  onClose: () => void;
}

export function ControlsModal({
  controls,
  onUpdateControls,
  onClose,
}: ControlsModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#080606]/90 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-4xl rounded-2xl border border-[#3a2a28] bg-[#141010] p-5 sm:p-7 shadow-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#2b201e]">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#efe7dd]">
              Configuración de Controles
            </h2>
            <p className="text-xs text-[#9e8d82] mt-0.5">
              Personaliza las teclas de combate, habilidades y menús a tu gusto.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-4 py-1.5 rounded-lg border border-[#3a2a28] bg-[#1d1514] hover:border-[#c2a05a] text-xs sm:text-sm font-semibold text-[#e6ddd2] whitespace-nowrap"
          >
            Volver
          </button>
        </div>

        <div className="overflow-y-auto flex-1 pt-4 pr-1">
          <ControlsEditor controls={controls} onUpdateControls={onUpdateControls} />
        </div>
      </div>
    </div>
  );
}

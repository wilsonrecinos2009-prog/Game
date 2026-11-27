interface PauseModalProps {
  playerName: string;
  level: number;
  zoneName: string;
  onResume: () => void;
  onOpenControls: () => void;
  onRestart: () => void;
  onExitToCreator: () => void;
}

export function PauseModal({
  playerName,
  level,
  zoneName,
  onResume,
  onOpenControls,
  onRestart,
  onExitToCreator,
}: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#080606]/85 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm rounded-2xl border border-[#3a2a28] bg-[#141010] p-6 sm:p-7 shadow-2xl">
        <h2 className="font-display text-2xl font-bold text-[#efe7dd]">
          Partida en pausa
        </h2>
        <p className="text-xs font-mono text-[#9e8d82] mt-1">
          {playerName} · Nv {level} · {zoneName}
        </p>

        <div className="flex flex-col gap-2.5 mt-6">
          <button
            type="button"
            onClick={onResume}
            className="min-h-[44px] w-full px-5 py-2.5 rounded-xl bg-[#a31616] hover:bg-[#be1e1e] text-white font-display font-bold text-sm whitespace-nowrap transition-colors"
          >
            Reanudar
          </button>
          <button
            type="button"
            onClick={onOpenControls}
            className="min-h-[44px] w-full px-5 py-2.5 rounded-xl border border-[#3a2a28] bg-[#1d1514] hover:border-[#c2a05a] text-[#e6ddd2] font-semibold text-sm whitespace-nowrap transition-colors"
          >
            Configurar controles
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="min-h-[44px] w-full px-5 py-2.5 rounded-xl border border-[#3a2a28] bg-[#1d1514] hover:border-[#c2a05a] text-[#e6ddd2] font-semibold text-sm whitespace-nowrap transition-colors"
          >
            Reiniciar partida
          </button>
          <button
            type="button"
            onClick={onExitToCreator}
            className="min-h-[44px] w-full px-5 py-2.5 rounded-xl text-[#9e8d82] hover:text-[#e6ddd2] hover:bg-[#1a1414] font-medium text-sm whitespace-nowrap transition-colors"
          >
            Guardar y volver al inicio
          </button>
        </div>
      </div>
    </div>
  );
}

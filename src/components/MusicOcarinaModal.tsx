import { useCallback, useEffect, useRef, useState } from 'react';
import { Music, Volume2, VolumeX, X } from 'lucide-react';
import { eclipseAudio } from '../audio/eclipseAudio';
import {
  OCARINA_NOTE_FREQS,
  OCARINA_THEMES,
  OcarinaNoteId,
  OcarinaThemeId,
} from '../audio/ocarinaMusic';

interface MusicOcarinaModalProps {
  inGameplay: boolean;
  onBlessing: (songId: 'lullaby' | 'dawn' | 'shadow') => string;
  onClose: () => void;
}

const NOTE_ORDER: OcarinaNoteId[] = ['D4', 'F4', 'A4', 'B4', 'D5'];

const SACRED_SONGS: {
  id: 'lullaby' | 'dawn' | 'shadow';
  name: string;
  effect: string;
  pattern: OcarinaNoteId[];
}[] = [
  {
    id: 'lullaby',
    name: 'Nana del Santuario',
    effect: 'Calma -15% de Estigma',
    pattern: ['B4', 'D5', 'A4', 'B4', 'D5', 'A4'],
  },
  {
    id: 'dawn',
    name: 'Canto del Alba',
    effect: 'Restaura +20% de Vida',
    pattern: ['D4', 'F4', 'A4', 'D4', 'F4', 'A4'],
  },
  {
    id: 'shadow',
    name: 'Sonata de las Sombras',
    effect: 'Otorga +30 de Furia',
    pattern: ['A4', 'D5', 'B4', 'A4', 'F4', 'D4'],
  },
];

export function MusicOcarinaModal({
  inGameplay,
  onBlessing,
  onClose,
}: MusicOcarinaModalProps) {
  const [musicEnabled, setMusicEnabled] = useState(() => eclipseAudio.isMusicEnabled());
  const [musicVol, setMusicVol] = useState(() => Math.round(eclipseAudio.getMusicVolume() * 100));
  const [sfxVol, setSfxVol] = useState(() => Math.round(eclipseAudio.getSfxVolume() * 100));
  const [overrideTheme, setOverrideTheme] = useState<OcarinaThemeId | null>(() =>
    eclipseAudio.getOverrideMusicTheme()
  );
  const [activeTheme, setActiveTheme] = useState<OcarinaThemeId>(() =>
    eclipseAudio.getActiveMusicTheme()
  );
  const [recentNotes, setRecentNotes] = useState<OcarinaNoteId[]>([]);
  const recentNotesRef = useRef<OcarinaNoteId[]>([]);
  const [lastFlashNote, setLastFlashNote] = useState<OcarinaNoteId | null>(null);
  const [songBanner, setSongBanner] = useState<string | null>(null);
  const cooldownRef = useRef<Record<string, number>>({});

  const playNote = useCallback(
    (note: OcarinaNoteId) => {
      eclipseAudio.unlockMusic();
      eclipseAudio.playOcarinaNote(note);
      setLastFlashNote(note);
      window.setTimeout(() => {
        setLastFlashNote((prev) => (prev === note ? null : prev));
      }, 240);

      const next = [...recentNotesRef.current, note].slice(-6);
      const matched = SACRED_SONGS.find(
        (song) => next.length === 6 && song.pattern.every((n, i) => next[i] === n)
      );

      if (matched) {
        recentNotesRef.current = [];
        setRecentNotes([]);
        const now = Date.now();
        const lastUsed = cooldownRef.current[matched.id] || 0;
        eclipseAudio.playSacredMelodySolved();
        if (inGameplay) {
          if (now - lastUsed < 45_000) {
            const waitSec = Math.ceil((45_000 - (now - lastUsed)) / 1000);
            setSongBanner(`${matched.name} entonada (efecto disponible en ${waitSec}s).`);
          } else {
            cooldownRef.current[matched.id] = now;
            const msg = onBlessing(matched.id);
            setSongBanner(msg);
          }
        } else {
          setSongBanner(`${matched.name} resonó con eco del santuario.`);
        }
      } else {
        recentNotesRef.current = next;
        setRecentNotes(next);
      }
    },
    [inGameplay, onBlessing]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      const idx = ['1', '2', '3', '4', '5'].indexOf(e.key);
      if (idx >= 0) {
        e.preventDefault();
        playNote(NOTE_ORDER[idx]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, playNote]);

  const themeMeta = OCARINA_THEMES[activeTheme];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#080606]/85 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-3xl rounded-2xl border border-[#4a3920] bg-[#141010] p-5 sm:p-7 shadow-2xl">
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#2b201e]">
          <div>
            <p className="text-xs font-mono text-[#c2a05a] flex items-center gap-1.5">
              <Music className="w-3.5 h-3.5" />
              <span>Banda Sonora y Ocarina del Errante</span>
            </p>
            <h2 className="font-display text-2xl font-bold text-[#efe7dd] mt-0.5">
              {themeMeta.name}
            </h2>
            <p className="text-xs text-[#9e8d82] mt-0.5">{themeMeta.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel de música"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-[#3a2a28] bg-[#1a1414] hover:border-[#c2a05a] text-[#d9cfc4]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Music Controls & Theme Selector */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <div className="rounded-xl border border-[#3a2a28] bg-[#0e0b0b] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#efe7dd]">Música ambiental</span>
              <button
                type="button"
                onClick={() => {
                  const next = !musicEnabled;
                  setMusicEnabled(next);
                  eclipseAudio.setMusicEnabled(next);
                }}
                className={`min-h-[34px] px-3 py-1 rounded-lg border text-xs font-semibold flex items-center gap-1.5 ${
                  musicEnabled
                    ? 'border-[#c2a05a] bg-[#2a2012] text-[#ffd890]'
                    : 'border-[#3a2a28] bg-[#161111] text-[#8a7a70]'
                }`}
              >
                {musicEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>{musicEnabled ? 'Activa' : 'Pausada'}</span>
              </button>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs font-mono text-[#bfb2a6]">
                <span>Volumen música</span>
                <span>{musicVol}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={musicVol}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setMusicVol(v);
                  eclipseAudio.setMusicVolume(v / 100);
                }}
                className="w-full accent-[#c2a05a]"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs font-mono text-[#bfb2a6]">
                <span>Volumen efectos</span>
                <span>{sfxVol}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={sfxVol}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setSfxVol(v);
                  eclipseAudio.setSfxVolume(v / 100);
                }}
                className="w-full accent-[#a31616]"
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#3a2a28] bg-[#0e0b0b] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#efe7dd]">Selección de Tema</span>
              <button
                type="button"
                onClick={() => {
                  setOverrideTheme(null);
                  eclipseAudio.setOverrideMusicTheme(null);
                  setActiveTheme(eclipseAudio.getActiveMusicTheme());
                }}
                className={`px-2.5 py-1 rounded-md border text-[11px] font-mono ${
                  overrideTheme === null
                    ? 'border-[#c2a05a] bg-[#2a2012] text-[#ffd890]'
                    : 'border-[#3a2a28] bg-[#141010] text-[#9e8d82]'
                }`}
              >
                Auto por bioma
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(OCARINA_THEMES) as OcarinaThemeId[]).map((id) => {
                const t = OCARINA_THEMES[id];
                const selected = overrideTheme === id;
                const playing = activeTheme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      eclipseAudio.unlockMusic();
                      setOverrideTheme(id);
                      eclipseAudio.setOverrideMusicTheme(id);
                      setActiveTheme(id);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg border text-left text-xs transition-colors truncate ${
                      selected || (!overrideTheme && playing)
                        ? 'border-[#c2a05a] bg-[#241c10] text-[#ffd890]'
                        : 'border-[#2b201e] bg-[#141010] text-[#bfb2a6] hover:border-[#6e4a44]'
                    }`}
                  >
                    {t.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Interactive Ocarina Pad */}
        <div className="mt-4 rounded-xl border border-[#3a2a28] bg-[#0e0b0b] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-[#c2a05a]">
                Tocar Ocarina (Teclas 1 - 5 o clic)
              </h3>
              <p className="text-xs text-[#9e8d82]">
                Entona una melodía sagrada de 6 notas para invocar un eco del santuario.
              </p>
            </div>
            <div className="font-mono text-xs text-[#d9cfc4] bg-[#181212] border border-[#2b201e] rounded-lg px-2.5 py-1 min-w-[140px] text-center">
              {recentNotes.length > 0
                ? recentNotes.map((n) => OCARINA_NOTE_FREQS[n].glyph).join(' ')
                : '· · · · · ·'}
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {NOTE_ORDER.map((noteId, idx) => {
              const def = OCARINA_NOTE_FREQS[noteId];
              const lit = lastFlashNote === noteId;
              return (
                <button
                  key={noteId}
                  type="button"
                  onClick={() => playNote(noteId)}
                  className={`min-h-[60px] rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all ${
                    lit
                      ? 'border-[#ffd060] bg-[#362912] text-[#fff1c2] scale-[0.98]'
                      : 'border-[#3a2a28] bg-[#171212] hover:border-[#c2a05a] text-[#efe7dd]'
                  }`}
                >
                  <span className="text-base font-bold text-[#ffd060]">{def.glyph}</span>
                  <span className="text-xs font-semibold">{def.label}</span>
                  <span className="text-[10px] font-mono text-[#8a7a70]">[{idx + 1}]</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
            {SACRED_SONGS.map((song) => (
              <div
                key={song.id}
                className="rounded-lg border border-[#2b201e] bg-[#141010] px-3 py-2 text-xs"
              >
                <p className="font-semibold text-[#efe7dd]">{song.name}</p>
                <p className="font-mono text-[#ffd060] tracking-widest mt-0.5">
                  {song.pattern.map((n) => OCARINA_NOTE_FREQS[n].glyph).join(' ')}
                </p>
                <p className="text-[11px] text-[#9e8d82] mt-0.5">{song.effect}</p>
              </div>
            ))}
          </div>

          {songBanner && (
            <div className="rounded-lg border border-[#5a4224] bg-[#21190d] px-3.5 py-2 text-xs font-medium text-[#f5dfb0]">
              {songBanner}
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 py-2 rounded-xl bg-[#a31616] hover:bg-[#be1e1e] text-white font-display font-bold text-sm"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}

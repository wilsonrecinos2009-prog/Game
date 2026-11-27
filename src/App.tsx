import { useCallback, useEffect, useRef, useState } from 'react';
import { eclipseAudio } from './audio/eclipseAudio';
import { AltarModal } from './components/AltarModal';
import { Cinematic3DModal } from './components/Cinematic3DModal';
import { ControlsModal } from './components/ControlsModal';
import { CreatorScreen } from './components/CreatorScreen';
import { DialogueModal } from './components/DialogueModal';
import { GameHUD } from './components/GameHUD';
import { GameMenuModal } from './components/GameMenuModal';
import { IntroModal } from './components/IntroModal';
import { MusicOcarinaModal } from './components/MusicOcarinaModal';
import { PauseModal } from './components/PauseModal';
import { Sanctuary3DView } from './components/Sanctuary3DView';
import { Theater3DModal } from './components/Theater3DModal';
import { VictoryModal } from './components/VictoryModal';
import { VoiceOracleModal } from './components/VoiceOracleModal';
import type { OcarinaThemeId } from './audio/ocarinaMusic';
import { loadUnlockedCinematics, unlockCinematicGlobal } from './game3d/cinematics';
import { SteelFinishId } from './game3d/materials';
import {
  ControlBindings,
  formatKeyLabel,
  loadControlBindings,
  normalizeKey,
  saveControlBindings,
} from './game/controls';
import { EclipseEngine } from './game/EclipseEngine';
import {
  ActiveCovenant,
  BossDialogueProfile,
  CinematicId,
  CovenantAltar,
  CreatorConfig,
  EndingId,
  FactionBlessing,
  HudState,
  MenuTab,
  NpcDef,
  ScreenMode,
  StoryFlags,
} from './game/types';
import { CANVAS_H, CANVAS_W, CLASES } from './game/worldData';

const INITIAL_STORY: StoryFlags = {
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

const INITIAL_HUD: HudState = {
  nom: 'Guts',
  cls: 'esp',
  lv: 1,
  xp: 0,
  xpNext: 45,
  hp: 105,
  mhp: 105,
  rallyHp: 0,
  fu: 0,
  oro: 35,
  pot: 3,
  pts: 1,
  atkTotal: 14,
  defTotal: 3,
  zone: 0,
  zoneName: 'Bosque de las Cenizas',
  weatherLabel: 'Ceniza en calma',
  bloodEclipseActive: false,
  worldProgress: 0,
  dashReadyRatio: 1,
  activeSkills: [],
  unlockedSkills: {},
  eq: {
    w: { id: 'w0', k: 'w', n: 'Espada mellada', v: 4, r: 1 },
    a: { id: 'a0', k: 'a', n: 'Harapos del errante', v: 0, r: 1 },
  },
  inv: [],
  relics: [],
  equippedRelics: [],
  discoveredWalls: 0,
  totalWalls: 7,
  nearBonfire: null,
  nearChest: null,
  nearNpc: null,
  nearLore: null,
  nearAltar: null,
  activeCovenant: null,
  activeBlessing: null,
  unlockedFactionSkills: [],
  activeAmbush: null,
  discoveredBonfires: [0],
  boss: null,
  bossIntro: null,
  canExecute: false,
  styleRank: 'D',
  styleScore: 0,
  styleFuryBonusPct: 0,
  message: '',
  ruinSpeech: null,
  stigmaAlert: false,
  stigma: 0,
  stigmaTierName: 'Estigma Latente',
  stigmaAtkBonusPct: 0,
  stigmaCritBonusPct: 0,
  dead: false,
  bossDefeated: false,
  story: INITIAL_STORY,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<EclipseEngine | null>(null);

  const [screen, setScreen] = useState<ScreenMode>('CREATOR');
  const [menuTab, setMenuTab] = useState<MenuTab>('inv');
  const [muted, setMuted] = useState(false);
  const [hasSave, setHasSave] = useState(false);
  const [hud, setHud] = useState<HudState>(INITIAL_HUD);

  const [activeNpc, setActiveNpc] = useState<NpcDef | null>(null);
  const [activeBossDialogue, setActiveBossDialogue] = useState<BossDialogueProfile | null>(null);
  const [dialogueStory, setDialogueStory] = useState<StoryFlags>(INITIAL_STORY);
  const [dialogueStigma, setDialogueStigma] = useState(0);
  const [dialogueBloodEclipse, setDialogueBloodEclipse] = useState(false);
  const [dialogueCovenantName, setDialogueCovenantName] = useState<string | null>(null);
  const [activeAltar, setActiveAltar] = useState<CovenantAltar | null>(null);
  const [altarInfo, setAltarInfo] = useState<{
    mhp: number;
    hp: number;
    stigma: number;
    activeCovenant: ActiveCovenant | null;
    activeBlessing: FactionBlessing | null;
    factionSkills: string[];
  } | null>(null);
  const [victoryName, setVictoryName] = useState('');
  const [finalStory, setFinalStory] = useState<StoryFlags>(INITIAL_STORY);
  const [chosenEnding, setChosenEnding] = useState<EndingId>('break');

  const [creatorConfig, setCreatorConfig] = useState<CreatorConfig>({
    cls: 'esp',
    pelo: 0,
    capa: 0,
    cic: true,
    nom: '',
  });
  const [controls, setControls] = useState<ControlBindings>(() => loadControlBindings());
  const [showControlsModal, setShowControlsModal] = useState(false);
  const [showSanctuary3D, setShowSanctuary3D] = useState(false);
  const [showTheater3D, setShowTheater3D] = useState(false);
  const [showMusicModal, setShowMusicModal] = useState(false);
  const [showVoiceOracle, setShowVoiceOracle] = useState(false);
  const [activeCinematic, setActiveCinematic] = useState<CinematicId | null>(null);
  const [unlockedCinematics, setUnlockedCinematics] = useState<CinematicId[]>(() =>
    loadUnlockedCinematics()
  );

  const screenRef = useRef<ScreenMode>(screen);
  screenRef.current = screen;
  const controlsRef = useRef<ControlBindings>(controls);
  controlsRef.current = controls;
  const showControlsModalRef = useRef(showControlsModal);
  showControlsModalRef.current = showControlsModal;
  const showSanctuary3DRef = useRef(showSanctuary3D);
  showSanctuary3DRef.current = showSanctuary3D;
  const showTheater3DRef = useRef(showTheater3D);
  showTheater3DRef.current = showTheater3D;
  const showMusicModalRef = useRef(showMusicModal);
  showMusicModalRef.current = showMusicModal;
  const showVoiceOracleRef = useRef(showVoiceOracle);
  showVoiceOracleRef.current = showVoiceOracle;
  const activeCinematicRef = useRef<CinematicId | null>(activeCinematic);
  activeCinematicRef.current = activeCinematic;
  const cinematicSourceRef = useRef<'journey' | 'theater' | 'gameplay'>('gameplay');

  const handleUpdateControls = useCallback((next: ControlBindings) => {
    setControls(next);
    saveControlBindings(next);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new EclipseEngine(canvas, {
      onHudUpdate: (nextHud) => setHud(nextHud),
      onOpenNpcDialogue: (npc, story, stigma) => {
        setActiveBossDialogue(null);
        setActiveNpc(npc);
        setDialogueStory(story);
        setDialogueStigma(stigma);
        setScreen('DIALOGUE');
      },
      onOpenBossDialogue: (boss, story, stigma, bloodEclipseActive, covenantName) => {
        setActiveNpc(null);
        setActiveBossDialogue(boss);
        setDialogueStory(story);
        setDialogueStigma(stigma);
        setDialogueBloodEclipse(bloodEclipseActive);
        setDialogueCovenantName(covenantName);
        setScreen('DIALOGUE');
      },
      onOpenAltar: (altar, info) => {
        setActiveAltar(altar);
        setAltarInfo(info);
        setScreen('ALTAR');
      },
      onBossDefeatedChoice: (playerName, story) => {
        setVictoryName(playerName);
        setFinalStory(story);
        setScreen('FINAL_CHOICE');
      },
      onTriggerCinematic: (id) => {
        setUnlockedCinematics(unlockCinematicGlobal(id));
        cinematicSourceRef.current = 'gameplay';
        setActiveCinematic(id);
      },
    });

    engineRef.current = engine;
    setHasSave(engine.hasSaveData());
    engine.setPaused(true);
    engine.startLoop();

    return () => {
      engine.stop();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setInteractHint(formatKeyLabel(controls.interact));
  }, [controls.interact]);

  // Sync Ocarina of Time soundtrack theme with game screen, zone, boss & Blood Eclipse
  useEffect(() => {
    let theme: OcarinaThemeId = 'title';
    if (
      screen === 'CREATOR' ||
      screen === 'INTRO' ||
      screen === 'FINAL_CHOICE' ||
      screen === 'VICTORY'
    ) {
      theme = 'title';
    } else if (hud.boss || hud.activeAmbush) {
      theme = 'boss';
    } else if (hud.bloodEclipseActive) {
      theme = 'nexus';
    } else {
      const zoneThemes: OcarinaThemeId[] = ['forest', 'field', 'cathedral', 'catacombs', 'nexus'];
      theme = zoneThemes[hud.zone] ?? 'forest';
    }
    eclipseAudio.setMusicContext(theme);
  }, [screen, hud.zone, hud.boss, hud.activeAmbush, hud.bloodEclipseActive]);

  // Unlock Web Audio on first user interaction
  useEffect(() => {
    const unlock = () => {
      eclipseAudio.unlockMusic();
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Mute background Ocarina music while conversing with Voice Oracle to avoid mic bleed
  useEffect(() => {
    eclipseAudio.setMusicDucked(showVoiceOracle);
    return () => eclipseAudio.setMusicDucked(false);
  }, [showVoiceOracle]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      eclipseAudio.setMuted(next);
      return next;
    });
  }, []);

  const handleStartNew = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.startNewGame(creatorConfig);
    engine.setPaused(true);
    setHasSave(true);
    setScreen('INTRO');
  }, [creatorConfig]);

  const handleBeginJourney = useCallback(() => {
    setUnlockedCinematics(unlockCinematicGlobal('prologue'));
    cinematicSourceRef.current = 'journey';
    engineRef.current?.setPaused(true);
    setActiveCinematic('prologue');
  }, []);

  const handleContinueSave = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (engine.loadSavedGame()) {
      setScreen('PLAYING');
    }
  }, []);

  const handleOpenMenu = useCallback((tab: MenuTab) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (screenRef.current === 'MENU') {
      engine.setPaused(false);
      setScreen('PLAYING');
      return;
    }
    if (screenRef.current !== 'PLAYING') return;
    engine.setPaused(true);
    setMenuTab(tab);
    setScreen('MENU');
  }, []);

  const handleCloseMenu = useCallback(() => {
    engineRef.current?.setPaused(false);
    setScreen('PLAYING');
  }, []);

  const handlePause = useCallback(() => {
    if (screenRef.current !== 'PLAYING') return;
    engineRef.current?.setPaused(true);
    setScreen('PAUSED');
  }, []);

  const handleResume = useCallback(() => {
    engineRef.current?.setPaused(false);
    setScreen('PLAYING');
  }, []);

  const handleExitToCreator = useCallback(() => {
    const engine = engineRef.current;
    if (engine) {
      engine.saveGame();
      engine.setPaused(true);
      setHasSave(engine.hasSaveData());
    }
    setScreen('CREATOR');
  }, []);

  const handleOpenSanctuary3D = useCallback(() => {
    if (screenRef.current === 'PLAYING') {
      engineRef.current?.setPaused(true);
    }
    setShowSanctuary3D(true);
  }, []);

  const handleCloseSanctuary3D = useCallback(() => {
    setShowSanctuary3D(false);
    if (screenRef.current === 'PLAYING') {
      engineRef.current?.setPaused(false);
    }
  }, []);

  const handleOpenTheater3D = useCallback(() => {
    if (screenRef.current === 'PLAYING') {
      engineRef.current?.setPaused(true);
    }
    setShowTheater3D(true);
  }, []);

  const handleCloseTheater3D = useCallback(() => {
    setShowTheater3D(false);
    if (screenRef.current === 'PLAYING') {
      engineRef.current?.setPaused(false);
    }
  }, []);

  const handleFinishCinematic = useCallback(() => {
    const src = cinematicSourceRef.current;
    setActiveCinematic(null);
    if (src === 'gameplay' && engineRef.current?.consumePendingBossParley()) {
      return;
    }
    if (src === 'journey' || src === 'gameplay') {
      engineRef.current?.setPaused(false);
      setScreen('PLAYING');
    }
  }, []);

  useEffect(() => {
    const isKeyClaimed = (k: string, cfg: ControlBindings): boolean =>
      Object.values(cfg).includes(k);

    const mapHoldKey = (raw: string): string | null => {
      const k = normalizeKey(raw);
      const cfg = controlsRef.current;
      if (k === cfg.moveLeft) return 'l';
      if (k === cfg.moveRight) return 'r';
      if (k === cfg.jump) return 'j';
      if (k === cfg.down) return 'down';
      if (k === cfg.attack) return 'a';

      // Keep intuitive secondary arrow/space defaults only if the user hasn't reassigned them
      if (raw === 'ArrowLeft' && !isKeyClaimed('ArrowLeft', cfg)) return 'l';
      if (raw === 'ArrowRight' && !isKeyClaimed('ArrowRight', cfg)) return 'r';
      if ((raw === 'ArrowUp' || raw === ' ') && !isKeyClaimed(normalizeKey(raw), cfg)) return 'j';
      if (raw === 'ArrowDown' && !isKeyClaimed('ArrowDown', cfg)) return 'down';
      if ((k === 'z' || k === 'x') && !isKeyClaimed(k, cfg)) return 'a';
      return null;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

      const k = normalizeKey(e.key);
      const cfg = controlsRef.current;
      const mode = screenRef.current;

      if (
        activeCinematicRef.current ||
        showTheater3DRef.current ||
        showSanctuary3DRef.current ||
        showMusicModalRef.current ||
        showVoiceOracleRef.current
      ) {
        if (e.key === 'Escape' && showTheater3DRef.current && !activeCinematicRef.current) {
          e.preventDefault();
          handleCloseTheater3D();
        }
        return;
      }

      if (showControlsModalRef.current) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setShowControlsModal(false);
        }
        return;
      }

      if (k === cfg.mute) {
        handleToggleMute();
        return;
      }

      if (
        mode === 'CREATOR' ||
        mode === 'INTRO' ||
        mode === 'FINAL_CHOICE' ||
        mode === 'VICTORY'
      ) {
        return;
      }

      if (mode === 'DIALOGUE') {
        if (e.key === 'Escape') {
          setActiveNpc(null);
          setActiveBossDialogue(null);
          engineRef.current?.setPaused(false);
          setScreen('PLAYING');
        }
        return;
      }

      if (mode === 'ALTAR') {
        if (e.key === 'Escape') {
          setActiveAltar(null);
          setAltarInfo(null);
          engineRef.current?.setPaused(false);
          setScreen('PLAYING');
        }
        return;
      }

      if (k === cfg.menuInv || k === cfg.menuSkills || k === cfg.menuCodex) {
        e.preventDefault();
        const targetTab: MenuTab =
          k === cfg.menuInv ? 'inv' : k === cfg.menuSkills ? 'sk' : 'codex';
        if (mode === 'MENU' && menuTab === targetTab) {
          handleCloseMenu();
        } else {
          engineRef.current?.setPaused(true);
          setMenuTab(targetTab);
          setScreen('MENU');
        }
        return;
      }

      if (e.key === 'Escape' || k === cfg.pause) {
        e.preventDefault();
        if (mode === 'MENU') handleCloseMenu();
        else if (mode === 'PAUSED') handleResume();
        else if (mode === 'PLAYING') handlePause();
        return;
      }

      if (mode !== 'PLAYING') return;

      const skillKeys = [
        cfg.skill1,
        cfg.skill2,
        cfg.skill3,
        cfg.skill4,
        cfg.skill5,
        cfg.skill6,
      ];
      const skillIdx = skillKeys.indexOf(k);
      if (skillIdx >= 0) {
        e.preventDefault();
        engineRef.current?.triggerSkill(skillIdx);
        return;
      }

      if (k === cfg.potion) {
        e.preventDefault();
        engineRef.current?.triggerPotion();
        return;
      }
      if (k === cfg.interact) {
        e.preventDefault();
        engineRef.current?.triggerInteract();
        return;
      }
      if (k === cfg.parry) {
        e.preventDefault();
        engineRef.current?.triggerGuardParry();
        return;
      }
      if (k === cfg.dash || (k === 'l' && !isKeyClaimed('l', cfg))) {
        e.preventDefault();
        engineRef.current?.triggerDash();
        return;
      }

      const mapped = mapHoldKey(e.key);
      if (mapped) {
        e.preventDefault();
        engineRef.current?.setKey(mapped, true);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const mapped = mapHoldKey(e.key);
      if (mapped) {
        engineRef.current?.setKey(mapped, false);
      }
    };

    const onBlur = () => {
      engineRef.current?.setKey('l', false);
      engineRef.current?.setKey('r', false);
      engineRef.current?.setKey('j', false);
      engineRef.current?.setKey('a', false);
      engineRef.current?.setKey('down', false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [menuTab, handleCloseMenu, handleCloseTheater3D, handlePause, handleResume, handleToggleMute]);

  return (
    <main className="relative w-screen h-screen bg-[#0c0a0a] flex items-center justify-center overflow-hidden select-none">
      <div className="relative w-full h-full flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="pixelated w-full h-full max-w-[calc(100vh*16/9)] max-h-[calc(100vw*9/16)] bg-black block shadow-2xl"
          onPointerDown={(e) => {
            if (screen !== 'PLAYING') return;
            if (e.button === 2) {
              engineRef.current?.triggerGuardParry();
            } else if (e.button === 0) {
              engineRef.current?.triggerAttack();
            }
          }}
          onContextMenu={(e) => e.preventDefault()}
        />
      </div>

      {screen !== 'CREATOR' && screen !== 'INTRO' && (
        <GameHUD
          hud={hud}
          controls={controls}
          muted={muted}
          onOpenMenu={handleOpenMenu}
          onOpenSanctuary3D={handleOpenSanctuary3D}
          onOpenMusic={() => {
            if (screenRef.current === 'PLAYING') engineRef.current?.setPaused(true);
            setShowMusicModal(true);
          }}
          onOpenVoiceOracle={() => {
            if (screenRef.current === 'PLAYING') engineRef.current?.setPaused(true);
            setShowVoiceOracle(true);
          }}
          onToggleMute={handleToggleMute}
          onPause={handlePause}
          onSkillClick={(idx) => engineRef.current?.triggerSkill(idx)}
          onTouchKey={(key, down) => engineRef.current?.setKey(key, down)}
          onTouchAction={(action) => {
            const eng = engineRef.current;
            if (!eng) return;
            if (action === 'attack') eng.triggerAttack();
            else if (action === 'dash') eng.triggerDash();
            else if (action === 'guard') eng.triggerGuardParry();
            else if (action === 'potion') eng.triggerPotion();
            else if (action === 'interact') eng.triggerInteract();
          }}
        />
      )}

      {screen === 'CREATOR' && (
        <CreatorScreen
          config={creatorConfig}
          controls={controls}
          hasSave={hasSave}
          muted={muted}
          onChange={setCreatorConfig}
          onToggleMute={handleToggleMute}
          onOpenControls={() => setShowControlsModal(true)}
          onOpenSanctuary3D={handleOpenSanctuary3D}
          onOpenTheater3D={handleOpenTheater3D}
          onOpenMusic={() => setShowMusicModal(true)}
          onOpenVoiceOracle={() => setShowVoiceOracle(true)}
          onStartNew={handleStartNew}
          onContinueSave={handleContinueSave}
        />
      )}

      {screen === 'INTRO' && (
        <IntroModal
          playerName={creatorConfig.nom.trim() || 'Guts'}
          cls={creatorConfig.cls}
          onBeginJourney={handleBeginJourney}
        />
      )}

      {screen === 'DIALOGUE' && (activeNpc || activeBossDialogue) && (
        <DialogueModal
          npc={activeNpc}
          boss={activeBossDialogue}
          story={dialogueStory}
          stigma={dialogueStigma}
          playerName={hud.nom}
          playerClass={CLASES[hud.cls]?.name || 'Guerrero'}
          zoneName={hud.zoneName}
          covenantName={
            activeBossDialogue ? dialogueCovenantName : hud.activeCovenant?.name || null
          }
          bloodEclipseActive={
            activeBossDialogue ? dialogueBloodEclipse : hud.bloodEclipseActive
          }
          onChooseNpc={(npcId, choiceId) =>
            engineRef.current ? engineRef.current.resolveNpcChoice(npcId, choiceId) : ''
          }
          onSootheStigma={(npcId) =>
            engineRef.current ? engineRef.current.sootheStigmaAtNpc(npcId) : false
          }
          onChooseBossParley={(bossId, choiceId) =>
            engineRef.current ? engineRef.current.resolveBossParleyChoice(bossId, choiceId) : ''
          }
          onClose={() => {
            setActiveNpc(null);
            setActiveBossDialogue(null);
            engineRef.current?.setPaused(false);
            setScreen('PLAYING');
          }}
        />
      )}

      {screen === 'ALTAR' && activeAltar && altarInfo && (
        <AltarModal
          altar={activeAltar}
          info={altarInfo}
          hud={hud}
          onOffer={(altarId, rewardKind, sacrificeType) =>
            engineRef.current
              ? engineRef.current.performAltarRitual(altarId, rewardKind, sacrificeType)
              : { ok: false, message: 'Motor no disponible.' }
          }
          onClose={() => {
            setActiveAltar(null);
            setAltarInfo(null);
            engineRef.current?.setPaused(false);
            setScreen('PLAYING');
          }}
        />
      )}

      {screen === 'MENU' && (
        <GameMenuModal
          tab={menuTab}
          hud={hud}
          controls={controls}
          onSelectTab={setMenuTab}
          onClose={handleCloseMenu}
          onEquip={(idx) => engineRef.current?.equipItem(idx)}
          onSell={(idx) => engineRef.current?.sellItem(idx)}
          onToggleRelic={(id) => engineRef.current?.toggleRelic(id)}
          onLearnSkill={(id) => engineRef.current?.learnSkill(id)}
          onBuy={(k, idx) => engineRef.current?.buyFromSmith(k, idx)}
          onFastTravel={(bonId) => engineRef.current?.fastTravelBonfire(bonId)}
          onUpdateControls={handleUpdateControls}
          onOpenTheater3D={handleOpenTheater3D}
        />
      )}

      {screen === 'PAUSED' && (
        <PauseModal
          playerName={hud.nom}
          level={hud.lv}
          zoneName={hud.zoneName}
          onResume={handleResume}
          onOpenControls={() => setShowControlsModal(true)}
          onRestart={handleStartNew}
          onExitToCreator={handleExitToCreator}
        />
      )}

      {showControlsModal && (
        <ControlsModal
          controls={controls}
          onUpdateControls={handleUpdateControls}
          onClose={() => setShowControlsModal(false)}
        />
      )}

      {showMusicModal && (
        <MusicOcarinaModal
          inGameplay={screen !== 'CREATOR' && screen !== 'INTRO'}
          onBlessing={(songId) =>
            engineRef.current
              ? engineRef.current.applyOcarinaBlessing(songId)
              : 'Melodía entonada.'
          }
          onClose={() => {
            setShowMusicModal(false);
            if (screenRef.current === 'PLAYING') {
              engineRef.current?.setPaused(false);
            }
          }}
        />
      )}

      {showVoiceOracle && (
        <VoiceOracleModal
          playerName={screen === 'CREATOR' ? creatorConfig.nom.trim() || 'Errante' : hud.nom}
          zoneName={screen === 'CREATOR' ? 'Santuario Inicial' : hud.zoneName}
          stigma={screen === 'CREATOR' ? 0 : hud.stigma}
          onClose={() => {
            setShowVoiceOracle(false);
            if (screenRef.current === 'PLAYING') {
              engineRef.current?.setPaused(false);
            }
          }}
        />
      )}

      {showSanctuary3D && (() => {
        const rarity = hud.eq?.w?.r ?? 1;
        const finishMap: Record<number, SteelFinishId> = {
          1: 'iron',
          2: 'tempered',
          3: 'crimson',
          4: 'dawn',
        };
        const initialFinish = screen === 'CREATOR' ? 'iron' : finishMap[rarity] || 'iron';
        const initialStigma = screen === 'CREATOR' ? 0 : hud.stigma;
        return (
          <Sanctuary3DView
            initialFinish={initialFinish}
            initialStigma={initialStigma}
            onClose={handleCloseSanctuary3D}
          />
        );
      })()}

      {showTheater3D && !activeCinematic && (
        <Theater3DModal
          unlockedIds={Array.from(
            new Set([...unlockedCinematics, ...hud.story.unlockedCinematics])
          )}
          onPlayCinematic={(id) => {
            cinematicSourceRef.current = 'theater';
            setActiveCinematic(id);
          }}
          onClose={handleCloseTheater3D}
        />
      )}

      {activeCinematic && (
        <Cinematic3DModal
          cinematicId={activeCinematic}
          onFinish={handleFinishCinematic}
        />
      )}

      {(screen === 'FINAL_CHOICE' || screen === 'VICTORY') && (
        <VictoryModal
          mode={screen}
          playerName={victoryName || hud.nom}
          story={finalStory}
          chosenEnding={chosenEnding}
          onSelectEnding={(ending) => {
            setChosenEnding(ending);
            setScreen('VICTORY');
          }}
          onContinueExploring={() => {
            engineRef.current?.setPaused(false);
            setScreen('PLAYING');
          }}
          onNewGame={() => {
            engineRef.current?.setPaused(true);
            setScreen('CREATOR');
          }}
        />
      )}
    </main>
  );
}

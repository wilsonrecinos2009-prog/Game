import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { eclipseAudio } from '../audio/eclipseAudio';
import { CinematicId } from '../game/types';
import { buildCinematicStage, getCinematicMeta } from '../game3d/cinematics';
import { createSanctuaryMaterials } from '../game3d/materials';
import { createSanctuaryTextures } from '../game3d/textures';

interface Cinematic3DModalProps {
  cinematicId: CinematicId;
  onFinish: () => void;
}

// Pre-allocated scratch helpers outside the render loop (zero GC per frame)
const _camPos = new THREE.Vector3();
const _lookPos = new THREE.Vector3();
const _vec3 = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _scaleVec = new THREE.Vector3(1, 1, 1);
const _mat4 = new THREE.Matrix4();
const _emberWarm = new THREE.Color(0xff8432);
const _emberCrimson = new THREE.Color(0xd92434);
const _emberColor = new THREE.Color();

export function Cinematic3DModal({ cinematicId, onFinish }: Cinematic3DModalProps) {
  const meta = getCinematicMeta(cinematicId);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [paused, setPaused] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [contextLost, setContextLost] = useState(false);

  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const elapsedRef = useRef(0);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    const tone: 'ominous' | 'cathedral' | 'eclipse' =
      cinematicId === 'cathedral_arrival' || cinematicId === 'vespera_intro'
        ? 'cathedral'
        : cinematicId === 'malakor_intro'
          ? 'eclipse'
          : 'ominous';
    eclipseAudio.playCinematicChord(tone);
  }, [cinematicId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onFinishRef.current();
      } else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(meta.bgHex);
    scene.fog = new THREE.FogExp2(meta.bgHex, meta.fogDensity);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 160);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const keyLight = new THREE.DirectionalLight(meta.keyLightHex, 2.8);
    keyLight.position.set(5, 8.5, 5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const hemiFill = new THREE.HemisphereLight(0x6e86aa, 0x261513, 1.1);
    scene.add(hemiFill);

    const rimLight = new THREE.DirectionalLight(meta.rimLightHex, 1.6);
    rimLight.position.set(-5.5, 4.2, -6);
    scene.add(rimLight);

    const emberLight = new THREE.PointLight(0xff722c, 2.1, 12, 1.5);
    emberLight.position.set(0, 1.4, 0.8);
    scene.add(emberLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createSanctuaryTextures(maxAniso);
    const materials = createSanctuaryMaterials(textures, isSoftwareGl);
    materials.applyFinish(meta.isBossEntry ? 'crimson' : 'tempered');
    materials.applyStigma(meta.isBossEntry ? 0.55 : 0.2);

    const extraMaterials: THREE.Material[] = [];
    const stage = buildCinematicStage(cinematicId, materials, textures, extraMaterials);
    scene.add(stage.group);

    const camCurve = new THREE.CatmullRomCurve3(
      meta.cameraPoints.map((p) => new THREE.Vector3(p[0], p[1], p[2]))
    );
    const lookCurve = new THREE.CatmullRomCurve3(
      meta.lookPoints.map((p) => new THREE.Vector3(p[0], p[1], p[2]))
    );

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, entry.contentRect.width);
        const h = Math.max(1, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let uiSyncAccum = 0;
    elapsedRef.current = 0;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!pausedRef.current) {
        elapsedRef.current += dt;
        uiSyncAccum += dt;
        if (uiSyncAccum >= 0.08) {
          uiSyncAccum = 0;
          setElapsedSec(elapsedRef.current);
        }
        if (elapsedRef.current >= meta.durationSec) {
          disposed = true;
          onFinishRef.current();
          return;
        }
      }

      const t = elapsedRef.current;
      const u = THREE.MathUtils.clamp(t / Math.max(0.1, meta.durationSec), 0, 1);
      const easedU = u * u * (3 - 2 * u);

      camCurve.getPoint(easedU, _camPos);
      lookCurve.getPoint(easedU, _lookPos);
      camera.position.copy(_camPos);
      camera.lookAt(_lookPos);

      // Animate procedural diorama props
      for (let i = 0; i < stage.gears.length; i++) {
        stage.gears[i].rotation.z = t * (i % 2 === 0 ? 0.28 : -0.36);
      }
      if (stage.pendulum) {
        stage.pendulum.rotation.z = Math.sin(t * 2.1) * 0.42;
      }
      if (stage.ringOuter) {
        stage.ringOuter.rotation.z = t * 0.42;
      }
      if (stage.ringInner) {
        stage.ringInner.rotation.y = -t * 0.72;
      }
      if (stage.crystal) {
        stage.crystal.rotation.y = t * 0.65;
        stage.crystal.position.y = 1.72 + Math.sin(t * 1.9) * 0.06;
      }
      if (stage.satellites) {
        for (let i = 0; i < stage.satellites.length; i++) {
          const sat = stage.satellites[i];
          const ang = t * 0.75 + (i / stage.satellites.length) * Math.PI * 2;
          sat.position.set(Math.cos(ang) * 0.92, 1.72 + Math.sin(t * 2.2 + i) * 0.08, Math.sin(ang) * 0.92);
          sat.rotation.y = -ang;
        }
      }
      if (stage.kaelUpper) {
        stage.kaelUpper.position.y = 1.08 + Math.sin(t * 1.9) * 0.02;
      }
      if (stage.kaelSword) {
        stage.kaelSword.rotation.z = 0.56 + Math.sin(t * 1.8) * 0.03;
      }
      if (stage.kaelCape) {
        stage.kaelCape.rotation.x = 0.22 + Math.sin(t * 2.5) * 0.05;
      }

      // Embers rising around stage
      const seeds = stage.emberSeeds;
      for (let i = 0; i < seeds.length; i++) {
        const s = seeds[i];
        const y = (s.y + t * s.speed) % 5.4;
        _vec3.set(s.x + Math.sin(t * 1.3 + s.phase) * 0.22, y, s.z + Math.cos(t * 1.1 + s.phase) * 0.22);
        _quat.setFromAxisAngle(_upVec, t + s.phase);
        _scaleVec.setScalar(Math.max(0.15, s.scale * (1 - y / 5.8)));
        _mat4.compose(_vec3, _quat, _scaleVec);
        stage.embersMesh.setMatrixAt(i, _mat4);
        _emberColor.copy(_emberWarm).lerp(_emberCrimson, meta.isBossEntry ? 0.6 : 0.25);
        stage.embersMesh.setColorAt(i, _emberColor);
      }
      stage.embersMesh.instanceMatrix.needsUpdate = true;
      if (stage.embersMesh.instanceColor) stage.embersMesh.instanceColor.needsUpdate = true;

      emberLight.intensity = 1.8 + Math.sin(t * 4.5) * 0.4;
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    if (isSoftwareGl) tick();
    else frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      stage.dispose();
      extraMaterials.forEach((m) => m.dispose());
      materials.dispose();
      textures.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [cinematicId, meta]);

  const activeSubtitle = meta.subtitles.find(
    (s) => elapsedSec >= s.startSec && elapsedSec <= s.endSec
  );
  const progressPct = Math.min(100, Math.round((elapsedSec / Math.max(0.1, meta.durationSec)) * 100));

  return (
    <div className="fixed inset-0 z-50 bg-[#080506] select-none overflow-hidden">
      <div ref={mountRef} className="fixed inset-0" />

      {/* Letterbox Cinema Bars (solid background, zero backdrop-blur over WebGL) */}
      <div className="fixed top-0 inset-x-0 h-14 bg-[#080506]/92 border-b border-[#2c1c1a] px-4 sm:px-6 flex items-center justify-between gap-4 z-10">
        <div className="min-w-0">
          <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#c2a05a]">
            {meta.zoneLabel} · Crónica 3D
          </p>
          <h2 className="font-display text-base sm:text-lg font-bold text-[#f3e6db] truncate">
            {meta.title}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              elapsedRef.current = 0;
              setElapsedSec(0);
            }}
            title="Reiniciar"
            className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#3d2927] bg-[#160f10] hover:border-[#c2a05a] text-xs font-semibold text-[#e6d7cb] flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="min-h-[34px] px-3 py-1 rounded-lg border border-[#3d2927] bg-[#160f10] hover:border-[#c2a05a] text-xs font-semibold text-[#e6d7cb] flex items-center gap-1.5"
          >
            {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{paused ? 'Reanudar' : 'Pausar'}</span>
          </button>

          <button
            type="button"
            onClick={onFinish}
            className="min-h-[34px] px-3.5 py-1 rounded-lg border border-[#a31616] bg-[#360d0f] hover:bg-[#4e1316] text-xs font-semibold text-[#f8ebe4] flex items-center gap-1.5"
          >
            <span>Saltar (Esc)</span>
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {contextLost && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-[#080506]/95">
          <p className="text-sm text-[#e6d7cb]">Restaurando contexto gráfico 3D...</p>
        </div>
      )}

      {/* Bottom Subtitle & Progress Letterbox Bar */}
      <div className="fixed bottom-0 inset-x-0 bg-[#080506]/92 border-t border-[#2c1c1a] px-4 sm:px-8 py-4 z-10 flex flex-col items-center">
        <div className="min-h-[52px] flex flex-col items-center justify-center text-center max-w-2xl">
          {activeSubtitle ? (
            <>
              {activeSubtitle.speaker && (
                <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#c2a05a] mb-0.5">
                  {activeSubtitle.speaker}
                </p>
              )}
              <p className="text-sm sm:text-base text-[#f3eae1] leading-snug">
                {activeSubtitle.text}
              </p>
            </>
          ) : (
            <p className="text-xs italic text-[#9a887d]">{meta.subtitle}</p>
          )}
        </div>

        <div className="w-full max-w-2xl mt-2.5 h-1 rounded-full bg-[#241616] overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#a31616] to-[#c2a05a] transition-all duration-100"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </div>
  );
}

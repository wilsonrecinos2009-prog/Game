import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, RotateCw, X } from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createSanctuaryMaterials,
  STEEL_FINISHES,
  SteelFinishId,
} from '../game3d/materials';
import {
  buildAshClearingEnvironment,
  buildBonfireExhibit,
  buildKaelExhibit,
  buildRelicExhibit,
  buildWeaponExhibit,
  BuiltExhibit,
  SANCTUARY_EXHIBITS,
  SanctuaryExhibitId,
} from '../game3d/models';
import { createSanctuaryTextures } from '../game3d/textures';

export type CameraPresetId = 'general' | 'detail' | 'low';

interface Sanctuary3DViewProps {
  initialFinish?: SteelFinishId;
  initialStigma?: number;
  onClose: () => void;
}

// Pre-allocated scratch helpers at module scope (zero GC inside animation loop)
const _vec3 = new THREE.Vector3();
const _targetVec = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _targetGoal = new THREE.Vector3();
const _scaleVec = new THREE.Vector3(1, 1, 1);
const _quat = new THREE.Quaternion();
const _mat4 = new THREE.Matrix4();
const _baseBgColor = new THREE.Color(0x120c0e);
const _stigmaBgColor = new THREE.Color(0x270a0f);
const _activeBgColor = new THREE.Color(0x120c0e);
const _emberWarm = new THREE.Color(0xff7728);
const _emberCrimson = new THREE.Color(0xd92638);
const _emberColor = new THREE.Color();

export function Sanctuary3DView({
  initialFinish = 'iron',
  initialStigma = 0,
  onClose,
}: Sanctuary3DViewProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [exhibitId, setExhibitId] = useState<SanctuaryExhibitId>('weapon');
  const [finishId, setFinishId] = useState<SteelFinishId>(initialFinish);
  const [explodedPct, setExplodedPct] = useState<number>(0);
  const [stigmaPct, setStigmaPct] = useState<number>(() =>
    Math.max(0, Math.min(100, Math.round(initialStigma)))
  );
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('general');
  const [autoOrbit, setAutoOrbit] = useState<boolean>(true);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);

  // Mutable refs synced from React state so WebGL mounts once and never resets
  const exhibitRef = useRef<SanctuaryExhibitId>(exhibitId);
  const finishRef = useRef<SteelFinishId>(finishId);
  const explodedRef = useRef<number>(explodedPct / 100);
  const stigmaRef = useRef<number>(stigmaPct / 100);
  const presetRef = useRef<CameraPresetId>(cameraPreset);
  const autoOrbitRef = useRef<boolean>(autoOrbit);
  const transitionActiveRef = useRef<boolean>(true);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  exhibitRef.current = exhibitId;
  finishRef.current = finishId;
  explodedRef.current = explodedPct / 100;
  stigmaRef.current = stigmaPct / 100;
  presetRef.current = cameraPreset;
  autoOrbitRef.current = autoOrbit;

  const triggerCameraGoal = (nextExhibit: SanctuaryExhibitId, nextPreset: CameraPresetId) => {
    const meta = SANCTUARY_EXHIBITS.find((e) => e.id === nextExhibit) || SANCTUARY_EXHIBITS[0];
    const coords = meta.cameraPreset[nextPreset];
    _camGoal.set(coords[0], coords[1], coords[2]);
    _targetGoal.set(0, meta.cameraPreset.targetY, 0);
    transitionActiveRef.current = true;
  };

  useEffect(() => {
    triggerCameraGoal(exhibitId, cameraPreset);
  }, [exhibitId, cameraPreset]);

  // Keyboard shortcuts: H toggles dock, Escape closes sanctuary
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
      } else if (e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Stable WebGL2 lifecycle mounted once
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

    const scene = new THREE.Scene();
    scene.background = _activeBgColor.copy(_baseBgColor);
    scene.fog = new THREE.FogExp2(_activeBgColor.getHex(), 0.032);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 160);
    const initialMeta = SANCTUARY_EXHIBITS[0];
    camera.position.set(
      initialMeta.cameraPreset.general[0],
      initialMeta.cameraPreset.general[1],
      initialMeta.cameraPreset.general[2]
    );

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 3-point studio + atmospheric clearing lighting rig (<= 3 shadow casters)
    const keyLight = new THREE.DirectionalLight(0xffdfb8, 2.75);
    keyLight.position.set(5, 8.5, 5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.camera.left = -6;
    keyLight.shadow.camera.right = 6;
    keyLight.shadow.camera.top = 6;
    keyLight.shadow.camera.bottom = -6;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const hemiFill = new THREE.HemisphereLight(0x6e86aa, 0x261513, 1.1);
    scene.add(hemiFill);

    const rimLight = new THREE.DirectionalLight(0xd93838, 1.35);
    rimLight.position.set(-5.5, 4.2, -6);
    scene.add(rimLight);

    const emberPoint = new THREE.PointLight(0xff722c, 2.2, 11, 1.5);
    emberPoint.position.set(0, 1.25, 0.65);
    scene.add(emberPoint);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, initialMeta.cameraPreset.targetY, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.autoRotate = !isSoftwareGl && autoOrbitRef.current;
    controls.autoRotateSpeed = 0.85;
    controls.minPolarAngle = 0.15;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minDistance = 1.6;
    controls.maxDistance = 12;
    controls.enablePan = false;
    controls.update();

    const onControlsStart = () => {
      transitionActiveRef.current = false;
    };
    controls.addEventListener('start', onControlsStart);

    // Procedural textures, materials, environment & exhibits (zero 404s)
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createSanctuaryTextures(maxAniso);
    const materials = createSanctuaryMaterials(textures, isSoftwareGl);
    const extraMaterials: THREE.Material[] = [];

    const environment = buildAshClearingEnvironment(materials);
    scene.add(environment.group);

    const exhibits: Record<SanctuaryExhibitId, BuiltExhibit> = {
      weapon: buildWeaponExhibit(materials, textures, extraMaterials),
      bonfire: buildBonfireExhibit(materials, textures, extraMaterials),
      kael: buildKaelExhibit(materials, textures, extraMaterials),
      relic: buildRelicExhibit(materials, textures, extraMaterials),
    };

    (Object.keys(exhibits) as SanctuaryExhibitId[]).forEach((key) => {
      exhibits[key].group.visible = key === exhibitRef.current;
      scene.add(exhibits[key].group);
    });

    let lastFinish = finishRef.current;
    let lastStigma = -1;
    let lastExhibit = exhibitRef.current;
    let explodedCurrent = explodedRef.current;

    materials.applyFinish(lastFinish);
    materials.applyStigma(stigmaRef.current);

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
    let elapsed = 0;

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
      elapsed += dt;

      // Sync active exhibit visibility
      const activeId = exhibitRef.current;
      if (activeId !== lastExhibit) {
        exhibits[lastExhibit].group.visible = false;
        exhibits[activeId].group.visible = true;
        lastExhibit = activeId;
      }

      // Sync steel finish
      if (finishRef.current !== lastFinish) {
        lastFinish = finishRef.current;
        materials.applyFinish(lastFinish);
      }

      // Sync stigma & atmospheric fog/horizon color
      const targetStigma = stigmaRef.current;
      if (Math.abs(targetStigma - lastStigma) > 0.002) {
        lastStigma = targetStigma;
        materials.applyStigma(targetStigma);
        _activeBgColor.copy(_baseBgColor).lerp(_stigmaBgColor, targetStigma * 0.85);
        (scene.background as THREE.Color).copy(_activeBgColor);
        if (scene.fog) {
          scene.fog.color.copy(_activeBgColor);
        }
      }

      // Smoothly interpolate exploded-view separation
      explodedCurrent = THREE.MathUtils.damp(explodedCurrent, explodedRef.current, 7, dt);
      const activeExhibit = exhibits[activeId];
      for (let i = 0; i < activeExhibit.parts.length; i++) {
        const part = activeExhibit.parts[i];
        const basePos = part.userData.basePos as THREE.Vector3 | undefined;
        const expDir = part.userData.explodeDir as THREE.Vector3 | undefined;
        if (basePos && expDir) {
          part.position.copy(basePos).addScaledVector(expDir, explodedCurrent);
        }
      }

      // Subtle living exhibit animations
      const nodes = activeExhibit.animatedNodes;
      if (nodes.bonfireEmbers) {
        emberPoint.intensity = 2.0 + Math.sin(elapsed * 5.2) * 0.45 + targetStigma * 1.1;
      } else {
        emberPoint.intensity = 1.4 + targetStigma * 1.6;
      }
      emberPoint.color.copy(_emberWarm).lerp(_emberCrimson, targetStigma);

      if (nodes.ringOuter) {
        nodes.ringOuter.rotation.z = elapsed * (0.45 + targetStigma * 0.65);
        nodes.ringOuter.rotation.x = Math.PI * 0.42 + Math.sin(elapsed * 0.8) * 0.08;
      }
      if (nodes.ringInner) {
        nodes.ringInner.rotation.y = elapsed * -0.75;
        nodes.ringInner.rotation.z = Math.cos(elapsed * 0.9) * 0.35;
      }
      if (nodes.crystal) {
        nodes.crystal.rotation.y = elapsed * 0.6;
        nodes.crystal.position.y = 1.72 + Math.sin(elapsed * 1.9) * 0.06;
      }
      if (nodes.satellites) {
        for (let i = 0; i < nodes.satellites.length; i++) {
          const sat = nodes.satellites[i];
          const basePos = sat.userData.basePos as THREE.Vector3;
          const expDir = sat.userData.explodeDir as THREE.Vector3;
          const orbitAng = elapsed * (0.65 + targetStigma * 0.5) + (i / 4) * Math.PI * 2;
          const rad = 0.92 + explodedCurrent * 0.55;
          sat.position.set(
            Math.cos(orbitAng) * rad,
            basePos.y + expDir.y * explodedCurrent + Math.sin(elapsed * 2.2 + i) * 0.08,
            Math.sin(orbitAng) * rad
          );
          sat.rotation.y = -orbitAng;
        }
      }
      if (nodes.kaelUpper) {
        const breath = Math.sin(elapsed * 1.8) * 0.02;
        const basePos = nodes.kaelUpper.position;
        basePos.y = 1.05 + breath;
      }
      if (nodes.kaelSword) {
        nodes.kaelSword.rotation.z = 0.62 + Math.sin(elapsed * 1.8) * 0.025;
      }
      if (nodes.kaelCape) {
        nodes.kaelCape.rotation.x = 0.22 + Math.sin(elapsed * 2.4) * 0.045;
      }

      // Rising ember/ash instanced motes (zero GC)
      const seeds = environment.emberSeeds;
      for (let i = 0; i < seeds.length; i++) {
        const seed = seeds[i];
        const y = ((seed.y + elapsed * seed.speed) % 5.4);
        const swayX = seed.x + Math.sin(elapsed * 1.4 + seed.phase) * 0.24;
        const swayZ = seed.z + Math.cos(elapsed * 1.1 + seed.phase) * 0.24;
        _vec3.set(swayX, y, swayZ);
        _quat.setFromAxisAngle(_targetVec.set(0, 1, 0), elapsed + seed.phase);
        const fadeScale = seed.scale * (1 - y / 5.8);
        _scaleVec.setScalar(Math.max(0.15, fadeScale));
        _mat4.compose(_vec3, _quat, _scaleVec);
        environment.embersMesh.setMatrixAt(i, _mat4);
        _emberColor.copy(_emberWarm).lerp(_emberCrimson, (i % 3) * 0.35 + targetStigma * 0.4);
        environment.embersMesh.setColorAt(i, _emberColor);
      }
      environment.embersMesh.instanceMatrix.needsUpdate = true;
      if (environment.embersMesh.instanceColor) {
        environment.embersMesh.instanceColor.needsUpdate = true;
      }

      // Smooth damped camera preset transitions
      if (transitionActiveRef.current) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, 5.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, 5.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, 5.5, dt);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetGoal.x, 6.5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetGoal.y, 6.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetGoal.z, 6.5, dt);

        if (
          camera.position.distanceTo(_camGoal) < 0.025 &&
          controls.target.distanceTo(_targetGoal) < 0.025
        ) {
          transitionActiveRef.current = false;
        }
      }

      controls.autoRotate = !isSoftwareGl && autoOrbitRef.current && !transitionActiveRef.current;
      controls.update();

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    if (isSoftwareGl) {
      tick();
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.dispose();

      (Object.values(exhibits) as BuiltExhibit[]).forEach((ex) => {
        ex.geometries.forEach((g) => g.dispose());
      });
      extraMaterials.forEach((m) => m.dispose());
      environment.dispose();
      materials.dispose();
      textures.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const currentMeta =
    SANCTUARY_EXHIBITS.find((e) => e.id === exhibitId) || SANCTUARY_EXHIBITS[0];

  return (
    <div className="fixed inset-0 z-40 bg-[#0d0809] select-none overflow-hidden">
      {/* Dedicated isolated WebGL canvas mount */}
      <div ref={mountRef} className="fixed inset-0" />

      {/* Minimal Top-Left Exhibit Title & Top-Right Return (no backdrop-filter over WebGL) */}
      <div className="fixed top-4 left-4 right-4 z-10 pointer-events-none flex items-start justify-between gap-4">
        <div className="pointer-events-auto rounded-xl border border-[#3d2927] bg-[#100a0b]/92 px-4 py-2.5 max-w-md shadow-xl">
          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#c2a05a]">
            Santuario 3D del Eclipse
          </p>
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#f4e8de] leading-tight mt-0.5">
            {currentMeta.title}
          </h2>
          <p className="text-xs text-[#ad9b90] mt-0.5">{currentMeta.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="pointer-events-auto min-h-[40px] px-3.5 py-2 rounded-xl border border-[#4a302d] bg-[#120b0c]/92 hover:border-[#c2a05a] text-xs font-semibold text-[#efe4da] flex items-center gap-1.5 shadow-xl transition-colors"
        >
          <X className="w-4 h-4" />
          <span>Volver (Esc)</span>
        </button>
      </div>

      {/* Collapsible Unified Bottom Control Dock */}
      <div
        className={`fixed left-1/2 -translate-x-1/2 z-10 transition-transform duration-300 ease-out ${
          dockCollapsed ? 'translate-y-[calc(100%+24px)]' : 'translate-y-0'
        }`}
        style={{ bottom: '20px', width: 'min(940px, 94vw)' }}
      >
        {/* Collapse / Expand Tab */}
        <div className="flex justify-center mb-1.5">
          <button
            type="button"
            onClick={() => setDockCollapsed((prev) => !prev)}
            className="px-3.5 py-1 rounded-t-lg border border-b-0 border-[#3d2927] bg-[#120b0c]/92 text-[11px] font-semibold text-[#d9c8bc] hover:text-[#f8e7c2] flex items-center gap-1.5 transition-colors"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Mostrar controles (H)</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Ocultar (H)</span>
              </>
            )}
          </button>
        </div>

        {/* Main Glass-Free Solid Dock Surface */}
        <div className="rounded-2xl border border-[#3d2927] bg-[#100a0b]/94 px-4 py-3 shadow-2xl space-y-2.5">
          {/* Row 1: Exhibit Switcher + Camera Views */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#2a1d1c]">
            <div className="flex flex-wrap items-center gap-1.5">
              {SANCTUARY_EXHIBITS.map((ex) => {
                const active = exhibitId === ex.id;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setExhibitId(ex.id)}
                    className={`min-h-[32px] px-3 py-1 rounded-lg border text-xs font-semibold transition-colors ${
                      active
                        ? 'border-[#c2a05a] bg-[#2a1f13] text-[#f7e5be]'
                        : 'border-[#332422] bg-[#181111] text-[#b9a89d] hover:border-[#6e4842]'
                    }`}
                  >
                    {ex.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['general', 'General'],
                  ['detail', 'Detalle'],
                  ['low', 'Contrapicado'],
                ] as const
              ).map(([id, label]) => {
                const active = cameraPreset === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setCameraPreset(id);
                      triggerCameraGoal(exhibitId, id);
                    }}
                    className={`min-h-[30px] px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors ${
                      active
                        ? 'border-[#c2a05a] bg-[#241b11] text-[#f0dab0]'
                        : 'border-[#302220] bg-[#171010] text-[#aa998f] hover:border-[#63433d]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setAutoOrbit((prev) => !prev)}
                className={`min-h-[30px] px-2.5 py-1 rounded-md border text-[11px] font-medium flex items-center gap-1 transition-colors ${
                  autoOrbit
                    ? 'border-[#b83232] bg-[#2a1214] text-[#f5d0d0]'
                    : 'border-[#302220] bg-[#171010] text-[#aa998f] hover:border-[#63433d]'
                }`}
              >
                <RotateCw className="w-3 h-3" />
                <span>Órbita</span>
              </button>
            </div>
          </div>

          {/* Row 2: Finishes + Exploded View + Stigma */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            {/* Steel Finishes */}
            <div className="md:col-span-5 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#9f8d82] mr-1">Forja:</span>
              {STEEL_FINISHES.map((fin) => {
                const active = finishId === fin.id;
                return (
                  <button
                    key={fin.id}
                    type="button"
                    onClick={() => setFinishId(fin.id)}
                    className={`min-h-[30px] px-2 py-1 rounded-md border text-[11px] font-medium flex items-center gap-1.5 transition-colors ${
                      active
                        ? 'border-[#c2a05a] bg-[#271d12] text-[#f7e5be]'
                        : 'border-[#302220] bg-[#171010] text-[#b4a398] hover:border-[#63433d]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-xs border border-black/50 shrink-0"
                      style={{ backgroundColor: fin.swatch }}
                    />
                    <span>{fin.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Exploded View Slider */}
            <label className="md:col-span-3 flex items-center gap-2 text-[11px] text-[#cbbab0]">
              <span className="shrink-0 font-medium">Despiece</span>
              <input
                type="range"
                min={0}
                max={100}
                value={explodedPct}
                onChange={(e) => setExplodedPct(Number(e.target.value))}
                className="w-full accent-[#c2a05a] cursor-pointer"
              />
              <span className="font-mono tabular-nums w-8 text-right text-[#e9d5b0]">
                {explodedPct}%
              </span>
            </label>

            {/* Stigma Slider */}
            <label className="md:col-span-4 flex items-center gap-2 text-[11px] text-[#cbbab0]">
              <span className="shrink-0 font-medium text-[#e07078]">Estigma</span>
              <input
                type="range"
                min={0}
                max={100}
                value={stigmaPct}
                onChange={(e) => setStigmaPct(Number(e.target.value))}
                className="w-full accent-[#c92836] cursor-pointer"
              />
              <span className="font-mono tabular-nums w-8 text-right text-[#f2a0a6]">
                {stigmaPct}%
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* Floating Re-open Pill when Dock is Collapsed (outside slide container so it stays visible) */}
      {dockCollapsed && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-10">
          <button
            type="button"
            onClick={() => setDockCollapsed(false)}
            className="px-4 py-1.5 rounded-lg border border-[#4a302d] bg-[#120b0c]/92 text-xs font-semibold text-[#ebd6b5] hover:border-[#c2a05a] flex items-center gap-1.5 shadow-xl transition-colors"
          >
            <ChevronUp className="w-3.5 h-3.5" />
            <span>Mostrar controles (H)</span>
          </button>
        </div>
      )}
    </div>
  );
}

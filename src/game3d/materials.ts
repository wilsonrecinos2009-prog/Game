import * as THREE from 'three';
import { SanctuaryTextureSet } from './textures';

export type SteelFinishId = 'iron' | 'tempered' | 'crimson' | 'dawn';

export interface SteelFinishPreset {
  id: SteelFinishId;
  label: string;
  swatch: string;
  bladeColor: number;
  edgeColor: number;
  metalness: number;
  roughness: number;
  clearcoat: number;
}

export const STEEL_FINISHES: SteelFinishPreset[] = [
  {
    id: 'iron',
    label: 'Hierro Negro',
    swatch: '#596169',
    bladeColor: 0x5c646d,
    edgeColor: 0x9aa4ac,
    metalness: 0.9,
    roughness: 0.28,
    clearcoat: 0.2,
  },
  {
    id: 'tempered',
    label: 'Acero Templado',
    swatch: '#a8c2d8',
    bladeColor: 0xb7cadc,
    edgeColor: 0xe6f0f8,
    metalness: 0.94,
    roughness: 0.16,
    clearcoat: 0.5,
  },
  {
    id: 'crimson',
    label: 'Forja Carmesí',
    swatch: '#b82834',
    bladeColor: 0x98202c,
    edgeColor: 0xe85a5a,
    metalness: 0.88,
    roughness: 0.22,
    clearcoat: 0.85,
  },
  {
    id: 'dawn',
    label: 'Oro del Alba',
    swatch: '#d2ae66',
    bladeColor: 0xc8a45a,
    edgeColor: 0xffe4a0,
    metalness: 0.95,
    roughness: 0.18,
    clearcoat: 0.6,
  },
];

export interface SanctuaryMaterials {
  blade: THREE.MeshPhysicalMaterial;
  edgeHighlight: THREE.MeshPhysicalMaterial;
  goldTrim: THREE.MeshStandardMaterial;
  darkIron: THREE.MeshStandardMaterial;
  leatherGrip: THREE.MeshStandardMaterial;
  basalt: THREE.MeshStandardMaterial;
  crimsonCloth: THREE.MeshStandardMaterial;
  emberCore: THREE.MeshStandardMaterial;
  charredWood: THREE.MeshStandardMaterial;
  eclipseCrystal: THREE.MeshPhysicalMaterial;
  visorGlow: THREE.MeshStandardMaterial;
  ashGround: THREE.MeshStandardMaterial;
  applyFinish: (id: SteelFinishId) => void;
  applyStigma: (stigma01: number) => void;
  dispose: () => void;
}

export function createSanctuaryMaterials(
  textures: SanctuaryTextureSet,
  isSoftwareGl: boolean
): SanctuaryMaterials {
  const blade = new THREE.MeshPhysicalMaterial({
    color: 0x5c646d,
    metalness: 0.9,
    roughness: 0.28,
    bumpMap: textures.steelGrainBump,
    bumpScale: 0.015,
    anisotropy: 0.8,
    clearcoat: 0.2,
    clearcoatRoughness: 0.22,
  });

  const edgeHighlight = new THREE.MeshPhysicalMaterial({
    color: 0x9aa4ac,
    metalness: 0.95,
    roughness: 0.14,
    anisotropy: 0.85,
    clearcoat: 0.55,
    clearcoatRoughness: 0.14,
  });

  const goldTrim = new THREE.MeshStandardMaterial({
    color: 0xc2a05a,
    metalness: 0.9,
    roughness: 0.26,
    bumpMap: textures.steelGrainBump,
    bumpScale: 0.008,
  });

  const darkIron = new THREE.MeshStandardMaterial({
    color: 0x262930,
    metalness: 0.82,
    roughness: 0.44,
    bumpMap: textures.steelGrainBump,
    bumpScale: 0.012,
  });

  // High roughness contrast (>= 0.55 difference vs polished steel)
  const leatherGrip = new THREE.MeshStandardMaterial({
    color: 0x3f271b,
    metalness: 0.04,
    roughness: 0.84,
    bumpMap: textures.woodCharBump,
    bumpScale: 0.012,
  });

  const basalt = new THREE.MeshStandardMaterial({
    color: 0x353137,
    map: textures.basaltColor,
    bumpMap: textures.basaltBump,
    bumpScale: 0.035,
    metalness: 0.08,
    roughness: 0.88,
  });

  const crimsonCloth = new THREE.MeshStandardMaterial({
    color: 0x6c141c,
    metalness: 0.05,
    roughness: 0.82,
    side: THREE.DoubleSide,
  });

  const emberCore = new THREE.MeshStandardMaterial({
    color: 0x3a140c,
    emissive: 0xe64816,
    emissiveIntensity: 2.2,
    metalness: 0.1,
    roughness: 0.72,
  });

  const charredWood = new THREE.MeshStandardMaterial({
    color: 0x2d1e18,
    map: textures.woodCharColor,
    bumpMap: textures.woodCharBump,
    bumpScale: 0.025,
    metalness: 0.04,
    roughness: 0.9,
  });

  const eclipseCrystal = new THREE.MeshPhysicalMaterial({
    color: 0xd92638,
    emissive: 0x42060c,
    emissiveIntensity: 0.55,
    metalness: 0.06,
    roughness: 0.08,
    transmission: isSoftwareGl ? 0 : 0.88,
    transparent: true,
    opacity: isSoftwareGl ? 0.55 : 1,
    ior: 1.78,
    thickness: 1.2,
    attenuationColor: new THREE.Color(0xb81020),
    attenuationDistance: 1.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const visorGlow = new THREE.MeshStandardMaterial({
    color: 0xffd060,
    emissive: 0xffb830,
    emissiveIntensity: 2.0,
    metalness: 0.1,
    roughness: 0.25,
  });

  const ashGround = new THREE.MeshStandardMaterial({
    color: 0x252124,
    map: textures.ashGroundColor,
    bumpMap: textures.ashGroundBump,
    bumpScale: 0.045,
    metalness: 0.04,
    roughness: 0.94,
  });

  const all = [
    blade,
    edgeHighlight,
    goldTrim,
    darkIron,
    leatherGrip,
    basalt,
    crimsonCloth,
    emberCore,
    charredWood,
    eclipseCrystal,
    visorGlow,
    ashGround,
  ];

  const applyFinish = (id: SteelFinishId) => {
    const preset = STEEL_FINISHES.find((f) => f.id === id) || STEEL_FINISHES[0];
    blade.color.setHex(preset.bladeColor);
    blade.metalness = preset.metalness;
    blade.roughness = preset.roughness;
    blade.clearcoat = preset.clearcoat;
    edgeHighlight.color.setHex(preset.edgeColor);
  };

  const applyStigma = (stigma01: number) => {
    const s = THREE.MathUtils.clamp(stigma01, 0, 1);
    blade.emissive.setRGB(s * 0.24, s * 0.015, s * 0.025);
    blade.emissiveIntensity = s * 1.1;
    eclipseCrystal.emissiveIntensity = 0.55 + s * 1.9;
    visorGlow.emissive.setRGB(1, 0.72 - s * 0.52, 0.18 - s * 0.1);
    visorGlow.emissiveIntensity = 2.0 + s * 1.5;
  };

  return {
    blade,
    edgeHighlight,
    goldTrim,
    darkIron,
    leatherGrip,
    basalt,
    crimsonCloth,
    emberCore,
    charredWood,
    eclipseCrystal,
    visorGlow,
    ashGround,
    applyFinish,
    applyStigma,
    dispose: () => {
      all.forEach((m) => m.dispose());
    },
  };
}

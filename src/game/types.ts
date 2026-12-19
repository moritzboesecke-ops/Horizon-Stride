export type BiomeId = 'ICE' | 'JUNGLE' | 'SAHARA' | 'BERLIN' | 'MEXICO' | 'TOKYO' | 'VENICE';

export type GamePhase = 'ready' | 'running' | 'dead';

export type DeathReason = 'obstacle' | 'gap' | null;

export interface BiomeConfig {
  id: BiomeId;
  label: string;
  subtitle: string;
  accentHex: string;
  skyTop: number;
  skyMid: number;
  skyHorizon: number;
  sunColor: number;
  sunElevation: number;
  fogColor: number;
  fogDensity: number;
  keyColor: number;
  keyIntensity: number;
  fillColor: number;
  fillIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
  particleColor: number;
  particleSize: number;
  dustColor: number;
  groundColor: number;
  bankColor: number;
  exposure: number;
  auroraAlpha: number;
  sunVisibility: number;
  starsAlpha: number;
}

export const BIOME_LENGTH = 400; // meters per biome
export const CYCLE_LENGTH = BIOME_LENGTH * 7; // 2800m full loop

export const BIOME_ORDER: BiomeId[] = ['ICE', 'JUNGLE', 'SAHARA', 'BERLIN', 'MEXICO', 'TOKYO', 'VENICE'];

export const BIOMES: Record<BiomeId, BiomeConfig> = {
  ICE: {
    id: 'ICE',
    label: 'ICE',
    subtitle: 'Matterhorn Glacier',
    accentHex: '#38e8ff',
    skyTop: 0x051126,
    skyMid: 0x103866,
    skyHorizon: 0x5ccbe6,
    sunColor: 0xffefd6,
    sunElevation: 0.24,
    fogColor: 0x2a739c,
    fogDensity: 0.0046,
    keyColor: 0xfff3de,
    keyIntensity: 2.65,
    fillColor: 0x6ecbff,
    fillIntensity: 0.65,
    hemiSky: 0x8be2ff,
    hemiGround: 0x1c3a59,
    hemiIntensity: 1.08,
    rimColor: 0x45f2ff,
    rimIntensity: 1.35,
    particleColor: 0xeafbff,
    particleSize: 0.25,
    dustColor: 0xdcf6ff,
    groundColor: 0x8cd3eb,
    bankColor: 0xc2dfed,
    exposure: 1.14,
    auroraAlpha: 0.92,
    sunVisibility: 0.68,
    starsAlpha: 0.85,
  },
  JUNGLE: {
    id: 'JUNGLE',
    label: 'JUNGLE',
    subtitle: 'Ancient Temple',
    accentHex: '#84e864',
    skyTop: 0x0d2b22,
    skyMid: 0x2b6243,
    skyHorizon: 0xe5be6d,
    sunColor: 0xffe49c,
    sunElevation: 0.44,
    fogColor: 0x567f52,
    fogDensity: 0.0086,
    keyColor: 0xffe5a8,
    keyIntensity: 2.85,
    fillColor: 0x7ac792,
    fillIntensity: 0.58,
    hemiSky: 0xa6d87b,
    hemiGround: 0x2c361e,
    hemiIntensity: 1.04,
    rimColor: 0xffd175,
    rimIntensity: 1.1,
    particleColor: 0xf7e86d,
    particleSize: 0.24,
    dustColor: 0x8c7a58,
    groundColor: 0x6f755a,
    bankColor: 0x2c5228,
    exposure: 1.1,
    auroraAlpha: 0.0,
    sunVisibility: 0.95,
    starsAlpha: 0.0,
  },
  SAHARA: {
    id: 'SAHARA',
    label: 'SAHARA',
    subtitle: 'Royal Dunes',
    accentHex: '#ffb84d',
    skyTop: 0x101c40,
    skyMid: 0x423a70,
    skyHorizon: 0xf4a259,
    sunColor: 0xffe094,
    sunElevation: 0.14,
    fogColor: 0xc98a63,
    fogDensity: 0.0034,
    keyColor: 0xffd599,
    keyIntensity: 3.05,
    fillColor: 0x7c98d4,
    fillIntensity: 0.62,
    hemiSky: 0x9ab0e0,
    hemiGround: 0x4d2d18,
    hemiIntensity: 1.05,
    rimColor: 0xffb84d,
    rimIntensity: 1.38,
    particleColor: 0xffe3a8,
    particleSize: 0.085,
    dustColor: 0xc89a6a,
    groundColor: 0x4a3128,
    bankColor: 0xd4944e,
    exposure: 1.06,
    auroraAlpha: 0.0,
    sunVisibility: 1.0,
    starsAlpha: 0.25,
  },
  BERLIN: {
    id: 'BERLIN',
    label: 'BERLIN',
    subtitle: 'Germany',
    accentHex: '#ffbe3d',
    skyTop: 0x0e1834,
    skyMid: 0x3d2f5e,
    skyHorizon: 0xe88346,
    sunColor: 0xffaa63,
    sunElevation: 0.13,
    fogColor: 0x6e4f63,
    fogDensity: 0.0072,
    keyColor: 0xffbc78,
    keyIntensity: 2.45,
    fillColor: 0x7386cc,
    fillIntensity: 0.62,
    hemiSky: 0x8984c7,
    hemiGround: 0x2b2830,
    hemiIntensity: 0.98,
    rimColor: 0xffc864,
    rimIntensity: 1.42,
    particleColor: 0xffcf7a,
    particleSize: 0.19,
    dustColor: 0x9c98a3,
    groundColor: 0x3b3e47,
    bankColor: 0x52525c,
    exposure: 1.15,
    auroraAlpha: 0.0,
    sunVisibility: 0.85,
    starsAlpha: 0.6,
  },
  MEXICO: {
    id: 'MEXICO',
    label: 'MEXICO CITY',
    subtitle: 'Fiesta Boulevard',
    accentHex: '#ff5e97',
    skyTop: 0x240f3b,
    skyMid: 0x9f2b68,
    skyHorizon: 0xff9e44,
    sunColor: 0xffc86b,
    sunElevation: 0.16,
    fogColor: 0x913c54,
    fogDensity: 0.0056,
    keyColor: 0xffc67d,
    keyIntensity: 2.8,
    fillColor: 0x3fd2c7,
    fillIntensity: 0.56,
    hemiSky: 0xff96a8,
    hemiGround: 0x45201e,
    hemiIntensity: 1.05,
    rimColor: 0xffdc5e,
    rimIntensity: 1.45,
    particleColor: 0xffd166,
    particleSize: 0.21,
    dustColor: 0xd98a64,
    groundColor: 0x5c362c,
    bankColor: 0xc26e52,
    exposure: 1.12,
    auroraAlpha: 0.0,
    sunVisibility: 0.92,
    starsAlpha: 0.45,
  },
  TOKYO: {
    id: 'TOKYO',
    label: 'TOKYO',
    subtitle: 'Neon Shibuya',
    accentHex: '#00f0ff',
    skyTop: 0x07041c,
    skyMid: 0x260f52,
    skyHorizon: 0xff2e93,
    sunColor: 0xfff0fa,
    sunElevation: 0.3,
    fogColor: 0x220c3d,
    fogDensity: 0.0052,
    keyColor: 0xcfe8ff,
    keyIntensity: 2.35,
    fillColor: 0xff3898,
    fillIntensity: 0.92,
    hemiSky: 0x7a4dff,
    hemiGround: 0x160926,
    hemiIntensity: 1.05,
    rimColor: 0x00f5ff,
    rimIntensity: 2.05,
    particleColor: 0xffb3d9,
    particleSize: 0.22,
    dustColor: 0xff70c8,
    groundColor: 0x161724,
    bankColor: 0x1d1c30,
    exposure: 1.18,
    auroraAlpha: 0.0,
    sunVisibility: 1.0,
    starsAlpha: 0.92,
  },
  VENICE: {
    id: 'VENICE',
    label: 'VENICE',
    subtitle: 'Grand Canal',
    accentHex: '#f5b841',
    skyTop: 0x3b2c5e,
    skyMid: 0xc86b5e,
    skyHorizon: 0xffc67d,
    sunColor: 0xffe49c,
    sunElevation: 0.14,
    fogColor: 0xc98c72,
    fogDensity: 0.0044,
    keyColor: 0xffd28a,
    keyIntensity: 2.95,
    fillColor: 0x3cc4b8,
    fillIntensity: 0.72,
    hemiSky: 0xffb38a,
    hemiGround: 0x265456,
    hemiIntensity: 1.08,
    rimColor: 0xffca6b,
    rimIntensity: 1.65,
    particleColor: 0xffe8a8,
    particleSize: 0.16,
    dustColor: 0xd9c2a3,
    groundColor: 0xcdb99e,
    bankColor: 0x168a84,
    exposure: 1.1,
    auroraAlpha: 0.0,
    sunVisibility: 1.0,
    starsAlpha: 0.25,
  },
};

export function getBiomeForDistance(distanceMeters: number): BiomeId {
  const safeDist = Math.max(0, distanceMeters);
  const idx = Math.floor(safeDist / BIOME_LENGTH) % BIOME_ORDER.length;
  return BIOME_ORDER[idx];
}

export function getLapForDistance(distanceMeters: number): number {
  return Math.floor(Math.max(0, distanceMeters) / CYCLE_LENGTH) + 1;
}

export interface HudSnapshot {
  distance: number;
  bestDistance: number;
  newBest: boolean;
  biome: BiomeId;
  biomeProgress: number; // 0..1 within current 400m stretch
  lap: number;
  speedKmh: number;
  phase: GamePhase;
  deathReason: DeathReason;
  isRunningHeld: boolean;
  muted: boolean;
  biomeBanner: { id: BiomeId; subtitle: string; seq: number } | null;
}

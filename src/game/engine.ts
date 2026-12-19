import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { animateAnimal } from './animals';
import { SoundEngine } from './audio';
import { BiomeAssetFactory, BuiltSegment, createSkySystem, SEGMENT_LENGTH, SkySystem } from './biomes';
import { createRunnerCharacter, RunnerCharacter } from './character';
import { createProceduralTextures, ProceduralTexturePack } from './textures';
import {
  BIOME_LENGTH,
  BIOMES,
  BiomeId,
  DeathReason,
  GamePhase,
  getBiomeForDistance,
  getLapForDistance,
  HudSnapshot,
} from './types';

const STORAGE_BEST_KEY = 'horizon_stride_best_m_v1';

// Core arcade movement & single-jump physics (tuned so every obstacle & gap is 100% fair and crisp)
const BASE_RUN_SPEED = 17.5;
const MAX_RUN_SPEED_LAP1 = 30.5;
const LAP_SPEED_BONUS = 4.2;
const ACCEL_RATE = 46.0;
const DECEL_RATE = 34.0;
const GRAVITY = 40.0;
const JUMP_VELOCITY = 15.8; // Apex ≈ 3.12m (all obstacles are 1.12m - 1.32m tall!)
const COYOTE_TIME = 0.11;
const JUMP_BUFFER_TIME = 0.13;
const VISIBLE_SEGMENTS_AHEAD = 34;
const SEGMENTS_BEHIND = 5;

// Reusable module-scope math objects (zero GC in render loop)
const _cTop = new THREE.Color();
const _cMid = new THREE.Color();
const _cHorizon = new THREE.Color();
const _cFog = new THREE.Color();
const _cKey = new THREE.Color();
const _cFill = new THREE.Color();
const _cHemiSky = new THREE.Color();
const _cHemiGround = new THREE.Color();
const _cRim = new THREE.Color();
const _cSun = new THREE.Color();
const _cParticle = new THREE.Color();
const _cDust = new THREE.Color();
const _leafDummy = new THREE.Object3D();

interface DustParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

export class HorizonStrideEngine {
  private mountEl: HTMLElement;
  private speedLinesCanvas: HTMLCanvasElement | null;
  private speedLinesCtx: CanvasRenderingContext2D | null;
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private fog: THREE.FogExp2;

  private keyLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  private textures: ProceduralTexturePack;
  private sky: SkySystem;
  private factory: BiomeAssetFactory;
  private character: RunnerCharacter;
  private audio: SoundEngine;

  // Ambient weather particle cloud (morphs cleanly: snow → fireflies → sand → twilight embers)
  private ambientCount = 260;
  private ambientGeo: THREE.BufferGeometry;
  private ambientMat: THREE.PointsMaterial;
  private ambientPoints: THREE.Points;
  private ambientPos: Float32Array;
  private ambientSeeds: Float32Array;

  // Burst dust/snow/debris particles for landings, jumps, footsteps & crash
  private burstMax = 96;
  private burstPool: DustParticle[] = [];
  private burstGeo: THREE.BufferGeometry;
  private burstMat: THREE.PointsMaterial;
  private burstPos: Float32Array;
  private burstPoints: THREE.Points;

  // Fluttering falling leaves (visible in Ancient Jungle biome!)
  private leafCount = 42;
  private leafGeo: THREE.PlaneGeometry;
  private leafMat: THREE.MeshBasicMaterial;
  private leafMesh: THREE.InstancedMesh;
  private leafData: Float32Array; // x, y, z, seed per leaf
  private biomeFlashAlpha = 0;

  // Track recycling pool
  private segments: BuiltSegment[] = [];
  private nextSegIndex = 0;
  private lastHazardSeg = -10;
  private brandenburgPlacedLaps = new Set<number>();

  // Game state
  private phase: GamePhase = 'ready';
  private deathReason: DeathReason = null;
  private deadTimer = 0;
  private holdW = false;
  private playerZ = 0; // decreases as player runs forward toward -Z
  private playerY = 0;
  private playerVy = 0;
  private speed = 0;
  private distance = 0;
  private bestDistance = 0;
  private newBest = false;
  private grounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private jumpLocked = false; // STRICT single-jump enforcement (no double jump!)
  private squash = 0;
  private squashVel = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private currentBiome: BiomeId = 'ICE';
  private biomeBanner: { id: BiomeId; subtitle: string; seq: number } | null = null;
  private bannerSeq = 0;
  private bannerExpireAt = 0;
  private fernsehturmHeight = -165;
  private pyramidsHeight = -95;
  private matterhornHeight = 0;
  private tokyoTowerHeight = -185;
  private tokyoMonorailHeight = -48;
  private tokyoTrainX = -125;
  private veniceCampanileHeight = -145;
  private animeTransformFlash = 0;
  private elapsedTime = 0;
  private lastFrameMs = 0;
  private lastHudPushMs = 0;

  private frameId = 0;
  private disposed = false;

  // Bound event listeners for clean removal
  private handleKeyDown: (e: KeyboardEvent) => void;
  private handleKeyUp: (e: KeyboardEvent) => void;
  private handleResize: () => void;
  private handleBlur: () => void;
  private handleContextLost: (e: Event) => void;
  private handleContextRestored: () => void;

  constructor(
    mountEl: HTMLElement,
    speedLinesCanvas: HTMLCanvasElement | null,
    onHudUpdate: (snapshot: HudSnapshot) => void,
  ) {
    this.mountEl = mountEl;
    this.speedLinesCanvas = speedLinesCanvas;
    this.speedLinesCtx = speedLinesCanvas ? speedLinesCanvas.getContext('2d') : null;
    this.onHudUpdate = onHudUpdate;

    // Load saved best distance
    try {
      const saved = Number(localStorage.getItem(STORAGE_BEST_KEY) || '0');
      if (Number.isFinite(saved) && saved > 0) {
        this.bestDistance = Math.floor(saved);
      }
    } catch {
      this.bestDistance = 0;
    }

    // Detect software WebGL cleanly from GPU renderer string
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const w = Math.max(1, mountEl.clientWidth || window.innerWidth);
    const h = Math.max(1, mountEl.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = BIOMES.ICE.exposure;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    mountEl.appendChild(canvas);

    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2(BIOMES.ICE.fogColor, BIOMES.ICE.fogDensity);
    this.scene.fog = this.fog;
    this.scene.background = new THREE.Color(BIOMES.ICE.skyHorizon);

    // Studio environment reflections so metals, goggles, gold obelisk tips, and ice shine vividly
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(62, w / h, 0.2, 360);
    this.camera.position.set(0, 4.1, 8.2);
    this.camera.lookAt(0, 1.8, -14);

    // 3-point warm/cool lighting rig (shadow frustum tracks player Z cleanly)
    this.hemiLight = new THREE.HemisphereLight(BIOMES.ICE.hemiSky, BIOMES.ICE.hemiGround, BIOMES.ICE.hemiIntensity);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(BIOMES.ICE.keyColor, BIOMES.ICE.keyIntensity);
    this.keyLight.position.set(16, 28, 12);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = this.isSoftwareGl ? 1024 : 2048;
    this.keyLight.shadow.mapSize.height = this.isSoftwareGl ? 1024 : 2048;
    this.keyLight.shadow.radius = 2.5;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 96;
    const d = 26;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    // Soft opposite fill light completing a true 3-point + hemisphere studio rig
    this.fillLight = new THREE.DirectionalLight(BIOMES.ICE.fillColor, BIOMES.ICE.fillIntensity);
    this.fillLight.position.set(-20, 14, 16);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight(BIOMES.ICE.rimColor, BIOMES.ICE.rimIntensity);
    this.rimLight.position.set(-12, 10, -24);
    this.scene.add(this.rimLight);

    // Build procedural textures, sky, biome factory, character & audio
    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.sky = createSkySystem(this.textures.particleGlow);
    this.scene.add(this.sky.group);

    this.factory = new BiomeAssetFactory(this.textures);
    this.character = createRunnerCharacter(this.textures.shadowBlob);
    this.scene.add(this.character.root);
    this.scene.add(this.character.shadow);

    this.audio = new SoundEngine();

    // Ambient weather particles floating around the corridor
    this.ambientPos = new Float32Array(this.ambientCount * 3);
    this.ambientSeeds = new Float32Array(this.ambientCount * 3);
    for (let i = 0; i < this.ambientCount; i++) {
      this.ambientPos[i * 3] = (Math.random() - 0.5) * 44;
      this.ambientPos[i * 3 + 1] = Math.random() * 16 + 0.5;
      this.ambientPos[i * 3 + 2] = -Math.random() * 90 + 10;
      this.ambientSeeds[i * 3] = Math.random() * Math.PI * 2;
      this.ambientSeeds[i * 3 + 1] = 0.6 + Math.random() * 1.4;
      this.ambientSeeds[i * 3 + 2] = (Math.random() - 0.5) * 3.5;
    }
    this.ambientGeo = new THREE.BufferGeometry();
    this.ambientGeo.setAttribute('position', new THREE.BufferAttribute(this.ambientPos, 3));
    this.ambientMat = new THREE.PointsMaterial({
      color: BIOMES.ICE.particleColor,
      map: this.textures.particleGlow,
      size: BIOMES.ICE.particleSize * 2.1,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      fog: true,
    });
    this.ambientPoints = new THREE.Points(this.ambientGeo, this.ambientMat);
    this.ambientPoints.frustumCulled = false;
    this.scene.add(this.ambientPoints);

    // Burst dust / impact particles
    this.burstPos = new Float32Array(this.burstMax * 3);
    for (let i = 0; i < this.burstMax; i++) {
      this.burstPos[i * 3 + 1] = -999;
      this.burstPool.push({ x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 });
    }
    this.burstGeo = new THREE.BufferGeometry();
    this.burstGeo.setAttribute('position', new THREE.BufferAttribute(this.burstPos, 3));
    this.burstMat = new THREE.PointsMaterial({
      color: BIOMES.ICE.dustColor,
      map: this.textures.particleGlow,
      size: 0.55,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.burstPoints = new THREE.Points(this.burstGeo, this.burstMat);
    this.burstPoints.frustumCulled = false;
    this.scene.add(this.burstPoints);

    // Fluttering drifting Jungle leaves
    this.leafGeo = new THREE.PlaneGeometry(0.42, 0.22);
    this.leafMat = new THREE.MeshBasicMaterial({
      color: 0x62b83e,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    });
    this.leafMesh = new THREE.InstancedMesh(this.leafGeo, this.leafMat, this.leafCount);
    this.leafMesh.frustumCulled = false;
    this.leafData = new Float32Array(this.leafCount * 4);
    for (let i = 0; i < this.leafCount; i++) {
      this.leafData[i * 4] = (Math.random() - 0.5) * 26;
      this.leafData[i * 4 + 1] = 1 + Math.random() * 11;
      this.leafData[i * 4 + 2] = -Math.random() * 75 + 6;
      this.leafData[i * 4 + 3] = Math.random() * Math.PI * 2;
      _leafDummy.position.set(this.leafData[i * 4], this.leafData[i * 4 + 1], this.leafData[i * 4 + 2]);
      _leafDummy.updateMatrix();
      this.leafMesh.setMatrixAt(i, _leafDummy.matrix);
    }
    this.leafMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.leafMesh);

    // Bind events
    this.handleKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'Space' || code === 'KeyW' || code === 'KeyF') {
        e.preventDefault();
      }
      this.audio.unlock();

      if (code === 'KeyF' && !e.repeat) {
        this.restart();
        return;
      }

      if (code === 'KeyW') {
        this.holdW = true;
        if (this.phase === 'ready') {
          this.phase = 'running';
          this.pushHud(true);
        }
      }

      if (code === 'Space' && !e.repeat) {
        if (this.phase === 'dead') {
          // Strict rule: Space does NOT auto-restart; only F or restart button restarts!
          return;
        }
        // Input buffering so pressing Space slightly before landing triggers crisply
        this.jumpBufferTimer = JUMP_BUFFER_TIME;
      }
    };

    this.handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyW') {
        this.holdW = false;
      }
    };

    this.handleBlur = () => {
      this.holdW = false;
    };

    this.handleResize = () => {
      const nw = Math.max(1, this.mountEl.clientWidth || window.innerWidth);
      const nh = Math.max(1, this.mountEl.clientHeight || window.innerHeight);
      this.camera.aspect = nw / nh;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(nw, nh);
      if (this.speedLinesCanvas) {
        this.speedLinesCanvas.width = nw;
        this.speedLinesCanvas.height = nh;
      }
    };

    this.handleContextLost = (e: Event) => {
      e.preventDefault();
      this.stopLoop();
    };
    this.handleContextRestored = () => {
      if (!this.disposed) this.startLoop();
    };

    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('resize', this.handleResize);
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);

    if (this.speedLinesCanvas) {
      this.speedLinesCanvas.width = w;
      this.speedLinesCanvas.height = h;
    }

    // Build initial world track and pre-warm shaders on GPU
    this.resetWorld(false);
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.pushHud(true);
    this.lastFrameMs = performance.now();
    this.startLoop();
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    this.pushHud(true);
    return muted;
  }

  public restart(): void {
    this.audio.unlock();
    this.audio.playRestart();
    this.resetWorld(true);
    this.pushHud(true);
  }

  public setTouchRun(holding: boolean): void {
    this.audio.unlock();
    this.holdW = holding;
    if (holding && this.phase === 'ready') {
      this.phase = 'running';
      this.pushHud(true);
    }
  }

  public triggerTouchJump(): void {
    this.audio.unlock();
    if (this.phase === 'dead') return;
    this.jumpBufferTimer = JUMP_BUFFER_TIME;
  }

  private resetWorld(keepHoldW: boolean): void {
    // Dispose existing track segments cleanly
    for (const seg of this.segments) {
      this.scene.remove(seg.group);
      seg.dispose();
    }
    this.segments = [];
    this.nextSegIndex = -1;
    this.lastHazardSeg = -10;
    this.brandenburgPlacedLaps.clear();

    this.phase = keepHoldW && this.holdW ? 'running' : 'ready';
    this.deathReason = null;
    this.deadTimer = 0;
    this.playerZ = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.speed = 0;
    this.distance = 0;
    this.newBest = false;
    this.grounded = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.jumpLocked = false;
    this.squash = 0;
    this.squashVel = 0;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.currentBiome = 'ICE';
    this.biomeBanner = null;
    this.bannerExpireAt = 0;
    this.fernsehturmHeight = -165;
    this.sky.fernsehturm.position.y = this.fernsehturmHeight;
    this.pyramidsHeight = -95;
    this.sky.pyramids.position.y = this.pyramidsHeight;
    this.matterhornHeight = 0;
    this.sky.matterhorn.position.y = this.matterhornHeight;
    this.tokyoTowerHeight = -185;
    this.sky.tokyoTower.position.y = this.tokyoTowerHeight;
    this.tokyoMonorailHeight = -48;
    this.sky.tokyoMonorail.position.y = this.tokyoMonorailHeight;
    this.tokyoTrainX = -125;
    this.sky.tokyoTrain.position.x = this.tokyoTrainX;
    this.veniceCampanileHeight = -145;
    this.sky.veniceCampanile.position.y = this.veniceCampanileHeight;
    this.animeTransformFlash = 0;

    // Reset burst particles
    for (let i = 0; i < this.burstMax; i++) {
      this.burstPool[i].life = 0;
      this.burstPool[i].y = -999;
      this.burstPos[i * 3 + 1] = -999;
    }
    (this.burstGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    // Snap atmosphere cleanly back to Arctic Ice
    this.applyBiomeAtmosphereImmediate('ICE');

    this.character.reset();
    this.audio.setState('ICE', 0, false);

    // Pre-populate road ahead (and slightly behind camera)
    for (let i = -2; i < VISIBLE_SEGMENTS_AHEAD; i++) {
      this.spawnNextSegment();
    }
  }

  private applyBiomeAtmosphereImmediate(id: BiomeId): void {
    const cfg = BIOMES[id];
    this.sky.skyMat.uniforms.uTop.value.setHex(cfg.skyTop);
    this.sky.skyMat.uniforms.uMid.value.setHex(cfg.skyMid);
    this.sky.skyMat.uniforms.uHorizon.value.setHex(cfg.skyHorizon);
    this.sky.auroraMat.uniforms.uAlpha.value = cfg.auroraAlpha;
    this.sky.starsMat.opacity = cfg.starsAlpha;
    (this.sky.sunMesh.material as THREE.MeshBasicMaterial).color.setHex(cfg.sunColor);
    (this.sky.sunMesh.material as THREE.MeshBasicMaterial).opacity = cfg.sunVisibility;
    (this.sky.sunHalo.material as THREE.MeshBasicMaterial).color.setHex(cfg.sunColor);
    (this.sky.sunHalo.material as THREE.MeshBasicMaterial).opacity = cfg.sunVisibility * 0.52;
    this.sky.sunMesh.position.y = cfg.sunElevation * 180;
    this.sky.sunHalo.position.y = cfg.sunElevation * 180;

    this.fog.color.setHex(cfg.fogColor);
    this.fog.density = cfg.fogDensity;
    (this.scene.background as THREE.Color).setHex(cfg.fogColor);
    this.keyLight.color.setHex(cfg.keyColor);
    this.keyLight.intensity = cfg.keyIntensity;
    this.fillLight.color.setHex(cfg.fillColor);
    this.fillLight.intensity = cfg.fillIntensity;
    this.hemiLight.color.setHex(cfg.hemiSky);
    this.hemiLight.groundColor.setHex(cfg.hemiGround);
    this.hemiLight.intensity = cfg.hemiIntensity;
    this.rimLight.color.setHex(cfg.rimColor);
    this.rimLight.intensity = cfg.rimIntensity;
    this.renderer.toneMappingExposure = cfg.exposure;
    this.ambientMat.color.setHex(cfg.particleColor);
    this.ambientMat.size = cfg.particleSize * 2.1;
    this.burstMat.color.setHex(cfg.dustColor);
    this.sky.heatHazeMat.uniforms.uAlpha.value = id === 'SAHARA' ? 1 : 0;
    this.sky.horizonRidgeMat.color.setHex(cfg.skyMid);
    this.leafMat.opacity = id === 'JUNGLE' ? 0.88 : 0;
    this.biomeFlashAlpha = 0;
  }

  private spawnNextSegment(): void {
    const idx = this.nextSegIndex++;
    const worldZ = -idx * SEGMENT_LENGTH;
    const distMeters = Math.max(0, idx * SEGMENT_LENGTH);
    const biome = getBiomeForDistance(distMeters);
    const lap = getLapForDistance(distMeters);

    // Place the iconic Brandenburg Gate right near the entrance of EVERY Berlin biome zone!
    const distInBiome = distMeters % BIOME_LENGTH;
    let isBrandenburgGate = false;
    if (biome === 'BERLIN' && distInBiome >= 16 && distInBiome < 16 + SEGMENT_LENGTH && !this.brandenburgPlacedLaps.has(lap)) {
      isBrandenburgGate = true;
      this.brandenburgPlacedLaps.add(lap);
    }

    // Fair spacing rule: guarantee at least 2–3 clear segments between hazards so single-jump is always 100% doable!
    const safeStart = idx < 4;
    const distFromGate = isBrandenburgGate ? 0 : 1;
    const minSpacing = lap >= 2 ? 3 : 3; // ≥ 24m between obstacle centers, super crisp rhythm
    const biomeTransitionClear = distInBiome < 16 || distInBiome > BIOME_LENGTH - 16;

    let allowObstacle = false;
    let gapLength = 0;

    if (!safeStart && distFromGate > 0 && !biomeTransitionClear && idx - this.lastHazardSeg >= minSpacing) {
      const roll = Math.random();
      if (roll < 0.78) {
        if (Math.random() < 0.34 && idx >= 7) {
          // Fair gap scaled comfortably inside jump arc reach!
          gapLength = Math.min(5.2, 3.6 + (lap - 1) * 0.45 + Math.random() * 0.9);
        } else {
          allowObstacle = true;
        }
        this.lastHazardSeg = idx;
      }
    }

    const seg = this.factory.buildSegment(biome, worldZ, idx, allowObstacle, gapLength, isBrandenburgGate);
    this.scene.add(seg.group);
    this.segments.push(seg);
  }

  private spawnBurst(x: number, y: number, z: number, count: number, spreadSpeed: number, upward: number): void {
    let spawned = 0;
    for (let i = 0; i < this.burstMax && spawned < count; i++) {
      const p = this.burstPool[i];
      if (p.life > 0) continue;
      p.x = x + (Math.random() - 0.5) * 0.55;
      p.y = y + Math.random() * 0.2;
      p.z = z + (Math.random() - 0.5) * 0.45;
      p.vx = (Math.random() - 0.5) * spreadSpeed;
      p.vy = upward * (0.5 + Math.random() * 0.8);
      p.vz = (Math.random() - 0.5) * spreadSpeed + this.speed * 0.15;
      p.maxLife = 0.28 + Math.random() * 0.26;
      p.life = p.maxLife;
      spawned++;
    }
  }

  private triggerShake(intensity: number, duration: number): void {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  private killPlayer(reason: DeathReason): void {
    if (this.phase === 'dead') return;
    this.phase = 'dead';
    this.deathReason = reason;
    this.deadTimer = 0;
    this.holdW = false;
    this.audio.setState(this.currentBiome, 0, false);
    this.audio.playCrash(reason === 'gap');
    this.triggerShake(reason === 'gap' ? 0.25 : 0.65, reason === 'gap' ? 0.25 : 0.42);
    this.spawnBurst(0, this.playerY + 0.6, this.playerZ, 28, 7.5, 6.2);

    if (this.distance > this.bestDistance) {
      this.bestDistance = Math.floor(this.distance);
      this.newBest = true;
      try {
        localStorage.setItem(STORAGE_BEST_KEY, String(this.bestDistance));
      } catch {
        // Ignore storage error
      }
    }
    this.pushHud(true);
  }

  private getMaxSpeed(): number {
    const lap = getLapForDistance(this.distance);
    const lapBonus = (lap - 1) * LAP_SPEED_BONUS;
    // Ramp smoothly within each lap so speed feels thrilling and earned
    const ramp = Math.min(1, this.distance / 1400);
    return BASE_RUN_SPEED + (MAX_RUN_SPEED_LAP1 - BASE_RUN_SPEED) * ramp + lapBonus;
  }

  private stepSimulation(dt: number): void {
    this.elapsedTime += dt;

    // 1. Speed & horizontal progression (W holds forward run, releasing coasts cleanly to idle!)
    const maxSpeed = this.getMaxSpeed();
    if (this.phase === 'running') {
      if (this.holdW) {
        const target = maxSpeed;
        this.speed = Math.min(target, this.speed + ACCEL_RATE * dt);
      } else {
        this.speed = Math.max(0, this.speed - DECEL_RATE * dt);
      }
    } else if (this.phase === 'dead') {
      this.deadTimer += dt;
      this.speed = Math.max(0, this.speed - 28 * dt);
    } else {
      this.speed = 0;
    }

    const prevZ = this.playerZ;
    this.playerZ -= this.speed * dt;
    this.distance = Math.max(this.distance, -this.playerZ);

    // Update saved best quietly during live run
    if (this.distance > this.bestDistance && this.phase === 'running') {
      this.bestDistance = Math.floor(this.distance);
      this.newBest = true;
    }

    // 2. Check current gap under player
    let overGap = false;
    for (const seg of this.segments) {
      if (seg.isGap && this.playerZ <= seg.gapMaxZ && this.playerZ >= seg.gapMinZ) {
        overGap = true;
        break;
      }
    }

    // 3. Coyote time & Input buffering & STRICT single jump
    if (this.grounded && !overGap) {
      this.coyoteTimer = COYOTE_TIME;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (
      this.phase !== 'dead' &&
      this.jumpBufferTimer > 0 &&
      !this.jumpLocked &&
      this.coyoteTimer > 0
    ) {
      // Launch crisp single jump!
      this.phase = 'running';
      this.grounded = false;
      this.jumpLocked = true;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.playerVy = JUMP_VELOCITY;
      this.squash = -0.36; // vertical stretch launch
      this.squashVel = 0;
      this.audio.playJump();
      this.spawnBurst(0, 0.08, this.playerZ, 12, 3.6, 2.2);
    }

    // 4. Vertical physics
    if (!this.grounded || overGap || this.deathReason === 'gap') {
      this.playerVy -= GRAVITY * dt;
      this.playerY += this.playerVy * dt;

      if (!overGap && this.phase !== 'dead' && this.playerY <= 0 && this.playerVy <= 0) {
        const impact = Math.min(1, Math.abs(this.playerVy) / 18);
        this.playerY = 0;
        this.playerVy = 0;
        this.grounded = true;
        this.jumpLocked = false;
        this.squash = 0.42 * impact; // landing squash!
        this.squashVel = 0;
        this.triggerShake(0.16 * impact, 0.14);
        this.audio.playLand(this.currentBiome, impact);
        this.spawnBurst(0, 0.08, this.playerZ, 16, 4.8, 2.8);
      } else if (overGap && this.playerY < -0.55 && this.phase !== 'dead') {
        this.killPlayer('gap');
      } else if (this.deathReason === 'gap') {
        // Let character keep dropping dramatically into the abyss
        this.playerY = Math.max(-28, this.playerY);
      }
    }

    // Squash-and-stretch second-order spring decay
    const k = 220;
    const damp = 18;
    const force = -k * this.squash - damp * this.squashVel;
    this.squashVel += force * dt;
    this.squash += this.squashVel * dt;

    // 5. Obstacle collision detection (swept Z check for zero tunneling at high speed!)
    if (this.phase === 'running') {
      const playerHalfD = 0.24;
      const playerHeight = 1.65;
      for (const seg of this.segments) {
        const obs = seg.obstacle;
        if (!obs) continue;
        // Player swept range: [this.playerZ - playerHalfD, prevZ + playerHalfD]
        const zOverlap =
          this.playerZ - playerHalfD <= obs.centerZ + obs.halfD &&
          prevZ + playerHalfD >= obs.centerZ - obs.halfD;
        if (zOverlap) {
          // Generous fair forgiveness on top lip (0.14m graze margin!)
          if (this.playerY < obs.maxY - 0.14 && this.playerY + playerHeight > obs.minY) {
            this.killPlayer('obstacle');
            break;
          }
        }
      }
    }

    // 6. Track recycling
    while (this.segments.length > 0 && this.segments[0].worldZ > this.playerZ + SEGMENTS_BEHIND * SEGMENT_LENGTH) {
      const old = this.segments.shift()!;
      this.scene.remove(old.group);
      old.dispose();
    }
    const targetMaxIdx = Math.floor(-this.playerZ / SEGMENT_LENGTH) + VISIBLE_SEGMENTS_AHEAD;
    while (this.nextSegIndex < targetMaxIdx) {
      this.spawnNextSegment();
    }

    // 7. Biome detection & smooth atmosphere morphing (+ biome outfit/skin switch!)
    const newBiome = getBiomeForDistance(this.distance);
    if (newBiome !== this.currentBiome) {
      this.currentBiome = newBiome;
      this.character.setBiomeSkin(newBiome, false);
      this.bannerSeq++;
      this.biomeBanner = { id: newBiome, subtitle: BIOMES[newBiome].subtitle, seq: this.bannerSeq };
      this.bannerExpireAt = this.elapsedTime + 2.65;
      this.biomeFlashAlpha = newBiome === 'TOKYO' ? 0.92 : 0.58;
      if (newBiome === 'TOKYO') {
        this.animeTransformFlash = 1.0;
      }
      this.spawnBurst(0, this.playerY + 1.0, this.playerZ - 0.5, newBiome === 'TOKYO' ? 42 : 30, 7.6, 5.2);
      this.audio.playBiomeChime(newBiome);
      this.pushHud(true);
    }
    if (this.biomeBanner && this.elapsedTime > this.bannerExpireAt) {
      this.biomeBanner = null;
    }
    this.biomeFlashAlpha = Math.max(0, this.biomeFlashAlpha - dt * 1.35);
    this.animeTransformFlash = Math.max(0, this.animeTransformFlash - dt * 1.65);

    // Check Brandenburg Gate & Tokyo Torii Gate sprint-through celebrations!
    for (const seg of this.segments) {
      if ((seg.isBrandenburgGate || seg.isToriiGate) && !seg.gatePassed && this.playerZ <= seg.worldZ) {
        seg.gatePassed = true;
        if (seg.isBrandenburgGate) {
          this.audio.playGatePass();
          this.triggerShake(0.22, 0.2);
          this.spawnBurst(0, 2.2, seg.worldZ - 0.5, 32, 9.5, 4.5);
        } else {
          this.triggerShake(0.1, 0.1);
          this.spawnBurst(0, 2.6, seg.worldZ - 0.5, 14, 7.2, 3.2);
        }
      }
      // Animate swinging jungle vines smoothly
      for (const v of seg.swingingVines) {
        v.pivot.rotation.z = Math.sin(this.elapsedTime * v.speed + v.phase) * v.amp;
        v.pivot.rotation.x = Math.cos(this.elapsedTime * v.speed * 0.65 + v.phase) * (v.amp * 0.25);
      }
      // Animate iconic wildlife placed along each biome's landscape
      for (const a of seg.animals) {
        animateAnimal(a, this.elapsedTime);
      }
      // Spin & bob floating Mexico City jump-arc burritos and glowing salsa jars!
      for (const fp of seg.floatingProps) {
        if (fp.collected) continue;
        fp.obj.rotation.y += fp.spinSpeed * dt;
        fp.obj.position.y = fp.baseY + Math.sin(this.elapsedTime * 3.4 + fp.phase) * 0.18;
        if (
          this.phase === 'running' &&
          Math.abs(this.playerZ - seg.worldZ) < 1.1 &&
          Math.abs(this.playerY + 0.9 - fp.obj.position.y) < 1.45
        ) {
          fp.collected = true;
          fp.obj.visible = false;
          this.spawnBurst(0, fp.obj.position.y, seg.worldZ, 18, 6.2, 4.2);
          this.audio.playGatePass();
        }
      }
      // Smoothly bob Venetian dark-lacquered gondolas on canal ripples!
      for (const g of seg.gondolas) {
        g.group.position.y = g.baseY + Math.sin(this.elapsedTime * 1.85 + g.phase) * 0.085;
        g.group.rotation.z = Math.sin(this.elapsedTime * 1.4 + g.phase) * 0.045;
        g.group.rotation.x = Math.cos(this.elapsedTime * 1.15 + g.phase) * 0.02;
      }
      // Trigger & animate Venetian pigeon flocks bursting upward into the golden sunset sky!
      for (const flock of seg.pigeonFlocks) {
        if (!flock.triggered && this.playerZ <= flock.triggerZ) {
          flock.triggered = true;
          flock.age = 0;
        }
        if (flock.triggered && flock.age < 4.5) {
          flock.age += dt;
          for (const b of flock.birds) {
            b.group.position.x += b.vx * dt;
            b.group.position.y += b.vy * dt;
            b.group.position.z += b.vz * dt;
            const flap = Math.sin(this.elapsedTime * 28 + b.phase) * 0.95;
            b.wingL.rotation.z = flap;
            b.wingR.rotation.z = -flap;
          }
        }
      }
    }
    // Update blinking Berlin construction hazard lamps
    this.factory.updateAnimatedMaterials(this.elapsedTime);

    const cfg = BIOMES[this.currentBiome];
    const blendLambda = 1.85;
    _cTop.setHex(cfg.skyTop);
    _cMid.setHex(cfg.skyMid);
    _cHorizon.setHex(cfg.skyHorizon);
    _cFog.setHex(cfg.fogColor);
    _cKey.setHex(cfg.keyColor);
    _cFill.setHex(cfg.fillColor);
    _cHemiSky.setHex(cfg.hemiSky);
    _cHemiGround.setHex(cfg.hemiGround);
    _cRim.setHex(cfg.rimColor);
    _cSun.setHex(cfg.sunColor);
    _cParticle.setHex(cfg.particleColor);
    _cDust.setHex(cfg.dustColor);

    const alpha = 1 - Math.exp(-blendLambda * dt);
    this.sky.skyMat.uniforms.uTop.value.lerp(_cTop, alpha);
    this.sky.skyMat.uniforms.uMid.value.lerp(_cMid, alpha);
    this.sky.skyMat.uniforms.uHorizon.value.lerp(_cHorizon, alpha);
    this.fog.color.lerp(_cFog, alpha);
    this.fog.density = THREE.MathUtils.lerp(this.fog.density, cfg.fogDensity, alpha);
    (this.scene.background as THREE.Color).lerp(_cFog, alpha);
    this.keyLight.color.lerp(_cKey, alpha);
    this.keyLight.intensity = THREE.MathUtils.lerp(this.keyLight.intensity, cfg.keyIntensity, alpha);
    this.fillLight.color.lerp(_cFill, alpha);
    this.fillLight.intensity = THREE.MathUtils.lerp(this.fillLight.intensity, cfg.fillIntensity, alpha);
    this.hemiLight.color.lerp(_cHemiSky, alpha);
    this.hemiLight.groundColor.lerp(_cHemiGround, alpha);
    this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, cfg.hemiIntensity, alpha);
    this.rimLight.color.lerp(_cRim, alpha);
    this.rimLight.intensity = THREE.MathUtils.lerp(this.rimLight.intensity, cfg.rimIntensity, alpha);
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(this.renderer.toneMappingExposure, cfg.exposure, alpha);

    this.sky.auroraMat.uniforms.uTime.value = this.elapsedTime;
    this.sky.auroraMat.uniforms.uAlpha.value = THREE.MathUtils.damp(
      this.sky.auroraMat.uniforms.uAlpha.value,
      cfg.auroraAlpha,
      2.2,
      dt,
    );
    this.sky.starsMat.opacity = THREE.MathUtils.damp(this.sky.starsMat.opacity, cfg.starsAlpha, 2.2, dt);

    const sunMat = this.sky.sunMesh.material as THREE.MeshBasicMaterial;
    const haloMat = this.sky.sunHalo.material as THREE.MeshBasicMaterial;
    sunMat.color.lerp(_cSun, alpha);
    haloMat.color.lerp(_cSun, alpha);
    sunMat.opacity = THREE.MathUtils.damp(sunMat.opacity, cfg.sunVisibility, 2.2, dt);
    haloMat.opacity = THREE.MathUtils.damp(haloMat.opacity, cfg.sunVisibility * 0.52, 2.2, dt);
    const sunTargetY = cfg.sunElevation * 180;
    this.sky.sunMesh.position.y = THREE.MathUtils.damp(this.sky.sunMesh.position.y, sunTargetY, 2.0, dt);
    this.sky.sunHalo.position.y = this.sky.sunMesh.position.y;

    // Dramatically raise the iconic Berliner Fernsehturm skyline silhouette in Berlin!
    const targetTowerY = this.currentBiome === 'BERLIN' ? -4 : -165;
    this.fernsehturmHeight = THREE.MathUtils.damp(this.fernsehturmHeight, targetTowerY, 1.5, dt);
    this.sky.fernsehturm.position.y = this.fernsehturmHeight;
    // Blinking aviation red tip beacon
    const towerBlink = Math.sin(this.elapsedTime * 3.6) > 0.2;
    this.sky.fernsehturmBeaconMat.color.setHex(towerBlink ? 0xff4242 : 0x6b1414);

    // Dramatically raise the iconic Great Pyramids of Giza on the Sahara horizon!
    const targetPyramidsY = this.currentBiome === 'SAHARA' ? 0 : -95;
    this.pyramidsHeight = THREE.MathUtils.damp(this.pyramidsHeight, targetPyramidsY, 1.4, dt);
    this.sky.pyramids.position.y = this.pyramidsHeight;

    // Dramatically raise the iconic Matterhorn Peak & Alpine Range on the Arctic Ice horizon!
    const targetMatterhornY = this.currentBiome === 'ICE' ? 0 : -118;
    this.matterhornHeight = THREE.MathUtils.damp(this.matterhornHeight, targetMatterhornY, 1.4, dt);
    this.sky.matterhorn.position.y = this.matterhornHeight;

    // Dramatically raise Tokyo Tower & elevated neon Shinkansen viaduct in TOKYO!
    const inTokyo = this.currentBiome === 'TOKYO';
    const targetTokyoTowerY = inTokyo ? -4 : -185;
    this.tokyoTowerHeight = THREE.MathUtils.damp(this.tokyoTowerHeight, targetTokyoTowerY, 1.45, dt);
    this.sky.tokyoTower.position.y = this.tokyoTowerHeight;
    this.sky.tokyoTowerBeaconMat.color.setHex(Math.sin(this.elapsedTime * 4.4) > 0.15 ? 0xff2b3d : 0x520912);

    const targetMonorailY = inTokyo ? 0 : -48;
    this.tokyoMonorailHeight = THREE.MathUtils.damp(this.tokyoMonorailHeight, targetMonorailY, 1.6, dt);
    this.sky.tokyoMonorail.position.y = this.tokyoMonorailHeight;
    // Periodically whoosh the sleek glowing Shinkansen bullet train horizontally across the bridge!
    if (inTokyo) {
      this.tokyoTrainX += 58 * dt;
      if (this.tokyoTrainX > 180) this.tokyoTrainX = -150;
      this.sky.tokyoTrain.position.x = this.tokyoTrainX;
    }

    // Scale up the glowing anime full moon dramatically in TOKYO!
    const targetMoonScale = inTokyo ? 1.55 : 1.0;
    const moonS = THREE.MathUtils.damp(this.sky.sunMesh.scale.x, targetMoonScale, 2.0, dt);
    this.sky.sunMesh.scale.setScalar(moonS);
    this.sky.sunHalo.scale.setScalar(moonS);

    // Dramatically raise St. Mark's Campanile & Santa Maria della Salute domes in VENICE!
    const targetVeniceY = this.currentBiome === 'VENICE' ? -2 : -145;
    this.veniceCampanileHeight = THREE.MathUtils.damp(this.veniceCampanileHeight, targetVeniceY, 1.4, dt);
    this.sky.veniceCampanile.position.y = this.veniceCampanileHeight;

    // Sahara whisper-subtle horizon heat haze & horizon mountain/dune ridge tint morph
    this.sky.heatHazeMat.uniforms.uTime.value = this.elapsedTime;
    this.sky.heatHazeMat.uniforms.uAlpha.value = THREE.MathUtils.damp(
      this.sky.heatHazeMat.uniforms.uAlpha.value,
      this.currentBiome === 'SAHARA' ? 1.0 : 0.0,
      2.2,
      dt,
    );
    this.sky.horizonRidgeMat.color.lerp(_cMid, alpha);

    // Fluttering jungle leaves OR translucent drifting Tokyo sakura cherry blossom petals!
    const showFlutter = this.currentBiome === 'JUNGLE' || this.currentBiome === 'TOKYO';
    const desiredMap = this.currentBiome === 'TOKYO' ? this.textures.sakuraPetal : null;
    if (this.leafMat.map !== desiredMap) {
      this.leafMat.map = desiredMap;
      this.leafMat.color.setHex(this.currentBiome === 'TOKYO' ? 0xffc6e3 : 0x62b83e);
      this.leafMat.needsUpdate = true;
    }
    this.leafMat.opacity = THREE.MathUtils.damp(
      this.leafMat.opacity,
      showFlutter ? 0.92 : 0.0,
      2.2,
      dt,
    );
    if (this.leafMat.opacity > 0.02) {
      for (let i = 0; i < this.leafCount; i++) {
        const i4 = i * 4;
        const seed = this.leafData[i4 + 3];
        this.leafData[i4] += Math.sin(this.elapsedTime * 1.6 + seed) * 2.1 * dt;
        this.leafData[i4 + 1] -= (1.1 + (seed % 0.7)) * dt;
        if (this.leafData[i4 + 2] > this.playerZ + 10) this.leafData[i4 + 2] -= 78;
        if (this.leafData[i4 + 2] < this.playerZ - 68) this.leafData[i4 + 2] += 78;
        if (this.leafData[i4 + 1] < 0.2) {
          this.leafData[i4 + 1] = 11.5;
          this.leafData[i4] = (Math.random() - 0.5) * 24;
        }
        _leafDummy.position.set(this.leafData[i4], this.leafData[i4 + 1], this.leafData[i4 + 2]);
        _leafDummy.rotation.set(
          this.elapsedTime * 2.1 + seed,
          this.elapsedTime * 1.4 + seed * 1.7,
          Math.sin(this.elapsedTime * 3.0 + seed) * 0.9,
        );
        _leafDummy.updateMatrix();
        this.leafMesh.setMatrixAt(i, _leafDummy.matrix);
      }
      this.leafMesh.instanceMatrix.needsUpdate = true;
    }

    this.ambientMat.color.lerp(_cParticle, alpha);
    this.ambientMat.size = THREE.MathUtils.lerp(this.ambientMat.size, cfg.particleSize * 2.1, alpha);
    const targetAmbientOpacity = this.currentBiome === 'SAHARA' ? 0.22 : this.currentBiome === 'JUNGLE' ? 0.72 : 0.85;
    this.ambientMat.opacity = THREE.MathUtils.damp(this.ambientMat.opacity, targetAmbientOpacity, 2.5, dt);
    this.burstMat.color.lerp(_cDust, alpha);

    // 8. Character kinematics & position
    this.character.root.position.set(0, this.playerY, this.playerZ);
    this.character.update({
      dt,
      time: this.elapsedTime,
      speed: this.speed,
      maxSpeed: MAX_RUN_SPEED_LAP1,
      y: this.playerY,
      vy: this.playerVy,
      grounded: this.grounded,
      overGap,
      dead: this.phase === 'dead',
      deadTimer: this.deadTimer,
      deadReason: this.deathReason,
      squash: this.squash,
      onStep: () => {
        if (this.phase === 'running' && this.grounded && !overGap) {
          this.audio.playFootstep(this.currentBiome, this.speed / MAX_RUN_SPEED_LAP1);
          this.spawnBurst(0, 0.05, this.playerZ + 0.15, 2, 1.8, 0.8);
        }
      },
    });

    // Adaptive Temple Run-style biome soundtrack & wind audio
    this.audio.setState(
      this.currentBiome,
      this.speed / MAX_RUN_SPEED_LAP1,
      this.phase === 'running' && this.speed > 0.5,
    );

    // 9. Keep sky dome & shadow frustum locked cleanly around player
    this.sky.group.position.set(0, 0, this.playerZ);
    this.keyLight.position.set(16, 28, this.playerZ + 12);
    this.keyLight.target.position.set(0, 0, this.playerZ - 12);
    this.keyLight.target.updateMatrixWorld();

    // 10. Ambient particles (snow / fireflies / gentle low golden motes / embers)
    const speedDrift = this.currentBiome === 'SAHARA' ? 1.8 : this.currentBiome === 'JUNGLE' ? 0.4 : 1.2;
    const fallRate = this.currentBiome === 'ICE' ? 3.2 : this.currentBiome === 'JUNGLE' ? -0.35 : 0.45;
    for (let i = 0; i < this.ambientCount; i++) {
      const i3 = i * 3;
      const seed = this.ambientSeeds[i3];
      const sp = this.ambientSeeds[i3 + 1];
      const drift = this.ambientSeeds[i3 + 2];

      this.ambientPos[i3] += (Math.sin(this.elapsedTime * sp + seed) * 1.1 + (this.currentBiome === 'SAHARA' ? -speedDrift : 0)) * dt;
      this.ambientPos[i3 + 1] -= (fallRate * sp + Math.cos(this.elapsedTime * 1.5 + seed) * 0.3) * dt;
      this.ambientPos[i3 + 2] += (this.currentBiome === 'ICE' ? drift * 0.4 : 0) * dt;

      // In Sahara, frame the dunes & screen edges WITHOUT blowing sand across the track or obstacles!
      if (this.currentBiome === 'SAHARA' && Math.abs(this.ambientPos[i3]) < 5.6) {
        this.ambientPos[i3] = this.ambientPos[i3] >= 0 ? 5.8 + (i % 7) * 1.8 : -5.8 - (i % 7) * 1.8;
      }

      // Wrap box tightly around player Z
      if (this.ambientPos[i3 + 2] > this.playerZ + 14) this.ambientPos[i3 + 2] -= 96;
      if (this.ambientPos[i3 + 2] < this.playerZ - 82) this.ambientPos[i3 + 2] += 96;
      if (this.ambientPos[i3 + 1] < 0.2) this.ambientPos[i3 + 1] = this.currentBiome === 'SAHARA' ? 5.5 : 15.5;
      if (this.ambientPos[i3 + 1] > (this.currentBiome === 'SAHARA' ? 6.5 : 16.5)) this.ambientPos[i3 + 1] = 0.6;
      if (this.ambientPos[i3] > 22) this.ambientPos[i3] = -22;
      if (this.ambientPos[i3] < -22) this.ambientPos[i3] = 22;
    }
    (this.ambientGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    // 11. Burst dust / debris simulation
    for (let i = 0; i < this.burstMax; i++) {
      const p = this.burstPool[i];
      if (p.life <= 0) {
        this.burstPos[i * 3 + 1] = -999;
        continue;
      }
      p.life -= dt;
      p.vy -= 14 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      this.burstPos[i * 3] = p.x;
      this.burstPos[i * 3 + 1] = Math.max(-2, p.y);
      this.burstPos[i * 3 + 2] = p.z;
    }
    (this.burstGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    // 12. Dynamic third-person chase camera with FOV speed kick & micro screen shake!
    const speedRatio = THREE.MathUtils.clamp(this.speed / MAX_RUN_SPEED_LAP1, 0, 1.35);
    const targetFov = 60 + speedRatio * 15;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
      this.camera.updateProjectionMatrix();
    }

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const decay = this.shakeTimer * 3.0;
      const mag = Math.min(this.shakeIntensity, this.shakeIntensity * decay);
      shakeX = (Math.random() - 0.5) * mag;
      shakeY = (Math.random() - 0.5) * mag;
      if (this.shakeTimer <= 0) this.shakeIntensity = 0;
    }

    const camTargetY = 3.95 + Math.max(-1.0, this.playerY * 0.52) - speedRatio * 0.25;
    const camTargetZ = this.playerZ + 7.6 + speedRatio * 0.9;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, shakeX, 14, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camTargetY + shakeY, 10, dt);
    this.camera.position.z = this.deathReason === 'gap' ? this.playerZ + 8.5 : camTargetZ;
    this.camera.lookAt(shakeX * 0.35, 1.55 + Math.max(-2.5, this.playerY * 0.48), this.playerZ - 14);

    // 13. Speed lines 2D overlay when sprinting fast
    this.drawSpeedLines(speedRatio);
  }

  private drawSpeedLines(speedRatio: number): void {
    const ctx = this.speedLinesCtx;
    const c = this.speedLinesCanvas;
    if (!ctx || !c) return;
    const w = c.width;
    const h = c.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle biome-transition accent glow wash around viewport edges
    if (this.biomeFlashAlpha > 0.01) {
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.12, w * 0.5, h * 0.5, Math.hypot(w, h) * 0.55);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      const hex = BIOMES[this.currentBiome].accentHex;
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, ${this.biomeFlashAlpha * 0.48})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // Dramatic Anime skin transformation radial cyan/magenta burst flash when entering Tokyo!
    if (this.animeTransformFlash > 0.02) {
      const f = this.animeTransformFlash;
      ctx.save();
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, Math.hypot(w, h) * 0.55);
      grad.addColorStop(0, `rgba(255, 255, 255, ${f * 0.45})`);
      grad.addColorStop(0.45, `rgba(0, 240, 255, ${f * 0.28})`);
      grad.addColorStop(1, `rgba(255, 46, 147, ${f * 0.32})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    if (this.phase !== 'running' || speedRatio < 0.52) return;
    const intensity = Math.min(1, (speedRatio - 0.52) / 0.6);
    const cx = w * 0.5;
    const cy = h * 0.48;
    const isTokyo = this.currentBiome === 'TOKYO';
    const lines = Math.floor((isTokyo ? 22 : 10) + intensity * (isTokyo ? 26 : 18));

    ctx.save();
    ctx.strokeStyle =
      this.currentBiome === 'ICE'
        ? `rgba(180, 245, 255, ${0.22 * intensity})`
        : this.currentBiome === 'SAHARA'
          ? `rgba(255, 224, 150, ${0.2 * intensity})`
          : this.currentBiome === 'BERLIN'
            ? `rgba(255, 210, 120, ${0.22 * intensity})`
            : this.currentBiome === 'MEXICO'
              ? `rgba(255, 118, 168, ${0.24 * intensity})`
              : isTokyo
                ? `rgba(255, 255, 255, ${0.42 * intensity})`
                : this.currentBiome === 'VENICE'
                  ? `rgba(255, 218, 128, ${0.24 * intensity})`
                  : `rgba(220, 255, 190, ${0.18 * intensity})`;
    ctx.lineWidth = isTokyo ? 2.1 : 1.6;
    ctx.lineCap = 'round';

    const maxR = Math.hypot(w, h) * 0.55;
    for (let i = 0; i < lines; i++) {
      const ang = (i / lines) * Math.PI * 2 + Math.sin(this.elapsedTime * 19 + i * 3.1) * 0.08;
      const pulse = Math.sin(this.elapsedTime * 28 + i * 11.7) * 0.5 + 0.5;
      const innerR = maxR * ((isTokyo ? 0.62 : 0.58) + pulse * 0.22);
      const outerR = maxR * (0.95 + pulse * 0.14);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * innerR, cy + Math.sin(ang) * innerR);
      ctx.lineTo(cx + Math.cos(ang) * outerR, cy + Math.sin(ang) * outerR);
      ctx.stroke();
    }
    ctx.restore();
  }

  private pushHud(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastHudPushMs < 55) return;
    this.lastHudPushMs = now;
    this.onHudUpdate({
      distance: Math.floor(this.distance),
      bestDistance: Math.floor(this.bestDistance),
      newBest: this.newBest,
      biome: this.currentBiome,
      biomeProgress: (this.distance % BIOME_LENGTH) / BIOME_LENGTH,
      lap: getLapForDistance(this.distance),
      speedKmh: Math.round(this.speed * 1.45),
      phase: this.phase,
      deathReason: this.deathReason,
      isRunningHeld: this.holdW,
      muted: this.audio.isMuted(),
      biomeBanner: this.biomeBanner,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastFrameMs) / 1000;
      this.lastFrameMs = now;
      // Strict delta-time clamping so tab switches never spike physics
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      this.stepSimulation(dt);
      this.renderer.render(this.scene, this.camera);
      this.pushHud(false);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    this.lastFrameMs = performance.now();
    this.frameId = requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
  }

  public dispose(): void {
    this.disposed = true;
    this.stopLoop();

    const canvas = this.renderer.domElement;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('resize', this.handleResize);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    for (const seg of this.segments) {
      this.scene.remove(seg.group);
      seg.dispose();
    }
    this.segments = [];

    this.ambientGeo.dispose();
    this.ambientMat.dispose();
    this.burstGeo.dispose();
    this.burstMat.dispose();
    this.leafGeo.dispose();
    this.leafMat.dispose();
    this.character.dispose();
    this.sky.dispose();
    this.factory.dispose();
    this.textures.dispose();
    this.audio.dispose();

    this.renderer.dispose();
    if (canvas.parentElement === this.mountEl) {
      this.mountEl.removeChild(canvas);
    }
  }
}

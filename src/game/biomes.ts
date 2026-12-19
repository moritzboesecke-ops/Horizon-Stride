import * as THREE from 'three';
import { AnimalFactory, AnimatedAnimal } from './animals';
import { BiomeId } from './types';
import { ProceduralTexturePack } from './textures';

export const TRACK_WIDTH = 5.6;
export const SEGMENT_LENGTH = 8.0;

export interface SkySystem {
  group: THREE.Group;
  skyMat: THREE.ShaderMaterial;
  auroraGroup: THREE.Group;
  auroraMat: THREE.ShaderMaterial;
  heatHazeMat: THREE.ShaderMaterial;
  horizonRidgeMat: THREE.MeshBasicMaterial;
  starsMat: THREE.PointsMaterial;
  sunMesh: THREE.Mesh;
  sunHalo: THREE.Mesh;
  fernsehturm: THREE.Group;
  fernsehturmBeaconMat: THREE.MeshBasicMaterial;
  pyramids: THREE.Group;
  matterhorn: THREE.Group;
  tokyoTower: THREE.Group;
  tokyoTowerBeaconMat: THREE.MeshBasicMaterial;
  tokyoMonorail: THREE.Group;
  tokyoTrain: THREE.Group;
  veniceCampanile: THREE.Group;
  dispose: () => void;
}

export function createSkySystem(glowTex: THREE.Texture): SkySystem {
  const disposables: { dispose: () => void }[] = [];
  const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const tMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  const group = new THREE.Group();

  // 3-stop smooth atmospheric gradient sky dome
  const skyMat = tMat(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color(0x051126) },
        uMid: { value: new THREE.Color(0x0f3258) },
        uHorizon: { value: new THREE.Color(0x4dbbd4) },
      },
      vertexShader: `
        varying vec3 vLocalPos;
        void main() {
          vLocalPos = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uHorizon;
        varying vec3 vLocalPos;
        void main() {
          float h = clamp(vLocalPos.y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
          col = mix(col, uTop, smoothstep(0.24, 0.82, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  );
  const skyDome = new THREE.Mesh(tGeo(new THREE.SphereGeometry(280, 28, 18)), skyMat);
  group.add(skyDome);

  // Twinkling polar/twilight stars
  const starCount = 420;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42 + 0.06;
    const r = 240;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  const starsGeo = tGeo(new THREE.BufferGeometry());
  starsGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starsMat = tMat(
    new THREE.PointsMaterial({
      color: 0xffffff,
      size: 2.2,
      map: glowTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      fog: false,
    }),
  );
  const stars = new THREE.Points(starsGeo, starsMat);
  group.add(stars);

  // Dramatic Horizon Sun / Moon Disc + Halo
  const sunMat = tMat(
    new THREE.MeshBasicMaterial({
      color: 0xbaf2ff,
      fog: false,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    }),
  );
  const sunMesh = new THREE.Mesh(tGeo(new THREE.CircleGeometry(18, 32)), sunMat);
  sunMesh.position.set(0, 48, -220);
  group.add(sunMesh);

  const haloMat = tMat(
    new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xbaf2ff,
      fog: false,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const sunHalo = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(110, 110)), haloMat);
  sunHalo.position.set(0, 48, -222);
  group.add(sunHalo);

  // Custom GLSL Aurora Borealis ribbons for Arctic Ice!
  const auroraGroup = new THREE.Group();
  const auroraMat = tMat(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uAlpha: { value: 1.0 },
      },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 pos = position;
          pos.z += sin(pos.x * 0.032 + uTime * 0.65) * 14.0 + cos(pos.x * 0.075 - uTime * 0.45) * 5.0;
          pos.y += sin(pos.x * 0.025 + uTime * 0.35) * 4.5;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uAlpha;
        varying vec2 vUv;
        void main() {
          float curtain = pow(sin(vUv.x * 26.0 + uTime * 0.9) * 0.5 + 0.5, 1.6);
          float ribbon2 = pow(sin(vUv.x * 13.0 - uTime * 0.55 + 1.8) * 0.5 + 0.5, 1.4);
          float verticalFade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
          float edgeFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
          vec3 c1 = vec3(0.08, 0.98, 0.72);
          vec3 c2 = vec3(0.18, 0.68, 1.0);
          vec3 c3 = vec3(0.68, 0.35, 1.0);
          vec3 col = mix(c1, c2, smoothstep(0.1, 0.6, vUv.y));
          col = mix(col, c3, smoothstep(0.55, 0.95, vUv.y));
          float alpha = (0.38 + 0.62 * curtain) * (0.45 + 0.55 * ribbon2) * verticalFade * edgeFade * uAlpha * 0.72;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }),
  );

  const ribbon1 = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(280, 44, 48, 4)), auroraMat);
  ribbon1.position.set(0, 62, -165);
  ribbon1.rotation.x = 0.25;
  ribbon1.rotation.z = -0.06;
  auroraGroup.add(ribbon1);

  const ribbon2 = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(240, 34, 40, 4)), auroraMat);
  ribbon2.position.set(-28, 76, -185);
  ribbon2.rotation.x = 0.35;
  ribbon2.rotation.z = 0.08;
  auroraGroup.add(ribbon2);
  group.add(auroraGroup);

  // Iconic BERLINER FERNSEHTURM (TV Tower) hovering cleanly on the horizon skyline!
  const fernsehturm = new THREE.Group();
  const towerDarkMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x262436,
      roughness: 0.55,
      metalness: 0.4,
      emissive: 0x161224,
      emissiveIntensity: 0.4,
    }),
  );
  const sphereMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xdad4e6,
      roughness: 0.22,
      metalness: 0.92,
      emissive: 0xffa65c,
      emissiveIntensity: 0.35,
    }),
  );
  const beaconMat = tMat(
    new THREE.MeshBasicMaterial({
      color: 0xff3b3b,
      fog: false,
    }),
  );
  const windowRingMat = tMat(
    new THREE.MeshBasicMaterial({
      color: 0xffcf73,
      fog: false,
    }),
  );

  const shaft = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(1.7, 5.2, 108, 12)), towerDarkMat);
  shaft.position.y = 54;
  fernsehturm.add(shaft);

  const sphere = new THREE.Mesh(tGeo(new THREE.SphereGeometry(11.5, 24, 18)), sphereMat);
  sphere.position.y = 92;
  fernsehturm.add(sphere);

  const obsRing = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(11.9, 11.9, 2.2, 24)), windowRingMat);
  obsRing.position.y = 90.5;
  fernsehturm.add(obsRing);

  const upperRing = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(9.6, 10.6, 1.4, 20)), towerDarkMat);
  upperRing.position.y = 98.5;
  fernsehturm.add(upperRing);

  const spire = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.28, 1.6, 56, 10)), towerDarkMat);
  spire.position.y = 128;
  fernsehturm.add(spire);

  const redStripe1 = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.6, 0.72, 6, 8)), beaconMat);
  redStripe1.position.y = 142;
  fernsehturm.add(redStripe1);

  const beacon = new THREE.Mesh(tGeo(new THREE.SphereGeometry(1.4, 10, 10)), beaconMat);
  beacon.position.y = 156.5;
  fernsehturm.add(beacon);

  // Offset nicely right-of-center behind the Brandenburg Gate viewline!
  fernsehturm.position.set(42, -160, -185);
  group.add(fernsehturm);

  // Iconic GREAT PYRAMIDS OF GIZA rising majestically on the Sahara horizon!
  const pyramids = new THREE.Group();
  const pyrStoneMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xdca05a,
      roughness: 0.78,
      metalness: 0.04,
      emissive: 0x3b1f09,
      emissiveIntensity: 0.25,
    }),
  );
  const pyrGoldMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd152,
      roughness: 0.22,
      metalness: 0.88,
      emissive: 0x5c3800,
      emissiveIntensity: 0.4,
    }),
  );
  const pyramidSpecs = [
    { x: -64, r: 42, h: 48, z: -188 },
    { x: 26, r: 58, h: 68, z: -206 },
    { x: 92, r: 34, h: 38, z: -176 },
  ];
  for (const ps of pyramidSpecs) {
    const pBody = new THREE.Mesh(tGeo(new THREE.ConeGeometry(ps.r, ps.h, 4)), pyrStoneMat);
    pBody.position.set(ps.x, ps.h * 0.5 - 2, ps.z);
    pBody.rotation.y = Math.PI * 0.25 + 0.14;
    pyramids.add(pBody);
    const capH = ps.h * 0.18;
    const capR = ps.r * 0.18;
    const cap = new THREE.Mesh(tGeo(new THREE.ConeGeometry(capR, capH, 4)), pyrGoldMat);
    cap.position.set(ps.x, ps.h - capH * 0.5 - 2, ps.z);
    cap.rotation.y = Math.PI * 0.25 + 0.14;
    pyramids.add(cap);
  }
  pyramids.position.y = -95;
  group.add(pyramids);

  // Iconic MATTERHORN PEAK & Alpine Range rising dramatically behind the Arctic Glacier!
  const matterhorn = new THREE.Group();
  const rockGneissMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x354354,
      roughness: 0.9,
      metalness: 0.08,
      flatShading: true,
    }),
  );
  const alpineSnowMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4fbff,
      roughness: 0.62,
      metalness: 0.04,
      emissive: 0x1a3854,
      emissiveIntensity: 0.16,
      flatShading: true,
    }),
  );
  const alpineSunSnowMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff5e6,
      roughness: 0.52,
      metalness: 0.06,
      emissive: 0x5c422c,
      emissiveIntensity: 0.22,
      flatShading: true,
    }),
  );

  // Sculpted iconic curved-horn Matterhorn peak geometry (steep pyramidal arêtes & slight heroic curve!)
  const hornGeo = tGeo(new THREE.ConeGeometry(46, 94, 4, 10));
  const hPos = hornGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < hPos.count; i++) {
    const vx = hPos.getX(i);
    const vy = hPos.getY(i);
    const vz = hPos.getZ(i);
    const normH = (vy + 47) / 94; // 0 base -> 1 summit
    // Iconic slight alpine hook leaning gracefully to the right near summit!
    const curveX = Math.pow(normH, 2.2) * 14.5;
    const curveZ = -Math.pow(normH, 1.8) * 6.0;
    // Dramatic concave sweeping slopes (wider proud shoulders, razor-steep upper pyramid!)
    const pinch = 1.0 - Math.sin(normH * Math.PI) * 0.24;
    const ridgeNoise = Math.sin(vx * 0.18 + vy * 0.12) * (1 - normH) * 2.4;
    hPos.setXYZ(i, vx * pinch + curveX + ridgeNoise, vy, vz * pinch + curveZ);
  }
  hornGeo.computeVertexNormals();

  const hornBody = new THREE.Mesh(hornGeo, rockGneissMat);
  hornBody.position.set(16, 46, -184);
  hornBody.rotation.y = Math.PI * 0.18;
  matterhorn.add(hornBody);

  // Crisp sunlit snow face draping the eastern/upper ridge of the Matterhorn!
  const snowCapGeo = tGeo(new THREE.ConeGeometry(28, 58, 4, 6));
  const sPos = snowCapGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sPos.count; i++) {
    const vx = sPos.getX(i);
    const vy = sPos.getY(i);
    const vz = sPos.getZ(i);
    const normH = (vy + 29) / 58;
    sPos.setXYZ(i, vx * (1 - normH * 0.16) + Math.pow(normH, 2.0) * 9.5, vy, vz);
  }
  snowCapGeo.computeVertexNormals();
  const hornSnowFace = new THREE.Mesh(snowCapGeo, alpineSunSnowMat);
  hornSnowFace.position.set(22, 65, -180);
  hornSnowFace.rotation.y = Math.PI * 0.19;
  hornSnowFace.scale.set(0.95, 1.02, 0.88);
  matterhorn.add(hornSnowFace);

  // Broad snow-draped alpine glacier shoulder & flanking jagged peaks (Dent d'Hérens / Monte Rosa range)
  const shoulderSpecs = [
    { x: -82, r: 44, h: 48, z: -196, snow: true },
    { x: -42, r: 34, h: 58, z: -188, snow: false },
    { x: -16, r: 28, h: 36, z: -178, snow: true },
    { x: 64, r: 42, h: 54, z: -192, snow: true },
    { x: 102, r: 38, h: 42, z: -202, snow: false },
  ];
  for (const sp of shoulderSpecs) {
    const p = new THREE.Mesh(tGeo(new THREE.ConeGeometry(sp.r, sp.h, 5)), sp.snow ? alpineSnowMat : rockGneissMat);
    p.position.set(sp.x, sp.h * 0.44 - 2, sp.z);
    p.rotation.y = sp.x * 0.04;
    matterhorn.add(p);
    if (!sp.snow) {
      const cap = new THREE.Mesh(tGeo(new THREE.ConeGeometry(sp.r * 0.48, sp.h * 0.42, 5)), alpineSnowMat);
      cap.position.set(sp.x + 2, sp.h * 0.72 - 2, sp.z + 2);
      cap.rotation.y = sp.x * 0.04;
      matterhorn.add(cap);
    }
  }
  matterhorn.position.y = 0; // Visible immediately at start in ICE biome!
  group.add(matterhorn);

  // Iconic TOKYO TOWER (red-and-white lattice silhouette rising dramatically in neon night skyline!)
  const tokyoTower = new THREE.Group();
  const ttRedMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xff3b2f,
      emissive: 0xb81a14,
      emissiveIntensity: 0.72,
      roughness: 0.42,
      metalness: 0.35,
    }),
  );
  const ttWhiteMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4f8ff,
      emissive: 0xffa6d0,
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.3,
    }),
  );
  const ttGlowMat = tMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe49e,
      fog: false,
    }),
  );
  const tokyoTowerBeaconMat = tMat(
    new THREE.MeshBasicMaterial({
      color: 0xff2b3d,
      fog: false,
    }),
  );

  // 4 sweeping flared Eiffel-inspired lattice legs meeting at main observation deck!
  const legGeo = tGeo(new THREE.BoxGeometry(2.8, 58, 2.8));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, ttRedMat);
      leg.position.set(sx * 11.5, 25, sz * 11.5);
      leg.rotation.z = sx * 0.24;
      leg.rotation.x = -sz * 0.24;
      tokyoTower.add(leg);
    }
  }
  // Horizontal red/white striped structural tiers
  const ttTiers = [
    { y: 16, w: 22, h: 3.5, mat: ttWhiteMat },
    { y: 34, w: 16, h: 3.5, mat: ttRedMat },
    { y: 52, w: 12, h: 6.5, mat: ttWhiteMat }, // Main deck body
    { y: 52.5, w: 13.5, h: 2.8, mat: ttGlowMat }, // Glowing Main Observatory windows
    { y: 72, w: 9.0, h: 18, mat: ttRedMat },
    { y: 88, w: 6.8, h: 14, mat: ttWhiteMat },
    { y: 98, w: 8.6, h: 4.5, mat: ttRedMat }, // Special Observatory deck
    { y: 98.5, w: 9.4, h: 2.2, mat: ttGlowMat },
    { y: 118, w: 4.2, h: 34, mat: ttRedMat },
    { y: 140, w: 2.2, h: 18, mat: ttWhiteMat },
  ];
  for (const tier of ttTiers) {
    const m = new THREE.Mesh(tGeo(new THREE.BoxGeometry(tier.w, tier.h, tier.w)), tier.mat);
    m.position.y = tier.y;
    tokyoTower.add(m);
  }
  const ttSpire = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.35, 1.3, 28, 8)), ttWhiteMat);
  ttSpire.position.y = 160;
  tokyoTower.add(ttSpire);
  const ttBeacon = new THREE.Mesh(tGeo(new THREE.SphereGeometry(1.75, 10, 10)), tokyoTowerBeaconMat);
  ttBeacon.position.y = 175;
  tokyoTower.add(ttBeacon);

  tokyoTower.position.set(34, -185, -182);
  group.add(tokyoTower);

  // Elevated neon MONORAIL / BULLET TRAIN (Shinkansen) viaduct crossing horizontally high above the skyline!
  const tokyoMonorail = new THREE.Group();
  const railMat = tMat(new THREE.MeshStandardMaterial({ color: 0x1a1e38, roughness: 0.55, metalness: 0.55 }));
  const railGlowMat = tMat(new THREE.MeshBasicMaterial({ color: 0x00f0ff, fog: false }));
  const bridgeDeck = new THREE.Mesh(tGeo(new THREE.BoxGeometry(220, 2.2, 5.2)), railMat);
  bridgeDeck.position.set(0, 32, -88);
  tokyoMonorail.add(bridgeDeck);
  const railStrip = new THREE.Mesh(tGeo(new THREE.BoxGeometry(220, 0.35, 5.45)), railGlowMat);
  railStrip.position.set(0, 31.1, -88);
  tokyoMonorail.add(railStrip);
  for (const px of [-56, -24, 24, 56]) {
    const pillar = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.8, 36, 3.2)), railMat);
    pillar.position.set(px, 14, -88);
    tokyoMonorail.add(pillar);
  }

  // Sleek glowing Shinkansen bullet train cars!
  const tokyoTrain = new THREE.Group();
  const trainBodyMat = tMat(new THREE.MeshBasicMaterial({ color: 0xf4fbff, fog: false }));
  const trainStripeMat = tMat(new THREE.MeshBasicMaterial({ color: 0xff2e93, fog: false }));
  const trainWinMat = tMat(new THREE.MeshBasicMaterial({ color: 0x00f5ff, fog: false }));
  for (let c = 0; c < 4; c++) {
    const cx = c * -13.2;
    const car = new THREE.Mesh(tGeo(new THREE.BoxGeometry(12.2, 2.8, 3.4)), trainBodyMat);
    car.position.set(cx, 34.8, -88);
    tokyoTrain.add(car);
    const stripe = new THREE.Mesh(tGeo(new THREE.BoxGeometry(12.3, 0.48, 3.52)), trainStripeMat);
    stripe.position.set(cx, 34.0, -88);
    tokyoTrain.add(stripe);
    const win = new THREE.Mesh(tGeo(new THREE.BoxGeometry(10.8, 0.85, 3.56)), trainWinMat);
    win.position.set(cx, 35.1, -88);
    tokyoTrain.add(win);
  }
  const nose = new THREE.Mesh(tGeo(new THREE.ConeGeometry(1.75, 5.5, 8)), trainBodyMat);
  nose.rotation.z = -Math.PI / 2;
  nose.position.set(8.6, 34.6, -88);
  tokyoTrain.add(nose);
  tokyoTrain.position.x = -120;
  tokyoMonorail.add(tokyoTrain);

  tokyoMonorail.position.y = -48;
  group.add(tokyoMonorail);

  // Iconic ST. MARK'S CAMPANILE bell tower silhouette glowing in Venetian golden sunset!
  const veniceCampanile = new THREE.Group();
  const cmpBrickMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xc26148,
      emissive: 0x4a1f14,
      emissiveIntensity: 0.28,
      roughness: 0.82,
    }),
  );
  const cmpMarbleMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xf7f1e3,
      roughness: 0.45,
      metalness: 0.08,
    }),
  );
  const cmpGoldMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd252,
      emissive: 0x704800,
      emissiveIntensity: 0.42,
      roughness: 0.24,
      metalness: 0.88,
    }),
  );
  const cmpShaft = new THREE.Mesh(tGeo(new THREE.BoxGeometry(11.5, 68, 11.5)), cmpBrickMat);
  cmpShaft.position.y = 32;
  veniceCampanile.add(cmpShaft);
  const cmpLoggia = new THREE.Mesh(tGeo(new THREE.BoxGeometry(12.2, 13.5, 12.2)), cmpMarbleMat);
  cmpLoggia.position.y = 72;
  veniceCampanile.add(cmpLoggia);
  const cmpArchDark = tMat(new THREE.MeshBasicMaterial({ color: 0x3b2a2c }));
  for (const ax of [-3.2, 0, 3.2]) {
    const win = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.1, 8.2, 12.6)), cmpArchDark);
    win.position.set(ax, 72.2, 0);
    veniceCampanile.add(win);
  }
  const cmpAttic = new THREE.Mesh(tGeo(new THREE.BoxGeometry(12.6, 5.2, 12.6)), cmpBrickMat);
  cmpAttic.position.y = 81.2;
  veniceCampanile.add(cmpAttic);
  const cmpPyramid = new THREE.Mesh(tGeo(new THREE.ConeGeometry(9.0, 26, 4)), cmpGoldMat);
  cmpPyramid.rotation.y = Math.PI * 0.25;
  cmpPyramid.position.y = 96.8;
  veniceCampanile.add(cmpPyramid);
  const cmpTip = new THREE.Mesh(tGeo(new THREE.SphereGeometry(1.5, 10, 10)), cmpGoldMat);
  cmpTip.position.y = 110.5;
  veniceCampanile.add(cmpTip);

  // Subtle flanking domes inspired by Basilica di Santa Maria della Salute
  for (const dSpec of [
    { x: -34, r: 16, z: -188 },
    { x: 64, r: 12, z: -195 },
  ]) {
    const drum = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(dSpec.r * 0.92, dSpec.r * 0.98, 16, 14)), cmpMarbleMat);
    drum.position.set(dSpec.x, 8, dSpec.z);
    veniceCampanile.add(drum);
    const dome = new THREE.Mesh(
      tGeo(new THREE.SphereGeometry(dSpec.r * 0.92, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      cmpMarbleMat,
    );
    dome.position.set(dSpec.x, 16, dSpec.z);
    veniceCampanile.add(dome);
    const lantern = new THREE.Mesh(tGeo(new THREE.ConeGeometry(2.6, 7.5, 8)), cmpGoldMat);
    lantern.position.set(dSpec.x, 16 + dSpec.r * 0.92 + 3.2, dSpec.z);
    veniceCampanile.add(lantern);
  }

  veniceCampanile.position.set(-28, -145, -186);
  group.add(veniceCampanile);

  // Whisper-subtle distant horizon Heat Haze curtain (pushed behind pyramids so track stays crystal-clear!)
  const heatHazeMat = tMat(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uAlpha: { value: 0.0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uAlpha;
        varying vec2 vUv;
        void main() {
          float wave = sin(vUv.x * 32.0 + uTime * 3.0 + sin(vUv.y * 14.0 - uTime * 2.0) * 1.1);
          float band = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
          float shimmer = 0.45 + 0.55 * (wave * 0.5 + 0.5);
          vec3 col = mix(vec3(1.0, 0.78, 0.42), vec3(1.0, 0.94, 0.76), vUv.y);
          gl_FragColor = vec4(col, shimmer * band * uAlpha * 0.11);
        }
      `,
    }),
  );
  const heatHaze = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(240, 20)), heatHazeMat);
  heatHaze.position.set(0, 8, -214);
  group.add(heatHaze);

  // Subtle panoramic distant mountain / dune / skyline ridge ring for infinite horizon depth
  const horizonRidgeMat = tMat(
    new THREE.MeshBasicMaterial({
      color: 0x164266,
      transparent: true,
      opacity: 0.55,
      fog: true,
    }),
  );
  const ridgeGroup = new THREE.Group();
  const ridgeCount = 16;
  for (let i = 0; i < ridgeCount; i++) {
    const t = (i / (ridgeCount - 1) - 0.5) * 2.0; // -1..1 across horizon
    const rx = t * 145;
    const h = 16 + Math.abs(Math.sin(i * 1.9 + 0.5)) * 26;
    const r = 22 + Math.abs(Math.cos(i * 2.3)) * 18;
    const peak = new THREE.Mesh(tGeo(new THREE.ConeGeometry(r, h, 4)), horizonRidgeMat);
    peak.position.set(rx, h * 0.4 - 4, -195 - Math.abs(t) * 20);
    peak.rotation.y = Math.PI * 0.25 + i * 0.2;
    ridgeGroup.add(peak);
  }
  group.add(ridgeGroup);

  return {
    group,
    skyMat,
    auroraGroup,
    auroraMat,
    heatHazeMat,
    horizonRidgeMat,
    starsMat,
    sunMesh,
    sunHalo,
    fernsehturm,
    fernsehturmBeaconMat: beaconMat,
    pyramids,
    matterhorn,
    tokyoTower,
    tokyoTowerBeaconMat,
    tokyoMonorail,
    tokyoTrain,
    veniceCampanile,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

export interface ObstacleBox {
  centerX: number;
  halfW: number;
  minY: number;
  maxY: number;
  centerZ: number;
  halfD: number;
}

export interface SwingingVine {
  pivot: THREE.Object3D;
  phase: number;
  speed: number;
  amp: number;
}

export interface FloatingProp {
  obj: THREE.Object3D;
  baseY: number;
  phase: number;
  spinSpeed: number;
  collected?: boolean;
}

export interface PigeonFlock {
  birds: {
    group: THREE.Group;
    wingL: THREE.Mesh;
    wingR: THREE.Mesh;
    vx: number;
    vy: number;
    vz: number;
    phase: number;
  }[];
  triggered: boolean;
  triggerZ: number;
  age: number;
}

export interface BobbingGondola {
  group: THREE.Group;
  baseY: number;
  phase: number;
}

export interface BuiltSegment {
  group: THREE.Group;
  biome: BiomeId;
  worldZ: number;
  isGap: boolean;
  gapMinZ: number;
  gapMaxZ: number;
  obstacle: ObstacleBox | null;
  swingingVines: SwingingVine[];
  animals: AnimatedAnimal[];
  floatingProps: FloatingProp[];
  gondolas: BobbingGondola[];
  pigeonFlocks: PigeonFlock[];
  isBrandenburgGate: boolean;
  isToriiGate: boolean;
  gatePassed: boolean;
  dispose: () => void;
}

export class BiomeAssetFactory {
  private geos: THREE.BufferGeometry[] = [];
  private mats: THREE.Material[] = [];
  private animalFactory = new AnimalFactory();

  // Shared materials keyed for batch efficiency & crisp PBR variation
  private iceRoadMat: THREE.MeshPhysicalMaterial;
  private iceBankMat: THREE.MeshStandardMaterial;
  private iceSpireMat: THREE.MeshPhysicalMaterial;
  private iceSpikeBrightMat: THREE.MeshPhysicalMaterial;
  private iceDarkBaseMat: THREE.MeshStandardMaterial;
  private arcticWaterMat: THREE.MeshPhysicalMaterial;
  private frostMat: THREE.MeshStandardMaterial;
  private crateMat: THREE.MeshStandardMaterial;
  private pineMat: THREE.MeshStandardMaterial;

  private jungleRoadMat: THREE.MeshStandardMaterial;
  private jungleBankMat: THREE.MeshStandardMaterial;
  private stoneRuinMat: THREE.MeshStandardMaterial;
  private mossMat: THREE.MeshStandardMaterial;
  private vineMat: THREE.MeshStandardMaterial;
  private logBarkMat: THREE.MeshStandardMaterial;
  private glyphGlowMat: THREE.MeshStandardMaterial;
  private sunbeamMat: THREE.MeshBasicMaterial;
  private canopyMat: THREE.MeshStandardMaterial;
  private monsteraMat: THREE.MeshStandardMaterial;
  private orchidMagentaMat: THREE.MeshStandardMaterial;
  private birdOrangeMat: THREE.MeshStandardMaterial;
  private hibiscusRedMat: THREE.MeshStandardMaterial;
  private blossomYellowMat: THREE.MeshStandardMaterial;
  private bromeliadMat: THREE.MeshStandardMaterial;

  private saharaRoadMat: THREE.MeshStandardMaterial;
  private saharaDuneMat: THREE.MeshStandardMaterial;
  private sandstoneMat: THREE.MeshStandardMaterial;
  private goldTipMat: THREE.MeshStandardMaterial;
  private terracottaMat: THREE.MeshStandardMaterial;
  private lapisMat: THREE.MeshStandardMaterial;
  private tealCeramicMat: THREE.MeshStandardMaterial;
  private obsidianBasaltMat: THREE.MeshStandardMaterial;
  private charredTimberMat: THREE.MeshStandardMaterial;
  private crimsonClothMat: THREE.MeshStandardMaterial;
  private obsShadowMat: THREE.MeshBasicMaterial;
  private oasisWaterMat: THREE.MeshPhysicalMaterial;
  private woodSpikeMat: THREE.MeshStandardMaterial;
  private palmTrunkMat: THREE.MeshStandardMaterial;
  private palmLeafMat: THREE.MeshStandardMaterial;

  private berlinRoadMat: THREE.MeshStandardMaterial;
  private berlinSidewalkMat: THREE.MeshStandardMaterial;
  private berlinBuildingMat: THREE.MeshStandardMaterial;
  private berlinSandstoneMat: THREE.MeshStandardMaterial;
  private berlinRoofMat: THREE.MeshStandardMaterial;
  private lamppostIronMat: THREE.MeshStandardMaterial;
  private lampGlowMat: THREE.MeshBasicMaterial;
  private hazardMat: THREE.MeshStandardMaterial;
  private amberBeaconMat: THREE.MeshStandardMaterial;
  private yellowBikeMat: THREE.MeshStandardMaterial;
  private tireMat: THREE.MeshStandardMaterial;
  private bollardMat: THREE.MeshStandardMaterial;
  private ubahnMat: THREE.MeshBasicMaterial;
  private streetSignMat: THREE.MeshBasicMaterial;
  private lampPoolMat: THREE.MeshBasicMaterial;
  private lampHaloMat: THREE.MeshBasicMaterial;
  private lindenLeafMat: THREE.MeshStandardMaterial;
  private copperQuadrigaMat: THREE.MeshStandardMaterial;
  private milepostMat: THREE.MeshStandardMaterial;

  // Arctic Ice upgrades & volumetric light shafts
  private expeditionLanternMat: THREE.MeshStandardMaterial;
  private alpineBoulderMat: THREE.MeshStandardMaterial;
  private polarCrateRedMat: THREE.MeshStandardMaterial;
  private coldShaftMat: THREE.MeshBasicMaterial;
  private fiestaShaftMat: THREE.MeshBasicMaterial;

  // Mexico City materials
  private mexicoRoadMat: THREE.MeshStandardMaterial;
  private mexicoBankMat: THREE.MeshStandardMaterial;
  private mexicoFacadeMats: THREE.MeshStandardMaterial[];
  private awningMat: THREE.MeshStandardMaterial;
  private signTacosMat: THREE.MeshBasicMaterial;
  private signSalsaMat: THREE.MeshBasicMaterial;
  private signBurritosMat: THREE.MeshBasicMaterial;
  private papelPicadoMat: THREE.MeshBasicMaterial;
  private stringLightBulbMat: THREE.MeshBasicMaterial;
  private cactusMat: THREE.MeshStandardMaterial;
  private bougainvilleaMat: THREE.MeshStandardMaterial;
  private burritoMat: THREE.MeshStandardMaterial;
  private salsaRedMat: THREE.MeshPhysicalMaterial;
  private salsaGreenMat: THREE.MeshPhysicalMaterial;
  private fiestaWoodMat: THREE.MeshStandardMaterial;
  private fiestaTealMat: THREE.MeshStandardMaterial;
  private fiestaMarigoldMat: THREE.MeshStandardMaterial;
  private fiestaMagentaMat: THREE.MeshStandardMaterial;
  private fiestaRedMat: THREE.MeshStandardMaterial;
  private metalGriddleMat: THREE.MeshStandardMaterial;

  // Anime Tokyo materials
  private tokyoRoadMat: THREE.MeshPhysicalMaterial;
  private tokyoBankMat: THREE.MeshStandardMaterial;
  private tokyoSkyscraperMat: THREE.MeshStandardMaterial;
  private tokyoSkyscraperDarkMat: THREE.MeshStandardMaterial;
  private tokyoBillboardMats: THREE.MeshBasicMaterial[];
  private toriiRedMat: THREE.MeshStandardMaterial;
  private toriiCapMat: THREE.MeshStandardMaterial;
  private tokyoAviationMat: THREE.MeshBasicMaterial;
  private tokyoLanternMat: THREE.MeshBasicMaterial;
  private tokyoNeonCyanMat: THREE.MeshBasicMaterial;
  private tokyoNeonMagentaMat: THREE.MeshBasicMaterial;
  private tokyoNeonYellowMat: THREE.MeshBasicMaterial;
  private tokyoHazardMat: THREE.MeshStandardMaterial;
  private tokyoVendingMat: THREE.MeshBasicMaterial;
  private tokyoVendingBodyMat: THREE.MeshStandardMaterial;
  private tokyoCyanShaftMat: THREE.MeshBasicMaterial;
  private tokyoMagentaShaftMat: THREE.MeshBasicMaterial;

  // Venice, Italy materials
  private veniceRoadMat: THREE.MeshStandardMaterial;
  private veniceWaterMat: THREE.MeshPhysicalMaterial;
  private veniceFacadeMats: THREE.MeshStandardMaterial[];
  private veniceMarbleMat: THREE.MeshStandardMaterial;
  private veniceIronMat: THREE.MeshStandardMaterial;
  private veniceGondolaMat: THREE.MeshPhysicalMaterial;
  private venicePoleMats: THREE.MeshStandardMaterial[];
  private veniceAwningMat: THREE.MeshStandardMaterial;
  private veniceLaundryMats: THREE.MeshStandardMaterial[];
  private veniceWineWoodMat: THREE.MeshStandardMaterial;
  private veniceAmphoraMat: THREE.MeshStandardMaterial;
  private veniceMaskGoldMat: THREE.MeshStandardMaterial;
  private veniceMaskCrimsonMat: THREE.MeshStandardMaterial;
  private venicePigeonMat: THREE.MeshStandardMaterial;
  private veniceShaftMat: THREE.MeshBasicMaterial;
  private veniceWaterTex: THREE.CanvasTexture;
  private veniceWaterBumpTex: THREE.CanvasTexture;

  // Shared geometries
  private roadSlabGeo: THREE.BoxGeometry;
  private bankWingGeo: THREE.BoxGeometry;

  constructor(tex: ProceduralTexturePack) {
    const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      this.geos.push(g);
      return g;
    };
    const tMat = <T extends THREE.Material>(m: T): T => {
      this.mats.push(m);
      return m;
    };

    // Track geometries
    this.roadSlabGeo = tGeo(new THREE.BoxGeometry(TRACK_WIDTH, 1.4, SEGMENT_LENGTH + 0.04));
    this.bankWingGeo = tGeo(new THREE.BoxGeometry(38, 1.6, SEGMENT_LENGTH + 0.1));

    // --- ICE (gleaming reflective glacier road with roughness map!) ---
    this.iceRoadMat = tMat(
      new THREE.MeshPhysicalMaterial({
        map: tex.iceRoad,
        bumpMap: tex.iceBump,
        bumpScale: 0.09,
        roughnessMap: tex.iceRoughness,
        roughness: 0.42,
        metalness: 0.22,
        clearcoat: 0.94,
        clearcoatRoughness: 0.08,
      }),
    );
    this.iceBankMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tex.iceBank,
        bumpMap: tex.iceBankBump,
        bumpScale: 0.14,
        roughness: 0.72,
        metalness: 0.06,
      }),
    );
    this.iceSpireMat = tMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x3ed5f5,
        roughness: 0.12,
        metalness: 0.08,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12,
        emissive: 0x0a4a6e,
        emissiveIntensity: 0.28,
      }),
    );
    this.iceSpikeBrightMat = tMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xaef9ff,
        roughness: 0.06,
        metalness: 0.08,
        clearcoat: 1.0,
        emissive: 0x1ca3d4,
        emissiveIntensity: 0.62,
      }),
    );
    this.iceDarkBaseMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x0a2942,
        roughness: 0.58,
        metalness: 0.22,
      }),
    );
    this.arcticWaterMat = tMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x031f36,
        roughness: 0.08,
        metalness: 0.25,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        emissive: 0x0a5b82,
        emissiveIntensity: 0.52,
      }),
    );
    this.frostMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xeafbff,
        roughness: 0.75,
        metalness: 0.0,
      }),
    );
    this.crateMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tex.crateWood,
        roughness: 0.72,
        metalness: 0.06,
      }),
    );
    this.pineMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x1d4d5e,
        roughness: 0.82,
        metalness: 0.02,
      }),
    );

    // --- JUNGLE ---
    this.jungleRoadMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tex.jungleRoad,
        bumpMap: tex.jungleBump,
        bumpScale: 0.12,
        roughness: 0.86,
        metalness: 0.04,
      }),
    );
    this.jungleBankMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tex.jungleBank,
        bumpMap: tex.jungleBankBump,
        bumpScale: 0.16,
        roughness: 0.92,
        metalness: 0.0,
      }),
    );
    this.stoneRuinMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x87836e,
        bumpMap: tex.jungleBump,
        bumpScale: 0.09,
        roughness: 0.84,
        metalness: 0.05,
      }),
    );
    this.mossMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x488232,
        roughness: 0.95,
        metalness: 0.0,
      }),
    );
    this.vineMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x2f6b24,
        roughness: 0.8,
        metalness: 0.02,
      }),
    );
    this.logBarkMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x5c3a20,
        roughness: 0.9,
        metalness: 0.02,
      }),
    );
    this.glyphGlowMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xffc84a,
        emissive: 0xff9b1f,
        emissiveIntensity: 1.3,
        roughness: 0.3,
        metalness: 0.4,
      }),
    );
    this.sunbeamMat = tMat(
      new THREE.MeshBasicMaterial({
        color: 0xffe49c,
        transparent: true,
        opacity: 0.11,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    );
    this.canopyMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x2c6e29,
        roughness: 0.86,
        metalness: 0.02,
      }),
    );
    this.monsteraMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x1a6934,
        roughness: 0.42,
        metalness: 0.06,
        side: THREE.DoubleSide,
      }),
    );
    this.orchidMagentaMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xec3fa1,
        emissive: 0x540b35,
        emissiveIntensity: 0.45,
        roughness: 0.5,
      }),
    );
    this.birdOrangeMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xff6e1f,
        emissive: 0x591e00,
        emissiveIntensity: 0.42,
        roughness: 0.48,
      }),
    );
    this.hibiscusRedMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xe6294b,
        emissive: 0x4d0617,
        emissiveIntensity: 0.4,
        roughness: 0.52,
      }),
    );
    this.blossomYellowMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xffe042,
        emissive: 0x634b00,
        emissiveIntensity: 0.48,
        roughness: 0.46,
      }),
    );
    this.bromeliadMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xd42d6e,
        emissive: 0x4a0924,
        emissiveIntensity: 0.44,
        roughness: 0.52,
      }),
    );

    // --- SAHARA ---
    this.saharaRoadMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tex.saharaRoad,
        bumpMap: tex.saharaBump,
        bumpScale: 0.1,
        roughness: 0.88,
        metalness: 0.03,
      }),
    );
    this.saharaDuneMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tex.saharaBank,
        bumpMap: tex.saharaBankBump,
        bumpScale: 0.15,
        roughness: 0.92,
        metalness: 0.0,
      }),
    );
    this.sandstoneMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xc98b51,
        bumpMap: tex.saharaBump,
        bumpScale: 0.06,
        roughness: 0.82,
        metalness: 0.05,
      }),
    );
    this.goldTipMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xffcc4d,
        roughness: 0.2,
        metalness: 0.92,
        emissive: 0x5c3700,
        emissiveIntensity: 0.3,
      }),
    );
    this.terracottaMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xb84628,
        roughness: 0.68,
        metalness: 0.05,
      }),
    );
    this.lapisMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x165599,
        roughness: 0.34,
        metalness: 0.22,
        emissive: 0x072647,
        emissiveIntensity: 0.28,
      }),
    );
    this.tealCeramicMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x10b2c4,
        roughness: 0.26,
        metalness: 0.22,
        emissive: 0x044752,
        emissiveIntensity: 0.42,
      }),
    );
    this.obsidianBasaltMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x231e24,
        roughness: 0.66,
        metalness: 0.26,
      }),
    );
    this.charredTimberMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x21140e,
        roughness: 0.85,
        metalness: 0.06,
      }),
    );
    this.crimsonClothMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xa61c2e,
        roughness: 0.78,
        metalness: 0.04,
      }),
    );
    this.obsShadowMat = tMat(
      new THREE.MeshBasicMaterial({
        map: tex.shadowBlob,
        transparent: true,
        opacity: 0.76,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    );
    this.oasisWaterMat = tMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x12878a,
        roughness: 0.06,
        metalness: 0.18,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        emissive: 0x064f52,
        emissiveIntensity: 0.42,
      }),
    );
    this.woodSpikeMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x734522,
        roughness: 0.82,
        metalness: 0.02,
      }),
    );
    this.palmTrunkMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x6b4728,
        roughness: 0.9,
        metalness: 0.0,
      }),
    );
    this.palmLeafMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x4b7833,
        roughness: 0.78,
        metalness: 0.02,
        side: THREE.DoubleSide,
      }),
    );

    // --- BERLIN ---
    this.berlinRoadMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tex.berlinRoad,
        bumpMap: tex.berlinBump,
        bumpScale: 0.06,
        roughness: 0.62,
        metalness: 0.08,
      }),
    );
    this.berlinSidewalkMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tex.berlinSidewalk,
        bumpMap: tex.berlinSidewalkBump,
        bumpScale: 0.1,
        roughness: 0.78,
        metalness: 0.06,
      }),
    );
    this.berlinBuildingMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tex.buildingWindows,
        emissiveMap: tex.buildingWindows,
        emissive: 0xffb366,
        emissiveIntensity: 0.68,
        roughness: 0.72,
        metalness: 0.08,
      }),
    );
    this.berlinSandstoneMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xd9c29c,
        roughness: 0.72,
        metalness: 0.08,
      }),
    );
    this.berlinRoofMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x262936,
        roughness: 0.65,
        metalness: 0.25,
      }),
    );
    this.lamppostIronMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x1d232b,
        roughness: 0.36,
        metalness: 0.82,
      }),
    );
    this.lampGlowMat = tMat(
      new THREE.MeshBasicMaterial({
        color: 0xffdf91,
        fog: false,
      }),
    );
    this.hazardMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tex.hazardStripe,
        roughness: 0.42,
        metalness: 0.12,
      }),
    );
    this.amberBeaconMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xffa61a,
        emissive: 0xff7b00,
        emissiveIntensity: 1.5,
        roughness: 0.2,
      }),
    );
    this.yellowBikeMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xffd500,
        roughness: 0.28,
        metalness: 0.52,
        emissive: 0x423300,
        emissiveIntensity: 0.25,
      }),
    );
    this.tireMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x1a1a1f,
        roughness: 0.85,
        metalness: 0.05,
      }),
    );
    this.bollardMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x2b303a,
        roughness: 0.34,
        metalness: 0.82,
      }),
    );
    this.ubahnMat = tMat(
      new THREE.MeshBasicMaterial({
        map: tex.ubahnSign,
      }),
    );
    this.streetSignMat = tMat(
      new THREE.MeshBasicMaterial({
        map: tex.berlinStreetSign,
      }),
    );
    this.lampPoolMat = tMat(
      new THREE.MeshBasicMaterial({
        map: tex.lampPool,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    );
    this.lampHaloMat = tMat(
      new THREE.MeshBasicMaterial({
        map: tex.particleGlow,
        color: 0xffd578,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    );
    this.lindenLeafMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b6331,
        roughness: 0.85,
        metalness: 0.02,
      }),
    );
    this.copperQuadrigaMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x4ea38c, // Oxidized verdigris bronze Quadriga on Brandenburg Gate!
        roughness: 0.42,
        metalness: 0.72,
      }),
    );
    this.milepostMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xf4f6f8,
        roughness: 0.32,
        metalness: 0.35,
        emissive: 0x334455,
        emissiveIntensity: 0.28,
      }),
    );

    // --- ARCTIC ICE UPGRADES & VOLUMETRIC LIGHT SHAFTS ---
    this.expeditionLanternMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xffa63d,
        emissive: 0xff6b14,
        emissiveIntensity: 1.9,
        roughness: 0.25,
      }),
    );
    this.alpineBoulderMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x1d2530,
        bumpMap: tex.iceBump,
        bumpScale: 0.1,
        roughness: 0.86,
        metalness: 0.12,
        flatShading: true,
      }),
    );
    this.polarCrateRedMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tex.crateWood,
        color: 0xff6942,
        roughness: 0.64,
        metalness: 0.08,
      }),
    );
    this.coldShaftMat = tMat(
      new THREE.MeshBasicMaterial({
        color: 0xbaf2ff,
        transparent: true,
        opacity: 0.075,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    );
    this.fiestaShaftMat = tMat(
      new THREE.MeshBasicMaterial({
        color: 0xffbd75,
        transparent: true,
        opacity: 0.085,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    );

    // --- MEXICO CITY ---
    this.mexicoRoadMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tex.mexicoRoad,
        bumpMap: tex.mexicoBump,
        bumpScale: 0.1,
        roughness: 0.84,
        metalness: 0.04,
      }),
    );
    this.mexicoBankMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tex.mexicoBank,
        bumpMap: tex.mexicoBankBump,
        bumpScale: 0.12,
        roughness: 0.86,
        metalness: 0.03,
      }),
    );
    // 5 iconic vibrant CDMX colonial stucco hues!
    const facadeColors = [0xe85a4f, 0x1ca3a6, 0xf2b134, 0xd43b7f, 0x3b6cb8];
    this.mexicoFacadeMats = facadeColors.map((hex) =>
      tMat(
        new THREE.MeshStandardMaterial({
          map: tex.mexicoFacade,
          color: hex,
          emissive: 0x381912,
          emissiveIntensity: 0.24,
          roughness: 0.8,
          metalness: 0.03,
        }),
      ),
    );
    this.awningMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tex.awningStripe,
        roughness: 0.72,
        metalness: 0.04,
        side: THREE.DoubleSide,
      }),
    );
    this.signTacosMat = tMat(new THREE.MeshBasicMaterial({ map: tex.mexicoSignTacos }));
    this.signSalsaMat = tMat(new THREE.MeshBasicMaterial({ map: tex.mexicoSignSalsa }));
    this.signBurritosMat = tMat(new THREE.MeshBasicMaterial({ map: tex.mexicoSignBurritos }));
    this.papelPicadoMat = tMat(
      new THREE.MeshBasicMaterial({
        map: tex.papelPicado,
        transparent: true,
        alphaTest: 0.2,
        side: THREE.DoubleSide,
      }),
    );
    this.stringLightBulbMat = tMat(new THREE.MeshBasicMaterial({ color: 0xffe08a, fog: false }));
    this.cactusMat = tMat(new THREE.MeshStandardMaterial({ color: 0x2d7d46, roughness: 0.78, metalness: 0.02 }));
    this.bougainvilleaMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xf02b7e,
        emissive: 0x520a2c,
        emissiveIntensity: 0.35,
        roughness: 0.6,
      }),
    );
    this.burritoMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tex.burritoWrap,
        roughness: 0.42,
        metalness: 0.28,
        emissive: 0x33200a,
        emissiveIntensity: 0.22,
      }),
    );
    this.salsaRedMat = tMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xff2b3d,
        emissive: 0x8a0814,
        emissiveIntensity: 0.55,
        roughness: 0.14,
        metalness: 0.08,
        clearcoat: 1.0,
      }),
    );
    this.salsaGreenMat = tMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x39e368,
        emissive: 0x0b5922,
        emissiveIntensity: 0.5,
        roughness: 0.14,
        metalness: 0.08,
        clearcoat: 1.0,
      }),
    );
    this.fiestaWoodMat = tMat(new THREE.MeshStandardMaterial({ color: 0x4a291a, roughness: 0.86, metalness: 0.04 }));
    this.fiestaTealMat = tMat(new THREE.MeshStandardMaterial({ color: 0x0e9aa7, roughness: 0.48, metalness: 0.12 }));
    this.fiestaMarigoldMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xffb703,
        emissive: 0x4a2e00,
        emissiveIntensity: 0.25,
        roughness: 0.44,
        metalness: 0.14,
      }),
    );
    this.fiestaMagentaMat = tMat(
      new THREE.MeshStandardMaterial({ color: 0xe62978, roughness: 0.5, metalness: 0.1 }),
    );
    this.fiestaRedMat = tMat(new THREE.MeshStandardMaterial({ color: 0xc92626, roughness: 0.58, metalness: 0.08 }));
    this.metalGriddleMat = tMat(new THREE.MeshStandardMaterial({ color: 0xc8d2db, roughness: 0.22, metalness: 0.9 }));

    // --- ANIME TOKYO (glossy wet reflective asphalt, neon signage, vermilion Torii gates!) ---
    this.tokyoRoadMat = tMat(
      new THREE.MeshPhysicalMaterial({
        map: tex.tokyoRoad,
        emissiveMap: tex.tokyoRoadEmissive,
        emissive: 0xffffff,
        emissiveIntensity: 1.25,
        roughnessMap: tex.tokyoRoadRoughness,
        bumpMap: tex.tokyoBump,
        bumpScale: 0.06,
        roughness: 0.55,
        metalness: 0.35,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        reflectivity: 1.0,
      }),
    );
    this.tokyoBankMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tex.tokyoBank,
        roughness: 0.32,
        metalness: 0.25,
      }),
    );
    this.tokyoSkyscraperMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tex.tokyoSkyscraper,
        emissiveMap: tex.tokyoSkyscraper,
        emissive: 0xd9d2ff,
        emissiveIntensity: 0.85,
        roughness: 0.36,
        metalness: 0.52,
      }),
    );
    this.tokyoSkyscraperDarkMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tex.tokyoSkyscraper,
        color: 0x8e96c7,
        emissiveMap: tex.tokyoSkyscraper,
        emissive: 0xa68cff,
        emissiveIntensity: 0.65,
        roughness: 0.42,
        metalness: 0.46,
      }),
    );
    this.tokyoBillboardMats = [
      tMat(new THREE.MeshBasicMaterial({ map: tex.tokyoBillboardPink, side: THREE.DoubleSide })),
      tMat(new THREE.MeshBasicMaterial({ map: tex.tokyoBillboardCyan, side: THREE.DoubleSide })),
      tMat(new THREE.MeshBasicMaterial({ map: tex.tokyoBillboardAmber, side: THREE.DoubleSide })),
      tMat(new THREE.MeshBasicMaterial({ map: tex.tokyoBillboardBlue, side: THREE.DoubleSide })),
    ];
    this.toriiRedMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xe62920,
        emissive: 0x6b0b08,
        emissiveIntensity: 0.36,
        roughness: 0.32,
        metalness: 0.08,
      }),
    );
    this.toriiCapMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x16141f,
        roughness: 0.48,
        metalness: 0.35,
      }),
    );
    this.tokyoAviationMat = tMat(new THREE.MeshBasicMaterial({ color: 0xff2b3d, fog: false }));
    this.tokyoLanternMat = tMat(new THREE.MeshBasicMaterial({ map: tex.tokyoLantern }));
    this.tokyoNeonCyanMat = tMat(new THREE.MeshBasicMaterial({ color: 0x00f5ff }));
    this.tokyoNeonMagentaMat = tMat(new THREE.MeshBasicMaterial({ color: 0xff2e93 }));
    this.tokyoNeonYellowMat = tMat(new THREE.MeshBasicMaterial({ color: 0xffe42e }));
    this.tokyoHazardMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tex.tokyoHazard,
        emissiveMap: tex.tokyoHazard,
        emissive: 0xffe01a,
        emissiveIntensity: 0.48,
        roughness: 0.35,
      }),
    );
    this.tokyoVendingMat = tMat(new THREE.MeshBasicMaterial({ map: tex.tokyoVending }));
    this.tokyoVendingBodyMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xeef4ff,
        emissive: 0x1e3a66,
        emissiveIntensity: 0.3,
        roughness: 0.28,
        metalness: 0.25,
      }),
    );
    this.tokyoCyanShaftMat = tMat(
      new THREE.MeshBasicMaterial({
        color: 0x00f0ff,
        transparent: true,
        opacity: 0.07,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    );
    this.tokyoMagentaShaftMat = tMat(
      new THREE.MeshBasicMaterial({
        color: 0xff2e93,
        transparent: true,
        opacity: 0.07,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    );

    // --- VENICE, ITALY (golden-hour stone promenade, shimmering turquoise canals, pastel palazzi!) ---
    this.veniceWaterTex = tex.veniceWater;
    this.veniceWaterBumpTex = tex.veniceWaterBump;
    this.veniceRoadMat = tMat(
      new THREE.MeshStandardMaterial({
        map: tex.veniceRoad,
        bumpMap: tex.veniceBump,
        bumpScale: 0.07,
        roughness: 0.72,
        metalness: 0.04,
      }),
    );
    this.veniceWaterMat = tMat(
      new THREE.MeshPhysicalMaterial({
        map: tex.veniceWater,
        bumpMap: tex.veniceWaterBump,
        bumpScale: 0.14,
        color: 0x1ca39b,
        emissive: 0x0a3b3e,
        emissiveIntensity: 0.25,
        roughness: 0.08,
        metalness: 0.24,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        reflectivity: 1.0,
      }),
    );
    const palazzoHues = [0xf2c27b, 0xde8268, 0xe8a7a7, 0xf2e6cf, 0xa8be9f];
    this.veniceFacadeMats = palazzoHues.map((hue) =>
      tMat(
        new THREE.MeshStandardMaterial({
          map: tex.veniceFacade,
          color: hue,
          roughness: 0.78,
          metalness: 0.02,
        }),
      ),
    );
    this.veniceMarbleMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xf4ede0,
        roughness: 0.48,
        metalness: 0.05,
      }),
    );
    this.veniceIronMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x1c1e24,
        roughness: 0.38,
        metalness: 0.8,
      }),
    );
    this.veniceGondolaMat = tMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x121216,
        roughness: 0.18,
        metalness: 0.4,
        clearcoat: 1.0,
        clearcoatRoughness: 0.12,
      }),
    );
    this.venicePoleMats = [
      tMat(new THREE.MeshStandardMaterial({ map: tex.venicePoleRed, roughness: 0.6 })),
      tMat(new THREE.MeshStandardMaterial({ map: tex.venicePoleBlue, roughness: 0.6 })),
      tMat(new THREE.MeshStandardMaterial({ map: tex.venicePoleGold, roughness: 0.45, metalness: 0.3 })),
    ];
    this.veniceAwningMat = tMat(
      new THREE.MeshStandardMaterial({ map: tex.veniceAwning, roughness: 0.78, side: THREE.DoubleSide }),
    );
    this.veniceLaundryMats = [0xfaf5eb, 0xf4b6c2, 0x99d5e8, 0xffe29a].map((c) =>
      tMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.88, side: THREE.DoubleSide })),
    );
    this.veniceWineWoodMat = tMat(
      new THREE.MeshStandardMaterial({ map: tex.crateWood, color: 0x5c3620, roughness: 0.84 }),
    );
    this.veniceAmphoraMat = tMat(
      new THREE.MeshStandardMaterial({ color: 0x9e4526, roughness: 0.68, metalness: 0.05 }),
    );
    this.veniceMaskGoldMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xffcf4d,
        emissive: 0x6b4700,
        emissiveIntensity: 0.25,
        roughness: 0.22,
        metalness: 0.88,
      }),
    );
    this.veniceMaskCrimsonMat = tMat(
      new THREE.MeshStandardMaterial({ color: 0xb81d33, roughness: 0.42, metalness: 0.12 }),
    );
    this.venicePigeonMat = tMat(
      new THREE.MeshStandardMaterial({ color: 0xb8c0cc, roughness: 0.72, side: THREE.DoubleSide }),
    );
    this.veniceShaftMat = tMat(
      new THREE.MeshBasicMaterial({
        color: 0xffcb80,
        transparent: true,
        opacity: 0.08,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    );
  }

  public updateAnimatedMaterials(elapsedTime: number): void {
    // Authentic blinking German construction hazard lamps
    const blink = Math.sin(elapsedTime * 6.4) > 0.1 ? 1.85 : 0.25;
    this.amberBeaconMat.emissiveIntensity = blink;
    // Subtle shimmering temple glyph pulse in Jungle
    this.glyphGlowMat.emissiveIntensity = 1.05 + Math.sin(elapsedTime * 3.8) * 0.35;
    // Tokyo rooftop blinking red aviation lights
    this.tokyoAviationMat.color.setHex(Math.sin(elapsedTime * 4.2) > 0.15 ? 0xff364c : 0x450912);
    // Flowing shimmering Venetian canal water ripples!
    this.veniceWaterTex.offset.y = (elapsedTime * 0.06) % 1;
    this.veniceWaterTex.offset.x = Math.sin(elapsedTime * 0.28) * 0.08;
    this.veniceWaterBumpTex.offset.y = (elapsedTime * -0.09) % 1;
    this.veniceWaterBumpTex.offset.x = Math.cos(elapsedTime * 0.36) * 0.12;
  }

  public buildBrandenburgGate(): THREE.Group {
    const gate = new THREE.Group();
    const localGeos: THREE.BufferGeometry[] = [];
    const g = <T extends THREE.BufferGeometry>(geo: T): T => {
      localGeos.push(geo);
      this.geos.push(geo);
      return geo;
    };

    const columnPositions = [-7.8, -5.6, -3.5, 3.5, 5.6, 7.8];
    const colGeo = g(new THREE.CylinderGeometry(0.54, 0.64, 8.6, 12));
    const baseGeo = g(new THREE.BoxGeometry(1.5, 0.7, 1.5));
    const capGeo = g(new THREE.BoxGeometry(1.55, 0.5, 1.55));

    // Side guardhouses & flanking colonnade walls
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(g(new THREE.BoxGeometry(3.4, 5.2, 4.4)), this.berlinSandstoneMat);
      wing.position.set(side * 10.1, 2.6, 0);
      wing.castShadow = true;
      wing.receiveShadow = true;
      gate.add(wing);

      const wingRoof = new THREE.Mesh(g(new THREE.BoxGeometry(3.8, 0.5, 4.8)), this.berlinSandstoneMat);
      wingRoof.position.set(side * 10.1, 5.4, 0);
      gate.add(wingRoof);

      // Warm uplight strip on wing
      const glow = new THREE.Mesh(g(new THREE.BoxGeometry(2.6, 0.25, 0.25)), this.lampGlowMat);
      glow.position.set(side * 10.1, 0.4, 2.25);
      gate.add(glow);
    }

    // Iconic Doric columns framing the wide central sprint portal!
    for (const cx of columnPositions) {
      for (const cz of [-1.25, 1.25]) {
        const base = new THREE.Mesh(baseGeo, this.berlinSandstoneMat);
        base.position.set(cx, 0.35, cz);
        gate.add(base);

        const col = new THREE.Mesh(colGeo, this.berlinSandstoneMat);
        col.position.set(cx, 4.95, cz);
        col.castShadow = true;
        col.receiveShadow = true;
        gate.add(col);

        const cap = new THREE.Mesh(capGeo, this.berlinSandstoneMat);
        cap.position.set(cx, 9.45, cz);
        gate.add(cap);
      }
    }

    // Grand entablature beam + attic
    const entablature = new THREE.Mesh(g(new THREE.BoxGeometry(17.8, 1.9, 4.5)), this.berlinSandstoneMat);
    entablature.position.set(0, 10.65, 0);
    entablature.castShadow = true;
    gate.add(entablature);

    const attic = new THREE.Mesh(g(new THREE.BoxGeometry(10.8, 1.7, 3.6)), this.berlinSandstoneMat);
    attic.position.set(0, 12.45, 0);
    gate.add(attic);

    // Subtle cornice trim
    const cornice = new THREE.Mesh(g(new THREE.BoxGeometry(18.4, 0.35, 5.0)), this.berlinSandstoneMat);
    cornice.position.set(0, 11.65, 0);
    gate.add(cornice);

    // Warm architectural uplighting along portal lintel
    const portalLight = new THREE.Mesh(g(new THREE.BoxGeometry(6.2, 0.22, 0.22)), this.lampGlowMat);
    portalLight.position.set(0, 9.65, 1.85);
    gate.add(portalLight);
    const portalLightBack = portalLight.clone();
    portalLightBack.position.z = -1.85;
    gate.add(portalLightBack);

    // Verdigris bronze Quadriga (chariot + 4 stylized horses + Victory statue & eagle staff!)
    const quad = new THREE.Group();
    quad.position.set(0, 13.3, 0);
    const plinth = new THREE.Mesh(g(new THREE.BoxGeometry(5.6, 0.65, 2.2)), this.berlinSandstoneMat);
    plinth.position.y = 0.32;
    quad.add(plinth);

    for (const hx of [-1.8, -0.6, 0.6, 1.8]) {
      const horseBody = new THREE.Mesh(g(new THREE.BoxGeometry(0.62, 0.9, 1.5)), this.copperQuadrigaMat);
      horseBody.position.set(hx, 1.25, 0.4);
      quad.add(horseBody);
      const horseHead = new THREE.Mesh(g(new THREE.BoxGeometry(0.38, 0.72, 0.55)), this.copperQuadrigaMat);
      horseHead.position.set(hx, 1.85, 0.95);
      horseHead.rotation.x = 0.3;
      quad.add(horseHead);
    }
    const chariot = new THREE.Mesh(g(new THREE.BoxGeometry(2.6, 1.1, 1.1)), this.copperQuadrigaMat);
    chariot.position.set(0, 1.25, -0.55);
    quad.add(chariot);
    const victory = new THREE.Mesh(g(new THREE.CylinderGeometry(0.28, 0.45, 2.2, 8)), this.copperQuadrigaMat);
    victory.position.set(0, 2.6, -0.5);
    quad.add(victory);
    const wingL = new THREE.Mesh(g(new THREE.BoxGeometry(1.1, 1.25, 0.14)), this.copperQuadrigaMat);
    wingL.position.set(-0.65, 2.95, -0.7);
    wingL.rotation.z = 0.35;
    quad.add(wingL);
    const wingR = wingL.clone();
    wingR.position.x = 0.65;
    wingR.rotation.z = -0.35;
    quad.add(wingR);
    const staff = new THREE.Mesh(g(new THREE.CylinderGeometry(0.06, 0.06, 3.6, 6)), this.copperQuadrigaMat);
    staff.position.set(0.35, 3.3, -0.3);
    quad.add(staff);

    gate.add(quad);
    return gate;
  }

  public buildSegment(
    biome: BiomeId,
    worldZ: number,
    segIndex: number,
    allowObstacle: boolean,
    gapLength: number,
    isBrandenburgGate: boolean,
  ): BuiltSegment {
    const group = new THREE.Group();
    group.position.set(0, 0, worldZ);

    const localDisposables: THREE.BufferGeometry[] = [];
    const lg = <T extends THREE.BufferGeometry>(geo: T): T => {
      localDisposables.push(geo);
      return geo;
    };

    const isGap = gapLength > 0.1;
    let gapMinZ = 0;
    let gapMaxZ = 0;
    let obstacle: ObstacleBox | null = null;
    const swingingVines: SwingingVine[] = [];
    const animals: AnimatedAnimal[] = [];
    const floatingProps: FloatingProp[] = [];
    const gondolas: BobbingGondola[] = [];
    const pigeonFlocks: PigeonFlock[] = [];

    // --- 1. TRACK SURFACE & FLANKING GROUND ---
    const roadMat =
      biome === 'ICE'
        ? this.iceRoadMat
        : biome === 'JUNGLE'
          ? this.jungleRoadMat
          : biome === 'SAHARA'
            ? this.saharaRoadMat
            : biome === 'MEXICO'
              ? this.mexicoRoadMat
              : biome === 'TOKYO'
                ? this.tokyoRoadMat
                : biome === 'VENICE'
                  ? this.veniceRoadMat
                  : this.berlinRoadMat;
    const bankMat =
      biome === 'ICE'
        ? this.iceBankMat
        : biome === 'JUNGLE'
          ? this.jungleBankMat
          : biome === 'SAHARA'
            ? this.saharaDuneMat
            : biome === 'MEXICO'
              ? this.mexicoBankMat
              : biome === 'TOKYO'
                ? this.tokyoBankMat
                : biome === 'VENICE'
                  ? this.veniceWaterMat
                  : this.berlinSidewalkMat;

    if (isGap) {
      // Split road into front & back ledges framing a crisp, super-readable gap!
      const clampedGap = Math.min(gapLength, SEGMENT_LENGTH - 1.6);
      const ledgeLen = (SEGMENT_LENGTH - clampedGap) * 0.5;
      const ledgeGeo = lg(new THREE.BoxGeometry(TRACK_WIDTH, 1.4, ledgeLen));

      const backLedge = new THREE.Mesh(ledgeGeo, roadMat);
      backLedge.position.set(0, -0.7, (SEGMENT_LENGTH - ledgeLen) * 0.5);
      backLedge.receiveShadow = true;
      group.add(backLedge);

      const frontLedge = new THREE.Mesh(ledgeGeo, roadMat);
      frontLedge.position.set(0, -0.7, -(SEGMENT_LENGTH - ledgeLen) * 0.5);
      frontLedge.receiveShadow = true;
      group.add(frontLedge);

      // High-contrast warning rim on the approaching edge of the gap!
      const lipMat =
        biome === 'ICE'
          ? this.iceSpikeBrightMat
          : biome === 'JUNGLE'
            ? this.glyphGlowMat
            : biome === 'SAHARA'
              ? this.terracottaMat
              : biome === 'MEXICO'
                ? this.fiestaMarigoldMat
                : biome === 'TOKYO'
                  ? this.tokyoNeonCyanMat
                  : biome === 'VENICE'
                    ? this.veniceMaskCrimsonMat
                    : this.hazardMat;
      const lipGeo = lg(new THREE.BoxGeometry(TRACK_WIDTH + 0.1, 0.22, 0.34));
      const lipNear = new THREE.Mesh(lipGeo, lipMat);
      lipNear.position.set(0, -0.02, clampedGap * 0.5 + 0.12);
      group.add(lipNear);
      const lipFar = new THREE.Mesh(lipGeo, lipMat);
      lipFar.position.set(0, -0.02, -clampedGap * 0.5 - 0.12);
      group.add(lipFar);

      // ICE: Dramatic freezing Arctic water hole with fractured ice rim & hanging icicles!
      if (biome === 'ICE') {
        const water = new THREE.Mesh(
          lg(new THREE.PlaneGeometry(TRACK_WIDTH + 0.15, clampedGap + 0.4)),
          this.arcticWaterMat,
        );
        water.rotation.x = -Math.PI / 2;
        water.position.set(0, -1.28, 0);
        group.add(water);

        // Dark vertical crevasse wall liner inside ice hole for huge depth contrast
        const wallGeo = lg(new THREE.BoxGeometry(TRACK_WIDTH + 0.08, 1.35, 0.14));
        const nearWall = new THREE.Mesh(wallGeo, this.iceDarkBaseMat);
        nearWall.position.set(0, -0.68, clampedGap * 0.5 + 0.06);
        group.add(nearWall);
        const farWall = new THREE.Mesh(wallGeo, this.iceDarkBaseMat);
        farWall.position.set(0, -0.68, -clampedGap * 0.5 - 0.06);
        group.add(farWall);

        // White icy foam strips & jagged hanging icicles framing both cracked edges!
        const foamGeo = lg(new THREE.BoxGeometry(TRACK_WIDTH, 0.08, 0.24));
        for (const zSign of [-1, 1]) {
          const edgeZ = zSign * (clampedGap * 0.5 - 0.08);
          const foam = new THREE.Mesh(foamGeo, this.frostMat);
          foam.position.set(0, -1.24, edgeZ);
          group.add(foam);
          for (let ix = -2.2; ix <= 2.2; ix += 0.88) {
            const icH = 0.55 + (Math.abs(Math.sin(ix * 7 + segIndex)) * 0.55);
            const icicle = new THREE.Mesh(lg(new THREE.ConeGeometry(0.18, icH, 5)), this.iceSpikeBrightMat);
            icicle.rotation.x = Math.PI;
            icicle.position.set(ix, -0.18 - icH * 0.45, zSign * (clampedGap * 0.5 - 0.02));
            group.add(icicle);
          }
        }
      } else if (biome === 'SAHARA') {
        // Gleaming turquoise subterranean oasis water channel visible inside desert gaps!
        const oasisGap = new THREE.Mesh(
          lg(new THREE.PlaneGeometry(TRACK_WIDTH + 0.1, clampedGap + 0.3)),
          this.oasisWaterMat,
        );
        oasisGap.rotation.x = -Math.PI / 2;
        oasisGap.position.set(0, -1.35, 0);
        group.add(oasisGap);
      } else if (biome === 'BERLIN') {
        // Berlin roadwork pit edge warning lamps
        for (const sx of [-2.3, 2.3]) {
          const cone = new THREE.Mesh(lg(new THREE.ConeGeometry(0.24, 0.62, 8)), this.hazardMat);
          cone.position.set(sx, 0.31, clampedGap * 0.5 + 0.25);
          group.add(cone);
          const lamp = new THREE.Mesh(lg(new THREE.SphereGeometry(0.11, 8, 8)), this.amberBeaconMat);
          lamp.position.set(sx, 0.68, clampedGap * 0.5 + 0.25);
          group.add(lamp);
        }
      }

      // World Z bounds of the gap (note: player runs toward -Z!)
      gapMaxZ = worldZ + clampedGap * 0.5;
      gapMinZ = worldZ - clampedGap * 0.5;
    } else {
      const roadMesh = new THREE.Mesh(this.roadSlabGeo, roadMat);
      roadMesh.position.set(0, -0.7, 0);
      roadMesh.receiveShadow = true;
      group.add(roadMesh);
    }

    // Broad flanking terrain banks extending far into horizon fog (never boxed floating void!)
    const leftBank = new THREE.Mesh(this.bankWingGeo, bankMat);
    leftBank.position.set(-(TRACK_WIDTH * 0.5 + 19.0), -0.95, 0);
    leftBank.receiveShadow = true;
    group.add(leftBank);

    const rightBank = new THREE.Mesh(this.bankWingGeo, bankMat);
    rightBank.position.set(TRACK_WIDTH * 0.5 + 19.0, -0.95, 0);
    rightBank.receiveShadow = true;
    group.add(rightBank);

    // Subtle track curb / balustrade accents for high-speed depth perception
    if (!isGap) {
      const curbMat =
        biome === 'ICE'
          ? this.frostMat
          : biome === 'JUNGLE'
            ? this.stoneRuinMat
            : biome === 'SAHARA'
              ? this.terracottaMat
              : biome === 'MEXICO'
                ? this.fiestaTealMat
                : biome === 'TOKYO'
                  ? this.toriiCapMat
                  : biome === 'VENICE'
                    ? this.veniceMarbleMat
                    : this.berlinSidewalkMat;
      const curbGeo = lg(new THREE.BoxGeometry(0.45, 0.3, SEGMENT_LENGTH));
      const leftCurb = new THREE.Mesh(curbGeo, curbMat);
      leftCurb.position.set(-TRACK_WIDTH * 0.5 - 0.22, 0.1, 0);
      leftCurb.receiveShadow = true;
      group.add(leftCurb);

      const rightCurb = new THREE.Mesh(curbGeo, curbMat);
      rightCurb.position.set(TRACK_WIDTH * 0.5 + 0.22, 0.1, 0);
      rightCurb.receiveShadow = true;
      group.add(rightCurb);
    }

    // --- 2. BIOME SIDE SCENERY ---
    const rng = (n: number) => {
      const x = Math.sin(segIndex * 127.1 + n * 311.7) * 43758.5453;
      return x - Math.floor(x);
    };

    if (biome === 'ICE') {
      for (const side of [-1, 1]) {
        const count = 2 + (rng(side + 3) > 0.45 ? 1 : 0);
        for (let i = 0; i < count; i++) {
          const dist = 4.6 + rng(i * 11 + side) * 14;
          const h = 4.5 + rng(i * 19 + side) * 9.5;
          const r = 1.1 + rng(i * 23 + side) * 1.9;
          const spireGeo = lg(new THREE.ConeGeometry(r, h, 5));
          const spire = new THREE.Mesh(spireGeo, i === 0 && rng(i + 7) > 0.5 ? this.iceSpikeBrightMat : this.iceSpireMat);
          spire.position.set(side * dist, h * 0.42 - 0.5, (rng(i * 5 + side) - 0.5) * SEGMENT_LENGTH);
          spire.rotation.z = side * (0.08 + rng(i + 2) * 0.18);
          spire.rotation.y = rng(i * 13) * Math.PI;
          spire.castShadow = i === 0;
          group.add(spire);
        }
        // Occasional snow-dusted Arctic pine
        if (rng(side + 17) > 0.55) {
          const px = side * (5.2 + rng(side + 29) * 4.5);
          const pz = (rng(side + 31) - 0.5) * 6;
          const tree = new THREE.Group();
          tree.position.set(px, -0.15, pz);
          for (let tier = 0; tier < 3; tier++) {
            const c = new THREE.Mesh(lg(new THREE.ConeGeometry(1.35 - tier * 0.32, 2.2, 7)), this.pineMat);
            c.position.y = 1.2 + tier * 1.25;
            tree.add(c);
            const cap = new THREE.Mesh(lg(new THREE.ConeGeometry(1.0 - tier * 0.25, 0.72, 7)), this.frostMat);
            cap.position.y = 1.9 + tier * 1.25;
            tree.add(cap);
          }
          group.add(tree);
        }
        // Sparkling glacial crystal cluster near edge curb
        if (rng(side + 63) > 0.42) {
          const cx = side * (TRACK_WIDTH * 0.5 + 1.1 + rng(side + 64) * 1.6);
          const cz = (rng(side + 65) - 0.5) * 5.2;
          for (let k = 0; k < 3; k++) {
            const ch = 0.55 + rng(k * 9 + side) * 0.75;
            const cryst = new THREE.Mesh(lg(new THREE.ConeGeometry(0.22, ch, 5)), k === 0 ? this.iceSpikeBrightMat : this.iceSpireMat);
            cryst.position.set(cx + (k - 1) * 0.28, ch * 0.42 - 0.1, cz + (rng(k + 5) - 0.5) * 0.35);
            cryst.rotation.z = (k - 1) * 0.32;
            group.add(cryst);
          }
        }
        // Warm glowing orange expedition torch/lantern stakes contrasting cleanly against cool alpine ice!
        if (segIndex % 2 === 0 && !isGap) {
          const lx = side * (TRACK_WIDTH * 0.5 + 0.72);
          const stake = new THREE.Group();
          stake.position.set(lx, 0, 0);
          const post = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.055, 0.075, 2.35, 6)), this.alpineBoulderMat);
          post.position.y = 1.18;
          stake.add(post);
          const arm = new THREE.Mesh(lg(new THREE.BoxGeometry(0.45, 0.07, 0.07)), this.alpineBoulderMat);
          arm.position.set(-side * 0.2, 2.32, 0);
          stake.add(arm);
          const lantern = new THREE.Mesh(lg(new THREE.BoxGeometry(0.26, 0.36, 0.26)), this.expeditionLanternMat);
          lantern.position.set(-side * 0.34, 2.1, 0);
          stake.add(lantern);
          const lCap = new THREE.Mesh(lg(new THREE.ConeGeometry(0.22, 0.16, 4)), this.alpineBoulderMat);
          lCap.rotation.y = Math.PI * 0.25;
          lCap.position.set(-side * 0.34, 2.34, 0);
          stake.add(lCap);
          const halo = new THREE.Mesh(lg(new THREE.PlaneGeometry(2.1, 2.1)), this.lampHaloMat);
          halo.position.set(-side * 0.34, 2.1, 0.06);
          stake.add(halo);
          group.add(stake);

          const pool = new THREE.Mesh(lg(new THREE.PlaneGeometry(3.2, 3.6)), this.lampPoolMat);
          pool.rotation.x = -Math.PI / 2;
          pool.position.set(side * 1.65, 0.024, 0);
          group.add(pool);
        }
      }
      // Subtle crisp alpine volumetric sun shaft
      if (segIndex % 6 === 0 && !isGap) {
        const shaft = new THREE.Mesh(lg(new THREE.PlaneGeometry(5.5, 26)), this.coldShaftMat);
        shaft.position.set((rng(41) - 0.5) * 6, 11, -1);
        shaft.rotation.z = -0.32;
        group.add(shaft);
      }
    } else if (biome === 'JUNGLE') {
      for (const side of [-1, 1]) {
        // Towering mossy temple pillar / stepped ruin every segment
        if (rng(side + 2) > 0.22) {
          const px = side * (4.1 + rng(side + 9) * 2.2);
          const ph = 5.0 + rng(side + 13) * 5.2;
          const pillar = new THREE.Group();
          pillar.position.set(px, -0.15, (rng(side + 5) - 0.5) * 3.5);
          const base = new THREE.Mesh(lg(new THREE.BoxGeometry(2.1, 1.1, 2.1)), this.stoneRuinMat);
          base.position.y = 0.55;
          pillar.add(base);
          const shaft = new THREE.Mesh(lg(new THREE.BoxGeometry(1.45, ph, 1.45)), this.stoneRuinMat);
          shaft.position.y = 1.0 + ph * 0.5;
          shaft.castShadow = true;
          pillar.add(shaft);
          const mossCap = new THREE.Mesh(lg(new THREE.BoxGeometry(1.65, 0.45, 1.65)), this.mossMat);
          mossCap.position.y = 1.0 + ph + 0.1;
          pillar.add(mossCap);
          // Glowing ancient glyph inlay
          const glyph = new THREE.Mesh(lg(new THREE.BoxGeometry(0.18, 1.2, 0.5)), this.glyphGlowMat);
          glyph.position.set(-side * 0.72, 2.5, 0);
          pillar.add(glyph);
          // Temple torch brazier on curb side of pillar!
          if (segIndex % 3 === 0) {
            const brazier = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.28, 0.16, 0.36, 6)), this.stoneRuinMat);
            brazier.position.set(-side * 1.05, 1.0, 0.65);
            pillar.add(brazier);
            const flame = new THREE.Mesh(lg(new THREE.OctahedronGeometry(0.22, 0)), this.glyphGlowMat);
            flame.position.set(-side * 1.05, 1.32, 0.65);
            pillar.add(flame);
          }
          group.add(pillar);
        }
        // Dense jungle foliage canopy
        for (let i = 0; i < 3; i++) {
          const cx = side * (6.2 + rng(i * 11 + side) * 8.2);
          const cy = 2.4 + rng(i * 7 + side) * 5.2;
          const cz = (rng(i * 3 + side) - 0.5) * SEGMENT_LENGTH;
          const puff = new THREE.Mesh(lg(new THREE.DodecahedronGeometry(2.0 + rng(i) * 1.6, 0)), this.canopyMat);
          puff.position.set(cx, cy, cz);
          group.add(puff);
        }
        // Lush exotic tropical flora lining the stone bridge curbs: giant monstera leaves, oversized ferns & vibrant flowers!
        const flowerMats = [
          this.orchidMagentaMat,
          this.birdOrangeMat,
          this.hibiscusRedMat,
          this.blossomYellowMat,
        ];
        for (let f = 0; f < 3; f++) {
          const fx = side * (TRACK_WIDTH * 0.5 + 0.85 + rng(f * 13 + side) * 2.1);
          const fz = (rng(f * 17 + side) - 0.5) * (SEGMENT_LENGTH - 0.8);
          // Oversized splayed fern / monstera frond cluster
          const plant = new THREE.Group();
          plant.position.set(fx, 0.02, fz);
          const leafCount = 3;
          for (let l = 0; l < leafCount; l++) {
            const ang = (l / leafCount) * Math.PI * 2 + rng(f + l) * 0.8;
            const leaf = new THREE.Mesh(
              lg(new THREE.BoxGeometry(0.46, 0.05, 1.15)),
              l === 0 ? this.monsteraMat : this.mossMat,
            );
            leaf.position.set(Math.sin(ang) * 0.42, 0.34, Math.cos(ang) * 0.42);
            leaf.rotation.y = ang;
            leaf.rotation.x = 0.48;
            plant.add(leaf);
          }
          // Vibrant exotic blossom crowned atop flora cluster
          const fMat = flowerMats[(segIndex + f + (side === 1 ? 1 : 0)) % flowerMats.length];
          const bloom = new THREE.Mesh(lg(new THREE.OctahedronGeometry(0.22 + rng(f * 5) * 0.1, 0)), fMat);
          bloom.position.set(0, 0.62 + rng(f * 3) * 0.28, 0);
          bloom.scale.set(1.15, 0.72, 1.15);
          plant.add(bloom);
          const bud = new THREE.Mesh(lg(new THREE.SphereGeometry(0.11, 6, 6)), this.blossomYellowMat);
          bud.position.set(0, 0.76 + rng(f * 3) * 0.28, 0);
          plant.add(bud);
          group.add(plant);
        }
      }
      // Occasional Temple overhead beam + hanging bromeliads + animated swinging vines + volumetric golden sunbeam!
      if (segIndex % 4 === 0 && !isGap) {
        const beam = new THREE.Mesh(lg(new THREE.PlaneGeometry(4.2, 24)), this.sunbeamMat);
        beam.position.set((rng(11) - 0.5) * 4.5, 10, 0);
        beam.rotation.z = -0.36;
        group.add(beam);

        // Overhead stone lintel anchor beam across the jungle corridor
        const lintel = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH + 3.2, 0.9, 1.0)), this.stoneRuinMat);
        lintel.position.set(0, 8.6, -1.2);
        group.add(lintel);
        const lintelMoss = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH + 3.4, 0.25, 1.15)), this.mossMat);
        lintelMoss.position.set(0, 9.1, -1.2);
        group.add(lintelMoss);
        // Hanging exotic bromeliads dangling beneath overhead lintel
        for (const bx of [-3.1, -1.2, 1.8, 3.0]) {
          const bFlower = new THREE.Mesh(lg(new THREE.ConeGeometry(0.24, 0.52, 6)), this.bromeliadMat);
          bFlower.rotation.x = Math.PI;
          bFlower.position.set(bx, 7.92, -1.2);
          group.add(bFlower);
        }

        for (const vx of [-2.45, 2.35]) {
          const vineLen = 3.2 + rng(vx * 10) * 1.9;
          const pivot = new THREE.Group();
          pivot.position.set(vx, 8.2, -1.2);
          const vine = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.06, 0.085, vineLen, 5)), this.vineMat);
          vine.position.y = -vineLen * 0.5;
          pivot.add(vine);
          // Leaf tuft at bottom of swinging vine
          const tuft = new THREE.Mesh(lg(new THREE.DodecahedronGeometry(0.32, 0)), this.canopyMat);
          tuft.position.y = -vineLen;
          pivot.add(tuft);
          group.add(pivot);
          swingingVines.push({
            pivot,
            phase: rng(vx * 7 + segIndex) * Math.PI * 2,
            speed: 1.55 + rng(vx * 3) * 0.85,
            amp: 0.28 + rng(vx * 11) * 0.16,
          });
        }
      }
    } else if (biome === 'SAHARA') {
      for (const side of [-1, 1]) {
        // Sculpted rolling golden dunes flanking the track
        const duneR = 5.5 + rng(side + 4) * 5.0;
        const dune = new THREE.Mesh(lg(new THREE.SphereGeometry(duneR, 14, 10)), this.saharaDuneMat);
        dune.scale.set(1.5, 0.42 + rng(side + 8) * 0.35, 1.35);
        dune.position.set(side * (9.5 + rng(side + 15) * 9), -0.4, (rng(side + 21) - 0.5) * 4);
        group.add(dune);

        // Ancient sandstone obelisk with gleaming gold pyramidion
        if (segIndex % 2 === 0 || rng(side + 6) > 0.65) {
          const ob = new THREE.Group();
          const h = 6.5 + rng(side + 19) * 6.5;
          ob.position.set(side * (5.2 + rng(side + 23) * 3.5), -0.15, (rng(side + 3) - 0.5) * 4);
          const shaft = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.55, 0.95, h, 4)), this.sandstoneMat);
          shaft.rotation.y = Math.PI / 4;
          shaft.position.y = h * 0.5;
          shaft.castShadow = true;
          ob.add(shaft);
          const tip = new THREE.Mesh(lg(new THREE.ConeGeometry(0.58, 1.35, 4)), this.goldTipMat);
          tip.rotation.y = Math.PI / 4;
          tip.position.y = h + 0.66;
          ob.add(tip);
          group.add(ob);
        } else if (rng(side + 41) > 0.4) {
          // Desert oasis palm silhouette
          const palm = new THREE.Group();
          palm.position.set(side * (4.6 + rng(side + 50) * 2.2), -0.15, (rng(side + 12) - 0.5) * 4);
          const trunk = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.18, 0.3, 4.6, 7)), this.palmTrunkMat);
          trunk.position.y = 2.3;
          trunk.rotation.z = side * -0.12;
          palm.add(trunk);
          for (let f = 0; f < 5; f++) {
            const frond = new THREE.Mesh(lg(new THREE.BoxGeometry(0.45, 0.08, 2.3)), this.palmLeafMat);
            const ang = (f / 5) * Math.PI * 2;
            frond.position.set(side * 0.3 + Math.sin(ang) * 0.95, 4.45, Math.cos(ang) * 0.95);
            frond.rotation.y = ang;
            frond.rotation.x = 0.38;
            palm.add(frond);
          }
          group.add(palm);
        }
        // Ancient terracotta amphora jars & dry desert shrub detail
        if (rng(side + 71) > 0.52) {
          const jx = side * (TRACK_WIDTH * 0.5 + 1.25 + rng(side + 72) * 1.1);
          const jz = (rng(side + 73) - 0.5) * 4.8;
          const pot = new THREE.Mesh(lg(new THREE.SphereGeometry(0.28, 9, 8)), this.terracottaMat);
          pot.scale.set(0.9, 1.35, 0.9);
          pot.position.set(jx, 0.18, jz);
          group.add(pot);
          const rim = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.16, 0.12, 0.18, 8)), this.sandstoneMat);
          rim.position.set(jx, 0.54, jz);
          group.add(rim);
        }
      }
      // Sparkling Turquoise Desert Oasis Pool nestled beside palms!
      if (segIndex % 8 === 5) {
        const oSide = segIndex % 16 === 5 ? -1 : 1;
        const pool = new THREE.Mesh(lg(new THREE.CircleGeometry(3.8, 18)), this.oasisWaterMat);
        pool.rotation.x = -Math.PI / 2;
        pool.scale.set(1.25, 0.85, 1);
        pool.position.set(oSide * 7.8, -0.09, 0);
        group.add(pool);
        const rim = new THREE.Mesh(lg(new THREE.RingGeometry(3.65, 4.3, 18)), this.sandstoneMat);
        rim.rotation.x = -Math.PI / 2;
        rim.scale.set(1.25, 0.85, 1);
        rim.position.set(oSide * 7.8, -0.08, 0);
        group.add(rim);
      }
      // Monumental Royal Lapis-Blue & Gold Egyptian Temple Archway over the causeway!
      if (segIndex % 7 === 2 && !isGap) {
        const arch = new THREE.Group();
        for (const side of [-1, 1]) {
          const pier = new THREE.Mesh(lg(new THREE.BoxGeometry(1.75, 7.8, 1.9)), this.sandstoneMat);
          pier.position.set(side * (TRACK_WIDTH * 0.5 + 1.45), 3.9, 0);
          pier.castShadow = true;
          arch.add(pier);
          const lapisBand = new THREE.Mesh(lg(new THREE.BoxGeometry(1.88, 0.72, 2.02)), this.lapisMat);
          lapisBand.position.set(side * (TRACK_WIDTH * 0.5 + 1.45), 6.1, 0);
          arch.add(lapisBand);
          const brazier = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.42, 0.24, 0.45, 8)), this.goldTipMat);
          brazier.position.set(side * (TRACK_WIDTH * 0.5 + 0.85), 1.0, 1.15);
          arch.add(brazier);
          const fire = new THREE.Mesh(lg(new THREE.OctahedronGeometry(0.28, 0)), this.glyphGlowMat);
          fire.position.set(side * (TRACK_WIDTH * 0.5 + 0.85), 1.45, 1.15);
          arch.add(fire);
        }
        const lintel = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH + 5.2, 1.35, 1.8)), this.sandstoneMat);
        lintel.position.set(0, 8.0, 0);
        lintel.castShadow = true;
        arch.add(lintel);
        const frieze = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH + 5.3, 0.42, 1.9)), this.lapisMat);
        frieze.position.set(0, 7.75, 0);
        arch.add(frieze);
        const capstone = new THREE.Mesh(lg(new THREE.BoxGeometry(2.8, 0.65, 1.92)), this.goldTipMat);
        capstone.position.set(0, 8.95, 0);
        arch.add(capstone);
        group.add(arch);
      }
    } else if (biome === 'BERLIN') {
      // BERLIN, GERMANY!
      if (isBrandenburgGate) {
        const gate = this.buildBrandenburgGate();
        group.add(gate);
      } else {
        for (const side of [-1, 1]) {
          // Warm glowing Berlin twilight streetlamp + halo + ground light pool!
          if (segIndex % 2 === 0) {
            const lamp = new THREE.Group();
            lamp.position.set(side * (TRACK_WIDTH * 0.5 + 0.95), 0, 0);
            const pole = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.08, 0.13, 5.2, 8)), this.lamppostIronMat);
            pole.position.y = 2.6;
            lamp.add(pole);
            const arm = new THREE.Mesh(lg(new THREE.BoxGeometry(1.15, 0.1, 0.1)), this.lamppostIronMat);
            arm.position.set(-side * 0.52, 5.15, 0);
            lamp.add(arm);
            const bulb = new THREE.Mesh(lg(new THREE.SphereGeometry(0.24, 10, 10)), this.lampGlowMat);
            bulb.position.set(-side * 0.96, 5.02, 0);
            lamp.add(bulb);
            const halo = new THREE.Mesh(lg(new THREE.PlaneGeometry(2.8, 2.8)), this.lampHaloMat);
            halo.position.set(-side * 0.96, 5.02, 0.05);
            lamp.add(halo);
            group.add(lamp);

            // Soft warm glow pool on the asphalt/cobblestone road
            if (!isGap) {
              const pool = new THREE.Mesh(lg(new THREE.PlaneGeometry(4.6, 5.4)), this.lampPoolMat);
              pool.rotation.x = -Math.PI / 2;
              pool.position.set(side * 1.9, 0.025, 0);
              group.add(pool);
            }
          }

          // Classic Unter den Linden boulevard trees
          if (segIndex % 2 === 1 && rng(side + 44) > 0.25) {
            const linden = new THREE.Group();
            linden.position.set(side * (TRACK_WIDTH * 0.5 + 2.3), 0, 0);
            const trunk = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.14, 0.22, 2.6, 7)), this.logBarkMat);
            trunk.position.y = 1.3;
            linden.add(trunk);
            const crown = new THREE.Mesh(lg(new THREE.SphereGeometry(1.65, 10, 8)), this.lindenLeafMat);
            crown.scale.set(1.0, 1.12, 1.0);
            crown.position.y = 3.85;
            linden.add(crown);
            group.add(linden);
          }

          // Iconic Altbau twilight buildings lining the boulevard
          if (rng(side + 7) > 0.12) {
            const bw = 5.4 + rng(side + 14) * 3.2;
            const bh = 10.0 + rng(side + 22) * 11.5;
            const bd = SEGMENT_LENGTH - 0.6;
            const bldg = new THREE.Mesh(lg(new THREE.BoxGeometry(bw, bh, bd)), this.berlinBuildingMat);
            bldg.position.set(side * (8.6 + bw * 0.5 + rng(side + 33) * 1.4), bh * 0.5 - 0.2, 0);
            group.add(bldg);

            const roof = new THREE.Mesh(lg(new THREE.BoxGeometry(bw + 0.3, 0.9, bd + 0.2)), this.berlinRoofMat);
            roof.position.set(bldg.position.x, bh + 0.25, 0);
            group.add(roof);
          }

          // Iconic blue U-Bahn entrance canopy & railing prop!
          if (segIndex % 7 === 3 && side === -1) {
            const ub = new THREE.Group();
            ub.position.set(-TRACK_WIDTH * 0.5 - 2.3, 0, 0);
            const post = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.08, 0.08, 3.8, 8)), this.lamppostIronMat);
            post.position.set(0.65, 1.9, 1.4);
            ub.add(post);
            const box = new THREE.Mesh(lg(new THREE.BoxGeometry(0.95, 0.95, 0.24)), this.ubahnMat);
            box.position.set(0.65, 4.1, 1.4);
            ub.add(box);
            // Entrance metal balustrade framing stair descent
            const rail = new THREE.Mesh(lg(new THREE.BoxGeometry(1.75, 1.0, 3.6)), this.lamppostIronMat);
            rail.position.set(-0.25, 0.5, -0.2);
            ub.add(rail);
            const canopy = new THREE.Mesh(lg(new THREE.BoxGeometry(2.1, 0.16, 4.0)), this.berlinRoofMat);
            canopy.position.set(-0.25, 2.55, -0.2);
            ub.add(canopy);
            for (const sz of [-1.8, 1.5]) {
              const strut = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 6)), this.lamppostIronMat);
              strut.position.set(0.65, 1.25, sz);
              ub.add(strut);
            }
            group.add(ub);
          }

          // Classic green & white "Unter den Linden" street sign!
          if (segIndex % 7 === 5 && side === 1) {
            const sign = new THREE.Group();
            sign.position.set(TRACK_WIDTH * 0.5 + 1.55, 0, 0);
            const post = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.07, 0.08, 3.4, 8)), this.lamppostIronMat);
            post.position.y = 1.7;
            sign.add(post);
            const board = new THREE.Mesh(lg(new THREE.BoxGeometry(2.0, 0.5, 0.12)), this.streetSignMat);
            board.position.set(-0.25, 3.25, 0);
            sign.add(board);
            group.add(sign);
          }
        }
      }
    } else if (biome === 'MEXICO') {
      // Vibrant MEXICO CITY Fiesta Boulevard — colonial facades, taquerías, papel picado, string lights & cacti!
      for (const side of [-1, 1]) {
        const facadeMat = this.mexicoFacadeMats[(segIndex + (side === 1 ? 2 : 0)) % this.mexicoFacadeMats.length];
        const bw = 5.4 + rng(side + 14) * 2.4;
        const bh = 7.4 + rng(side + 22) * 5.2;
        const bd = SEGMENT_LENGTH - 0.35;
        const bldg = new THREE.Mesh(lg(new THREE.BoxGeometry(bw, bh, bd)), facadeMat);
        bldg.position.set(side * (7.2 + bw * 0.5), bh * 0.5 - 0.2, 0);
        bldg.castShadow = true;
        bldg.receiveShadow = true;
        group.add(bldg);

        // Ornate stepped rooftop parapet cornice
        const parapet = new THREE.Mesh(lg(new THREE.BoxGeometry(bw + 0.35, 0.55, bd + 0.15)), this.frostMat);
        parapet.position.set(bldg.position.x, bh + 0.08, 0);
        group.add(parapet);

        // Stylized Taquería / Taco Shop Stall jutting along ground floor every other segment!
        if ((segIndex + (side === 1 ? 1 : 0)) % 2 === 0) {
          const shop = new THREE.Group();
          shop.position.set(side * (TRACK_WIDTH * 0.5 + 2.45), 0, 0);

          // Wooden counter base
          const counter = new THREE.Mesh(lg(new THREE.BoxGeometry(1.4, 1.15, 4.4)), this.fiestaWoodMat);
          counter.position.set(side * 0.25, 0.58, 0);
          shop.add(counter);
          const counterTop = new THREE.Mesh(lg(new THREE.BoxGeometry(1.55, 0.12, 4.6)), this.metalGriddleMat);
          counterTop.position.set(side * 0.25, 1.2, 0);
          shop.add(counterTop);

          // Warm hanging counter glow under awning
          const glowStrip = new THREE.Mesh(lg(new THREE.BoxGeometry(0.18, 0.18, 3.8)), this.stringLightBulbMat);
          glowStrip.position.set(-side * 0.1, 2.75, 0);
          shop.add(glowStrip);

          // Corner awning posts
          for (const pz of [-2.0, 2.0]) {
            const pole = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.06, 0.06, 2.95, 6)), this.fiestaWoodMat);
            pole.position.set(-side * 0.45, 1.48, pz);
            shop.add(pole);
          }

          // Slanted red-and-white striped fabric awning!
          const awning = new THREE.Mesh(lg(new THREE.PlaneGeometry(2.6, 4.8)), this.awningMat);
          awning.position.set(side * 0.35, 3.05, 0);
          awning.rotation.order = 'YXZ';
          awning.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
          awning.rotation.x = -1.18;
          shop.add(awning);

          // Vibrant glowing street sign ("TACOS" / "SALSA" / "BURRITOS") facing runner!
          const signMats = [this.signTacosMat, this.signSalsaMat, this.signBurritosMat];
          const signMat = signMats[(segIndex + (side === 1 ? 1 : 0)) % signMats.length];
          const signBoard = new THREE.Mesh(lg(new THREE.BoxGeometry(2.9, 0.92, 0.18)), signMat);
          signBoard.position.set(-side * 0.15, 3.78, 0.25);
          signBoard.rotation.y = side === -1 ? 0.32 : -0.32;
          shop.add(signBoard);

          group.add(shop);

          if (!isGap) {
            const pool = new THREE.Mesh(lg(new THREE.PlaneGeometry(3.8, 4.4)), this.lampPoolMat);
            pool.rotation.x = -Math.PI / 2;
            pool.position.set(side * 1.9, 0.025, 0);
            group.add(pool);
          }
        } else {
          // Potted terracotta cactus & vibrant magenta bougainvillea planter!
          const planter = new THREE.Group();
          planter.position.set(side * (TRACK_WIDTH * 0.5 + 1.45), 0, (rng(side + 9) - 0.5) * 3.0);
          const pot = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.46, 0.34, 0.68, 9)), this.terracottaMat);
          pot.position.y = 0.34;
          planter.add(pot);
          if (segIndex % 4 === 1) {
            // Iconic branching Mexican saguaro cactus
            const trunk = new THREE.Mesh(lg(new THREE.CapsuleGeometry(0.18, 1.35, 6, 8)), this.cactusMat);
            trunk.position.y = 1.38;
            planter.add(trunk);
            const armL = new THREE.Mesh(lg(new THREE.CapsuleGeometry(0.11, 0.48, 5, 7)), this.cactusMat);
            armL.position.set(-0.28, 1.42, 0);
            armL.rotation.z = 0.5;
            planter.add(armL);
            const armR = new THREE.Mesh(lg(new THREE.CapsuleGeometry(0.1, 0.42, 5, 7)), this.cactusMat);
            armR.position.set(0.28, 1.62, 0);
            armR.rotation.z = -0.45;
            planter.add(armR);
          } else {
            // Lush overflowing magenta bougainvillea bush
            const bush = new THREE.Mesh(lg(new THREE.DodecahedronGeometry(0.62, 0)), this.canopyMat);
            bush.position.y = 0.96;
            planter.add(bush);
            for (let f = 0; f < 4; f++) {
              const ang = (f / 4) * Math.PI * 2;
              const bloom = new THREE.Mesh(lg(new THREE.DodecahedronGeometry(0.28, 0)), this.bougainvilleaMat);
              bloom.position.set(Math.sin(ang) * 0.4, 1.15 + (f % 2) * 0.25, Math.cos(ang) * 0.4);
              planter.add(bloom);
            }
          }
          group.add(planter);
        }
      }

      // Festive scalloped PAPEL PICADO pennant banners strung high across the boulevard!
      if (segIndex % 2 === 0) {
        const banner = new THREE.Mesh(
          lg(new THREE.PlaneGeometry(TRACK_WIDTH + 9.2, 1.9)),
          this.papelPicadoMat,
        );
        banner.position.set(0, 6.25 + (segIndex % 4 === 0 ? 0.65 : 0), -1.0);
        banner.rotation.z = segIndex % 4 === 0 ? 0.035 : -0.035;
        group.add(banner);
      }
      // Hanging warm fiesta string-light garland across street!
      if (segIndex % 3 === 1) {
        const wireY = 5.45;
        for (let i = 0; i <= 8; i++) {
          const t = i / 8 - 0.5;
          const bx = t * (TRACK_WIDTH + 7.4);
          const sag = (0.25 - t * t) * 2.2;
          const bulb = new THREE.Mesh(lg(new THREE.SphereGeometry(0.14, 7, 7)), this.stringLightBulbMat);
          bulb.position.set(bx, wireY - sag, 0.8);
          group.add(bulb);
        }
      }
      // Subtle warm amber golden-hour light shaft
      if (segIndex % 6 === 0 && !isGap) {
        const shaft = new THREE.Mesh(lg(new THREE.PlaneGeometry(5.0, 22)), this.fiestaShaftMat);
        shaft.position.set((rng(77) - 0.5) * 5, 9.5, 0);
        shaft.rotation.z = -0.35;
        group.add(shaft);
      }
    } else if (biome === 'TOKYO') {
      // --- ANIME TOKYO NEON CANYON: Skyscrapers, Japanese Billboards, Chochin Lanterns & Vermilion Torii Gates! ---
      for (const side of [-1, 1]) {
        // Towering dense skyscrapers flanking both sides of the wet street
        const bw = 6.2 + rng(side + 13) * 3.8;
        const bh = 16 + rng(side + 29) * 26;
        const bd = SEGMENT_LENGTH - 0.4;
        const bMat = (segIndex + (side === 1 ? 1 : 0)) % 2 === 0 ? this.tokyoSkyscraperMat : this.tokyoSkyscraperDarkMat;
        const bldg = new THREE.Mesh(lg(new THREE.BoxGeometry(bw, bh, bd)), bMat);
        const bx = side * (8.4 + bw * 0.5 + rng(side + 17) * 0.8);
        bldg.position.set(bx, bh * 0.5 - 0.2, 0);
        group.add(bldg);

        // Glowing neon edge strip framing skyscraper corners
        const edgeMat = (segIndex + side) % 2 === 0 ? this.tokyoNeonCyanMat : this.tokyoNeonMagentaMat;
        const edgeStrip = new THREE.Mesh(lg(new THREE.BoxGeometry(0.18, bh * 0.85, 0.22)), edgeMat);
        edgeStrip.position.set(bx - side * (bw * 0.5 + 0.08), bh * 0.44, side * 1.8);
        group.add(edgeStrip);

        // Vertical Japanese neon billboard blades projecting toward the boulevard!
        if (rng(side + 41) > 0.22) {
          const billMat = this.tokyoBillboardMats[(segIndex * 3 + (side === 1 ? 1 : 0)) % this.tokyoBillboardMats.length];
          const bhSign = 5.4 + rng(side + 53) * 4.2;
          const bwSign = 1.9;
          const signMesh = new THREE.Mesh(lg(new THREE.BoxGeometry(bwSign, bhSign, 0.24)), billMat);
          signMesh.position.set(side * 7.1, 6.2 + bhSign * 0.42, (rng(side + 61) - 0.5) * 3.0);
          group.add(signMesh);
        }

        // Rooftop blinking red aviation lights on tall towers
        if (bh > 26 && segIndex % 2 === 0) {
          const antenna = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.08, 0.14, 3.8, 6)), this.toriiCapMat);
          antenna.position.set(bx, bh + 1.8, 0);
          group.add(antenna);
          const avLight = new THREE.Mesh(lg(new THREE.SphereGeometry(0.32, 8, 8)), this.tokyoAviationMat);
          avLight.position.set(bx, bh + 3.8, 0);
          group.add(avLight);
        }

        // Glowing vermilion-and-cream paper lanterns (chochin) hung along street edge!
        if (segIndex % 2 === 1) {
          const postX = side * (TRACK_WIDTH * 0.5 + 1.45);
          const post = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.06, 0.08, 4.1, 7)), this.toriiCapMat);
          post.position.set(postX, 2.05, 0);
          group.add(post);
          const arm = new THREE.Mesh(lg(new THREE.BoxGeometry(0.95, 0.08, 0.08)), this.toriiCapMat);
          arm.position.set(postX - side * 0.42, 3.95, 0);
          group.add(arm);
          const lantern = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.32, 0.32, 0.85, 10)), this.tokyoLanternMat);
          lantern.position.set(postX - side * 0.82, 3.35, 0);
          group.add(lantern);
        }
      }

      // Massive iconic vermilion-red TORII GATES spanning the street every 4 segments!
      if (segIndex % 4 === 0) {
        const torii = new THREE.Group();
        const pillarX = TRACK_WIDTH * 0.5 + 1.35;
        for (const side of [-1, 1]) {
          // Black granite base pedestal (kamebara)
          const base = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.48, 0.56, 0.95, 12)), this.toriiCapMat);
          base.position.set(side * pillarX, 0.48, 0);
          torii.add(base);
          // Towering vermilion pillar (hashira)
          const pillar = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.34, 0.42, 8.1, 12)), this.toriiRedMat);
          pillar.position.set(side * pillarX, 4.95, 0);
          pillar.castShadow = true;
          torii.add(pillar);
        }
        // Lower horizontal tie beam (nuki)
        const nuki = new THREE.Mesh(lg(new THREE.BoxGeometry(pillarX * 2 + 2.4, 0.56, 0.48)), this.toriiRedMat);
        nuki.position.set(0, 7.25, 0);
        torii.add(nuki);
        // Upper massive curved lintel (kasagi) + dark slate roof cap!
        const kasagi = new THREE.Mesh(lg(new THREE.BoxGeometry(pillarX * 2 + 4.4, 0.72, 0.95)), this.toriiRedMat);
        kasagi.position.set(0, 8.95, 0);
        kasagi.castShadow = true;
        torii.add(kasagi);
        const cap = new THREE.Mesh(lg(new THREE.BoxGeometry(pillarX * 2 + 4.75, 0.34, 1.18)), this.toriiCapMat);
        cap.position.set(0, 9.42, 0);
        torii.add(cap);
        // Iconic upturned wing tips at both ends of kasagi
        for (const side of [-1, 1]) {
          const wing = new THREE.Mesh(lg(new THREE.BoxGeometry(1.15, 0.42, 1.15)), this.toriiCapMat);
          wing.position.set(side * (pillarX + 2.45), 9.65, 0);
          wing.rotation.z = side * 0.36;
          torii.add(wing);
        }
        // Central gold-rimmed plaque (gakuzuka)
        const plaque = new THREE.Mesh(lg(new THREE.BoxGeometry(0.95, 1.38, 0.58)), this.toriiCapMat);
        plaque.position.set(0, 8.12, 0);
        torii.add(plaque);
        const plaqueGlow = new THREE.Mesh(lg(new THREE.BoxGeometry(0.72, 1.12, 0.62)), this.tokyoNeonYellowMat);
        plaqueGlow.position.set(0, 8.12, 0);
        torii.add(plaqueGlow);
        group.add(torii);
      }

      // Dramatic volumetric cyan & magenta neon light shafts slicing across the night mist!
      if (segIndex % 5 === 2 && !isGap) {
        const sMat = segIndex % 10 === 2 ? this.tokyoCyanShaftMat : this.tokyoMagentaShaftMat;
        const shaft = new THREE.Mesh(lg(new THREE.PlaneGeometry(5.5, 28)), sMat);
        shaft.position.set((rng(81) - 0.5) * 6, 11.5, 0);
        shaft.rotation.z = rng(82) > 0.5 ? 0.34 : -0.34;
        group.add(shaft);
      }
    } else if (biome === 'VENICE') {
      // --- VENICE, ITALY: Turquoise Canals, Pastel Palazzi, Rialto Footbridges, Gondolas & Pigeons! ---
      for (const side of [-1, 1]) {
        // Ornate wrought-iron balustrade posts & top rail along the marble promenade curbing!
        if (!isGap) {
          const railX = side * (TRACK_WIDTH * 0.5 + 0.34);
          const topRail = new THREE.Mesh(lg(new THREE.BoxGeometry(0.1, 0.09, SEGMENT_LENGTH)), this.veniceIronMat);
          topRail.position.set(railX, 0.92, 0);
          group.add(topRail);
          for (let rz = -3.0; rz <= 3.0; rz += 2.0) {
            const bal = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.045, 0.055, 0.78, 6)), this.veniceIronMat);
            bal.position.set(railX, 0.52, rz);
            group.add(bal);
          }
        }

        // Spiral-striped mooring poles (pali da casada) rising from the turquoise canal water!
        if (segIndex % 2 === 0 || rng(side + 4) > 0.65) {
          const pMat = this.venicePoleMats[(segIndex + (side === 1 ? 1 : 0)) % this.venicePoleMats.length];
          const pole = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.16, 0.19, 3.6, 10)), pMat);
          pole.position.set(side * (TRACK_WIDTH * 0.5 + 1.85), 0.75, (rng(side + 19) - 0.5) * 4.0);
          pole.rotation.z = side * (rng(side + 23) - 0.5) * 0.12;
          pole.castShadow = true;
          group.add(pole);
          const pCap = new THREE.Mesh(lg(new THREE.SphereGeometry(0.19, 8, 8)), this.veniceMaskGoldMat);
          pCap.position.set(pole.position.x, 2.58, pole.position.z);
          group.add(pCap);
        }

        // Pastel Venetian palazzi rising right out of the far side of the canals!
        const pMat = this.veniceFacadeMats[(segIndex * 2 + (side === 1 ? 3 : 0)) % this.veniceFacadeMats.length];
        const bw = 6.2 + rng(side + 14) * 2.2;
        const bh = 10.5 + rng(side + 21) * 5.8;
        const bd = SEGMENT_LENGTH - 0.25;
        const bx = side * (10.6 + bw * 0.5);
        const bldg = new THREE.Mesh(lg(new THREE.BoxGeometry(bw, bh, bd)), pMat);
        bldg.position.set(bx, bh * 0.5 - 0.9, 0);
        bldg.castShadow = true;
        bldg.receiveShadow = true;
        group.add(bldg);

        // Warm clay terracotta tile roof overhang & cornice
        const roof = new THREE.Mesh(lg(new THREE.BoxGeometry(bw + 0.5, 0.65, bd + 0.2)), this.veniceAmphoraMat);
        roof.position.set(bx, bh - 0.65, 0);
        group.add(roof);

        // Striped Venetian canal-side awning on every other palazzo
        if ((segIndex + side) % 2 === 0) {
          const awning = new THREE.Mesh(lg(new THREE.PlaneGeometry(2.1, 4.6)), this.veniceAwningMat);
          awning.position.set(side * 9.65, 2.85, 0);
          awning.rotation.x = -Math.PI * 0.34;
          awning.rotation.y = side === 1 ? -Math.PI * 0.5 : Math.PI * 0.5;
          group.add(awning);
        }

        // Warm glowing classic Venetian lantern streetlamps along the promenade!
        if (segIndex % 2 === 1) {
          const lx = side * (TRACK_WIDTH * 0.5 + 0.68);
          const lPost = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.06, 0.1, 4.2, 8)), this.veniceIronMat);
          lPost.position.set(lx, 2.1, 0);
          group.add(lPost);
          const globe = new THREE.Mesh(lg(new THREE.SphereGeometry(0.24, 10, 10)), this.lampGlowMat);
          globe.position.set(lx, 4.35, 0);
          group.add(globe);
          const lCap = new THREE.Mesh(lg(new THREE.ConeGeometry(0.32, 0.24, 6)), this.veniceIronMat);
          lCap.position.set(lx, 4.65, 0);
          group.add(lCap);
        }

        // Smoothly bobbing dark-lacquered stylized GONDOLA drifting gently in the side canals!
        if (segIndex % 3 === 1 && (side === (segIndex % 2 === 1 ? -1 : 1))) {
          const gondola = new THREE.Group();
          const gx = side * (TRACK_WIDTH * 0.5 + 4.4);
          const hull = new THREE.Mesh(lg(new THREE.BoxGeometry(1.15, 0.55, 5.4)), this.veniceGondolaMat);
          hull.position.y = 0.08;
          gondola.add(hull);
          // Graceful upturned bow & silver ferro prow ornament
          const bow = new THREE.Mesh(lg(new THREE.ConeGeometry(0.55, 1.35, 4)), this.veniceGondolaMat);
          bow.rotation.x = -Math.PI * 0.36;
          bow.position.set(0, 0.58, -2.95);
          gondola.add(bow);
          const stern = new THREE.Mesh(lg(new THREE.ConeGeometry(0.45, 1.0, 4)), this.veniceGondolaMat);
          stern.rotation.x = Math.PI * 0.36;
          stern.position.set(0, 0.48, 2.85);
          gondola.add(stern);
          // Plush crimson passenger velvet cushions & gold trim
          const seat = new THREE.Mesh(lg(new THREE.BoxGeometry(0.92, 0.32, 1.45)), this.veniceMaskCrimsonMat);
          seat.position.set(0, 0.38, 0.2);
          gondola.add(seat);
          const ferro = new THREE.Mesh(lg(new THREE.BoxGeometry(0.08, 0.72, 0.32)), this.veniceMarbleMat);
          ferro.position.set(0, 1.05, -3.32);
          gondola.add(ferro);
          gondola.position.set(gx, -0.18, (rng(side + 71) - 0.5) * 1.6);
          gondola.rotation.y = side * 0.08;
          group.add(gondola);
          gondolas.push({ group: gondola, baseY: -0.18, phase: segIndex * 1.4 });
        }
      }

      // Dramatic arched stone footbridges inspired by the RIALTO BRIDGE spanning over the track & canals!
      if (segIndex % 5 === 0) {
        const bridge = new THREE.Group();
        const spanW = TRACK_WIDTH + 13.5;
        // High sweeping marble arch beam spanning across promenade & canals
        const archMain = new THREE.Mesh(lg(new THREE.BoxGeometry(spanW, 1.55, 4.2)), this.veniceMarbleMat);
        archMain.position.set(0, 6.25, 0);
        archMain.castShadow = true;
        bridge.add(archMain);
        // Sculpted curved flanking bridge ramps
        for (const side of [-1, 1]) {
          const ramp = new THREE.Mesh(lg(new THREE.BoxGeometry(5.6, 1.3, 4.1)), this.veniceMarbleMat);
          ramp.position.set(side * (spanW * 0.42), 4.75, 0);
          ramp.rotation.z = side * -0.44;
          bridge.add(ramp);
          const pier = new THREE.Mesh(lg(new THREE.BoxGeometry(1.5, 6.8, 4.6)), this.veniceMarbleMat);
          pier.position.set(side * (TRACK_WIDTH * 0.5 + 3.6), 2.5, 0);
          pier.castShadow = true;
          bridge.add(pier);
        }
        // Central Rialto covered portico pavilion with golden roof peak!
        const portico = new THREE.Mesh(lg(new THREE.BoxGeometry(6.8, 2.35, 3.8)), this.veniceMarbleMat);
        portico.position.set(0, 8.15, 0);
        bridge.add(portico);
        const roofPeak = new THREE.Mesh(lg(new THREE.ConeGeometry(4.2, 2.1, 4)), this.veniceMaskGoldMat);
        roofPeak.rotation.y = Math.PI * 0.25;
        roofPeak.position.set(0, 10.2, 0);
        bridge.add(roofPeak);
        // Balustrade parapet rails
        const railF = new THREE.Mesh(lg(new THREE.BoxGeometry(spanW - 1.5, 0.85, 0.28)), this.veniceMarbleMat);
        railF.position.set(0, 7.25, 1.95);
        bridge.add(railF);
        const railB = railF.clone();
        railB.position.z = -1.95;
        bridge.add(railB);
        group.add(bridge);
      }

      // Draped colorful laundry lines high between opposite balconies!
      if (segIndex % 4 === 2) {
        const ly = 7.45;
        for (let i = 0; i < 6; i++) {
          const lx = -5.4 + i * 2.15;
          const lMat = this.veniceLaundryMats[(segIndex + i) % this.veniceLaundryMats.length];
          const garment = new THREE.Mesh(lg(new THREE.PlaneGeometry(1.15, 1.35)), lMat);
          garment.position.set(lx, ly - Math.sin((i / 5) * Math.PI) * 0.55, 0.4);
          garment.rotation.z = (rng(i + 17) - 0.5) * 0.14;
          group.add(garment);
        }
      }

      // Occasional flock of stylized pigeons resting on the stone edge that burst upward as you sprint near!
      if (segIndex % 6 === 3 && !isGap) {
        const birds: PigeonFlock['birds'] = [];
        for (let b = 0; b < 5; b++) {
          const birdGroup = new THREE.Group();
          const body = new THREE.Mesh(lg(new THREE.SphereGeometry(0.14, 7, 6)), this.venicePigeonMat);
          body.scale.set(0.85, 0.72, 1.45);
          birdGroup.add(body);
          const wingGeo = lg(new THREE.PlaneGeometry(0.32, 0.18));
          const wingL = new THREE.Mesh(wingGeo, this.veniceMarbleMat);
          wingL.position.set(-0.18, 0.04, 0);
          birdGroup.add(wingL);
          const wingR = new THREE.Mesh(wingGeo, this.veniceMarbleMat);
          wingR.position.set(0.18, 0.04, 0);
          birdGroup.add(wingR);
          const sideSign = b % 2 === 0 ? -1 : 1;
          birdGroup.position.set(sideSign * (1.2 + rng(b * 7) * 1.3), 0.16, (rng(b * 13) - 0.5) * 2.2);
          group.add(birdGroup);
          birds.push({
            group: birdGroup,
            wingL,
            wingR,
            vx: sideSign * (2.6 + rng(b * 3) * 3.2),
            vy: 6.2 + rng(b * 5) * 3.8,
            vz: -6.0 - rng(b * 11) * 5.0,
            phase: b * 1.3,
          });
        }
        pigeonFlocks.push({ birds, triggered: false, triggerZ: worldZ + 18, age: 0 });
      }

      // Soft golden-hour sunset light shaft sloping across the canal!
      if (segIndex % 6 === 0 && !isGap) {
        const shaft = new THREE.Mesh(lg(new THREE.PlaneGeometry(5.8, 26)), this.veniceShaftMat);
        shaft.position.set((rng(88) - 0.5) * 5, 10.5, 0);
        shaft.rotation.z = -0.38;
        group.add(shaft);
      }
    }

    // Subtle crisp milepost beacon every 104m (13 segments) for visceral speed sensation
    if (segIndex > 0 && segIndex % 13 === 0 && !isBrandenburgGate) {
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(lg(new THREE.BoxGeometry(0.24, 1.65, 0.24)), this.milepostMat);
        post.position.set(side * (TRACK_WIDTH * 0.5 + 0.55), 0.82, 0);
        group.add(post);
      }
    }

    // --- 3. FAIR, HIGH-CONTRAST SINGLE-JUMP OBSTACLES ---
    if (allowObstacle && !isGap && !isBrandenburgGate) {
      const obsGroup = new THREE.Group();
      const variant = Math.floor(rng(99) * 3);
      let obsHeight = 1.25;
      let obsDepth = 0.95;

      if (biome === 'ICE') {
        if (variant === 0) {
          // Razor-sharp deep blue crystalline ice spikes erupting from a dark fracture ridge!
          obsHeight = 1.32;
          obsDepth = 0.96;
          const fractureBase = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.12, 0.28, 0.96)), this.iceDarkBaseMat);
          fractureBase.position.y = 0.14;
          obsGroup.add(fractureBase);
          for (let sx = -2.25; sx <= 2.25; sx += 0.9) {
            const h = 1.1 + rng(sx * 17) * 0.32;
            const spike = new THREE.Mesh(lg(new THREE.ConeGeometry(0.42, h, 5)), this.iceSpikeBrightMat);
            spike.position.set(sx, h * 0.5 + 0.08, (rng(sx * 31) - 0.5) * 0.22);
            spike.rotation.z = (rng(sx * 43) - 0.5) * 0.18;
            spike.castShadow = true;
            obsGroup.add(spike);
          }
        } else if (variant === 1) {
          // Row of vivid red/orange polar expedition crates with frost tops
          obsHeight = 1.22;
          obsDepth = 1.1;
          for (const cx of [-1.75, 0, 1.75]) {
            const crate = new THREE.Mesh(lg(new THREE.BoxGeometry(1.65, 1.18, 1.08)), this.polarCrateRedMat);
            crate.position.set(cx, 0.59, 0);
            crate.castShadow = true;
            crate.receiveShadow = true;
            obsGroup.add(crate);
            const frostTop = new THREE.Mesh(lg(new THREE.BoxGeometry(1.7, 0.12, 1.12)), this.frostMat);
            frostTop.position.set(cx, 1.2, 0);
            obsGroup.add(frostTop);
          }
        } else {
          // High-contrast dark alpine basalt boulders wedged in gleaming ice!
          obsHeight = 1.26;
          obsDepth = 1.08;
          for (const bx of [-1.85, 0, 1.85]) {
            const boulder = new THREE.Mesh(lg(new THREE.DodecahedronGeometry(0.76, 0)), this.alpineBoulderMat);
            boulder.scale.set(1.25, 0.92, 0.82);
            boulder.position.set(bx, 0.58, (rng(bx * 13) - 0.5) * 0.18);
            boulder.rotation.set(rng(bx * 7), rng(bx * 19), 0.2);
            boulder.castShadow = true;
            obsGroup.add(boulder);
            const snowHat = new THREE.Mesh(lg(new THREE.BoxGeometry(0.95, 0.14, 0.62)), this.frostMat);
            snowHat.position.set(bx, 1.16, 0);
            obsGroup.add(snowHat);
          }
        }
      } else if (biome === 'JUNGLE') {
        if (variant === 0) {
          // Thick fallen mossy temple log spanning the bridge
          obsHeight = 1.16;
          obsDepth = 1.05;
          const logGeo = lg(new THREE.CylinderGeometry(0.54, 0.58, TRACK_WIDTH - 0.1, 12));
          logGeo.rotateZ(Math.PI / 2);
          const log = new THREE.Mesh(logGeo, this.logBarkMat);
          log.position.y = 0.55;
          log.castShadow = true;
          log.receiveShadow = true;
          obsGroup.add(log);

          for (const mx of [-1.8, -0.4, 1.3]) {
            const moss = new THREE.Mesh(lg(new THREE.BoxGeometry(0.85, 0.22, 0.65)), this.mossMat);
            moss.position.set(mx, 1.04, 0.05);
            obsGroup.add(moss);
          }
        } else {
          // Carved stone temple barrier with glowing golden glyph stripe
          obsHeight = 1.3;
          obsDepth = 0.92;
          const stone = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.2, 1.26, 0.9)), this.stoneRuinMat);
          stone.position.y = 0.63;
          stone.castShadow = true;
          obsGroup.add(stone);
          const cap = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH, 0.18, 1.08)), this.mossMat);
          cap.position.y = 1.24;
          obsGroup.add(cap);
          const strip = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.6, 0.2, 0.96)), this.glyphGlowMat);
          strip.position.y = 0.72;
          obsGroup.add(strip);
        }
      } else if (biome === 'SAHARA') {
        if (variant === 0) {
          // ULTRA-HIGH-CONTRAST obstacle: weathered dark basalt stone wall + vivid teal/cobalt pottery band + crimson cloth banners + glowing sun-gold rim!
          obsHeight = 1.28;
          obsDepth = 0.98;
          const baseOutline = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.04, 0.14, 1.18)), this.obsidianBasaltMat);
          baseOutline.position.y = 0.07;
          obsGroup.add(baseOutline);
          const block = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.18, 1.24, 0.94)), this.obsidianBasaltMat);
          block.position.y = 0.62;
          block.castShadow = true;
          obsGroup.add(block);
          const tealBand = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.06, 0.34, 1.02)), this.tealCeramicMat);
          tealBand.position.y = 0.78;
          obsGroup.add(tealBand);
          // Deep crimson cloth banners draped cleanly over left & right edges
          for (const bx of [-1.95, 0, 1.95]) {
            const banner = new THREE.Mesh(lg(new THREE.BoxGeometry(0.68, 0.96, 1.06)), this.crimsonClothMat);
            banner.position.set(bx, 0.7, 0);
            obsGroup.add(banner);
          }
          // Bright sun-metal gold rim across the top edge for razor jump timing!
          const goldRim = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.06, 0.16, 1.08)), this.goldTipMat);
          goldRim.position.y = 1.26;
          obsGroup.add(goldRim);
        } else {
          // ULTRA-HIGH-CONTRAST obstacle: dark charred timber spiked barricade + bronze ironwork + crimson wraps + glowing gold spear tips!
          obsHeight = 1.32;
          obsDepth = 0.88;
          const basePlate = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.08, 0.12, 1.08)), this.obsidianBasaltMat);
          basePlate.position.y = 0.06;
          obsGroup.add(basePlate);
          const crossbar = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.12, 0.32, 0.4)), this.charredTimberMat);
          crossbar.position.y = 0.5;
          crossbar.castShadow = true;
          obsGroup.add(crossbar);
          const clothStrip = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.22, 0.14, 0.44)), this.crimsonClothMat);
          clothStrip.position.y = 0.5;
          obsGroup.add(clothStrip);
          for (let sx = -2.3; sx <= 2.3; sx += 0.65) {
            const stake = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.085, 0.165, 1.24, 7)), this.charredTimberMat);
            stake.position.set(sx, 0.56, 0.04);
            stake.rotation.x = 0.24;
            stake.castShadow = true;
            obsGroup.add(stake);
            const tip = new THREE.Mesh(lg(new THREE.ConeGeometry(0.115, 0.36, 6)), this.goldTipMat);
            tip.position.set(sx, 1.22, 0.21);
            tip.rotation.x = 0.24;
            obsGroup.add(tip);
          }
        }
      } else if (biome === 'BERLIN') {
        // BERLIN obstacles!
        if (variant === 0) {
          // Iconic red-and-white German construction barrier with glowing amber lamps!
          obsHeight = 1.22;
          obsDepth = 0.68;
          for (const lx of [-2.2, 0, 2.2]) {
            const leg = new THREE.Mesh(lg(new THREE.BoxGeometry(0.16, 1.15, 0.58)), this.bollardMat);
            leg.position.set(lx, 0.58, 0);
            obsGroup.add(leg);
          }
          const boardTop = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.25, 0.36, 0.16)), this.hazardMat);
          boardTop.position.set(0, 0.94, 0.12);
          boardTop.castShadow = true;
          obsGroup.add(boardTop);
          const boardLow = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.25, 0.28, 0.16)), this.hazardMat);
          boardLow.position.set(0, 0.44, 0.12);
          obsGroup.add(boardLow);
          for (const bx of [-1.8, 1.8]) {
            const beacon = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.14, 0.14, 0.2, 10)), this.amberBeaconMat);
            beacon.position.set(bx, 1.22, 0.12);
            obsGroup.add(beacon);
          }
        } else if (variant === 1) {
          // Bright yellow Berlin rental bikes / scooters lined across boulevard
          obsHeight = 1.18;
          obsDepth = 0.72;
          for (const bx of [-1.75, 0, 1.75]) {
            const scooter = new THREE.Group();
            scooter.position.set(bx, 0, 0);
            const wheelGeo = lg(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 12));
            wheelGeo.rotateZ(Math.PI / 2);
            const wL = new THREE.Mesh(wheelGeo, this.tireMat);
            wL.position.set(-0.48, 0.32, 0);
            scooter.add(wL);
            const wR = new THREE.Mesh(wheelGeo, this.tireMat);
            wR.position.set(0.48, 0.32, 0);
            scooter.add(wR);
            const frame = new THREE.Mesh(lg(new THREE.BoxGeometry(1.18, 0.18, 0.22)), this.yellowBikeMat);
            frame.position.set(0, 0.44, 0);
            frame.castShadow = true;
            scooter.add(frame);
            const stem = new THREE.Mesh(lg(new THREE.BoxGeometry(0.1, 0.72, 0.12)), this.yellowBikeMat);
            stem.position.set(0.45, 0.8, 0);
            scooter.add(stem);
            const handle = new THREE.Mesh(lg(new THREE.BoxGeometry(0.14, 0.08, 0.56)), this.bollardMat);
            handle.position.set(0.45, 1.16, 0);
            scooter.add(handle);
            obsGroup.add(scooter);
          }
        } else {
          // Row of steel street bollards with white reflective hazard bands
          obsHeight = 1.12;
          obsDepth = 0.55;
          for (let bx = -2.2; bx <= 2.2; bx += 1.1) {
            const post = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.16, 0.18, 1.1, 10)), this.bollardMat);
            post.position.set(bx, 0.55, 0);
            post.castShadow = true;
            obsGroup.add(post);
            const stripe = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.172, 0.172, 0.2, 10)), this.hazardMat);
            stripe.position.set(bx, 0.84, 0);
            obsGroup.add(stripe);
          }
        }
      } else if (biome === 'MEXICO') {
        // High-contrast vibrant MEXICO CITY obstacles!
        if (variant === 0) {
          // Wooden street taco cart barrier with gleaming metal counter & festive red/gold trim!
          obsHeight = 1.26;
          obsDepth = 1.02;
          const body = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.4, 0.96, 0.92)), this.fiestaWoodMat);
          body.position.y = 0.58;
          body.castShadow = true;
          obsGroup.add(body);
          const trim = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.3, 0.24, 0.98)), this.fiestaMagentaMat);
          trim.position.y = 0.68;
          obsGroup.add(trim);
          const counter = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.18, 0.16, 1.1)), this.metalGriddleMat);
          counter.position.y = 1.14;
          obsGroup.add(counter);
          const stripe = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.2, 0.1, 1.12)), this.fiestaMarigoldMat);
          stripe.position.y = 1.22;
          obsGroup.add(stripe);
          // Cart wheels
          const wGeo = lg(new THREE.CylinderGeometry(0.28, 0.28, 0.16, 12));
          wGeo.rotateX(Math.PI / 2);
          for (const wx of [-1.7, 1.7]) {
            const w = new THREE.Mesh(wGeo, this.tireMat);
            w.position.set(wx, 0.28, 0.52);
            obsGroup.add(w);
          }
        } else if (variant === 1) {
          // Chili / Salsa barrel cluster (dark charred oak barrels + bright crimson/verde salsa tops!)
          obsHeight = 1.24;
          obsDepth = 1.02;
          for (let i = -2; i <= 2; i++) {
            const bx = i * 1.06;
            const barrel = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.42, 0.46, 1.12, 10)), this.fiestaWoodMat);
            barrel.position.set(bx, 0.56, 0);
            barrel.castShadow = true;
            obsGroup.add(barrel);
            const hoop = new THREE.Mesh(lg(new THREE.TorusGeometry(0.44, 0.045, 6, 12)), this.obsidianBasaltMat);
            hoop.rotation.x = Math.PI / 2;
            hoop.position.set(bx, 0.85, 0);
            obsGroup.add(hoop);
            const salsaTop = new THREE.Mesh(
              lg(new THREE.CylinderGeometry(0.37, 0.37, 0.1, 10)),
              i % 2 === 0 ? this.salsaRedMat : this.salsaGreenMat,
            );
            salsaTop.position.set(bx, 1.14, 0);
            obsGroup.add(salsaTop);
          }
        } else {
          // Festive sawhorse barricade & stacked salsa crates
          obsHeight = 1.22;
          obsDepth = 0.78;
          for (const lx of [-2.2, 0, 2.2]) {
            const leg = new THREE.Mesh(lg(new THREE.BoxGeometry(0.18, 1.12, 0.65)), this.fiestaWoodMat);
            leg.position.set(lx, 0.56, 0);
            obsGroup.add(leg);
          }
          const railTop = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.18, 0.34, 0.22)), this.fiestaRedMat);
          railTop.position.set(0, 0.96, 0.1);
          railTop.castShadow = true;
          obsGroup.add(railTop);
          const goldBand = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.2, 0.12, 0.26)), this.fiestaMarigoldMat);
          goldBand.position.set(0, 0.96, 0.1);
          obsGroup.add(goldBand);
          const railLow = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.18, 0.26, 0.22)), this.fiestaTealMat);
          railLow.position.set(0, 0.46, 0.1);
          obsGroup.add(railLow);
          for (const cx of [-2.15, 2.15]) {
            const lantern = new THREE.Mesh(lg(new THREE.SphereGeometry(0.16, 8, 8)), this.expeditionLanternMat);
            lantern.position.set(cx, 1.24, 0.1);
            obsGroup.add(lantern);
          }
        }

        // Fun stylized giant wrapped BURRITO or glowing SALSA JAR floating cleanly along the jump arc!
        if (segIndex % 2 === 0) {
          const propGroup = new THREE.Group();
          const isBurrito = segIndex % 4 === 0;
          if (isBurrito) {
            const bMesh = new THREE.Mesh(lg(new THREE.CapsuleGeometry(0.28, 0.72, 8, 12)), this.burritoMat);
            bMesh.rotation.z = 0.65;
            propGroup.add(bMesh);
          } else {
            const jar = new THREE.Mesh(
              lg(new THREE.CylinderGeometry(0.28, 0.32, 0.68, 12)),
              rng(37) > 0.45 ? this.salsaRedMat : this.salsaGreenMat,
            );
            propGroup.add(jar);
            const lid = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 12)), this.goldTipMat);
            lid.position.y = 0.38;
            propGroup.add(lid);
          }
          propGroup.position.set(0, 2.75, 0);
          group.add(propGroup);
          floatingProps.push({
            obj: propGroup,
            baseY: 2.75,
            phase: segIndex * 1.1,
            spinSpeed: isBurrito ? 2.4 : 2.8,
          });
        }
      } else if (biome === 'TOKYO') {
        // High-contrast glowing Anime Tokyo street obstacles (pop razor-sharp off dark wet asphalt!)
        if (variant === 0) {
          // Glowing yellow-and-black construction barricade + flashing traffic cones!
          obsHeight = 1.24;
          obsDepth = 0.85;
          for (const lx of [-2.25, 0, 2.25]) {
            const leg = new THREE.Mesh(lg(new THREE.BoxGeometry(0.18, 1.15, 0.58)), this.toriiCapMat);
            leg.position.set(lx, 0.58, 0);
            obsGroup.add(leg);
          }
          const barTop = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.2, 0.38, 0.2)), this.tokyoHazardMat);
          barTop.position.set(0, 0.96, 0.08);
          obsGroup.add(barTop);
          const barLow = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.2, 0.26, 0.2)), this.tokyoHazardMat);
          barLow.position.set(0, 0.44, 0.08);
          obsGroup.add(barLow);
          for (const cx of [-2.0, -0.7, 0.7, 2.0]) {
            const cone = new THREE.Mesh(lg(new THREE.ConeGeometry(0.24, 0.68, 8)), this.toriiRedMat);
            cone.position.set(cx, 0.34, 0.44);
            obsGroup.add(cone);
            const cLight = new THREE.Mesh(lg(new THREE.SphereGeometry(0.1, 8, 8)), this.tokyoNeonYellowMat);
            cLight.position.set(cx, 0.74, 0.44);
            obsGroup.add(cLight);
          }
        } else if (variant === 1) {
          // Brightly lit stylized Tokyo vending machines & glowing ramen stall bar!
          obsHeight = 1.3;
          obsDepth = 1.04;
          for (const vx of [-1.7, 1.7]) {
            const vm = new THREE.Mesh(lg(new THREE.BoxGeometry(1.75, 1.28, 0.96)), this.tokyoVendingBodyMat);
            vm.position.set(vx, 0.64, 0);
            obsGroup.add(vm);
            const front = new THREE.Mesh(lg(new THREE.PlaneGeometry(1.62, 1.18)), this.tokyoVendingMat);
            front.position.set(vx, 0.64, 0.49);
            obsGroup.add(front);
          }
          // Glowing miniature ramen counter linking them
          const midCounter = new THREE.Mesh(lg(new THREE.BoxGeometry(1.65, 1.08, 0.92)), this.toriiRedMat);
          midCounter.position.set(0, 0.54, 0);
          obsGroup.add(midCounter);
          const neonBar = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.35, 0.14, 0.14)), this.tokyoNeonCyanMat);
          neonBar.position.set(0, 1.26, 0.48);
          obsGroup.add(neonBar);
        } else {
          // Neon-accented city bicycles / parked kei-scooters lined across the wet lane!
          obsHeight = 1.18;
          obsDepth = 0.78;
          for (let i = -1; i <= 1; i++) {
            const sx = i * 1.78;
            const scooter = new THREE.Group();
            scooter.position.set(sx, 0, 0);
            const wGeo = lg(new THREE.CylinderGeometry(0.32, 0.32, 0.15, 12));
            wGeo.rotateZ(Math.PI / 2);
            const w1 = new THREE.Mesh(wGeo, this.tireMat);
            w1.position.set(-0.5, 0.32, 0);
            scooter.add(w1);
            const w2 = new THREE.Mesh(wGeo, this.tireMat);
            w2.position.set(0.5, 0.32, 0);
            scooter.add(w2);
            const bodyCol = i === 0 ? this.tokyoNeonMagentaMat : this.tokyoNeonCyanMat;
            const deck = new THREE.Mesh(lg(new THREE.BoxGeometry(1.22, 0.22, 0.32)), this.tokyoVendingBodyMat);
            deck.position.set(0, 0.46, 0);
            scooter.add(deck);
            const trim = new THREE.Mesh(lg(new THREE.BoxGeometry(1.26, 0.12, 0.36)), bodyCol);
            trim.position.set(0, 0.56, 0);
            scooter.add(trim);
            const stem = new THREE.Mesh(lg(new THREE.BoxGeometry(0.12, 0.68, 0.12)), this.toriiCapMat);
            stem.position.set(0.46, 0.82, 0);
            scooter.add(stem);
            const headLamp = new THREE.Mesh(lg(new THREE.BoxGeometry(0.24, 0.14, 0.24)), this.tokyoNeonYellowMat);
            headLamp.position.set(0.5, 1.14, 0);
            scooter.add(headLamp);
            obsGroup.add(scooter);
          }
        }
        // Crisp glowing neon base outline under every Tokyo obstacle for effortless jump timing!
        const neonBase = new THREE.Mesh(
          lg(new THREE.BoxGeometry(TRACK_WIDTH + 0.08, 0.06, obsDepth + 0.28)),
          variant === 1 ? this.tokyoNeonCyanMat : this.tokyoNeonMagentaMat,
        );
        neonBase.position.set(0, 0.04, 0);
        obsGroup.add(neonBase);
      } else if (biome === 'VENICE') {
        // High-contrast Venetian obstacles popping unmistakably against the warm light stone promenade!
        if (variant === 0) {
          // Dark wooden wine/cargo crates & terracotta amphora clusters!
          obsHeight = 1.24;
          obsDepth = 1.02;
          for (const cx of [-1.85, 0, 1.85]) {
            const crate = new THREE.Mesh(lg(new THREE.BoxGeometry(1.18, 1.08, 0.96)), this.veniceWineWoodMat);
            crate.position.set(cx, 0.54, 0);
            crate.castShadow = true;
            obsGroup.add(crate);
          }
          for (const ax of [-0.95, 0.95]) {
            const amph = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.18, 0.32, 0.98, 10)), this.veniceAmphoraMat);
            amph.position.set(ax, 0.49, 0.14);
            amph.castShadow = true;
            obsGroup.add(amph);
            const neck = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.22, 0.15, 0.24, 10)), this.veniceAmphoraMat);
            neck.position.set(ax, 1.08, 0.14);
            obsGroup.add(neck);
          }
        } else if (variant === 1) {
          // Striped wooden canal mooring-pole barricade & ornate wrought-iron cafe barrier!
          obsHeight = 1.22;
          obsDepth = 0.78;
          for (const lx of [-2.2, 0, 2.2]) {
            const post = new THREE.Mesh(lg(new THREE.CylinderGeometry(0.16, 0.18, 1.18, 10)), this.veniceIronMat);
            post.position.set(lx, 0.59, 0);
            post.castShadow = true;
            obsGroup.add(post);
          }
          const barTop = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.18, 0.34, 0.24)), this.venicePoleMats[0]);
          barTop.position.set(0, 0.94, 0.1);
          barTop.castShadow = true;
          obsGroup.add(barTop);
          const barLow = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.18, 0.24, 0.22)), this.venicePoleMats[1]);
          barLow.position.set(0, 0.44, 0.1);
          obsGroup.add(barLow);
        } else {
          // Vibrant crimson/gold Venetian Carnival mask market cart & stacked wooden barrels!
          obsHeight = 1.28;
          obsDepth = 1.04;
          const cart = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.4, 0.98, 0.92)), this.veniceWineWoodMat);
          cart.position.y = 0.54;
          cart.castShadow = true;
          obsGroup.add(cart);
          const drape = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.32, 0.42, 0.98)), this.veniceMaskCrimsonMat);
          drape.position.y = 0.86;
          obsGroup.add(drape);
          const goldTrim = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH - 0.28, 0.1, 1.02)), this.veniceMaskGoldMat);
          goldTrim.position.y = 1.08;
          obsGroup.add(goldTrim);
          for (const mx of [-1.75, -0.6, 0.6, 1.75]) {
            const mask = new THREE.Mesh(lg(new THREE.SphereGeometry(0.22, 10, 8)), this.veniceMaskGoldMat);
            mask.scale.set(0.85, 1.15, 0.45);
            mask.position.set(mx, 1.24, 0.28);
            obsGroup.add(mask);
          }
        }
      }

      // Crisp contact shadow decal directly beneath every obstacle for unmistakable jump depth!
      const obsShadow = new THREE.Mesh(
        lg(new THREE.PlaneGeometry(TRACK_WIDTH + 0.55, obsDepth + 1.55)),
        this.obsShadowMat,
      );
      obsShadow.rotation.x = -Math.PI / 2;
      obsShadow.position.set(0, 0.025, 0);
      obsGroup.add(obsShadow);

      group.add(obsGroup);
      obstacle = {
        centerX: 0,
        halfW: TRACK_WIDTH * 0.48,
        minY: 0,
        maxY: obsHeight,
        centerZ: worldZ,
        halfD: obsDepth * 0.5,
      };
    }

    // --- 4. TOP 2 ICONIC ANIMATED BIOME ANIMALS (rare, spaced-out natural encounters!) ---
    // Each biome is 50 segments (400m); spawn roughly 1 encounter every 9 segments (~72m apart),
    // alternating cleanly between the 2 species for that landscape so they feel special & never crowded!
    if (!isBrandenburgGate && segIndex > 2) {
      const encounterSpacing = 9;
      if (segIndex % encounterSpacing === 4) {
        const encounterIdx = Math.floor(segIndex / encounterSpacing);
        const side: -1 | 1 = encounterIdx % 2 === 0 ? -1 : 1;
        const slotIndex = encounterIdx % 2; // Strictly alternates species #1 vs species #2!
        const zOff = (rng(segIndex + 123) - 0.5) * 3.0;
        let ax = side * (TRACK_WIDTH * 0.5 + 2.1);
        let ay = -0.15;

        if (biome === 'ICE') {
          // Pairs of articulated Arctic foxes or gray/white wolves sprinting side-by-side along the alpine snow ridges!
          const pairSide: -1 | 1 = encounterIdx % 2 === 0 ? -1 : 1;
          const xBase = pairSide * (TRACK_WIDTH * 0.5 + 2.35);
          const lead = this.animalFactory.createForBiome(biome, slotIndex, pairSide, xBase, ay, zOff + 0.5, segIndex * 1.37);
          const mate = this.animalFactory.createForBiome(
            biome,
            slotIndex,
            pairSide,
            xBase + pairSide * 1.65,
            ay + 0.08,
            zOff - 1.3,
            segIndex * 1.37 + 1.8,
          );
          mate.group.scale.multiplyScalar(0.88);
          group.add(lead.group);
          group.add(mate.group);
          animals.push(lead, mate);
        } else if (biome === 'JUNGLE') {
          if (slotIndex === 0) {
            // Natural brachiating monkey pass: alternate high overhead canopy arcs & side-canopy swings (never blocking obstacles!)
            const depthVariant = encounterIdx % 3;
            const anchorY = depthVariant === 0 ? 8.95 : depthVariant === 1 ? 8.15 : 9.35;
            const anchorX = depthVariant === 0 ? 0 : side * 3.4;
            const scale = depthVariant === 1 ? 1.0 : 1.24;
            const anchorBeam = new THREE.Mesh(lg(new THREE.BoxGeometry(TRACK_WIDTH + 6.4, 0.45, 0.5)), this.logBarkMat);
            anchorBeam.position.set(0, anchorY + 0.12, zOff);
            group.add(anchorBeam);
            const ape = this.animalFactory.createSwingingApe(anchorX, anchorY, zOff, segIndex * 1.53, scale);
            group.add(ape.group);
            animals.push(ape);
          } else {
            ax = side * 3.6;
            ay = 5.6 + (encounterIdx % 2) * 0.7;
            const parrot = this.animalFactory.createForBiome(biome, slotIndex, side, ax, ay, zOff, segIndex * 1.37);
            group.add(parrot.group);
            animals.push(parrot);
          }
        } else if (biome === 'SAHARA') {
          ax = side * (slotIndex === 0 ? TRACK_WIDTH * 0.5 + 3.8 : TRACK_WIDTH * 0.5 + 1.95);
          const primary = this.animalFactory.createForBiome(biome, slotIndex, side, ax, ay, zOff, segIndex * 1.37);
          group.add(primary.group);
          animals.push(primary);
        } else if (biome === 'BERLIN') {
          ax = side * (slotIndex === 0 ? TRACK_WIDTH * 0.5 + 2.65 : TRACK_WIDTH * 0.5 + 1.55);
          const primary = this.animalFactory.createForBiome(biome, slotIndex, side, ax, ay, zOff, segIndex * 1.37);
          group.add(primary.group);
          animals.push(primary);
        }
      }
    }

    return {
      group,
      biome,
      worldZ,
      isGap,
      gapMinZ,
      gapMaxZ,
      obstacle,
      swingingVines,
      animals,
      floatingProps,
      gondolas,
      pigeonFlocks,
      isBrandenburgGate,
      isToriiGate: biome === 'TOKYO' && segIndex % 4 === 0,
      gatePassed: false,
      dispose: () => {
        localDisposables.forEach((d) => d.dispose());
      },
    };
  }

  public dispose(): void {
    this.animalFactory.dispose();
    this.geos.forEach((g) => g.dispose());
    this.mats.forEach((m) => m.dispose());
  }
}

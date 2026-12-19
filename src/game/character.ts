import * as THREE from 'three';
import { BiomeId } from './types';

export interface BiomeSkinPalette {
  jacket: number;
  jacketTrim: number;
  pants: number;
  hair: number;
  pack: number;
  packMetal: number;
  scarf: number;
  scarfEmissive: number;
  shoe: number;
  sole: number;
  goggle: number;
  goggleEmissive: number;
  glove: number;
}

const BIOME_SKINS: Record<BiomeId, BiomeSkinPalette> = {
  // Arctic Explorer: vivid coral-orange expedition parka, white fur trim, cyan ski goggles, snow boots
  ICE: {
    jacket: 0xff5a36,
    jacketTrim: 0xeef9ff,
    pants: 0x1e2c40,
    hair: 0x2b1d16,
    pack: 0x325e78,
    packMetal: 0xd9e8f2,
    scarf: 0x45e8ff,
    scarfEmissive: 0x0b526e,
    shoe: 0x20354a,
    sole: 0xf4fbff,
    goggle: 0x5ff0ff,
    goggleEmissive: 0x0c6382,
    glove: 0x1e293b,
  },
  // Temple Adventurer: olive-khaki utility jacket, leather harness & satchel, crimson scarf, wide-brim fedora
  JUNGLE: {
    jacket: 0x6f7a38,
    jacketTrim: 0xd9b355,
    pants: 0x4a3826,
    hair: 0x2e1f14,
    pack: 0x8a562d,
    packMetal: 0xe6be53,
    scarf: 0xe63946,
    scarfEmissive: 0x590d14,
    shoe: 0x59341d,
    sole: 0xc2aa86,
    goggle: 0xffbe3b,
    goggleEmissive: 0x664000,
    glove: 0x4f3520,
  },
  // Desert Nomad: ivory/sand tunic robe, terracotta sash, cobalt-turquoise flowing scarf & keffiyeh head wrap
  SAHARA: {
    jacket: 0xf2dfc1,
    jacketTrim: 0xc24927,
    pants: 0x8c5f3e,
    hair: 0x261810,
    pack: 0xa66e38,
    packMetal: 0xffcf4d,
    scarf: 0x1ca3b8,
    scarfEmissive: 0x074654,
    shoe: 0x7a4824,
    sole: 0xead4b2,
    goggle: 0xff9e3d,
    goggleEmissive: 0x633000,
    glove: 0x995830,
  },
  // Berlin Street Runner: sleek charcoal bomber jacket, electric yellow stripes & beanie, crisp white-sole sneakers
  BERLIN: {
    jacket: 0x1d2029,
    jacketTrim: 0xffd52e,
    pants: 0x2a3140,
    hair: 0x1d1a1a,
    pack: 0x2b2f3a,
    packMetal: 0xffb703,
    scarf: 0xffd52e,
    scarfEmissive: 0x5e4600,
    shoe: 0xd93232,
    sole: 0xf7f7f5,
    goggle: 0xff70a6,
    goggleEmissive: 0x5e1435,
    glove: 0x181a21,
  },
  // Mexico City Fiesta Runner: vibrant emerald/teal embroidered jacket, marigold gold trim, crimson serape sash & festive hat
  MEXICO: {
    jacket: 0x0f8a7d,
    jacketTrim: 0xffcb3c,
    pants: 0x3b2630,
    hair: 0x1a1210,
    pack: 0xb83344,
    packMetal: 0xffd44d,
    scarf: 0xff477e,
    scarfEmissive: 0x6b0b2d,
    shoe: 0x6e3222,
    sole: 0xf7e3c3,
    goggle: 0xffa62b,
    goggleEmissive: 0x693400,
    glove: 0x45221a,
  },
  // Anime Tokyo Runner: sleek dark techwear jacket, neon cyan trim, spiky wind-swept hair, glowing crimson scarf!
  TOKYO: {
    jacket: 0x121526,
    jacketTrim: 0x00f5ff,
    pants: 0x181b30,
    hair: 0x0e0c1f,
    pack: 0x16192e,
    packMetal: 0xff2e93,
    scarf: 0xff2468,
    scarfEmissive: 0x9e0838,
    shoe: 0x14172b,
    sole: 0x00f5ff,
    goggle: 0x00f5ff,
    goggleEmissive: 0x00b8cc,
    glove: 0x0e1020,
  },
  // Venetian Runner: crisp ivory linen shirt, royal navy trousers, crimson gondolier sash/scarf & straw boater hat!
  VENICE: {
    jacket: 0xf4eee2,
    jacketTrim: 0x1a3052,
    pants: 0x182640,
    hair: 0x2e1e14,
    pack: 0x7d4528,
    packMetal: 0xf2bf49,
    scarf: 0xd12c38,
    scarfEmissive: 0x4f0a10,
    shoe: 0x4f2c1b,
    sole: 0xf4e8d2,
    goggle: 0x2ec4b6,
    goggleEmissive: 0x0e544d,
    glove: 0x3b2418,
  },
};

const _targetColor = new THREE.Color();

export interface RunnerCharacter {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  shadow: THREE.Mesh;
  setBiomeSkin: (biome: BiomeId, immediate?: boolean) => void;
  update: (params: {
    dt: number;
    time: number;
    speed: number;
    maxSpeed: number;
    y: number;
    vy: number;
    grounded: boolean;
    overGap: boolean;
    dead: boolean;
    deadTimer: number;
    deadReason: 'obstacle' | 'gap' | null;
    squash: number;
    onStep: () => void;
  }) => void;
  reset: () => void;
  dispose: () => void;
}

export function createRunnerCharacter(shadowTexture: THREE.Texture): RunnerCharacter {
  const disposables: { dispose: () => void }[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const init = BIOME_SKINS.ICE;
  const jacketMat = trackMat(new THREE.MeshStandardMaterial({ color: init.jacket, roughness: 0.58, metalness: 0.06 }));
  const jacketTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: init.jacketTrim, roughness: 0.45, metalness: 0.14 }),
  );
  const pantsMat = trackMat(new THREE.MeshStandardMaterial({ color: init.pants, roughness: 0.78, metalness: 0.02 }));
  const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4c49c, roughness: 0.7, metalness: 0.0 }));
  const hairMat = trackMat(new THREE.MeshStandardMaterial({ color: init.hair, roughness: 0.85, metalness: 0.0 }));
  const packMat = trackMat(new THREE.MeshStandardMaterial({ color: init.pack, roughness: 0.78, metalness: 0.04 }));
  const packMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: init.packMetal, roughness: 0.26, metalness: 0.86 }),
  );
  const scarfMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: init.scarf,
      roughness: 0.6,
      metalness: 0.06,
      emissive: init.scarfEmissive,
      emissiveIntensity: 0.34,
    }),
  );
  const shoeMat = trackMat(new THREE.MeshStandardMaterial({ color: init.shoe, roughness: 0.46, metalness: 0.1 }));
  const soleMat = trackMat(new THREE.MeshStandardMaterial({ color: init.sole, roughness: 0.52, metalness: 0.02 }));
  const goggleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: init.goggle,
      roughness: 0.12,
      metalness: 0.88,
      emissive: init.goggleEmissive,
      emissiveIntensity: 0.42,
    }),
  );
  const gloveMat = trackMat(new THREE.MeshStandardMaterial({ color: init.glove, roughness: 0.72, metalness: 0.08 }));
  const frameDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1d24, roughness: 0.35, metalness: 0.65 }));

  // Skin-specific accent materials for headgear silhouettes
  const iceFurMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf2faff, roughness: 0.92, metalness: 0.0 }));
  const fedoraMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3c22, roughness: 0.82, metalness: 0.04 }));
  const fedoraBandMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd93838, roughness: 0.65, metalness: 0.05 }));
  const turbanMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf7ebd2, roughness: 0.84, metalness: 0.0 }));
  const berlinCapMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1e26, roughness: 0.62, metalness: 0.12 }));
  const sombreroStrawMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6be63, roughness: 0.84, metalness: 0.02 }));
  const sombreroTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe82a6b, roughness: 0.55, metalness: 0.08 }));
  // Anime Tokyo cel-style outline & highlight materials
  const animeOutlineMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x05040d,
      side: THREE.BackSide,
    }),
  );
  const animeHairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x100e24,
      emissive: 0x1b1240,
      emissiveIntensity: 0.35,
      roughness: 0.38,
      metalness: 0.25,
    }),
  );
  const animeCyanTipMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x00f5ff }));
  const animeMagentaTipMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xff2e93 }));
  const animeEyeGlowMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x00f5ff }));
  const animeOutlines: THREE.Mesh[] = [];
  const addOutline = (parent: THREE.Object3D, geo: THREE.BufferGeometry, scale = 1.09, y = 0, z = 0) => {
    const out = new THREE.Mesh(trackGeo(geo), animeOutlineMat);
    out.position.set(0, y, z);
    out.scale.setScalar(scale);
    out.visible = false;
    parent.add(out);
    animeOutlines.push(out);
    return out;
  };

  // Pelvis / hip root (y = 0.82 above feet at 0)
  const hipGroup = new THREE.Group();
  hipGroup.position.y = 0.82;
  bodyPivot.add(hipGroup);

  const pelvis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.47, 0.21, 0.31)), pantsMat);
  pelvis.castShadow = true;
  hipGroup.add(pelvis);

  // Utility belt + metal buckle
  const belt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.495, 0.075, 0.335)), gloveMat);
  belt.position.y = 0.095;
  hipGroup.add(belt);
  const beltBuckle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.08, 0.05)), packMetalMat);
  beltBuckle.position.set(0, 0.095, -0.165);
  hipGroup.add(beltBuckle);

  // Torso group pivoted at waist for athletic sprint lean
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.12;
  hipGroup.add(torsoGroup);

  const torso = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.51, 0.55, 0.33)), jacketMat);
  torso.position.y = 0.275;
  torso.castShadow = true;
  torsoGroup.add(torso);
  addOutline(torsoGroup, new THREE.BoxGeometry(0.51, 0.55, 0.33), 1.09, 0.275);

  // Jacket lower hem trim & crisp chest accent stripe
  const hem = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.535, 0.065, 0.355)), jacketTrimMat);
  hem.position.y = 0.04;
  torsoGroup.add(hem);

  const chestStripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.525, 0.085, 0.345)), jacketTrimMat);
  chestStripe.position.y = 0.35;
  torsoGroup.add(chestStripe);

  // Shoulder straps connecting backpack across shoulders
  for (const sx of [-0.15, 0.15]) {
    const strap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.065, 0.44, 0.365)), packMat);
    strap.position.set(sx, 0.34, 0.01);
    torsoGroup.add(strap);
  }

  // Skin-specific torso gear: ICE fluffy parka fur collar
  const iceCollar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.225, 0.075, 8, 16)), iceFurMat);
  iceCollar.rotation.x = Math.PI / 2;
  iceCollar.position.set(0, 0.57, 0.02);
  torsoGroup.add(iceCollar);

  // Skin-specific torso gear: SAHARA diagonal terracotta desert sash
  const saharaSash = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.095, 0.62, 0.36)), jacketTrimMat);
  saharaSash.position.set(0.0, 0.29, 0.0);
  saharaSash.rotation.z = 0.62;
  saharaSash.visible = false;
  torsoGroup.add(saharaSash);

  // Detailed Backpack composite (on +Z side since player runs toward -Z!)
  const packGroup = new THREE.Group();
  packGroup.position.set(0, 0.31, 0.245);
  torsoGroup.add(packGroup);

  const packBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 0.44, 0.21)), packMat);
  packBody.castShadow = true;
  packGroup.add(packBody);

  const packPocket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.18, 0.07)), jacketMat);
  packPocket.position.set(0, -0.07, 0.12);
  packGroup.add(packPocket);

  const packFlap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.1, 0.23)), jacketMat);
  packFlap.position.set(0, 0.19, 0.01);
  packGroup.add(packFlap);

  const buckle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.07, 0.045)), packMetalMat);
  buckle.position.set(0, 0.11, 0.125);
  packGroup.add(buckle);

  // Rolled bedroll / sleeping mat atop backpack
  const bedrollGeo = trackGeo(new THREE.CylinderGeometry(0.078, 0.078, 0.46, 12));
  bedrollGeo.rotateZ(Math.PI / 2);
  const bedroll = new THREE.Mesh(bedrollGeo, jacketTrimMat);
  bedroll.position.set(0, 0.29, 0.01);
  bedroll.castShadow = true;
  packGroup.add(bedroll);

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.62, 0);
  torsoGroup.add(headGroup);

  const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 18, 16)), skinMat);
  head.position.y = 0.2;
  head.scale.set(1.0, 1.05, 0.96);
  head.castShadow = true;
  headGroup.add(head);
  const headOut = addOutline(headGroup, new THREE.SphereGeometry(0.24, 14, 12), 1.09, 0.2);
  headOut.scale.set(1.09, 1.14, 1.05);

  // Base hair cap
  const hairCap = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.252, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    hairMat,
  );
  hairCap.position.set(0, 0.22, 0.02);
  hairCap.rotation.x = 0.18;
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  // Headband + metallic framed explorer goggles
  const band = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.25, 0.25, 0.068, 18)), scarfMat);
  band.position.y = 0.275;
  headGroup.add(band);

  for (const gx of [-0.088, 0.088]) {
    const rim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.076, 0.076, 0.045, 14)), frameDarkMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(gx, 0.28, -0.232);
    headGroup.add(rim);
    const lens = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.062, 0.062, 0.055, 14)), goggleMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(gx, 0.28, -0.238);
    headGroup.add(lens);
  }

  // --- INTERCHANGEABLE BIOME HEADGEAR ---
  // 1. ICE: Insulated Arctic Knit Beanie with fluffy white pom-pom!
  const iceBeanie = new THREE.Group();
  const iceDome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.268, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)), jacketMat);
  iceDome.position.set(0, 0.24, 0.01);
  iceDome.castShadow = true;
  iceBeanie.add(iceDome);
  const iceBrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.252, 0.048, 8, 18)), iceFurMat);
  iceBrim.rotation.x = Math.PI / 2;
  iceBrim.position.set(0, 0.29, 0.01);
  iceBeanie.add(iceBrim);
  const icePom = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.088, 10, 10)), iceFurMat);
  icePom.position.set(0, 0.54, 0.04);
  iceBeanie.add(icePom);
  headGroup.add(iceBeanie);

  // 2. JUNGLE: Iconic Wide-Brim Temple Explorer Fedora / Safari Hat!
  const jungleFedora = new THREE.Group();
  const brim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.44, 0.04, 20)), fedoraMat);
  brim.position.set(0, 0.36, 0);
  brim.castShadow = true;
  jungleFedora.add(brim);
  const crown = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.235, 0.22, 16)), fedoraMat);
  crown.position.set(0, 0.46, 0);
  crown.castShadow = true;
  jungleFedora.add(crown);
  const hatBand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.232, 0.238, 0.055, 16)), fedoraBandMat);
  hatBand.position.set(0, 0.39, 0);
  jungleFedora.add(hatBand);
  jungleFedora.visible = false;
  headGroup.add(jungleFedora);

  // 3. SAHARA: Wrapped Desert Nomad Keffiyeh / Turban with flowing cloth!
  const saharaTurban = new THREE.Group();
  const wrap1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.235, 0.092, 10, 18)), turbanMat);
  wrap1.rotation.x = Math.PI / 2 + 0.1;
  wrap1.position.set(0, 0.36, 0.02);
  wrap1.castShadow = true;
  saharaTurban.add(wrap1);
  const wrap2 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 14, 10)), turbanMat);
  wrap2.scale.set(1.06, 0.85, 1.04);
  wrap2.position.set(0, 0.41, 0.02);
  saharaTurban.add(wrap2);
  const agal = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.23, 0.028, 6, 18)), scarfMat);
  agal.rotation.x = Math.PI / 2;
  agal.position.set(0, 0.4, 0.02);
  saharaTurban.add(agal);
  const drape = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.26, 0.08)), turbanMat);
  drape.position.set(0, 0.2, 0.23);
  drape.rotation.x = 0.25;
  saharaTurban.add(drape);
  saharaTurban.visible = false;
  headGroup.add(saharaTurban);

  // 4. BERLIN: Sleek Urban Street Runner Backwards Cap with neon-gold visor trim!
  const berlinCap = new THREE.Group();
  const capDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.26, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    berlinCapMat,
  );
  capDome.position.set(0, 0.24, 0.01);
  capDome.castShadow = true;
  berlinCap.add(capDome);
  const capStripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.06, 0.46)), jacketTrimMat);
  capStripe.position.set(0, 0.48, 0.0);
  berlinCap.add(capStripe);
  // Backwards visor clearly readable from chase cam!
  const visor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.04, 0.26)), jacketTrimMat);
  visor.position.set(0, 0.29, 0.28);
  visor.rotation.x = 0.14;
  berlinCap.add(visor);
  berlinCap.visible = false;
  headGroup.add(berlinCap);

  // 5. MEXICO: Vibrant wide-brim embroidered festive sombrero!
  const mexicoSombrero = new THREE.Group();
  const somBrim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.56, 0.58, 0.045, 24)), sombreroStrawMat);
  somBrim.position.set(0, 0.35, 0);
  somBrim.castShadow = true;
  mexicoSombrero.add(somBrim);
  const somRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.565, 0.032, 8, 24)), sombreroTrimMat);
  somRim.rotation.x = Math.PI / 2;
  somRim.position.set(0, 0.355, 0);
  mexicoSombrero.add(somRim);
  const somCrown = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.25, 0.28, 18)), sombreroStrawMat);
  somCrown.position.set(0, 0.49, 0);
  somCrown.castShadow = true;
  mexicoSombrero.add(somCrown);
  const somBand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.245, 0.255, 0.068, 18)), scarfMat);
  somBand.position.set(0, 0.4, 0);
  mexicoSombrero.add(somBand);
  mexicoSombrero.visible = false;
  headGroup.add(mexicoSombrero);

  // 5b. VENICE: Classic Gondolier flat-top straw boater hat with crimson ribbon!
  const veniceBoater = new THREE.Group();
  const vbBrim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.43, 0.036, 22)), sombreroStrawMat);
  vbBrim.position.set(0, 0.36, 0);
  vbBrim.castShadow = true;
  veniceBoater.add(vbBrim);
  const vbCrown = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.245, 0.255, 0.16, 20)), sombreroStrawMat);
  vbCrown.position.set(0, 0.45, 0);
  vbCrown.castShadow = true;
  veniceBoater.add(vbCrown);
  const vbRibbon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.254, 0.26, 0.056, 20)), scarfMat);
  vbRibbon.position.set(0, 0.41, 0);
  veniceBoater.add(vbRibbon);
  veniceBoater.visible = false;
  headGroup.add(veniceBoater);

  // 6. TOKYO: Dramatic Anime Spiky Wind-Swept Hair + Cyan/Magenta Rim Highlights + High Techwear Collar!
  const tokyoAnimeHair = new THREE.Group();
  const spikeSpecs = [
    { x: 0, y: 0.44, z: 0.14, rx: 0.85, rz: 0, r: 0.11, h: 0.42, mat: animeHairMat, tip: animeCyanTipMat },
    { x: -0.14, y: 0.42, z: 0.14, rx: 0.92, rz: 0.38, r: 0.095, h: 0.38, mat: animeHairMat, tip: animeMagentaTipMat },
    { x: 0.14, y: 0.42, z: 0.14, rx: 0.92, rz: -0.38, r: 0.095, h: 0.38, mat: animeHairMat, tip: animeCyanTipMat },
    { x: -0.22, y: 0.32, z: 0.06, rx: 0.72, rz: 0.72, r: 0.08, h: 0.32, mat: animeHairMat, tip: animeCyanTipMat },
    { x: 0.22, y: 0.32, z: 0.06, rx: 0.72, rz: -0.72, r: 0.08, h: 0.32, mat: animeHairMat, tip: animeMagentaTipMat },
    { x: 0, y: 0.34, z: 0.22, rx: 1.25, rz: 0, r: 0.105, h: 0.36, mat: animeHairMat, tip: animeMagentaTipMat },
  ];
  for (const sp of spikeSpecs) {
    const spike = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(sp.r, sp.h, 5)), sp.mat);
    spike.position.set(sp.x, sp.y, sp.z);
    spike.rotation.set(sp.rx, 0, sp.rz);
    tokyoAnimeHair.add(spike);
    const tip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(sp.r * 0.45, sp.h * 0.34, 5)), sp.tip);
    tip.position.set(sp.x * 1.18, sp.y + sp.h * 0.16, sp.z + sp.h * 0.28);
    tip.rotation.set(sp.rx, 0, sp.rz);
    tokyoAnimeHair.add(tip);
  }
  // Crisp glowing anime visor/eye glint strips on front face
  const eyeGlint = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.045, 0.06)), animeEyeGlowMat);
  eyeGlint.position.set(0, 0.26, -0.235);
  tokyoAnimeHair.add(eyeGlint);
  tokyoAnimeHair.visible = false;
  headGroup.add(tokyoAnimeHair);

  // High-collar neon techwear neck guard (visible in TOKYO)
  const tokyoCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.235, 0.21, 0.16, 12, 1, true)), jacketMat);
  tokyoCollar.position.set(0, 0.59, 0.01);
  tokyoCollar.visible = false;
  torsoGroup.add(tokyoCollar);
  const tokyoCollarTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.235, 0.022, 6, 16)), animeCyanTipMat);
  tokyoCollarTrim.rotation.x = Math.PI / 2;
  tokyoCollarTrim.position.set(0, 0.66, 0.01);
  tokyoCollarTrim.visible = false;
  torsoGroup.add(tokyoCollarTrim);

  // Scarf collar + 5-segment dynamic trailing wind scarf (+ 3 extra-long anime segments in TOKYO!)
  const scarfCollar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.185, 0.056, 8, 16)), scarfMat);
  scarfCollar.rotation.x = Math.PI / 2;
  scarfCollar.position.set(0, 0.56, 0.0);
  torsoGroup.add(scarfCollar);

  const scarfSegments: THREE.Group[] = [];
  const tokyoExtraScarfSegs: THREE.Group[] = [];
  let parentScarf: THREE.Object3D = torsoGroup;
  for (let i = 0; i < 8; i++) {
    const segGroup = new THREE.Group();
    if (i === 0) {
      segGroup.position.set(0.05, 0.56, 0.16);
    } else {
      segGroup.position.set(0, 0, i < 5 ? 0.185 : 0.24);
    }
    const width = Math.max(0.072, 0.155 - i * 0.011);
    const len = i < 5 ? 0.215 : 0.275;
    const segMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width, 0.042, len)), scarfMat);
    segMesh.position.set(0, 0, len * 0.45);
    segMesh.castShadow = true;
    segGroup.add(segMesh);
    if (i >= 5) {
      segGroup.visible = false;
      tokyoExtraScarfSegs.push(segGroup);
    }
    parentScarf.add(segGroup);
    scarfSegments.push(segGroup);
    parentScarf = segGroup;
  }

  // Articulated Arms with cuff trim & tactical gloves
  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.335, 0.47, 0);
    torsoGroup.add(shoulder);

    const upper = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.075, 0.2, 7, 10)), jacketMat);
    upper.position.y = -0.14;
    upper.castShadow = true;
    shoulder.add(upper);
    addOutline(shoulder, new THREE.CapsuleGeometry(0.075, 0.2, 6, 8), 1.12, -0.14);

    const elbow = new THREE.Group();
    elbow.position.y = -0.26;
    shoulder.add(elbow);

    const lower = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.066, 0.18, 7, 10)), jacketMat);
    lower.position.y = -0.12;
    lower.castShadow = true;
    elbow.add(lower);
    addOutline(elbow, new THREE.CapsuleGeometry(0.066, 0.18, 6, 8), 1.12, -0.12);

    const cuff = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.076, 0.076, 0.048, 10)), jacketTrimMat);
    cuff.position.y = -0.2;
    elbow.add(cuff);

    const hand = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.074, 9, 9)), gloveMat);
    hand.position.y = -0.255;
    elbow.add(hand);

    return { shoulder, elbow };
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Articulated Legs with knee pads & detailed sneaker toe-caps
  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.145, -0.06, 0);
    hipGroup.add(hip);

    const thigh = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.09, 0.24, 7, 10)), pantsMat);
    thigh.position.y = -0.18;
    thigh.castShadow = true;
    hip.add(thigh);
    addOutline(hip, new THREE.CapsuleGeometry(0.09, 0.24, 6, 8), 1.12, -0.18);

    const knee = new THREE.Group();
    knee.position.y = -0.36;
    hip.add(knee);

    const kneePad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.09, 0.06)), gloveMat);
    kneePad.position.set(0, 0.0, -0.08);
    knee.add(kneePad);

    const calf = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.078, 0.22, 7, 10)), pantsMat);
    calf.position.y = -0.16;
    calf.castShadow = true;
    knee.add(calf);
    addOutline(knee, new THREE.CapsuleGeometry(0.078, 0.22, 6, 8), 1.12, -0.16);

    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.34, -0.05);
    knee.add(shoeGroup);

    const upperShoe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.17, 0.11, 0.295)), shoeMat);
    upperShoe.position.y = 0.04;
    upperShoe.castShadow = true;
    shoeGroup.add(upperShoe);

    const toeCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.176, 0.068, 0.09)), soleMat);
    toeCap.position.set(0, 0.02, -0.12);
    shoeGroup.add(toeCap);

    const sole = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.046, 0.312)), soleMat);
    sole.position.y = -0.025;
    shoeGroup.add(sole);

    return { hip, knee };
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Soft radial contact shadow decal tracking below character
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(1.55, 1.55));
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.position.y = 0.03;

  let activeSkin: BiomeId = 'ICE';
  let stridePhase = 0;
  let lastStepHalf = 0;

  const applyGearVisibility = (biome: BiomeId) => {
    const isTokyo = biome === 'TOKYO';
    iceBeanie.visible = biome === 'ICE';
    iceCollar.visible = biome === 'ICE';
    jungleFedora.visible = biome === 'JUNGLE';
    saharaTurban.visible = biome === 'SAHARA';
    saharaSash.visible = biome === 'SAHARA' || biome === 'MEXICO';
    berlinCap.visible = biome === 'BERLIN';
    mexicoSombrero.visible = biome === 'MEXICO';
    veniceBoater.visible = biome === 'VENICE';
    tokyoAnimeHair.visible = isTokyo;
    tokyoCollar.visible = isTokyo;
    tokyoCollarTrim.visible = isTokyo;
    for (const seg of tokyoExtraScarfSegs) {
      seg.visible = isTokyo;
    }
    for (const out of animeOutlines) {
      out.visible = isTokyo;
    }
  };

  const setBiomeSkin = (biome: BiomeId, immediate = false) => {
    activeSkin = biome;
    applyGearVisibility(biome);
    if (immediate) {
      const p = BIOME_SKINS[biome];
      jacketMat.color.setHex(p.jacket);
      jacketTrimMat.color.setHex(p.jacketTrim);
      pantsMat.color.setHex(p.pants);
      hairMat.color.setHex(p.hair);
      packMat.color.setHex(p.pack);
      packMetalMat.color.setHex(p.packMetal);
      scarfMat.color.setHex(p.scarf);
      scarfMat.emissive.setHex(p.scarfEmissive);
      shoeMat.color.setHex(p.shoe);
      soleMat.color.setHex(p.sole);
      goggleMat.color.setHex(p.goggle);
      goggleMat.emissive.setHex(p.goggleEmissive);
      gloveMat.color.setHex(p.glove);
    }
  };

  const reset = () => {
    stridePhase = 0;
    lastStepHalf = 0;
    setBiomeSkin('ICE', true);
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    bodyPivot.position.set(0, 0, 0);
    bodyPivot.rotation.set(0, 0, 0);
    bodyPivot.scale.set(1, 1, 1);
    hipGroup.position.y = 0.82;
    torsoGroup.rotation.set(0, 0, 0);
    leftArm.shoulder.rotation.set(0, 0, 0);
    rightArm.shoulder.rotation.set(0, 0, 0);
    leftArm.elbow.rotation.set(0, 0, 0);
    rightArm.elbow.rotation.set(0, 0, 0);
    leftLeg.hip.rotation.set(0, 0, 0);
    rightLeg.hip.rotation.set(0, 0, 0);
    leftLeg.knee.rotation.set(0, 0, 0);
    rightLeg.knee.rotation.set(0, 0, 0);
    shadow.visible = true;
  };

  const update: RunnerCharacter['update'] = ({
    dt,
    time,
    speed,
    maxSpeed,
    y,
    vy,
    grounded,
    overGap,
    dead,
    deadTimer,
    deadReason,
    squash,
    onStep,
  }) => {
    // Smooth outfit color morphing into current landscape's skin palette
    const skin = BIOME_SKINS[activeSkin];
    const lerpA = 1 - Math.exp(-6.5 * dt);
    jacketMat.color.lerp(_targetColor.setHex(skin.jacket), lerpA);
    jacketTrimMat.color.lerp(_targetColor.setHex(skin.jacketTrim), lerpA);
    pantsMat.color.lerp(_targetColor.setHex(skin.pants), lerpA);
    hairMat.color.lerp(_targetColor.setHex(skin.hair), lerpA);
    packMat.color.lerp(_targetColor.setHex(skin.pack), lerpA);
    packMetalMat.color.lerp(_targetColor.setHex(skin.packMetal), lerpA);
    scarfMat.color.lerp(_targetColor.setHex(skin.scarf), lerpA);
    scarfMat.emissive.lerp(_targetColor.setHex(skin.scarfEmissive), lerpA);
    shoeMat.color.lerp(_targetColor.setHex(skin.shoe), lerpA);
    soleMat.color.lerp(_targetColor.setHex(skin.sole), lerpA);
    goggleMat.color.lerp(_targetColor.setHex(skin.goggle), lerpA);
    goggleMat.emissive.lerp(_targetColor.setHex(skin.goggleEmissive), lerpA);
    gloveMat.color.lerp(_targetColor.setHex(skin.glove), lerpA);

    const speedRatio = THREE.MathUtils.clamp(speed / maxSpeed, 0, 1.35);

    const sx = 1 + squash * 0.22;
    const sy = 1 - squash * 0.28;
    const sz = 1 + squash * 0.22;
    bodyPivot.scale.set(sx, sy, sz);

    if (overGap || y < -0.5) {
      shadow.visible = false;
    } else {
      shadow.visible = true;
      const heightFactor = THREE.MathUtils.clamp(1 - y / 4.2, 0.25, 1);
      shadow.position.set(root.position.x, 0.035, root.position.z);
      shadow.scale.setScalar(heightFactor * (dead ? 1.2 : 1));
      shadowMat.opacity = 0.52 * heightFactor;
    }

    if (dead) {
      if (deadReason === 'obstacle') {
        const t = Math.min(deadTimer, 1.2);
        bodyPivot.rotation.x = THREE.MathUtils.lerp(0, Math.PI * 1.45, 1 - Math.exp(-5.5 * t));
        bodyPivot.rotation.z = Math.sin(t * 9) * 0.55;
        bodyPivot.position.y = Math.max(0, Math.sin(Math.min(t * 2.8, Math.PI)) * 1.15);
        leftArm.shoulder.rotation.x = -1.6 + Math.sin(t * 14) * 0.4;
        rightArm.shoulder.rotation.x = -1.2 - Math.sin(t * 14) * 0.4;
        leftLeg.hip.rotation.x = 0.8 + Math.sin(t * 12) * 0.35;
        rightLeg.hip.rotation.x = -0.6 - Math.sin(t * 12) * 0.35;
      } else {
        bodyPivot.rotation.x = -0.4 + Math.sin(deadTimer * 12) * 0.35;
        bodyPivot.rotation.z = Math.sin(deadTimer * 9) * 0.28;
        leftArm.shoulder.rotation.x = -2.4 + Math.sin(deadTimer * 22) * 0.45;
        rightArm.shoulder.rotation.x = -2.4 - Math.sin(deadTimer * 22) * 0.45;
        leftArm.shoulder.rotation.z = -0.4;
        rightArm.shoulder.rotation.z = 0.4;
        leftLeg.hip.rotation.x = 0.6 + Math.sin(deadTimer * 18) * 0.5;
        rightLeg.hip.rotation.x = -0.4 - Math.sin(deadTimer * 18) * 0.5;
      }
      for (let i = 0; i < scarfSegments.length; i++) {
        scarfSegments[i].rotation.x = 0.3 + Math.sin(time * 18 - i * 0.7) * 0.5;
        scarfSegments[i].rotation.y = Math.cos(time * 14 - i * 0.6) * 0.35;
      }
      return;
    }

    bodyPivot.rotation.set(0, 0, 0);
    bodyPivot.position.y = 0;

    if (!grounded) {
      const rise = THREE.MathUtils.clamp(vy / 15, -1, 1);
      torsoGroup.rotation.x = THREE.MathUtils.damp(torsoGroup.rotation.x, -0.3 + (1 - rise) * 0.2, 12, dt);
      hipGroup.position.y = THREE.MathUtils.damp(hipGroup.position.y, 0.9, 12, dt);

      leftLeg.hip.rotation.x = THREE.MathUtils.damp(leftLeg.hip.rotation.x, 1.12, 15, dt);
      leftLeg.knee.rotation.x = THREE.MathUtils.damp(leftLeg.knee.rotation.x, -1.42, 15, dt);
      rightLeg.hip.rotation.x = THREE.MathUtils.damp(rightLeg.hip.rotation.x, -0.38, 15, dt);
      rightLeg.knee.rotation.x = THREE.MathUtils.damp(rightLeg.knee.rotation.x, -1.15, 15, dt);

      leftArm.shoulder.rotation.x = THREE.MathUtils.damp(leftArm.shoulder.rotation.x, -0.78, 12, dt);
      rightArm.shoulder.rotation.x = THREE.MathUtils.damp(rightArm.shoulder.rotation.x, 0.92, 12, dt);
      leftArm.elbow.rotation.x = THREE.MathUtils.damp(leftArm.elbow.rotation.x, 1.05, 12, dt);
      rightArm.elbow.rotation.x = THREE.MathUtils.damp(rightArm.elbow.rotation.x, 0.95, 12, dt);
      leftArm.shoulder.rotation.z = THREE.MathUtils.damp(leftArm.shoulder.rotation.z, -0.24, 10, dt);
      rightArm.shoulder.rotation.z = THREE.MathUtils.damp(rightArm.shoulder.rotation.z, 0.24, 10, dt);
    } else if (speed < 0.8) {
      const breathe = Math.sin(time * 3.1);
      torsoGroup.rotation.x = THREE.MathUtils.damp(torsoGroup.rotation.x, -0.06 + breathe * 0.02, 10, dt);
      hipGroup.position.y = THREE.MathUtils.damp(hipGroup.position.y, 0.81 + breathe * 0.018, 10, dt);
      torsoGroup.rotation.y = THREE.MathUtils.damp(torsoGroup.rotation.y, Math.sin(time * 1.4) * 0.04, 8, dt);

      leftLeg.hip.rotation.x = THREE.MathUtils.damp(leftLeg.hip.rotation.x, 0.06, 10, dt);
      leftLeg.knee.rotation.x = THREE.MathUtils.damp(leftLeg.knee.rotation.x, -0.12, 10, dt);
      rightLeg.hip.rotation.x = THREE.MathUtils.damp(rightLeg.hip.rotation.x, -0.06, 10, dt);
      rightLeg.knee.rotation.x = THREE.MathUtils.damp(rightLeg.knee.rotation.x, -0.08, 10, dt);

      leftArm.shoulder.rotation.x = THREE.MathUtils.damp(leftArm.shoulder.rotation.x, 0.08 + breathe * 0.04, 10, dt);
      rightArm.shoulder.rotation.x = THREE.MathUtils.damp(rightArm.shoulder.rotation.x, -0.08 - breathe * 0.04, 10, dt);
      leftArm.elbow.rotation.x = THREE.MathUtils.damp(leftArm.elbow.rotation.x, 0.38, 10, dt);
      rightArm.elbow.rotation.x = THREE.MathUtils.damp(rightArm.elbow.rotation.x, 0.38, 10, dt);
      leftArm.shoulder.rotation.z = THREE.MathUtils.damp(leftArm.shoulder.rotation.z, -0.1, 10, dt);
      rightArm.shoulder.rotation.z = THREE.MathUtils.damp(rightArm.shoulder.rotation.z, 0.1, 10, dt);
    } else {
      const strideFreq = 7.5 + speedRatio * 9.5;
      stridePhase += dt * strideFreq;

      const halfCount = Math.floor(stridePhase / Math.PI);
      if (halfCount !== lastStepHalf) {
        lastStepHalf = halfCount;
        onStep();
      }

      const swing = Math.sin(stridePhase);
      const bob = Math.abs(Math.cos(stridePhase)) * (0.085 + speedRatio * 0.055);
      const amp = 0.72 + speedRatio * 0.42;

      torsoGroup.rotation.x = THREE.MathUtils.damp(torsoGroup.rotation.x, -0.22 - speedRatio * 0.24, 12, dt);
      torsoGroup.rotation.y = swing * 0.12;
      hipGroup.position.y = 0.79 + bob;

      leftLeg.hip.rotation.x = swing * amp;
      rightLeg.hip.rotation.x = -swing * amp;
      leftLeg.knee.rotation.x = -Math.max(0.08, Math.sin(stridePhase - 0.85) * amp * 1.15);
      rightLeg.knee.rotation.x = -Math.max(0.08, Math.sin(stridePhase + Math.PI - 0.85) * amp * 1.15);

      leftArm.shoulder.rotation.x = -swing * amp * 0.92;
      rightArm.shoulder.rotation.x = swing * amp * 0.92;
      leftArm.elbow.rotation.x = 0.9 + Math.max(0, -swing) * 0.45;
      rightArm.elbow.rotation.x = 0.9 + Math.max(0, swing) * 0.45;
      leftArm.shoulder.rotation.z = -0.14;
      rightArm.shoulder.rotation.z = 0.14;
    }

    const wind = 0.25 + speedRatio * 1.15;
    for (let i = 0; i < scarfSegments.length; i++) {
      const seg = scarfSegments[i];
      const waveFreq = 6.5 + wind * 14.0;
      const idleDroop = i === 0 ? 0.18 : 0.08;
      seg.rotation.x =
        idleDroop * (1 - Math.min(1, speedRatio) * 0.85) +
        Math.sin(time * waveFreq - i * 0.95) * (0.09 + wind * 0.12);
      seg.rotation.y = Math.cos(time * (waveFreq * 0.72) - i * 0.85) * (0.1 + wind * 0.14);
    }
  };

  return {
    root,
    bodyPivot,
    shadow,
    setBiomeSkin,
    update,
    reset,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

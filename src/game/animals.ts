import * as THREE from 'three';
import { BiomeId } from './types';

export interface AnimatedAnimal {
  group: THREE.Group;
  kind:
    | 'penguin'
    | 'polarBear'
    | 'arcticFox'
    | 'arcticWolf'
    | 'monkey'
    | 'swingingApe'
    | 'parrot'
    | 'camel'
    | 'fennec'
    | 'boar'
    | 'pigeon';
  phase: number;
  baseY: number;
  baseZ: number;
  baseX: number;
  parts: {
    leftWing?: THREE.Object3D;
    rightWing?: THREE.Object3D;
    head?: THREE.Object3D;
    tail?: THREE.Object3D;
    tailSegs?: THREE.Object3D[];
    legs?: THREE.Object3D[];
    knees?: THREE.Object3D[];
    snowPuffs?: THREE.Object3D[];
    leftElbow?: THREE.Object3D;
    rightElbow?: THREE.Object3D;
    vine?: THREE.Object3D;
    body?: THREE.Object3D;
  };
}

/**
 * Shared reusable material/geometry factory for detailed composite 3D animals
 * across all four biomes (2 distinct iconic species per landscape):
 * - ICE: Emperor Penguin & Polar Bear
 * - JUNGLE: Temple Monkey & Tropical Parrot
 * - SAHARA: Dromedary Camel (with woven Berber saddle blanket!) & Fennec Fox
 * - BERLIN: Wild Boar (Wildschwein) & City Pigeon (Taube)
 */
export class AnimalFactory {
  private geos: THREE.BufferGeometry[] = [];
  private mats: THREE.Material[] = [];

  // Shared detail materials
  private blackMat: THREE.MeshStandardMaterial;
  private slateMat: THREE.MeshStandardMaterial;
  private whiteMat: THREE.MeshStandardMaterial;
  private offWhiteMat: THREE.MeshStandardMaterial;
  private orangeMat: THREE.MeshStandardMaterial;
  private goldMat: THREE.MeshStandardMaterial;
  private darkNoseMat: THREE.MeshStandardMaterial;
  private eyeShineMat: THREE.MeshBasicMaterial;
  private wolfGreyMat: THREE.MeshStandardMaterial;
  private wolfDarkMat: THREE.MeshStandardMaterial;
  private foxIceMat: THREE.MeshStandardMaterial;
  private snowPuffMat: THREE.MeshBasicMaterial;

  private monkeyFurMat: THREE.MeshStandardMaterial;
  private monkeyDarkMat: THREE.MeshStandardMaterial;
  private monkeyFaceMat: THREE.MeshStandardMaterial;
  private parrotRedMat: THREE.MeshStandardMaterial;
  private parrotBlueMat: THREE.MeshStandardMaterial;
  private parrotYellowMat: THREE.MeshStandardMaterial;
  private parrotGreenMat: THREE.MeshStandardMaterial;

  private camelTanMat: THREE.MeshStandardMaterial;
  private camelDarkMat: THREE.MeshStandardMaterial;
  private saddleRedMat: THREE.MeshStandardMaterial;
  private saddleTealMat: THREE.MeshStandardMaterial;
  private fennecCreamMat: THREE.MeshStandardMaterial;
  private fennecTipMat: THREE.MeshStandardMaterial;
  private fennecEarInnerMat: THREE.MeshStandardMaterial;

  private boarDarkMat: THREE.MeshStandardMaterial;
  private boarBristleMat: THREE.MeshStandardMaterial;
  private boarSnoutMat: THREE.MeshStandardMaterial;
  private tuskMat: THREE.MeshStandardMaterial;
  private pigeonGreyMat: THREE.MeshStandardMaterial;
  private pigeonDarkMat: THREE.MeshStandardMaterial;
  private pigeonNeckMat: THREE.MeshStandardMaterial;
  private pigeonFootMat: THREE.MeshStandardMaterial;

  constructor() {
    const tMat = <T extends THREE.Material>(m: T): T => {
      this.mats.push(m);
      return m;
    };

    // ICE
    this.blackMat = tMat(new THREE.MeshStandardMaterial({ color: 0x161c26, roughness: 0.48, metalness: 0.1 }));
    this.slateMat = tMat(new THREE.MeshStandardMaterial({ color: 0x2b3647, roughness: 0.62, metalness: 0.08 }));
    this.whiteMat = tMat(new THREE.MeshStandardMaterial({ color: 0xf6fbfe, roughness: 0.68, metalness: 0.02 }));
    this.offWhiteMat = tMat(new THREE.MeshStandardMaterial({ color: 0xe6f0f7, roughness: 0.84, metalness: 0.0 }));
    this.orangeMat = tMat(new THREE.MeshStandardMaterial({ color: 0xff8c24, roughness: 0.45, metalness: 0.04 }));
    this.goldMat = tMat(new THREE.MeshStandardMaterial({ color: 0xffcf48, roughness: 0.44, metalness: 0.18 }));
    this.darkNoseMat = tMat(new THREE.MeshStandardMaterial({ color: 0x121216, roughness: 0.18, metalness: 0.28 }));
    this.eyeShineMat = tMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
    this.wolfGreyMat = tMat(new THREE.MeshStandardMaterial({ color: 0x7e8a99, roughness: 0.84, metalness: 0.02 }));
    this.wolfDarkMat = tMat(new THREE.MeshStandardMaterial({ color: 0x3b4452, roughness: 0.88, metalness: 0.02 }));
    this.foxIceMat = tMat(new THREE.MeshStandardMaterial({ color: 0xf4faff, roughness: 0.72, metalness: 0.02 }));
    this.snowPuffMat = tMat(new THREE.MeshBasicMaterial({ color: 0xeef9ff, transparent: true, opacity: 0.68, depthWrite: false }));

    // JUNGLE
    this.monkeyFurMat = tMat(new THREE.MeshStandardMaterial({ color: 0x6f4326, roughness: 0.86, metalness: 0.0 }));
    this.monkeyDarkMat = tMat(new THREE.MeshStandardMaterial({ color: 0x452815, roughness: 0.9, metalness: 0.0 }));
    this.monkeyFaceMat = tMat(new THREE.MeshStandardMaterial({ color: 0xdcab80, roughness: 0.76, metalness: 0.0 }));
    this.parrotRedMat = tMat(new THREE.MeshStandardMaterial({ color: 0xe83b3b, roughness: 0.46, metalness: 0.06 }));
    this.parrotBlueMat = tMat(new THREE.MeshStandardMaterial({ color: 0x2687e8, roughness: 0.42, metalness: 0.1 }));
    this.parrotYellowMat = tMat(new THREE.MeshStandardMaterial({ color: 0xffdc3d, roughness: 0.44, metalness: 0.05 }));
    this.parrotGreenMat = tMat(new THREE.MeshStandardMaterial({ color: 0x2eb854, roughness: 0.48, metalness: 0.06 }));

    // SAHARA
    this.camelTanMat = tMat(new THREE.MeshStandardMaterial({ color: 0xce9a5b, roughness: 0.86, metalness: 0.0 }));
    this.camelDarkMat = tMat(new THREE.MeshStandardMaterial({ color: 0x86592f, roughness: 0.9, metalness: 0.0 }));
    this.saddleRedMat = tMat(new THREE.MeshStandardMaterial({ color: 0xb53226, roughness: 0.72, metalness: 0.05 }));
    this.saddleTealMat = tMat(new THREE.MeshStandardMaterial({ color: 0x1e8a8a, roughness: 0.68, metalness: 0.08 }));
    this.fennecCreamMat = tMat(new THREE.MeshStandardMaterial({ color: 0xecd0a5, roughness: 0.8, metalness: 0.0 }));
    this.fennecTipMat = tMat(new THREE.MeshStandardMaterial({ color: 0x734f30, roughness: 0.88, metalness: 0.0 }));
    this.fennecEarInnerMat = tMat(new THREE.MeshStandardMaterial({ color: 0xd99e82, roughness: 0.75, metalness: 0.0 }));

    // BERLIN
    this.boarDarkMat = tMat(new THREE.MeshStandardMaterial({ color: 0x3b302a, roughness: 0.88, metalness: 0.02 }));
    this.boarBristleMat = tMat(new THREE.MeshStandardMaterial({ color: 0x211b17, roughness: 0.94, metalness: 0.0 }));
    this.boarSnoutMat = tMat(new THREE.MeshStandardMaterial({ color: 0x8f665a, roughness: 0.62, metalness: 0.04 }));
    this.tuskMat = tMat(new THREE.MeshStandardMaterial({ color: 0xf7f1e0, roughness: 0.3, metalness: 0.1 }));
    this.pigeonGreyMat = tMat(new THREE.MeshStandardMaterial({ color: 0x737c8c, roughness: 0.66, metalness: 0.08 }));
    this.pigeonDarkMat = tMat(new THREE.MeshStandardMaterial({ color: 0x363b45, roughness: 0.72, metalness: 0.1 }));
    this.pigeonNeckMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x3d8a74,
        roughness: 0.32,
        metalness: 0.55,
        emissive: 0x123b30,
        emissiveIntensity: 0.25,
      }),
    );
    this.pigeonFootMat = tMat(new THREE.MeshStandardMaterial({ color: 0xd9756c, roughness: 0.55, metalness: 0.02 }));
  }

  private g<T extends THREE.BufferGeometry>(geo: T): T {
    this.geos.push(geo);
    return geo;
  }

  private addEyes(parent: THREE.Object3D, sepX: number, y: number, z: number, radius: number): void {
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(this.g(new THREE.SphereGeometry(radius, 8, 8)), this.darkNoseMat);
      eye.position.set(side * sepX, y, z);
      parent.add(eye);
      const glint = new THREE.Mesh(this.g(new THREE.SphereGeometry(radius * 0.34, 6, 6)), this.eyeShineMat);
      glint.position.set(side * sepX + side * radius * 0.16, y + radius * 0.26, z + radius * 0.8);
      parent.add(glint);
    }
  }

  public createForBiome(
    biome: BiomeId,
    slotIndex: number,
    side: -1 | 1,
    x: number,
    y: number,
    z: number,
    seed: number,
  ): AnimatedAnimal {
    const pick = slotIndex % 2;
    let animal: AnimatedAnimal;

    if (biome === 'ICE') {
      animal = pick === 0 ? this.buildArcticFox(seed) : this.buildArcticWolf(seed);
    } else if (biome === 'JUNGLE') {
      animal = pick === 0 ? this.buildMonkey(seed) : this.buildParrot(seed);
    } else if (biome === 'SAHARA') {
      animal = pick === 0 ? this.buildCamel(seed) : this.buildFennec(seed);
    } else {
      animal = pick === 0 ? this.buildWildBoar(seed) : this.buildPigeon(seed);
    }

    animal.group.position.set(x, y, z);
    animal.baseX = x;
    animal.baseY = y;
    animal.baseZ = z;
    if (animal.kind === 'arcticFox' || animal.kind === 'arcticWolf') {
      // Face forward (-Z) sprinting parallel alongside the runner down the alpine snow ridge!
      animal.group.rotation.y = Math.PI;
    } else {
      animal.group.rotation.y = side === -1 ? Math.PI * 0.34 : -Math.PI * 0.34;
    }
    if (animal.kind === 'parrot') {
      animal.group.rotation.y = side === -1 ? Math.PI * 0.2 : -Math.PI * 0.2;
    }
    return animal;
  }

  private buildArcticFox(phase: number): AnimatedAnimal {
    const group = new THREE.Group();
    const body = new THREE.Group();
    group.add(body);

    const torso = new THREE.Mesh(this.g(new THREE.CapsuleGeometry(0.24, 0.72, 8, 12)), this.foxIceMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.y = 0.56;
    torso.castShadow = true;
    body.add(torso);

    const ruff = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.26, 10, 8)), this.whiteMat);
    ruff.scale.set(1.0, 0.92, 1.08);
    ruff.position.set(0, 0.58, 0.36);
    body.add(ruff);

    const head = new THREE.Group();
    head.position.set(0, 0.74, 0.56);
    body.add(head);

    const skull = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.21, 12, 10)), this.foxIceMat);
    head.add(skull);
    const snout = new THREE.Mesh(this.g(new THREE.ConeGeometry(0.095, 0.34, 8)), this.whiteMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.04, 0.25);
    head.add(snout);
    const nose = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.042, 6, 6)), this.darkNoseMat);
    nose.position.set(0, -0.04, 0.42);
    head.add(nose);
    this.addEyes(head, 0.088, 0.055, 0.18, 0.028);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(this.g(new THREE.ConeGeometry(0.088, 0.24, 6)), this.foxIceMat);
      ear.position.set(side * 0.13, 0.21, -0.02);
      ear.rotation.z = side * -0.22;
      head.add(ear);
      const earTip = new THREE.Mesh(this.g(new THREE.ConeGeometry(0.048, 0.12, 5)), this.slateMat);
      earTip.position.set(side * 0.145, 0.27, -0.01);
      earTip.rotation.z = side * -0.22;
      head.add(earTip);
    }

    // Bushy sweeping Arctic fox tail
    const tail = new THREE.Group();
    tail.position.set(0, 0.62, -0.45);
    const tMesh = new THREE.Mesh(this.g(new THREE.CapsuleGeometry(0.15, 0.56, 7, 10)), this.whiteMat);
    tMesh.rotation.x = 1.28;
    tMesh.position.set(0, 0.04, -0.34);
    tail.add(tMesh);
    const tEnd = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.135, 8, 8)), this.offWhiteMat);
    tEnd.position.set(0, 0.1, -0.68);
    tail.add(tEnd);
    body.add(tail);

    const legs: THREE.Object3D[] = [];
    for (const [lx, lz] of [
      [-0.16, 0.34],
      [0.16, 0.34],
      [-0.16, -0.32],
      [0.16, -0.32],
    ]) {
      const pivot = new THREE.Group();
      pivot.position.set(lx, 0.46, lz);
      const leg = new THREE.Mesh(this.g(new THREE.CapsuleGeometry(0.055, 0.34, 5, 7)), this.offWhiteMat);
      leg.position.y = -0.2;
      leg.castShadow = true;
      pivot.add(leg);
      const paw = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.065, 6, 6)), this.slateMat);
      paw.scale.set(0.95, 0.55, 1.35);
      paw.position.set(0, -0.4, 0.03);
      pivot.add(paw);
      body.add(pivot);
      legs.push(pivot);
    }

    // Animated snow puffs kicked up behind running paws
    const snowPuffs: THREE.Object3D[] = [];
    for (let i = 0; i < 3; i++) {
      const puff = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.16, 7, 7)), this.snowPuffMat);
      puff.position.set((i - 1) * 0.18, 0.14, -0.78 - i * 0.25);
      group.add(puff);
      snowPuffs.push(puff);
    }

    group.scale.setScalar(1.22);
    return {
      group,
      kind: 'arcticFox',
      phase,
      baseX: 0,
      baseY: 0,
      baseZ: 0,
      parts: { body, head, tail, legs, snowPuffs },
    };
  }

  private buildArcticWolf(phase: number): AnimatedAnimal {
    const group = new THREE.Group();
    const body = new THREE.Group();
    group.add(body);

    const torso = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.62, 0.56, 1.48)), this.wolfGreyMat);
    torso.position.y = 0.88;
    torso.castShadow = true;
    body.add(torso);

    // Thick darker wolf back saddle & white chest ruff
    const mantle = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.64, 0.22, 1.18)), this.wolfDarkMat);
    mantle.position.set(0, 1.12, 0.06);
    body.add(mantle);

    const chestRuff = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.36, 10, 8)), this.offWhiteMat);
    chestRuff.scale.set(0.95, 1.0, 0.92);
    chestRuff.position.set(0, 0.92, 0.62);
    body.add(chestRuff);

    const head = new THREE.Group();
    head.position.set(0, 1.16, 0.9);
    body.add(head);

    const skull = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.42, 0.36, 0.44)), this.wolfGreyMat);
    head.add(skull);
    const cheek = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.48, 0.22, 0.24)), this.offWhiteMat);
    cheek.position.set(0, -0.04, 0.02);
    head.add(cheek);
    const snout = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.22, 0.18, 0.34)), this.wolfDarkMat);
    snout.position.set(0, -0.05, 0.32);
    head.add(snout);
    const nose = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.055, 7, 7)), this.darkNoseMat);
    nose.position.set(0, -0.02, 0.5);
    head.add(nose);
    this.addEyes(head, 0.125, 0.085, 0.21, 0.032);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(this.g(new THREE.ConeGeometry(0.095, 0.26, 6)), this.wolfDarkMat);
      ear.position.set(side * 0.15, 0.28, -0.04);
      ear.rotation.z = side * -0.18;
      head.add(ear);
    }

    const tail = new THREE.Group();
    tail.position.set(0, 0.96, -0.76);
    const tMain = new THREE.Mesh(this.g(new THREE.CapsuleGeometry(0.135, 0.58, 6, 8)), this.wolfGreyMat);
    tMain.rotation.x = 1.15;
    tMain.position.set(0, -0.02, -0.34);
    tail.add(tMain);
    const tTip = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.12, 7, 7)), this.wolfDarkMat);
    tTip.position.set(0, -0.14, -0.66);
    tail.add(tTip);
    body.add(tail);

    const legs: THREE.Object3D[] = [];
    for (const [lx, lz] of [
      [-0.22, 0.54],
      [0.22, 0.54],
      [-0.22, -0.52],
      [0.22, -0.52],
    ]) {
      const pivot = new THREE.Group();
      pivot.position.set(lx, 0.72, lz);
      const leg = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.16, 0.66, 0.18)), this.wolfGreyMat);
      leg.position.y = -0.33;
      leg.castShadow = true;
      pivot.add(leg);
      const paw = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.19, 0.09, 0.26)), this.offWhiteMat);
      paw.position.set(0, -0.66, 0.05);
      pivot.add(paw);
      body.add(pivot);
      legs.push(pivot);
    }

    // Animated snow puffs kicked up behind running paws
    const snowPuffs: THREE.Object3D[] = [];
    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.22, 7, 7)), this.snowPuffMat);
      puff.position.set((i % 2 === 0 ? -0.24 : 0.24), 0.18, -0.95 - i * 0.26);
      group.add(puff);
      snowPuffs.push(puff);
    }

    group.scale.setScalar(1.18);
    return {
      group,
      kind: 'arcticWolf',
      phase,
      baseX: 0,
      baseY: 0,
      baseZ: 0,
      parts: { body, head, tail, legs, snowPuffs },
    };
  }

  private buildPenguin(phase: number): AnimatedAnimal {
    const group = new THREE.Group();
    const body = new THREE.Group();
    group.add(body);

    const torso = new THREE.Mesh(this.g(new THREE.CapsuleGeometry(0.32, 0.56, 10, 14)), this.blackMat);
    torso.position.y = 0.62;
    torso.castShadow = true;
    body.add(torso);

    const belly = new THREE.Mesh(this.g(new THREE.CapsuleGeometry(0.245, 0.45, 10, 12)), this.whiteMat);
    belly.position.set(0, 0.58, 0.145);
    body.add(belly);

    const collar = new THREE.Mesh(this.g(new THREE.TorusGeometry(0.225, 0.058, 8, 14)), this.goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.94, 0.05);
    body.add(collar);

    // Tail wedge
    const tail = new THREE.Mesh(this.g(new THREE.ConeGeometry(0.14, 0.28, 6)), this.slateMat);
    tail.position.set(0, 0.26, -0.32);
    tail.rotation.x = -Math.PI * 0.65;
    body.add(tail);

    const head = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.23, 14, 12)), this.blackMat);
    head.position.set(0, 1.13, 0.02);
    body.add(head);

    // Golden Emperor ear patches
    for (const side of [-1, 1]) {
      const patch = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.085, 8, 8)), this.goldMat);
      patch.scale.set(0.5, 1.0, 0.85);
      patch.position.set(side * 0.175, 1.1, 0.07);
      body.add(patch);
    }

    this.addEyes(body, 0.1, 1.17, 0.21, 0.032);

    const beakBase = new THREE.Mesh(this.g(new THREE.ConeGeometry(0.072, 0.16, 8)), this.blackMat);
    beakBase.rotation.x = Math.PI / 2;
    beakBase.position.set(0, 1.1, 0.23);
    body.add(beakBase);

    const beakTip = new THREE.Mesh(this.g(new THREE.ConeGeometry(0.055, 0.22, 7)), this.orangeMat);
    beakTip.rotation.x = Math.PI / 2 + 0.08;
    beakTip.position.set(0, 1.08, 0.28);
    body.add(beakTip);

    // Sculpted flippers with lighter underside edge
    const leftWing = new THREE.Group();
    leftWing.position.set(-0.35, 0.82, 0);
    const lBlade = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.075, 0.52, 0.21)), this.blackMat);
    lBlade.position.y = -0.18;
    leftWing.add(lBlade);
    const lEdge = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.03, 0.44, 0.08)), this.slateMat);
    lEdge.position.set(0.035, -0.18, 0.05);
    leftWing.add(lEdge);
    body.add(leftWing);

    const rightWing = leftWing.clone();
    rightWing.position.x = 0.35;
    rightWing.scale.x = -1;
    body.add(rightWing);

    for (const fx of [-0.14, 0.14]) {
      const foot = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.17, 0.075, 0.28)), this.orangeMat);
      foot.position.set(fx, 0.038, 0.09);
      group.add(foot);
      for (const tx of [-0.055, 0, 0.055]) {
        const claw = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.03, 0.04, 0.06)), this.darkNoseMat);
        claw.position.set(fx + tx, 0.02, 0.24);
        group.add(claw);
      }
    }

    group.scale.setScalar(1.26);
    return { group, kind: 'penguin', phase, baseX: 0, baseY: 0, baseZ: 0, parts: { body, leftWing, rightWing } };
  }

  private buildPolarBear(phase: number): AnimatedAnimal {
    const group = new THREE.Group();
    const bodyGroup = new THREE.Group();
    group.add(bodyGroup);

    // Broad muscular chest & rounded Arctic back
    const torso = new THREE.Mesh(this.g(new THREE.BoxGeometry(1.18, 0.94, 1.98)), this.offWhiteMat);
    torso.position.y = 1.08;
    torso.castShadow = true;
    bodyGroup.add(torso);

    const hump = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.62, 12, 10)), this.whiteMat);
    hump.scale.set(0.95, 0.6, 1.05);
    hump.position.set(0, 1.44, 0.45);
    bodyGroup.add(hump);

    const head = new THREE.Group();
    head.position.set(0, 1.32, 1.18);
    bodyGroup.add(head);

    const skull = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.7, 0.62, 0.68)), this.whiteMat);
    head.add(skull);

    const snout = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.38, 0.29, 0.4)), this.whiteMat);
    snout.position.set(0, -0.1, 0.44);
    head.add(snout);

    const nose = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.085, 8, 8)), this.darkNoseMat);
    nose.position.set(0, -0.02, 0.65);
    head.add(nose);

    this.addEyes(head, 0.18, 0.12, 0.35, 0.042);

    for (const ex of [-0.25, 0.25]) {
      const ear = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.115, 8, 8)), this.offWhiteMat);
      ear.position.set(ex, 0.35, -0.05);
      head.add(ear);
    }

    const tail = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.16, 8, 8)), this.whiteMat);
    tail.position.set(0, 1.2, -1.05);
    bodyGroup.add(tail);

    const legs: THREE.Object3D[] = [];
    const legPos = [
      [-0.37, 0.65],
      [0.37, 0.65],
      [-0.37, -0.65],
      [0.37, -0.65],
    ];
    for (const [lx, lz] of legPos) {
      const pivot = new THREE.Group();
      pivot.position.set(lx, 0.72, lz);
      const leg = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.32, 0.7, 0.35)), this.offWhiteMat);
      leg.position.y = -0.35;
      leg.castShadow = true;
      pivot.add(leg);
      const paw = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.36, 0.13, 0.44)), this.whiteMat);
      paw.position.set(0, -0.68, 0.06);
      pivot.add(paw);
      group.add(pivot);
      legs.push(pivot);
    }

    group.scale.setScalar(1.12);
    return { group, kind: 'polarBear', phase, baseX: 0, baseY: 0, baseZ: 0, parts: { body: bodyGroup, head, legs } };
  }

  private buildMonkey(phase: number): AnimatedAnimal {
    const group = new THREE.Group();
    const body = new THREE.Group();
    group.add(body);

    const torso = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.32, 12, 10)), this.monkeyFurMat);
    torso.scale.set(0.92, 1.22, 0.86);
    torso.position.y = 0.62;
    torso.castShadow = true;
    body.add(torso);

    const belly = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.22, 10, 8)), this.monkeyFaceMat);
    belly.scale.set(0.88, 1.15, 0.42);
    belly.position.set(0, 0.6, 0.22);
    body.add(belly);

    const head = new THREE.Group();
    head.position.set(0, 1.12, 0.08);
    body.add(head);

    const cranium = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.27, 12, 10)), this.monkeyFurMat);
    head.add(cranium);
    const face = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.19, 10, 8)), this.monkeyFaceMat);
    face.position.set(0, -0.02, 0.145);
    head.add(face);
    const brow = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.28, 0.06, 0.1)), this.monkeyDarkMat);
    brow.position.set(0, 0.1, 0.23);
    head.add(brow);
    this.addEyes(head, 0.075, 0.04, 0.28, 0.032);

    for (const ex of [-0.27, 0.27]) {
      const ear = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.1, 8, 8)), this.monkeyFurMat);
      ear.position.set(ex, 0.04, 0);
      head.add(ear);
      const inner = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.068, 8, 8)), this.monkeyFaceMat);
      inner.position.set(ex, 0.04, 0.045);
      head.add(inner);
    }

    const tail = new THREE.Mesh(this.g(new THREE.TorusGeometry(0.3, 0.048, 8, 14, Math.PI * 1.45)), this.monkeyDarkMat);
    tail.rotation.y = Math.PI / 2;
    tail.position.set(0, 0.72, -0.35);
    body.add(tail);

    const leftWing = new THREE.Group();
    leftWing.position.set(-0.29, 0.86, 0);
    const lArm = new THREE.Mesh(this.g(new THREE.CylinderGeometry(0.062, 0.056, 0.56, 7)), this.monkeyFurMat);
    lArm.position.y = -0.24;
    leftWing.add(lArm);
    const lHand = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.075, 7, 7)), this.monkeyFaceMat);
    lHand.position.y = -0.52;
    leftWing.add(lHand);
    body.add(leftWing);

    const rightWing = leftWing.clone();
    rightWing.position.x = 0.29;
    body.add(rightWing);

    for (const lx of [-0.14, 0.14]) {
      const leg = new THREE.Mesh(this.g(new THREE.CylinderGeometry(0.072, 0.065, 0.36, 7)), this.monkeyFurMat);
      leg.position.set(lx, 0.18, 0.06);
      body.add(leg);
      const foot = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.11, 0.06, 0.18)), this.monkeyFaceMat);
      foot.position.set(lx, 0.03, 0.12);
      body.add(foot);
    }

    group.scale.setScalar(1.22);
    return {
      group,
      kind: 'monkey',
      phase,
      baseX: 0,
      baseY: 0,
      baseZ: 0,
      parts: { body, head, leftWing, rightWing, tail },
    };
  }

  public createSwingingApe(x: number, y: number, z: number, phase: number, scale = 1.18): AnimatedAnimal {
    // True articulated brachiation rig: anchor pivot -> swaying vine -> twisting torso ->
    // upper/lower arms with elbows -> upper/lower legs with knees -> 3-segment flexible lagging tail!
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const vineLen = 2.55;
    const vinePivot = new THREE.Group();
    group.add(vinePivot);

    const vineMesh = new THREE.Mesh(this.g(new THREE.CylinderGeometry(0.048, 0.062, vineLen, 7)), this.monkeyDarkMat);
    vineMesh.position.y = -vineLen * 0.5;
    vinePivot.add(vineMesh);

    // Leaf tuft near grip end of vine for natural silhouette
    const knotLeaf = new THREE.Mesh(this.g(new THREE.DodecahedronGeometry(0.18, 0)), this.parrotGreenMat);
    knotLeaf.position.set(0.08, -vineLen * 0.45, 0);
    vinePivot.add(knotLeaf);

    // Torso pivot hangs beneath the vine grip
    const body = new THREE.Group();
    body.position.set(0, -vineLen - 0.14, 0);
    vinePivot.add(body);

    const chest = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.32, 12, 10)), this.monkeyFurMat);
    chest.scale.set(0.92, 1.24, 0.82);
    chest.position.y = -0.5;
    body.add(chest);

    const belly = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.22, 10, 8)), this.monkeyFaceMat);
    belly.scale.set(0.86, 1.12, 0.45);
    belly.position.set(0, -0.53, 0.21);
    body.add(belly);

    // Articulated upper/lower arms with elbows (for alternating hand-over-hand vine grabs!)
    const makeArm = (side: -1 | 1) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.26, -0.18, 0);
      body.add(shoulder);
      const upper = new THREE.Mesh(this.g(new THREE.CapsuleGeometry(0.066, 0.34, 6, 8)), this.monkeyFurMat);
      upper.position.y = 0.18;
      shoulder.add(upper);

      const elbow = new THREE.Group();
      elbow.position.y = 0.36;
      shoulder.add(elbow);
      const lower = new THREE.Mesh(this.g(new THREE.CapsuleGeometry(0.056, 0.3, 6, 8)), this.monkeyFurMat);
      lower.position.y = 0.17;
      elbow.add(lower);
      const hand = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.072, 7, 7)), this.monkeyFaceMat);
      hand.position.y = 0.34;
      elbow.add(hand);
      return { shoulder, elbow };
    };
    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);

    // Expressive monkey head
    const head = new THREE.Group();
    head.position.set(0, -0.02, 0.14);
    body.add(head);
    const cranium = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.255, 12, 10)), this.monkeyFurMat);
    head.add(cranium);
    const face = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.185, 10, 8)), this.monkeyFaceMat);
    face.position.set(0, -0.03, 0.145);
    head.add(face);
    const muzzle = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.11, 8, 8)), this.monkeyFaceMat);
    muzzle.scale.set(1.0, 0.72, 0.85);
    muzzle.position.set(0, -0.09, 0.24);
    head.add(muzzle);
    const brow = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.27, 0.055, 0.09)), this.monkeyDarkMat);
    brow.position.set(0, 0.09, 0.22);
    head.add(brow);
    this.addEyes(head, 0.075, 0.03, 0.265, 0.03);
    for (const ex of [-0.26, 0.26]) {
      const ear = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.095, 8, 8)), this.monkeyFaceMat);
      ear.position.set(ex, 0.03, 0);
      head.add(ear);
    }

    // Articulated upper/lower legs with knees
    const legs: THREE.Object3D[] = [];
    const knees: THREE.Object3D[] = [];
    for (const lx of [-0.14, 0.14]) {
      const hip = new THREE.Group();
      hip.position.set(lx, -0.86, 0.03);
      const thigh = new THREE.Mesh(this.g(new THREE.CapsuleGeometry(0.07, 0.28, 6, 8)), this.monkeyFurMat);
      thigh.position.y = -0.17;
      hip.add(thigh);
      const knee = new THREE.Group();
      knee.position.y = -0.34;
      const shin = new THREE.Mesh(this.g(new THREE.CapsuleGeometry(0.056, 0.26, 6, 8)), this.monkeyFurMat);
      shin.position.y = -0.15;
      knee.add(shin);
      const foot = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.11, 0.065, 0.2)), this.monkeyFaceMat);
      foot.position.set(0, -0.31, 0.06);
      knee.add(foot);
      hip.add(knee);
      body.add(hip);
      legs.push(hip);
      knees.push(knee);
    }

    // 3-segment curving flexible tail that lags realistically behind momentum!
    const tailSegs: THREE.Object3D[] = [];
    let parentTail: THREE.Object3D = body;
    for (let i = 0; i < 3; i++) {
      const seg = new THREE.Group();
      seg.position.set(0, i === 0 ? -0.78 : -0.34, i === 0 ? -0.24 : 0);
      const r = 0.052 - i * 0.01;
      const tube = new THREE.Mesh(this.g(new THREE.CylinderGeometry(r * 0.85, r, 0.36, 6)), this.monkeyDarkMat);
      tube.position.y = -0.17;
      seg.add(tube);
      parentTail.add(seg);
      tailSegs.push(seg);
      parentTail = seg;
    }

    group.scale.setScalar(scale);
    return {
      group,
      kind: 'swingingApe',
      phase,
      baseX: x,
      baseY: y,
      baseZ: z,
      parts: {
        body,
        head,
        legs,
        knees,
        tailSegs,
        leftWing: leftArm.shoulder,
        rightWing: rightArm.shoulder,
        leftElbow: leftArm.elbow,
        rightElbow: rightArm.elbow,
        vine: vinePivot,
      },
    };
  }

  private buildParrot(phase: number): AnimatedAnimal {
    const group = new THREE.Group();
    const body = new THREE.Mesh(this.g(new THREE.CapsuleGeometry(0.18, 0.44, 8, 10)), this.parrotRedMat);
    body.rotation.x = Math.PI * 0.42;
    group.add(body);

    const breast = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.16, 8, 8)), this.parrotGreenMat);
    breast.scale.set(0.95, 0.9, 1.3);
    breast.position.set(0, -0.05, 0.1);
    group.add(breast);

    const head = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.165, 10, 10)), this.parrotRedMat);
    head.position.set(0, 0.17, 0.31);
    group.add(head);

    // Tropical crest plume
    const crest = new THREE.Mesh(this.g(new THREE.ConeGeometry(0.06, 0.22, 5)), this.parrotYellowMat);
    crest.position.set(0, 0.34, 0.26);
    crest.rotation.x = -0.45;
    group.add(crest);

    this.addEyes(group, 0.11, 0.19, 0.4, 0.028);

    const beak = new THREE.Mesh(this.g(new THREE.ConeGeometry(0.072, 0.22, 6)), this.parrotYellowMat);
    beak.rotation.x = Math.PI * 0.62;
    beak.position.set(0, 0.13, 0.47);
    group.add(beak);
    const beakTip = new THREE.Mesh(this.g(new THREE.ConeGeometry(0.036, 0.12, 5)), this.darkNoseMat);
    beakTip.rotation.x = Math.PI * 0.85;
    beakTip.position.set(0, 0.07, 0.54);
    group.add(beakTip);

    // Layered dual-color feathered wings
    const leftWing = new THREE.Group();
    leftWing.position.set(-0.16, 0.08, 0);
    const lInner = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.5, 0.06, 0.34)), this.parrotRedMat);
    lInner.position.x = -0.24;
    leftWing.add(lInner);
    const lOuter = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.52, 0.05, 0.28)), this.parrotBlueMat);
    lOuter.position.set(-0.68, 0, -0.04);
    leftWing.add(lOuter);
    group.add(leftWing);

    const rightWing = leftWing.clone();
    rightWing.position.x = 0.16;
    rightWing.scale.x = -1;
    group.add(rightWing);

    const tail = new THREE.Group();
    tail.position.set(0, -0.06, -0.42);
    const tCenter = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.14, 0.045, 0.72)), this.parrotBlueMat);
    tCenter.position.z = -0.24;
    tail.add(tCenter);
    for (const tx of [-0.12, 0.12]) {
      const sideF = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.1, 0.04, 0.54)), this.parrotYellowMat);
      sideF.position.set(tx, 0, -0.16);
      sideF.rotation.y = tx > 0 ? 0.2 : -0.2;
      tail.add(sideF);
    }
    group.add(tail);

    group.scale.setScalar(1.36);
    return { group, kind: 'parrot', phase, baseX: 0, baseY: 0, baseZ: 0, parts: { leftWing, rightWing, tail } };
  }

  private buildCamel(phase: number): AnimatedAnimal {
    const group = new THREE.Group();
    const bodyGroup = new THREE.Group();
    group.add(bodyGroup);

    const torso = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.98, 0.94, 2.08)), this.camelTanMat);
    torso.position.y = 1.68;
    torso.castShadow = true;
    bodyGroup.add(torso);

    // Tall dromedary hump
    const hump = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.58, 12, 10)), this.camelDarkMat);
    hump.scale.set(0.86, 1.18, 1.15);
    hump.position.set(0, 2.26, -0.08);
    hump.castShadow = true;
    bodyGroup.add(hump);

    // Colorful woven Berber desert saddle blanket with gold trim!
    const blanket = new THREE.Mesh(this.g(new THREE.BoxGeometry(1.08, 0.42, 1.18)), this.saddleRedMat);
    blanket.position.set(0, 1.96, -0.08);
    bodyGroup.add(blanket);
    const band = new THREE.Mesh(this.g(new THREE.BoxGeometry(1.1, 0.14, 0.95)), this.saddleTealMat);
    band.position.set(0, 1.96, -0.08);
    bodyGroup.add(band);
    const goldBorder = new THREE.Mesh(this.g(new THREE.BoxGeometry(1.11, 0.06, 1.2)), this.goldMat);
    goldBorder.position.set(0, 1.75, -0.08);
    bodyGroup.add(goldBorder);

    // Graceful curved neck & sculpted head
    const head = new THREE.Group();
    head.position.set(0, 1.98, 0.98);
    bodyGroup.add(head);

    const neck = new THREE.Mesh(this.g(new THREE.CylinderGeometry(0.2, 0.3, 1.38, 10)), this.camelTanMat);
    neck.position.set(0, 0.56, 0.26);
    neck.rotation.x = 0.42;
    head.add(neck);

    const skull = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.44, 0.38, 0.7)), this.camelTanMat);
    skull.position.set(0, 1.14, 0.68);
    head.add(skull);

    const snout = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.3, 0.25, 0.4)), this.camelDarkMat);
    snout.position.set(0, 1.07, 1.08);
    head.add(snout);

    this.addEyes(head, 0.21, 1.22, 0.76, 0.036);

    for (const ex of [-0.18, 0.18]) {
      const ear = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.08, 7, 7)), this.camelDarkMat);
      ear.scale.set(0.7, 1.2, 0.7);
      ear.position.set(ex, 1.36, 0.48);
      head.add(ear);
    }

    const tail = new THREE.Group();
    tail.position.set(0, 1.8, -1.08);
    const tShaft = new THREE.Mesh(this.g(new THREE.CylinderGeometry(0.05, 0.04, 0.72, 6)), this.camelTanMat);
    tShaft.position.set(0, -0.32, -0.06);
    tShaft.rotation.x = -0.3;
    tail.add(tShaft);
    const tTuft = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.095, 7, 7)), this.camelDarkMat);
    tTuft.scale.set(0.75, 1.3, 0.75);
    tTuft.position.set(0, -0.68, -0.18);
    tail.add(tTuft);
    bodyGroup.add(tail);

    const legs: THREE.Object3D[] = [];
    const legPos = [
      [-0.33, 0.74],
      [0.33, 0.74],
      [-0.33, -0.74],
      [0.33, -0.74],
    ];
    for (const [lx, lz] of legPos) {
      const pivot = new THREE.Group();
      pivot.position.set(lx, 1.35, lz);
      const leg = new THREE.Mesh(this.g(new THREE.CylinderGeometry(0.11, 0.09, 1.35, 8)), this.camelTanMat);
      leg.position.y = -0.68;
      leg.castShadow = true;
      pivot.add(leg);
      const knee = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.13, 8, 8)), this.camelDarkMat);
      knee.position.y = -0.62;
      pivot.add(knee);
      const hoof = new THREE.Mesh(this.g(new THREE.CylinderGeometry(0.13, 0.16, 0.13, 8)), this.camelDarkMat);
      hoof.position.y = -1.32;
      pivot.add(hoof);
      group.add(pivot);
      legs.push(pivot);
    }

    group.scale.setScalar(1.08);
    return { group, kind: 'camel', phase, baseX: 0, baseY: 0, baseZ: 0, parts: { body: bodyGroup, head, legs, tail } };
  }

  private buildFennec(phase: number): AnimatedAnimal {
    const group = new THREE.Group();
    const body = new THREE.Group();
    group.add(body);

    const torso = new THREE.Mesh(this.g(new THREE.CapsuleGeometry(0.22, 0.56, 8, 10)), this.fennecCreamMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.y = 0.44;
    torso.castShadow = true;
    body.add(torso);

    // Soft cream chest ruff
    const ruff = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.24, 10, 8)), this.whiteMat);
    ruff.position.set(0, 0.45, 0.28);
    body.add(ruff);

    const head = new THREE.Group();
    head.position.set(0, 0.64, 0.42);
    body.add(head);

    const skull = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.225, 12, 10)), this.fennecCreamMat);
    head.add(skull);

    const snout = new THREE.Mesh(this.g(new THREE.ConeGeometry(0.1, 0.3, 8)), this.fennecCreamMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.04, 0.24);
    head.add(snout);

    const nose = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.042, 6, 6)), this.darkNoseMat);
    nose.position.set(0, -0.04, 0.38);
    head.add(nose);

    this.addEyes(head, 0.095, 0.045, 0.2, 0.032);

    // Unmistakable giant Fennec Fox ears!
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(this.g(new THREE.ConeGeometry(0.145, 0.52, 6)), this.fennecCreamMat);
      ear.position.set(side * 0.16, 0.32, -0.02);
      ear.rotation.z = side * -0.28;
      head.add(ear);
      const inner = new THREE.Mesh(this.g(new THREE.ConeGeometry(0.085, 0.36, 5)), this.fennecEarInnerMat);
      inner.position.set(side * 0.15, 0.3, 0.042);
      inner.rotation.z = side * -0.28;
      head.add(inner);
    }

    const tail = new THREE.Group();
    tail.position.set(0, 0.48, -0.34);
    const tailBody = new THREE.Mesh(this.g(new THREE.CapsuleGeometry(0.125, 0.38, 6, 8)), this.fennecCreamMat);
    tailBody.rotation.x = 1.05;
    tailBody.position.set(0, 0.12, -0.22);
    tail.add(tailBody);
    const tailTip = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.12, 8, 8)), this.fennecTipMat);
    tailTip.position.set(0, 0.24, -0.46);
    tail.add(tailTip);
    body.add(tail);

    for (const [lx, lz] of [
      [-0.14, 0.22],
      [0.14, 0.22],
      [-0.14, -0.22],
      [0.14, -0.22],
    ]) {
      const leg = new THREE.Mesh(this.g(new THREE.CylinderGeometry(0.055, 0.045, 0.36, 7)), this.fennecCreamMat);
      leg.position.set(lx, 0.18, lz);
      body.add(leg);
    }

    group.scale.setScalar(1.26);
    return { group, kind: 'fennec', phase, baseX: 0, baseY: 0, baseZ: 0, parts: { body, head, tail } };
  }

  private buildWildBoar(phase: number): AnimatedAnimal {
    const group = new THREE.Group();
    const bodyGroup = new THREE.Group();
    group.add(bodyGroup);

    const torso = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.88, 0.8, 1.52)), this.boarDarkMat);
    torso.position.y = 0.74;
    torso.castShadow = true;
    bodyGroup.add(torso);

    // Muscular bristled shoulder hump & mohawk ridge
    const ridge = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.18, 0.24, 1.4)), this.boarBristleMat);
    ridge.position.set(0, 1.18, 0.02);
    bodyGroup.add(ridge);

    const head = new THREE.Group();
    head.position.set(0, 0.78, 0.9);
    bodyGroup.add(head);

    const skull = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.64, 0.54, 0.6)), this.boarDarkMat);
    head.add(skull);

    const snout = new THREE.Mesh(this.g(new THREE.CylinderGeometry(0.16, 0.21, 0.32, 10)), this.boarBristleMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.06, 0.38);
    head.add(snout);

    const disc = new THREE.Mesh(this.g(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 10)), this.boarSnoutMat);
    disc.rotation.x = Math.PI / 2;
    disc.position.set(0, -0.06, 0.54);
    head.add(disc);

    this.addEyes(head, 0.22, 0.12, 0.28, 0.036);

    // White tusks curving outward
    for (const side of [-1, 1]) {
      const tusk = new THREE.Mesh(this.g(new THREE.ConeGeometry(0.052, 0.3, 7)), this.tuskMat);
      tusk.position.set(side * 0.22, -0.06, 0.38);
      tusk.rotation.z = side * -0.68;
      tusk.rotation.x = 0.42;
      head.add(tusk);
      const ear = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.12, 0.24, 0.08)), this.boarBristleMat);
      ear.position.set(side * 0.24, 0.31, -0.08);
      ear.rotation.z = side * -0.22;
      head.add(ear);
    }

    const tail = new THREE.Mesh(this.g(new THREE.CylinderGeometry(0.03, 0.05, 0.36, 5)), this.boarBristleMat);
    tail.position.set(0, 0.78, -0.86);
    tail.rotation.x = -0.65;
    bodyGroup.add(tail);

    const legs: THREE.Object3D[] = [];
    for (const [lx, lz] of [
      [-0.29, 0.49],
      [0.29, 0.49],
      [-0.29, -0.49],
      [0.29, -0.49],
    ]) {
      const pivot = new THREE.Group();
      pivot.position.set(lx, 0.48, lz);
      const leg = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.18, 0.46, 0.2)), this.boarBristleMat);
      leg.position.y = -0.23;
      leg.castShadow = true;
      pivot.add(leg);
      const hoof = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.19, 0.08, 0.23)), this.darkNoseMat);
      hoof.position.set(0, -0.46, 0.02);
      pivot.add(hoof);
      group.add(pivot);
      legs.push(pivot);
    }

    group.scale.setScalar(1.16);
    return { group, kind: 'boar', phase, baseX: 0, baseY: 0, baseZ: 0, parts: { body: bodyGroup, head, legs } };
  }

  private buildPigeon(phase: number): AnimatedAnimal {
    const group = new THREE.Group();
    const body = new THREE.Group();
    group.add(body);

    const torso = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.24, 12, 10)), this.pigeonGreyMat);
    torso.scale.set(0.88, 0.85, 1.32);
    torso.position.y = 0.34;
    torso.castShadow = true;
    body.add(torso);

    const head = new THREE.Group();
    head.position.set(0, 0.52, 0.24);
    body.add(head);

    const neck = new THREE.Mesh(this.g(new THREE.CylinderGeometry(0.115, 0.145, 0.24, 10)), this.pigeonNeckMat);
    neck.position.y = -0.06;
    head.add(neck);

    const skull = new THREE.Mesh(this.g(new THREE.SphereGeometry(0.125, 10, 10)), this.pigeonGreyMat);
    skull.position.y = 0.08;
    head.add(skull);

    this.addEyes(head, 0.085, 0.1, 0.085, 0.022);

    const beak = new THREE.Mesh(this.g(new THREE.ConeGeometry(0.036, 0.14, 6)), this.darkNoseMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.06, 0.165);
    head.add(beak);

    const leftWing = new THREE.Group();
    leftWing.position.set(-0.22, 0.36, -0.04);
    const lWingMesh = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.065, 0.22, 0.46)), this.pigeonGreyMat);
    leftWing.add(lWingMesh);
    const lBar = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.072, 0.045, 0.38)), this.pigeonDarkMat);
    lBar.position.y = -0.03;
    leftWing.add(lBar);
    body.add(leftWing);

    const rightWing = leftWing.clone();
    rightWing.position.x = 0.22;
    body.add(rightWing);

    const tail = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.24, 0.05, 0.3)), this.pigeonDarkMat);
    tail.position.set(0, 0.28, -0.35);
    tail.rotation.x = -0.2;
    body.add(tail);

    for (const fx of [-0.08, 0.08]) {
      const leg = new THREE.Mesh(this.g(new THREE.CylinderGeometry(0.022, 0.022, 0.2, 6)), this.pigeonFootMat);
      leg.position.set(fx, 0.1, 0.02);
      group.add(leg);
      const foot = new THREE.Mesh(this.g(new THREE.BoxGeometry(0.07, 0.02, 0.1)), this.pigeonFootMat);
      foot.position.set(fx, 0.01, 0.05);
      group.add(foot);
    }

    group.scale.setScalar(1.42);
    return {
      group,
      kind: 'pigeon',
      phase,
      baseX: 0,
      baseY: 0,
      baseZ: 0,
      parts: { body, head, leftWing, rightWing },
    };
  }

  public dispose(): void {
    this.geos.forEach((g) => g.dispose());
    this.mats.forEach((m) => m.dispose());
  }
}

export function animateAnimal(a: AnimatedAnimal, elapsedTime: number): void {
  const t = elapsedTime;
  const p = a.phase;

  switch (a.kind) {
    case 'penguin': {
      if (a.parts.body) {
        a.parts.body.rotation.z = Math.sin(t * 5.2 + p) * 0.18;
        a.parts.body.position.y = Math.abs(Math.sin(t * 5.2 + p)) * 0.06;
      }
      if (a.parts.leftWing && a.parts.rightWing) {
        a.parts.leftWing.rotation.z = 0.22 + Math.sin(t * 7.5 + p) * 0.18;
        a.parts.rightWing.rotation.z = -0.22 - Math.sin(t * 7.5 + p) * 0.18;
      }
      break;
    }
    case 'arcticFox':
    case 'arcticWolf': {
      // Dynamic bounding quadruped gallop along snowy alpine ledges!
      const freq = a.kind === 'arcticFox' ? 12.2 : 9.8;
      const g = t * freq + p;
      const frontSwing = Math.sin(g) * 0.68;
      const backSwing = Math.sin(g + Math.PI * 0.85) * 0.72;
      if (a.parts.legs && a.parts.legs.length === 4) {
        a.parts.legs[0].rotation.x = frontSwing;
        a.parts.legs[1].rotation.x = frontSwing * 0.92 + 0.22;
        a.parts.legs[2].rotation.x = backSwing;
        a.parts.legs[3].rotation.x = backSwing * 0.92 - 0.18;
      }
      if (a.parts.body) {
        a.parts.body.position.y = Math.abs(Math.sin(g)) * (a.kind === 'arcticFox' ? 0.24 : 0.2);
        a.parts.body.rotation.x = Math.cos(g) * 0.14;
      }
      if (a.parts.head) {
        a.parts.head.rotation.x = -Math.cos(g) * 0.1;
        a.parts.head.rotation.y = Math.sin(t * 2.2 + p) * 0.12;
      }
      if (a.parts.tail) {
        a.parts.tail.rotation.y = Math.sin(t * 8.5 + p) * 0.32;
        a.parts.tail.rotation.x = -0.1 + Math.cos(g) * 0.22;
      }
      // Subtle forward/back pace surge along parallel ledge
      a.group.position.z = a.baseZ + Math.sin(t * 1.4 + p) * 0.65;
      // Snow puffs bloom and scatter behind sprinting paws!
      if (a.parts.snowPuffs) {
        for (let i = 0; i < a.parts.snowPuffs.length; i++) {
          const puff = a.parts.snowPuffs[i];
          const cycle = (t * 3.8 + p + i * 0.28) % 1;
          puff.position.z = -0.68 - cycle * 1.45;
          puff.position.y = 0.1 + Math.sin(cycle * Math.PI) * 0.38;
          puff.scale.setScalar(0.35 + cycle * 1.05);
        }
      }
      break;
    }
    case 'polarBear': {
      const swing = Math.sin(t * 2.8 + p) * 0.34;
      if (a.parts.legs && a.parts.legs.length === 4) {
        a.parts.legs[0].rotation.x = swing;
        a.parts.legs[1].rotation.x = -swing;
        a.parts.legs[2].rotation.x = -swing;
        a.parts.legs[3].rotation.x = swing;
      }
      if (a.parts.head) {
        a.parts.head.rotation.y = Math.sin(t * 1.4 + p) * 0.18;
      }
      if (a.parts.body) {
        a.parts.body.position.y = Math.abs(Math.cos(t * 2.8 + p)) * 0.05;
      }
      break;
    }
    case 'monkey': {
      if (a.parts.body) {
        a.parts.body.position.y = Math.max(0, Math.sin(t * 4.5 + p)) * 0.42;
      }
      if (a.parts.leftWing && a.parts.rightWing) {
        a.parts.leftWing.rotation.z = -2.2 + Math.sin(t * 7 + p) * 0.45;
        a.parts.rightWing.rotation.z = 2.2 - Math.cos(t * 7 + p) * 0.45;
      }
      if (a.parts.head) {
        a.parts.head.rotation.y = Math.sin(t * 3.1 + p) * 0.35;
      }
      break;
    }
    case 'swingingApe': {
      // Natural brachiation pendulum physics: gravity whip at bottom + brief weightless hang at apex!
      const raw = t * 1.65 + p;
      const sinP = Math.sin(raw);
      const cosP = Math.cos(raw);
      // Slight cubic shaping creates snappy bottom acceleration & gentle apex dwell
      const theta = (sinP + 0.18 * sinP * sinP * sinP) * 0.72;
      const vel = cosP;

      if (a.parts.vine) {
        a.parts.vine.rotation.z = theta;
        // Subtle secondary sway in Z when transferring momentum
        a.parts.vine.rotation.x = Math.sin(raw * 2.0) * 0.09;
      }
      // Subtle horizontal canopy travel
      a.group.position.x = a.baseX + theta * 1.35;

      // Body twists subtly with swing & trails slightly behind vine at high bottom velocity
      if (a.parts.body) {
        a.parts.body.rotation.z = -vel * 0.24;
        a.parts.body.rotation.y = theta * 0.55;
      }
      // Alternating arm reach to grab the next vine near each apex!
      const reachRight = THREE.MathUtils.clamp((theta - 0.1) * 1.8, 0, 1);
      const reachLeft = THREE.MathUtils.clamp((-theta - 0.1) * 1.8, 0, 1);
      if (a.parts.leftWing && a.parts.rightWing) {
        a.parts.leftWing.rotation.z = 0.28 + reachLeft * 0.92;
        a.parts.rightWing.rotation.z = -0.28 - reachRight * 0.92;
        a.parts.leftWing.rotation.x = reachLeft * 0.4;
        a.parts.rightWing.rotation.x = reachRight * 0.4;
      }
      if (a.parts.leftElbow && a.parts.rightElbow) {
        a.parts.leftElbow.rotation.z = reachLeft * 0.35;
        a.parts.rightElbow.rotation.z = -reachRight * 0.35;
      }
      // Natural knee tuck on upswing, extended drop at bottom
      const tuck = Math.abs(theta) * 0.95;
      if (a.parts.legs && a.parts.legs.length === 2) {
        a.parts.legs[0].rotation.x = -0.18 + tuck + Math.sin(raw * 2) * 0.18;
        a.parts.legs[1].rotation.x = 0.12 + tuck * 0.7 - Math.sin(raw * 2) * 0.18;
      }
      if (a.parts.knees && a.parts.knees.length === 2) {
        a.parts.knees[0].rotation.x = -0.28 - tuck * 0.9;
        a.parts.knees[1].rotation.x = -0.22 - tuck * 0.75;
      }
      // Head looks toward upcoming swing direction
      if (a.parts.head) {
        a.parts.head.rotation.y = THREE.MathUtils.clamp(vel * 0.65, -0.55, 0.55);
        a.parts.head.rotation.x = -0.12 - Math.abs(vel) * 0.08;
      }
      // 3-segment flexible tail lags naturally with cascading phase delay!
      if (a.parts.tailSegs) {
        for (let i = 0; i < a.parts.tailSegs.length; i++) {
          const lag = raw - (i + 1) * 0.52;
          a.parts.tailSegs[i].rotation.z = -Math.sin(lag) * (0.28 + i * 0.18);
          a.parts.tailSegs[i].rotation.x = 0.32 + Math.cos(lag) * (0.18 + i * 0.1);
        }
      }
      break;
    }
    case 'parrot': {
      const flap = Math.sin(t * 11.5 + p) * 0.68;
      if (a.parts.leftWing && a.parts.rightWing) {
        a.parts.leftWing.rotation.z = flap;
        a.parts.rightWing.rotation.z = -flap;
      }
      a.group.position.y = a.baseY + Math.sin(t * 2.4 + p) * 0.85;
      a.group.position.x = a.baseX + Math.cos(t * 1.2 + p) * 1.4;
      break;
    }
    case 'camel': {
      const swing = Math.sin(t * 2.5 + p) * 0.3;
      if (a.parts.legs && a.parts.legs.length === 4) {
        a.parts.legs[0].rotation.x = swing;
        a.parts.legs[1].rotation.x = -swing;
        a.parts.legs[2].rotation.x = -swing;
        a.parts.legs[3].rotation.x = swing;
      }
      if (a.parts.head) {
        a.parts.head.rotation.x = Math.sin(t * 2.5 + p) * 0.08;
      }
      if (a.parts.tail) {
        a.parts.tail.rotation.z = Math.sin(t * 3.8 + p) * 0.25;
      }
      break;
    }
    case 'fennec': {
      if (a.parts.head) {
        a.parts.head.rotation.y = Math.sin(t * 2.8 + p) * 0.42;
      }
      if (a.parts.tail) {
        a.parts.tail.rotation.z = Math.sin(t * 8.5 + p) * 0.35;
      }
      if (a.parts.body) {
        a.parts.body.position.y = Math.max(0, Math.sin(t * 3.6 + p)) * 0.14;
      }
      break;
    }
    case 'boar': {
      const swing = Math.sin(t * 5.8 + p) * 0.4;
      if (a.parts.legs && a.parts.legs.length === 4) {
        a.parts.legs[0].rotation.x = swing;
        a.parts.legs[1].rotation.x = -swing;
        a.parts.legs[2].rotation.x = -swing;
        a.parts.legs[3].rotation.x = swing;
      }
      if (a.parts.body) {
        a.parts.body.position.y = Math.abs(Math.sin(t * 5.8 + p)) * 0.06;
      }
      break;
    }
    case 'pigeon': {
      if (a.parts.head) {
        a.parts.head.position.z = 0.24 + Math.sin(t * 8.5 + p) * 0.06;
        a.parts.head.rotation.x = Math.max(0, Math.sin(t * 4.2 + p)) * 0.35;
      }
      if (a.parts.body) {
        a.parts.body.position.y = Math.max(0, Math.sin(t * 3.1 + p) - 0.65) * 0.5;
      }
      if (a.parts.leftWing && a.parts.rightWing) {
        const hopping = Math.sin(t * 3.1 + p) > 0.68 ? Math.sin(t * 22) * 0.45 : 0;
        a.parts.leftWing.rotation.z = hopping;
        a.parts.rightWing.rotation.z = -hopping;
      }
      break;
    }
  }
}

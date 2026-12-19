import * as THREE from 'three';

export interface ProceduralTexturePack {
  iceRoad: THREE.CanvasTexture;
  iceBump: THREE.CanvasTexture;
  iceRoughness: THREE.CanvasTexture;
  iceBank: THREE.CanvasTexture;
  iceBankBump: THREE.CanvasTexture;
  jungleRoad: THREE.CanvasTexture;
  jungleBump: THREE.CanvasTexture;
  jungleBank: THREE.CanvasTexture;
  jungleBankBump: THREE.CanvasTexture;
  saharaRoad: THREE.CanvasTexture;
  saharaBump: THREE.CanvasTexture;
  saharaBank: THREE.CanvasTexture;
  saharaBankBump: THREE.CanvasTexture;
  berlinRoad: THREE.CanvasTexture;
  berlinBump: THREE.CanvasTexture;
  berlinSidewalk: THREE.CanvasTexture;
  berlinSidewalkBump: THREE.CanvasTexture;
  mexicoRoad: THREE.CanvasTexture;
  mexicoBump: THREE.CanvasTexture;
  mexicoBank: THREE.CanvasTexture;
  mexicoBankBump: THREE.CanvasTexture;
  mexicoFacade: THREE.CanvasTexture;
  mexicoSignTacos: THREE.CanvasTexture;
  mexicoSignSalsa: THREE.CanvasTexture;
  mexicoSignBurritos: THREE.CanvasTexture;
  papelPicado: THREE.CanvasTexture;
  awningStripe: THREE.CanvasTexture;
  burritoWrap: THREE.CanvasTexture;
  tokyoRoad: THREE.CanvasTexture;
  tokyoRoadEmissive: THREE.CanvasTexture;
  tokyoRoadRoughness: THREE.CanvasTexture;
  tokyoBump: THREE.CanvasTexture;
  tokyoBank: THREE.CanvasTexture;
  tokyoSkyscraper: THREE.CanvasTexture;
  tokyoBillboardPink: THREE.CanvasTexture;
  tokyoBillboardCyan: THREE.CanvasTexture;
  tokyoBillboardAmber: THREE.CanvasTexture;
  tokyoBillboardBlue: THREE.CanvasTexture;
  tokyoHazard: THREE.CanvasTexture;
  tokyoVending: THREE.CanvasTexture;
  tokyoLantern: THREE.CanvasTexture;
  sakuraPetal: THREE.CanvasTexture;
  veniceRoad: THREE.CanvasTexture;
  veniceBump: THREE.CanvasTexture;
  veniceWater: THREE.CanvasTexture;
  veniceWaterBump: THREE.CanvasTexture;
  veniceFacade: THREE.CanvasTexture;
  venicePoleRed: THREE.CanvasTexture;
  venicePoleBlue: THREE.CanvasTexture;
  venicePoleGold: THREE.CanvasTexture;
  veniceAwning: THREE.CanvasTexture;
  hazardStripe: THREE.CanvasTexture;
  ubahnSign: THREE.CanvasTexture;
  berlinStreetSign: THREE.CanvasTexture;
  lampPool: THREE.CanvasTexture;
  buildingWindows: THREE.CanvasTexture;
  crateWood: THREE.CanvasTexture;
  shadowBlob: THREE.CanvasTexture;
  particleGlow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTexturePack {
  const aniso = Math.max(1, maxAnisotropy);
  const textures: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    textures.push(t);
    return t;
  };

  // --- 1. ARCTIC ICE ROAD ---
  const [iceC, iceCtx] = makeCanvas(512, 512);
  const [iceBC, iceBCtx] = makeCanvas(512, 512);
  const iceGrad = iceCtx.createLinearGradient(0, 0, 512, 0);
  iceGrad.addColorStop(0, '#d2f2ff');
  iceGrad.addColorStop(0.14, '#7bcce9');
  iceGrad.addColorStop(0.5, '#4eb0d8');
  iceGrad.addColorStop(0.86, '#7bcce9');
  iceGrad.addColorStop(1, '#d2f2ff');
  iceCtx.fillStyle = iceGrad;
  iceCtx.fillRect(0, 0, 512, 512);
  iceBCtx.fillStyle = '#888888';
  iceBCtx.fillRect(0, 0, 512, 512);

  const rIce = seededRand(101);
  // Subtle frost patches & crystalline glints
  for (let i = 0; i < 85; i++) {
    const x = rIce() * 512;
    const y = rIce() * 512;
    const rx = 18 + rIce() * 68;
    const ry = 16 + rIce() * 58;
    const g = iceCtx.createRadialGradient(x, y, 2, x, y, Math.max(rx, ry));
    g.addColorStop(0, 'rgba(240, 253, 255, 0.28)');
    g.addColorStop(1, 'rgba(240, 253, 255, 0)');
    iceCtx.fillStyle = g;
    iceCtx.fillRect(x - rx, y - ry, rx * 2, ry * 2);
  }
  // Bold jagged glacier fracture canyons (high-contrast cracking ice!)
  for (let i = 0; i < 42; i++) {
    let x = rIce() * 512;
    let y = rIce() * 512;
    const pts: [number, number][] = [[x, y]];
    const steps = 4 + Math.floor(rIce() * 5);
    for (let s = 0; s < steps; s++) {
      x += (rIce() - 0.5) * 96;
      y += (rIce() - 0.5) * 96;
      pts.push([x, y]);
    }
    const drawPath = (ctx: CanvasRenderingContext2D) => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let s = 1; s < pts.length; s++) ctx.lineTo(pts[s][0], pts[s][1]);
      ctx.stroke();
    };
    // Crisp bright frost bevel beside dark abyss crack
    iceCtx.strokeStyle = 'rgba(225, 252, 255, 0.92)';
    iceCtx.lineWidth = i % 2 === 0 ? 7.5 : 4.8;
    drawPath(iceCtx);

    iceCtx.strokeStyle = i % 3 === 0 ? '#052238' : '#0b456b';
    iceCtx.lineWidth = i % 2 === 0 ? 4.2 : 2.6;
    drawPath(iceCtx);

    // Deep groove in bump map so directional sun catches the ice fractures!
    iceBCtx.strokeStyle = '#121212';
    iceBCtx.lineWidth = i % 2 === 0 ? 6.0 : 3.8;
    drawPath(iceBCtx);
  }
  // Tiny ice sparkle flecks
  for (let i = 0; i < 240; i++) {
    const sx = rIce() * 512;
    const sy = rIce() * 512;
    iceCtx.fillStyle = `rgba(255,255,255,${0.25 + rIce() * 0.65})`;
    iceCtx.fillRect(sx, sy, 2, 2);
  }
  // Center glacier speed sheen strips
  iceCtx.fillStyle = 'rgba(255,255,255,0.22)';
  iceCtx.fillRect(246, 0, 20, 512);
  iceCtx.fillStyle = 'rgba(220, 250, 255, 0.72)';
  iceCtx.fillRect(22, 0, 14, 512);
  iceCtx.fillRect(476, 0, 14, 512);

  const iceRoad = track(finalizeTexture(iceC, aniso, true));
  const iceBump = track(finalizeTexture(iceBC, aniso, false));

  // --- 1a. ARCTIC ICE ROUGHNESS MAP (mirror-slick glaze vs frosty crystalline snow edges!) ---
  const [irC, irCtx] = makeCanvas(512, 512);
  const irGrad = irCtx.createLinearGradient(0, 0, 512, 0);
  irGrad.addColorStop(0, '#c8c8c8');
  irGrad.addColorStop(0.16, '#282828');
  irGrad.addColorStop(0.5, '#181818');
  irGrad.addColorStop(0.84, '#282828');
  irGrad.addColorStop(1, '#c8c8c8');
  irCtx.fillStyle = irGrad;
  irCtx.fillRect(0, 0, 512, 512);
  const rIr = seededRand(108);
  for (let i = 0; i < 60; i++) {
    const x = rIr() * 512;
    const y = rIr() * 512;
    const rad = 18 + rIr() * 52;
    const g = irCtx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, 'rgba(210, 210, 210, 0.55)');
    g.addColorStop(1, 'rgba(210, 210, 210, 0)');
    irCtx.fillStyle = g;
    irCtx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const iceRoughness = track(finalizeTexture(irC, aniso, false));

  // --- 1b. ARCTIC SNOW BANK ---
  const [ibC, ibCtx] = makeCanvas(512, 512);
  const [ibBC, ibBCtx] = makeCanvas(512, 512);
  ibCtx.fillStyle = '#c8e7f6';
  ibCtx.fillRect(0, 0, 512, 512);
  ibBCtx.fillStyle = '#808080';
  ibBCtx.fillRect(0, 0, 512, 512);
  const rIb = seededRand(119);
  for (let i = 0; i < 70; i++) {
    const x = rIb() * 512;
    const y = rIb() * 512;
    const w = 60 + rIb() * 140;
    const h = 18 + rIb() * 44;
    const dg = ibCtx.createLinearGradient(x, y, x, y + h);
    dg.addColorStop(0, 'rgba(255,255,255,0.45)');
    dg.addColorStop(0.55, 'rgba(182, 222, 244, 0.25)');
    dg.addColorStop(1, 'rgba(130, 180, 212, 0.22)');
    ibCtx.fillStyle = dg;
    ibCtx.beginPath();
    ibCtx.ellipse(x, y, w * 0.5, h * 0.5, (rIb() - 0.5) * 0.25, 0, Math.PI * 2);
    ibCtx.fill();
    ibBCtx.fillStyle = i % 2 === 0 ? 'rgba(220,220,220,0.45)' : 'rgba(65,65,65,0.38)';
    ibBCtx.beginPath();
    ibBCtx.ellipse(x, y, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
    ibBCtx.fill();
  }
  for (let i = 0; i < 360; i++) {
    ibCtx.fillStyle = `rgba(255,255,255,${0.3 + rIb() * 0.6})`;
    ibCtx.fillRect(rIb() * 512, rIb() * 512, 2, 2);
  }
  const iceBank = track(finalizeTexture(ibC, aniso, true, 3, 1));
  const iceBankBump = track(finalizeTexture(ibBC, aniso, false, 3, 1));

  // --- 2. ANCIENT JUNGLE STONE ROAD ---
  const [junC, junCtx] = makeCanvas(512, 512);
  const [junBC, junBCtx] = makeCanvas(512, 512);
  junCtx.fillStyle = '#3b3c2d';
  junCtx.fillRect(0, 0, 512, 512);
  junBCtx.fillStyle = '#181818';
  junBCtx.fillRect(0, 0, 512, 512);

  const rJun = seededRand(202);
  const rows = 8;
  const rowH = 512 / rows;
  for (let row = 0; row < rows; row++) {
    const cols = row % 2 === 0 ? 4 : 5;
    const colW = 512 / cols;
    const offset = row % 2 === 0 ? 0 : -colW * 0.35;
    for (let col = -1; col <= cols; col++) {
      const bx = col * colW + offset + 4;
      const by = row * rowH + 4;
      const bw = colW - 8;
      const bh = rowH - 8;
      const v = Math.floor(108 + rJun() * 38);
      const warm = Math.floor(rJun() * 16);
      junCtx.fillStyle = `rgb(${v + warm}, ${v + 4}, ${v - 20})`;
      junCtx.fillRect(bx, by, bw, bh);

      // Subtle weathered chisel grain inside stone block
      for (let g = 0; g < 16; g++) {
        const gv = v + Math.floor((rJun() - 0.5) * 30);
        junCtx.fillStyle = `rgba(${gv}, ${gv}, ${gv - 12}, 0.25)`;
        junCtx.fillRect(bx + rJun() * bw, by + rJun() * bh, 8 + rJun() * 16, 2 + rJun() * 4);
      }

      // Highlight bevel
      junCtx.fillStyle = 'rgba(255, 240, 200, 0.18)';
      junCtx.fillRect(bx, by, bw, 6);
      junCtx.fillStyle = 'rgba(18, 22, 14, 0.32)';
      junCtx.fillRect(bx, by + bh - 6, bw, 6);

      // Tiny carved cracks
      if (rJun() > 0.55) {
        junCtx.strokeStyle = 'rgba(22, 26, 16, 0.45)';
        junCtx.lineWidth = 1.5;
        junCtx.beginPath();
        junCtx.moveTo(bx + rJun() * bw, by);
        junCtx.lineTo(bx + rJun() * bw, by + bh * 0.7);
        junCtx.stroke();
      }

      // Bump height
      const bv = Math.floor(175 + rJun() * 58);
      junBCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      junBCtx.fillRect(bx, by, bw, bh);

      // Moss crept into corners & edges
      if (rJun() > 0.32 || col <= 0 || col >= cols - 1) {
        const mg = junCtx.createRadialGradient(
          bx + (col <= 0 ? 8 : rJun() * bw),
          by + rJun() * bh,
          4,
          bx + bw * 0.5,
          by + bh * 0.5,
          bw * 0.72,
        );
        mg.addColorStop(0, 'rgba(68, 126, 44, 0.82)');
        mg.addColorStop(1, 'rgba(68, 126, 44, 0)');
        junCtx.fillStyle = mg;
        junCtx.fillRect(bx - 4, by - 4, bw + 8, bh + 8);
      }
    }
  }
  // Carved temple border strips with warm gold inset
  junCtx.fillStyle = '#9c8b62';
  junCtx.fillRect(0, 0, 30, 512);
  junCtx.fillRect(482, 0, 30, 512);
  junCtx.fillStyle = '#3b6d28';
  for (let y = 0; y < 512; y += 32) {
    junCtx.fillRect(6, y + 6, 18, 14);
    junCtx.fillRect(488, y + 6, 18, 14);
  }
  junCtx.fillStyle = '#d4a644';
  junCtx.fillRect(28, 0, 4, 512);
  junCtx.fillRect(480, 0, 4, 512);

  const jungleRoad = track(finalizeTexture(junC, aniso, true));
  const jungleBump = track(finalizeTexture(junBC, aniso, false));

  // --- 2b. JUNGLE MOSSY FOREST FLOOR ---
  const [jbC, jbCtx] = makeCanvas(512, 512);
  const [jbBC, jbBCtx] = makeCanvas(512, 512);
  jbCtx.fillStyle = '#24471f';
  jbCtx.fillRect(0, 0, 512, 512);
  jbBCtx.fillStyle = '#707070';
  jbBCtx.fillRect(0, 0, 512, 512);
  const rJb = seededRand(219);
  for (let i = 0; i < 280; i++) {
    const x = rJb() * 512;
    const y = rJb() * 512;
    const r = 8 + rJb() * 26;
    const tone = rJb();
    jbCtx.fillStyle =
      tone > 0.65
        ? 'rgba(72, 128, 42, 0.42)'
        : tone > 0.3
          ? 'rgba(30, 62, 24, 0.48)'
          : 'rgba(84, 62, 34, 0.32)';
    jbCtx.beginPath();
    jbCtx.arc(x, y, r, 0, Math.PI * 2);
    jbCtx.fill();
    const bv = Math.floor(85 + rJb() * 120);
    jbBCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    jbBCtx.beginPath();
    jbBCtx.arc(x, y, r * 0.6, 0, Math.PI * 2);
    jbBCtx.fill();
  }
  // Tiny sunlit clover/fern specks
  for (let i = 0; i < 180; i++) {
    jbCtx.fillStyle = `rgba(128, 178, 66, ${0.25 + rJb() * 0.45})`;
    jbCtx.fillRect(rJb() * 512, rJb() * 512, 3 + rJb() * 5, 2 + rJb() * 4);
  }
  const jungleBank = track(finalizeTexture(jbC, aniso, true, 3, 1));
  const jungleBankBump = track(finalizeTexture(jbBC, aniso, false, 3, 1));

  // --- 3. SAHARA SUN-BAKED TERRACOTTA & BASALT COBBLESTONE (razor separation from bright dunes!) ---
  const [sahC, sahCtx] = makeCanvas(512, 512);
  const [sahBC, sahBCtx] = makeCanvas(512, 512);
  sahCtx.fillStyle = '#241a18'; // Deep dark basalt grout
  sahCtx.fillRect(0, 0, 512, 512);
  sahBCtx.fillStyle = '#282828';
  sahBCtx.fillRect(0, 0, 512, 512);

  const rSah = seededRand(303);
  // Rich dark sun-baked terracotta & weathered basalt flagstones
  for (let row = 0; row < 8; row++) {
    const y = row * 64;
    const off = (row % 2) * 44;
    for (let col = -1; col < 6; col++) {
      const sx = col * 88 + off + 6;
      const sy = y + 4;
      const sw = 80;
      const sh = 56;
      const tone = (row + col) % 2 === 0 ? 1 : 0;
      const baseR = tone ? 86 : 108;
      const baseG = tone ? 60 : 72;
      const baseB = tone ? 54 : 60;
      const jitter = Math.floor(rSah() * 12);
      sahCtx.fillStyle = `rgb(${baseR + jitter}, ${baseG + jitter}, ${baseB + jitter})`;
      sahCtx.fillRect(sx, sy, sw, sh);
      // Warm rim bevel highlight & dark shadow groove
      sahCtx.fillStyle = 'rgba(255, 210, 145, 0.14)';
      sahCtx.fillRect(sx, sy, sw, 4);
      sahCtx.fillStyle = 'rgba(14, 8, 6, 0.42)';
      sahCtx.fillRect(sx, sy + sh - 5, sw, 5);
      sahBCtx.fillStyle = tone ? '#b5b5b5' : '#dcdcdc';
      sahBCtx.fillRect(sx, sy, sw, sh);
    }
  }
  // Subtle crisp center cobalt & gold guide strip (high speed flow readability)
  sahCtx.fillStyle = 'rgba(245, 198, 72, 0.65)';
  sahCtx.fillRect(247, 0, 18, 512);
  sahCtx.fillStyle = '#0e528f';
  for (let y = 0; y < 512; y += 64) {
    sahCtx.fillRect(250, y + 16, 12, 32);
  }
  // Vivid crisp Gold & Cobalt/Lapis outer rim edges (clean track separation from bright sand dunes!)
  sahCtx.fillStyle = '#114b87';
  sahCtx.fillRect(0, 0, 32, 512);
  sahCtx.fillRect(480, 0, 32, 512);
  sahCtx.fillStyle = '#ffd152';
  sahCtx.fillRect(32, 0, 14, 512);
  sahCtx.fillRect(466, 0, 14, 512);
  sahCtx.fillStyle = '#ffdf7a';
  for (let y = 0; y < 512; y += 32) {
    sahCtx.fillRect(9, y + 8, 14, 14);
    sahCtx.fillRect(489, y + 8, 14, 14);
  }

  const saharaRoad = track(finalizeTexture(sahC, aniso, true));
  const saharaBump = track(finalizeTexture(sahBC, aniso, false));

  // --- 3b. SAHARA RIPPLED DUNE SAND BANK ---
  const [sbC, sbCtx] = makeCanvas(512, 512);
  const [sbBC, sbBCtx] = makeCanvas(512, 512);
  sbCtx.fillStyle = '#d6974f';
  sbCtx.fillRect(0, 0, 512, 512);
  sbBCtx.fillStyle = '#808080';
  sbBCtx.fillRect(0, 0, 512, 512);
  const rSb = seededRand(319);
  for (let y = 0; y < 512; y += 4) {
    const wave = Math.sin(y * 0.14 + Math.cos(y * 0.035) * 2.2) * 18;
    sbCtx.fillStyle = `rgb(${216 + wave}, ${155 + wave * 0.8}, ${82 + wave * 0.45})`;
    sbCtx.fillRect(0, y, 512, 4);
    const bv = Math.floor(128 + wave * 3.2);
    sbBCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    sbBCtx.fillRect(0, y, 512, 4);
  }
  for (let i = 0; i < 420; i++) {
    sbCtx.fillStyle = i % 3 === 0 ? 'rgba(255,235,190,0.4)' : 'rgba(130,72,26,0.22)';
    sbCtx.fillRect(rSb() * 512, rSb() * 512, 2, 2);
  }
  const saharaBank = track(finalizeTexture(sbC, aniso, true, 3, 1));
  const saharaBankBump = track(finalizeTexture(sbBC, aniso, false, 3, 1));

  // --- 4. BERLIN ASPHALT & COBBLESTONE BOULEVARD ---
  const [berC, berCtx] = makeCanvas(512, 512);
  const [berBC, berBCtx] = makeCanvas(512, 512);
  berCtx.fillStyle = '#2c3037';
  berCtx.fillRect(0, 0, 512, 512);
  berBCtx.fillStyle = '#808080';
  berBCtx.fillRect(0, 0, 512, 512);

  const rBer = seededRand(404);
  // Subtle asphalt grain
  for (let i = 0; i < 4800; i++) {
    const x = rBer() * 512;
    const y = rBer() * 512;
    const s = 1 + rBer() * 2.5;
    const v = 30 + Math.floor(rBer() * 48);
    berCtx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    berCtx.fillRect(x, y, s, s);
    const bv = 100 + Math.floor(rBer() * 86);
    berBCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    berBCtx.fillRect(x, y, s, s);
  }
  // Faint tire wear sheen lines along driving lane
  berCtx.fillStyle = 'rgba(15, 18, 22, 0.28)';
  berCtx.fillRect(156, 0, 44, 512);
  berCtx.fillRect(312, 0, 44, 512);

  // Cobblestone shoulders (classic Berlin!)
  const drawCobbleStrip = (startX: number, width: number) => {
    berCtx.fillStyle = '#484540';
    berCtx.fillRect(startX, 0, width, 512);
    for (let y = 0; y < 512; y += 22) {
      const off = (y / 22) % 2 === 0 ? 0 : 12;
      for (let x = startX - off; x < startX + width; x += 24) {
        const cx = Math.max(startX, x + 2);
        const cw = Math.min(startX + width, x + 22) - cx;
        if (cw <= 2) continue;
        const shade = 92 + Math.floor(rBer() * 42);
        berCtx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 8})`;
        berCtx.fillRect(cx, y + 2, cw, 18);
        berCtx.fillStyle = 'rgba(255,255,255,0.08)';
        berCtx.fillRect(cx, y + 2, cw, 3);
        berBCtx.fillStyle = '#cecece';
        berBCtx.fillRect(cx, y + 2, cw, 18);
      }
    }
  };
  drawCobbleStrip(0, 74);
  drawCobbleStrip(438, 74);

  // Classic Berlin red bike lane edging strips
  berCtx.fillStyle = '#a63430';
  berCtx.fillRect(74, 0, 26, 512);
  berCtx.fillRect(412, 0, 26, 512);

  // Crisp white road markings
  berCtx.fillStyle = 'rgba(245, 245, 248, 0.94)';
  berCtx.fillRect(100, 0, 8, 512);
  berCtx.fillRect(404, 0, 8, 512);
  // Center dashed line
  berCtx.fillRect(250, 32, 12, 175);
  berCtx.fillRect(250, 288, 12, 175);

  const berlinRoad = track(finalizeTexture(berC, aniso, true));
  const berlinBump = track(finalizeTexture(berBC, aniso, false));

  // --- 4b. BERLIN GRANITE SLAB SIDEWALK ---
  const [bsC, bsCtx] = makeCanvas(512, 512);
  const [bsBC, bsBCtx] = makeCanvas(512, 512);
  bsCtx.fillStyle = '#535159';
  bsCtx.fillRect(0, 0, 512, 512);
  bsBCtx.fillStyle = '#505050';
  bsBCtx.fillRect(0, 0, 512, 512);
  const rBs = seededRand(419);
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const gx = col * 64 + 3;
      const gy = row * 64 + 3;
      const s = 84 + Math.floor(rBs() * 24);
      bsCtx.fillStyle = `rgb(${s}, ${s - 2}, ${s + 4})`;
      bsCtx.fillRect(gx, gy, 58, 58);
      bsCtx.fillStyle = 'rgba(255,255,255,0.06)';
      bsCtx.fillRect(gx, gy, 58, 4);
      bsBCtx.fillStyle = '#c4c4c4';
      bsBCtx.fillRect(gx, gy, 58, 58);
    }
  }
  const berlinSidewalk = track(finalizeTexture(bsC, aniso, true, 4, 1));
  const berlinSidewalkBump = track(finalizeTexture(bsBC, aniso, false, 4, 1));

  // --- 5. BERLIN HAZARD STRIPE ---
  const [hazC, hazCtx] = makeCanvas(256, 64);
  hazCtx.fillStyle = '#f8f8f5';
  hazCtx.fillRect(0, 0, 256, 64);
  hazCtx.fillStyle = '#e02826';
  for (let x = -64; x < 320; x += 64) {
    hazCtx.beginPath();
    hazCtx.moveTo(x, 64);
    hazCtx.lineTo(x + 32, 64);
    hazCtx.lineTo(x + 64, 0);
    hazCtx.lineTo(x + 32, 0);
    hazCtx.closePath();
    hazCtx.fill();
  }
  const hazardStripe = track(finalizeTexture(hazC, aniso, true));

  // --- 6. U-BAHN SIGN ---
  const [ubC, ubCtx] = makeCanvas(256, 256);
  ubCtx.fillStyle = '#0d47a1';
  ubCtx.fillRect(0, 0, 256, 256);
  ubCtx.strokeStyle = '#ffffff';
  ubCtx.lineWidth = 14;
  ubCtx.strokeRect(14, 14, 228, 228);
  ubCtx.fillStyle = '#ffffff';
  ubCtx.font = 'bold 172px sans-serif';
  ubCtx.textAlign = 'center';
  ubCtx.textBaseline = 'middle';
  ubCtx.fillText('U', 128, 138);
  const ubahnSign = track(finalizeTexture(ubC, aniso, true));
  ubahnSign.wrapS = THREE.ClampToEdgeWrapping;
  ubahnSign.wrapT = THREE.ClampToEdgeWrapping;

  // --- 7. BERLIN ALTBAU BUILDING FACADE (cornices + balconies + warm shopfronts) ---
  const [winC, winCtx] = makeCanvas(256, 512);
  winCtx.fillStyle = '#2d2838';
  winCtx.fillRect(0, 0, 256, 512);
  const rWin = seededRand(707);
  // Subtle plaster horizontal molding bands
  for (let by = 18; by < 480; by += 56) {
    winCtx.fillStyle = '#3c3648';
    winCtx.fillRect(0, by + 44, 256, 5);
    winCtx.fillStyle = '#1f1b28';
    winCtx.fillRect(0, by + 49, 256, 3);
  }
  // Upper residential Altbau windows
  for (let wy = 24; wy < 410; wy += 56) {
    for (let wx = 18; wx < 236; wx += 48) {
      const lit = rWin();
      if (lit > 0.52) {
        winCtx.fillStyle = lit > 0.8 ? '#ffe7a6' : '#ffb85e';
      } else if (lit > 0.36) {
        winCtx.fillStyle = '#6c80a6';
      } else {
        winCtx.fillStyle = '#181622';
      }
      winCtx.fillRect(wx, wy, 30, 38);
      // Window frame cross + sill
      winCtx.fillStyle = '#26202e';
      winCtx.fillRect(wx + 14, wy, 2, 38);
      winCtx.fillRect(wx, wy + 18, 30, 2);
      winCtx.fillStyle = '#4a4358';
      winCtx.fillRect(wx - 2, wy + 38, 34, 4);
    }
  }
  // Ground-floor warm glowing Berlin café / shopfront arcades
  winCtx.fillStyle = '#201c28';
  winCtx.fillRect(0, 424, 256, 88);
  for (let sx = 12; sx < 240; sx += 80) {
    winCtx.fillStyle = rWin() > 0.2 ? '#ffcb74' : '#e6a055';
    winCtx.fillRect(sx, 444, 62, 54);
    winCtx.fillStyle = '#282230';
    winCtx.fillRect(sx + 30, 444, 3, 54);
    // Striped cafe awning hint above window
    winCtx.fillStyle = sx % 160 === 12 ? '#8f2e2e' : '#1f5946';
    winCtx.fillRect(sx - 3, 434, 68, 12);
  }
  const buildingWindows = track(finalizeTexture(winC, aniso, true));

  // --- 8. FROZEN WOOD CRATE ---
  const [crC, crCtx] = makeCanvas(256, 256);
  crCtx.fillStyle = '#8b5a34';
  crCtx.fillRect(0, 0, 256, 256);
  crCtx.fillStyle = '#734828';
  for (let y = 0; y < 256; y += 32) {
    crCtx.fillRect(0, y, 256, 3);
  }
  crCtx.strokeStyle = '#5c361a';
  crCtx.lineWidth = 22;
  crCtx.strokeRect(11, 11, 234, 234);
  crCtx.beginPath();
  crCtx.moveTo(16, 16);
  crCtx.lineTo(240, 240);
  crCtx.moveTo(240, 16);
  crCtx.lineTo(16, 240);
  crCtx.stroke();
  crCtx.fillStyle = '#ff6a2b';
  crCtx.fillRect(0, 114, 256, 28);
  const frostG = crCtx.createLinearGradient(0, 0, 0, 72);
  frostG.addColorStop(0, 'rgba(232, 252, 255, 0.92)');
  frostG.addColorStop(1, 'rgba(232, 252, 255, 0)');
  crCtx.fillStyle = frostG;
  crCtx.fillRect(0, 0, 256, 72);
  const crateWood = track(finalizeTexture(crC, aniso, true));

  // --- 9. SOFT CONTACT SHADOW ---
  const [shC, shCtx] = makeCanvas(128, 128);
  const sg = shCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  sg.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  sg.addColorStop(0.55, 'rgba(0, 0, 0, 0.25)');
  sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
  shCtx.fillStyle = sg;
  shCtx.fillRect(0, 0, 128, 128);
  const shadowBlob = track(finalizeTexture(shC, aniso, true));
  shadowBlob.wrapS = THREE.ClampToEdgeWrapping;
  shadowBlob.wrapT = THREE.ClampToEdgeWrapping;

  // --- 10. SOFT GLOW PARTICLE ---
  const [ptC, ptCtx] = makeCanvas(64, 64);
  const pg = ptCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  pg.addColorStop(0, 'rgba(255, 255, 255, 1)');
  pg.addColorStop(0.35, 'rgba(255, 255, 255, 0.72)');
  pg.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ptCtx.fillStyle = pg;
  ptCtx.fillRect(0, 0, 64, 64);
  const particleGlow = track(finalizeTexture(ptC, aniso, true));
  particleGlow.wrapS = THREE.ClampToEdgeWrapping;
  particleGlow.wrapT = THREE.ClampToEdgeWrapping;

  // --- 11. BERLIN STREET SIGN ("Unter den Linden") ---
  const [stC, stCtx] = makeCanvas(512, 128);
  stCtx.fillStyle = '#0f5c3e';
  stCtx.fillRect(0, 0, 512, 128);
  stCtx.strokeStyle = '#f4f4f0';
  stCtx.lineWidth = 8;
  stCtx.strokeRect(8, 8, 496, 112);
  stCtx.fillStyle = '#f4f4f0';
  stCtx.font = 'bold 46px sans-serif';
  stCtx.textAlign = 'center';
  stCtx.textBaseline = 'middle';
  stCtx.fillText('Unter den Linden', 256, 66);
  const berlinStreetSign = track(finalizeTexture(stC, aniso, true));
  berlinStreetSign.wrapS = THREE.ClampToEdgeWrapping;
  berlinStreetSign.wrapT = THREE.ClampToEdgeWrapping;

  // --- 12. WARM STREETLAMP GROUND POOL ---
  const [lpC, lpCtx] = makeCanvas(128, 128);
  const lpg = lpCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  lpg.addColorStop(0, 'rgba(255, 215, 130, 0.56)');
  lpg.addColorStop(0.45, 'rgba(255, 185, 90, 0.24)');
  lpg.addColorStop(1, 'rgba(255, 165, 65, 0)');
  lpCtx.fillStyle = lpg;
  lpCtx.fillRect(0, 0, 128, 128);
  const lampPool = track(finalizeTexture(lpC, aniso, true));
  lampPool.wrapS = THREE.ClampToEdgeWrapping;
  lampPool.wrapT = THREE.ClampToEdgeWrapping;

  // --- 13. MEXICO CITY TERRACOTTA COBBLESTONE BOULEVARD ---
  const [mxC, mxCtx] = makeCanvas(512, 512);
  const [mxBC, mxBCtx] = makeCanvas(512, 512);
  mxCtx.fillStyle = '#2d1c19'; // deep basalt mortar grout for crisp readability
  mxCtx.fillRect(0, 0, 512, 512);
  mxBCtx.fillStyle = '#242424';
  mxBCtx.fillRect(0, 0, 512, 512);
  const rMx = seededRand(505);
  for (let row = 0; row < 10; row++) {
    const y = row * 51.2;
    const off = (row % 2) * 32;
    for (let col = -1; col < 9; col++) {
      const x = col * 64 + off + 4;
      const w = 56;
      const h = 44;
      const warmShift = rMx();
      const r = Math.floor(warmShift > 0.45 ? 122 + rMx() * 24 : 96 + rMx() * 20);
      const g = Math.floor(warmShift > 0.45 ? 68 + rMx() * 14 : 60 + rMx() * 14);
      const b = Math.floor(warmShift > 0.45 ? 54 + rMx() * 12 : 52 + rMx() * 12);
      mxCtx.fillStyle = `rgb(${r},${g},${b})`;
      mxCtx.fillRect(x, y + 3.5, w, h);
      // Warm bevel lip
      mxCtx.fillStyle = 'rgba(255, 224, 178, 0.14)';
      mxCtx.fillRect(x, y + 3.5, w, 4);
      mxCtx.fillStyle = 'rgba(18, 8, 6, 0.35)';
      mxCtx.fillRect(x, y + 3.5 + h - 4, w, 4);
      const bv = 165 + Math.floor(rMx() * 65);
      mxBCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      mxBCtx.fillRect(x, y + 3.5, w, h);
    }
  }
  // Vibrant Talavera turquoise & marigold outer trim strips for instant track readability
  mxCtx.fillStyle = '#0f8b8d';
  mxCtx.fillRect(0, 0, 32, 512);
  mxCtx.fillRect(480, 0, 32, 512);
  mxCtx.fillStyle = '#ffbe2e';
  mxCtx.fillRect(32, 0, 14, 512);
  mxCtx.fillRect(466, 0, 14, 512);
  mxCtx.fillStyle = '#f5ede0';
  for (let y = 0; y < 512; y += 32) {
    mxCtx.beginPath();
    mxCtx.moveTo(16, y + 6);
    mxCtx.lineTo(25, y + 16);
    mxCtx.lineTo(16, y + 26);
    mxCtx.lineTo(7, y + 16);
    mxCtx.closePath();
    mxCtx.fill();
    mxCtx.beginPath();
    mxCtx.moveTo(496, y + 6);
    mxCtx.lineTo(505, y + 16);
    mxCtx.lineTo(496, y + 26);
    mxCtx.lineTo(487, y + 16);
    mxCtx.closePath();
    mxCtx.fill();
  }
  // Subtle marigold center guide dashes
  mxCtx.fillStyle = 'rgba(255, 200, 68, 0.72)';
  for (let y = 20; y < 512; y += 128) {
    mxCtx.fillRect(249, y, 14, 62);
  }
  const mexicoRoad = track(finalizeTexture(mxC, aniso, true));
  const mexicoBump = track(finalizeTexture(mxBC, aniso, false));

  // --- 13b. MEXICO CITY PLAZA SIDEWALK TILES ---
  const [mxbC, mxbCtx] = makeCanvas(512, 512);
  const [mxbBC, mxbBCtx] = makeCanvas(512, 512);
  mxbCtx.fillStyle = '#472822';
  mxbCtx.fillRect(0, 0, 512, 512);
  mxbBCtx.fillStyle = '#404040';
  mxbBCtx.fillRect(0, 0, 512, 512);
  const rMxb = seededRand(519);
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const tx = c * 64 + 3;
      const ty = r * 64 + 3;
      const checker = (r + c) % 2 === 0;
      mxbCtx.fillStyle = checker
        ? `rgb(${182 + Math.floor(rMxb() * 18)}, ${112 + Math.floor(rMxb() * 14)}, ${82 + Math.floor(rMxb() * 10)})`
        : `rgb(${156 + Math.floor(rMxb() * 18)}, ${90 + Math.floor(rMxb() * 14)}, ${68 + Math.floor(rMxb() * 10)})`;
      mxbCtx.fillRect(tx, ty, 58, 58);
      mxbBCtx.fillStyle = '#c8c8c8';
      mxbBCtx.fillRect(tx, ty, 58, 58);
    }
  }
  const mexicoBank = track(finalizeTexture(mxbC, aniso, true, 3, 1));
  const mexicoBankBump = track(finalizeTexture(mxbBC, aniso, false, 3, 1));

  // --- 14. MEXICO CITY COLONIAL FACADE (neutral bright stucco tinted per building!) ---
  const [mxfC, mxfCtx] = makeCanvas(256, 512);
  mxfCtx.fillStyle = '#f2eadf';
  mxfCtx.fillRect(0, 0, 256, 512);
  // Subtle stucco grain
  const rMxf = seededRand(533);
  for (let i = 0; i < 650; i++) {
    mxfCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(60,30,20,0.08)';
    mxfCtx.fillRect(rMxf() * 256, rMxf() * 512, 6 + rMxf() * 14, 4 + rMxf() * 10);
  }
  // Ornate cream cornice bands
  for (let by = 18; by < 420; by += 130) {
    mxfCtx.fillStyle = '#ffffff';
    mxfCtx.fillRect(0, by, 256, 12);
    mxfCtx.fillStyle = 'rgba(0,0,0,0.14)';
    mxfCtx.fillRect(0, by + 12, 256, 5);
  }
  // Upper shuttered colonial windows + wrought-iron balconies
  for (const wy of [64, 198]) {
    for (const wx of [34, 146]) {
      mxfCtx.fillStyle = '#ffffff';
      mxfCtx.fillRect(wx - 8, wy - 8, 92, 102);
      mxfCtx.fillStyle = rMxf() > 0.25 ? '#ffca6b' : '#4a3040';
      mxfCtx.fillRect(wx, wy, 76, 86);
      // Crossed window muntins
      mxfCtx.fillStyle = '#3b241d';
      mxfCtx.fillRect(wx + 36, wy, 4, 86);
      mxfCtx.fillRect(wx, wy + 40, 76, 4);
      // Wrought-iron Juliet balcony rail
      mxfCtx.fillStyle = '#1f181c';
      mxfCtx.fillRect(wx - 10, wy + 68, 96, 5);
      mxfCtx.fillRect(wx - 10, wy + 86, 96, 5);
      for (let bx = wx - 6; bx <= wx + 82; bx += 14) {
        mxfCtx.fillRect(bx, wy + 68, 3, 20);
      }
    }
  }
  // Ground-floor glowing taquería / café arch openings
  mxfCtx.fillStyle = '#3d241d';
  mxfCtx.fillRect(0, 358, 256, 154);
  for (const ax of [18, 138]) {
    mxfCtx.fillStyle = '#ffd37d';
    mxfCtx.beginPath();
    mxfCtx.arc(ax + 48, 412, 48, Math.PI, 0);
    mxfCtx.lineTo(ax + 96, 512);
    mxfCtx.lineTo(ax, 512);
    mxfCtx.closePath();
    mxfCtx.fill();
    mxfCtx.fillStyle = '#4a261e';
    mxfCtx.fillRect(ax + 46, 364, 4, 148);
  }
  const mexicoFacade = track(finalizeTexture(mxfC, aniso, true));

  // --- 15. GLOWING TAQUERÍA SIGNS ("TACOS", "SALSA", "BURRITOS") ---
  const makeFoodSign = (text: string, bg: string, border: string, glow: string) => {
    const [sc, sctx] = makeCanvas(512, 160);
    sctx.fillStyle = bg;
    sctx.fillRect(0, 0, 512, 160);
    sctx.strokeStyle = border;
    sctx.lineWidth = 14;
    sctx.strokeRect(10, 10, 492, 140);
    sctx.strokeStyle = '#fff5d6';
    sctx.lineWidth = 4;
    sctx.strokeRect(24, 24, 464, 112);
    sctx.fillStyle = glow;
    sctx.font = 'bold 84px sans-serif';
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';
    sctx.fillText(text, 256, 84);
    const tex = track(finalizeTexture(sc, aniso, true));
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  };
  const mexicoSignTacos = makeFoodSign('TACOS', '#30101e', '#ffbe2e', '#ffe985');
  const mexicoSignSalsa = makeFoodSign('SALSA', '#240f19', '#38e89e', '#ff546f');
  const mexicoSignBurritos = makeFoodSign('BURRITOS', '#14262e', '#ff5e97', '#ffd166');

  // --- 16. FESTIVE PAPEL PICADO PENNANT BANNER (transparent scalloped cutout flags!) ---
  const [ppC, ppCtx] = makeCanvas(512, 128);
  ppCtx.clearRect(0, 0, 512, 128);
  // String across top
  ppCtx.strokeStyle = '#fff5e0';
  ppCtx.lineWidth = 5;
  ppCtx.beginPath();
  ppCtx.moveTo(0, 10);
  ppCtx.quadraticCurveTo(256, 26, 512, 10);
  ppCtx.stroke();
  const ppColors = ['#ff2e7a', '#ffb703', '#00c4b4', '#8ce038', '#ff642e', '#a33bff'];
  for (let i = 0; i < 6; i++) {
    const fx = i * 84 + 8;
    const fy = 14 + Math.sin((i + 0.5) / 6 * Math.PI) * 7;
    const fw = 72;
    const fh = 88;
    ppCtx.fillStyle = ppColors[i];
    ppCtx.fillRect(fx, fy, fw, fh);
    // Scalloped bottom cutout edge
    ppCtx.globalCompositeOperation = 'destination-out';
    for (let sx = fx + 9; sx < fx + fw; sx += 18) {
      ppCtx.beginPath();
      ppCtx.arc(sx, fy + fh, 7, 0, Math.PI * 2);
      ppCtx.fill();
    }
    // Traditional diamond / star cutout perforations
    ppCtx.beginPath();
    ppCtx.moveTo(fx + fw * 0.5, fy + 20);
    ppCtx.lineTo(fx + fw * 0.5 + 14, fy + 40);
    ppCtx.lineTo(fx + fw * 0.5, fy + 60);
    ppCtx.lineTo(fx + fw * 0.5 - 14, fy + 40);
    ppCtx.closePath();
    ppCtx.fill();
    ppCtx.beginPath();
    ppCtx.arc(fx + 14, fy + 24, 5, 0, Math.PI * 2);
    ppCtx.arc(fx + fw - 14, fy + 24, 5, 0, Math.PI * 2);
    ppCtx.fill();
    ppCtx.globalCompositeOperation = 'source-over';
  }
  const papelPicado = track(finalizeTexture(ppC, aniso, true));
  papelPicado.wrapS = THREE.ClampToEdgeWrapping;
  papelPicado.wrapT = THREE.ClampToEdgeWrapping;

  // --- 17. STRIPED TAQUERÍA AWNING ---
  const [awC, awCtx] = makeCanvas(256, 256);
  for (let i = 0; i < 8; i++) {
    awCtx.fillStyle = i % 2 === 0 ? '#d9263e' : '#fff5e6';
    awCtx.fillRect(i * 32, 0, 32, 256);
  }
  awCtx.fillStyle = '#ffbe2e';
  awCtx.fillRect(0, 232, 256, 24);
  const awningStripe = track(finalizeTexture(awC, aniso, true));

  // --- 18. GIANT WRAPPED BURRITO FOIL & TORTILLA TEXTURE ---
  const [buC, buCtx] = makeCanvas(256, 256);
  buCtx.fillStyle = '#f2d3a0';
  buCtx.fillRect(0, 0, 256, 256);
  // Subtle toasted tortilla spots
  const rBu = seededRand(881);
  for (let i = 0; i < 40; i++) {
    buCtx.fillStyle = 'rgba(145, 86, 32, 0.25)';
    buCtx.beginPath();
    buCtx.ellipse(rBu() * 256, rBu() * 120, 8 + rBu() * 16, 4 + rBu() * 9, rBu(), 0, Math.PI * 2);
    buCtx.fill();
  }
  // Foil wrapper on lower half + festive salsa belly band!
  const foilG = buCtx.createLinearGradient(0, 128, 256, 256);
  foilG.addColorStop(0, '#cfd8e3');
  foilG.addColorStop(0.5, '#f7fbff');
  foilG.addColorStop(1, '#98a6b8');
  buCtx.fillStyle = foilG;
  buCtx.fillRect(0, 126, 256, 130);
  buCtx.fillStyle = '#d9283f';
  buCtx.fillRect(0, 118, 256, 16);
  buCtx.fillStyle = '#2ecc71';
  buCtx.fillRect(0, 134, 256, 10);
  const burritoWrap = track(finalizeTexture(buC, aniso, true));

  // --- 19. ANIME TOKYO WET REFLECTIVE ASPHALT ROAD (diffuse + emissive neon puddles + roughness!) ---
  const [tkC, tkCtx] = makeCanvas(512, 512);
  const [tkEC, tkECtx] = makeCanvas(512, 512);
  const [tkRC, tkRCtx] = makeCanvas(512, 512);
  const [tkBC, tkBCtx] = makeCanvas(512, 512);

  tkCtx.fillStyle = '#121320';
  tkCtx.fillRect(0, 0, 512, 512);
  tkECtx.fillStyle = '#000000';
  tkECtx.fillRect(0, 0, 512, 512);
  tkRCtx.fillStyle = '#787878'; // Damp asphalt baseline
  tkRCtx.fillRect(0, 0, 512, 512);
  tkBCtx.fillStyle = '#808080';
  tkBCtx.fillRect(0, 0, 512, 512);

  const rTk = seededRand(909);
  // Subtle wet asphalt micro-grain
  for (let i = 0; i < 4200; i++) {
    const x = rTk() * 512;
    const y = rTk() * 512;
    const s = 1 + rTk() * 2.2;
    const v = 16 + Math.floor(rTk() * 32);
    tkCtx.fillStyle = `rgb(${v}, ${v + 2}, ${v + 12})`;
    tkCtx.fillRect(x, y, s, s);
    const bv = 104 + Math.floor(rTk() * 68);
    tkBCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    tkBCtx.fillRect(x, y, s, s);
  }

  // Mirror-slick rain puddles reflecting vertical neon magenta & cyan streaks!
  for (let i = 0; i < 20; i++) {
    const px = 48 + rTk() * 416;
    const py = rTk() * 512;
    const rx = 28 + rTk() * 52;
    const ry = 42 + rTk() * 88;
    const isCyan = px < 256 ? rTk() > 0.35 : rTk() > 0.65;

    // Glossy puddle smoothness in roughness map (very dark = mirror-smooth!)
    const rg = tkRCtx.createRadialGradient(px, py, 4, px, py, Math.max(rx, ry));
    rg.addColorStop(0, '#0a0a0a');
    rg.addColorStop(0.65, '#1c1c1c');
    rg.addColorStop(1, 'rgba(120,120,120,0)');
    tkRCtx.fillStyle = rg;
    tkRCtx.beginPath();
    tkRCtx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    tkRCtx.fill();

    // Neon specular shimmer streak inside wet puddle!
    const eg = tkECtx.createRadialGradient(px, py, 2, px, py, ry * 0.92);
    if (isCyan) {
      eg.addColorStop(0, 'rgba(0, 240, 255, 0.55)');
      eg.addColorStop(0.48, 'rgba(0, 140, 255, 0.24)');
      eg.addColorStop(1, 'rgba(0, 80, 180, 0)');
    } else {
      eg.addColorStop(0, 'rgba(255, 42, 150, 0.52)');
      eg.addColorStop(0.48, 'rgba(190, 24, 185, 0.22)');
      eg.addColorStop(1, 'rgba(120, 0, 130, 0)');
    }
    tkECtx.fillStyle = eg;
    tkECtx.beginPath();
    tkECtx.ellipse(px, py, rx * 0.68, ry * 0.95, 0, 0, Math.PI * 2);
    tkECtx.fill();

    // Subtle rain reflection ripple highlight on base color too
    tkCtx.fillStyle = isCyan ? 'rgba(30, 150, 210, 0.16)' : 'rgba(205, 50, 140, 0.14)';
    tkCtx.beginPath();
    tkCtx.ellipse(px, py, rx * 0.65, ry * 0.85, 0, 0, Math.PI * 2);
    tkCtx.fill();
  }

  // Crisp glowing neon curb lane strips (cyan left, magenta right) + white/cyan center dashed line!
  tkCtx.fillStyle = '#00eaff';
  tkCtx.fillRect(14, 0, 14, 512);
  tkECtx.fillStyle = '#00e5ff';
  tkECtx.fillRect(16, 0, 10, 512);

  tkCtx.fillStyle = '#ff2e93';
  tkCtx.fillRect(484, 0, 14, 512);
  tkECtx.fillStyle = '#ff2e93';
  tkECtx.fillRect(486, 0, 10, 512);

  // Subtle dashed inner lane lines
  tkCtx.fillStyle = 'rgba(210, 245, 255, 0.9)';
  tkECtx.fillStyle = 'rgba(165, 238, 255, 0.72)';
  for (let y = 24; y < 512; y += 128) {
    tkCtx.fillRect(250, y, 12, 68);
    tkECtx.fillRect(250, y, 12, 68);
  }
  const tokyoRoad = track(finalizeTexture(tkC, aniso, true));
  const tokyoRoadEmissive = track(finalizeTexture(tkEC, aniso, true));
  const tokyoRoadRoughness = track(finalizeTexture(tkRC, aniso, false));
  const tokyoBump = track(finalizeTexture(tkBC, aniso, false));

  // --- 19b. TOKYO WET NEON SIDEWALK ---
  const [tkbC, tkbCtx] = makeCanvas(512, 512);
  tkbCtx.fillStyle = '#1b192c';
  tkbCtx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const tx = c * 64 + 3;
      const ty = r * 64 + 3;
      const shade = 30 + ((r + c) % 2) * 8;
      tkbCtx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 22})`;
      tkbCtx.fillRect(tx, ty, 58, 58);
      tkbCtx.fillStyle = 'rgba(120, 200, 255, 0.08)';
      tkbCtx.fillRect(tx, ty, 58, 3);
    }
  }
  // Classic Japanese yellow tactile paving strip near edge
  tkbCtx.fillStyle = '#e6c229';
  tkbCtx.fillRect(18, 0, 20, 512);
  const tokyoBank = track(finalizeTexture(tkbC, aniso, true, 3, 1));

  // --- 20. ANIME TOKYO SKYSCRAPER WINDOW GRID ---
  const [tsC, tsCtx] = makeCanvas(256, 512);
  tsCtx.fillStyle = '#0c0d1f';
  tsCtx.fillRect(0, 0, 256, 512);
  const rTs = seededRand(921);
  // Subtle metallic floor dividers
  for (let fy = 0; fy < 512; fy += 24) {
    tsCtx.fillStyle = '#181b36';
    tsCtx.fillRect(0, fy, 256, 4);
  }
  const winPalette = ['#00f0ff', '#ff47a3', '#ffd166', '#6fa8ff', '#fff4d9', '#8b5cff'];
  for (let fy = 6; fy < 498; fy += 24) {
    const floorLit = rTs() > 0.2;
    for (let fx = 8; fx < 244; fx += 20) {
      if (floorLit && rTs() > 0.34) {
        const col = winPalette[Math.floor(rTs() * winPalette.length)];
        tsCtx.fillStyle = col;
        tsCtx.globalAlpha = 0.65 + rTs() * 0.35;
        tsCtx.fillRect(fx, fy, 14, 15);
        tsCtx.globalAlpha = 1;
      } else {
        tsCtx.fillStyle = '#14172f';
        tsCtx.fillRect(fx, fy, 14, 15);
      }
    }
  }
  // Glowing neon horizontal accent trim strip across mid & top building!
  tsCtx.fillStyle = '#ff2e93';
  tsCtx.fillRect(0, 12, 256, 6);
  tsCtx.fillStyle = '#00f0ff';
  tsCtx.fillRect(0, 444, 256, 8);
  const tokyoSkyscraper = track(finalizeTexture(tsC, aniso, true));

  // --- 21. VERTICAL JAPANESE NEON BILLBOARDS ---
  const makeVertBillboard = (chars: string[], bg: string, border: string, textCol: string, subGlow: string) => {
    const [bc, bctx] = makeCanvas(160, 512);
    bctx.fillStyle = bg;
    bctx.fillRect(0, 0, 160, 512);
    bctx.strokeStyle = border;
    bctx.lineWidth = 14;
    bctx.strokeRect(10, 10, 140, 492);
    bctx.strokeStyle = subGlow;
    bctx.lineWidth = 4;
    bctx.strokeRect(22, 22, 116, 468);
    bctx.fillStyle = textCol;
    bctx.textAlign = 'center';
    bctx.textBaseline = 'middle';
    const step = 410 / chars.length;
    chars.forEach((ch, idx) => {
      const cy = 78 + idx * step;
      // Crisp geometric glowing bar fallback around glyph
      bctx.font = `bold ${Math.min(76, Math.floor(step * 0.78))}px sans-serif`;
      bctx.fillText(ch, 80, cy);
    });
    const tex = track(finalizeTexture(bc, aniso, true));
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  };
  const tokyoBillboardPink = makeVertBillboard(['東', '京', 'ネ', 'オ', 'ン'], '#24061c', '#ff2e93', '#fff0fa', '#00f0ff');
  const tokyoBillboardCyan = makeVertBillboard(['ラ', '｜', 'メ', 'ン'], '#041a26', '#00f0ff', '#e8ffff', '#ff4fa3');
  const tokyoBillboardAmber = makeVertBillboard(['新', '宿', '街', '道'], '#241404', '#ffbe2e', '#fff7cc', '#ff4275');
  const tokyoBillboardBlue = makeVertBillboard(['ア', 'ニ', 'メ', '★'], '#0b1033', '#5271ff', '#e0f4ff', '#ff4fa3');

  // --- 22. TOKYO GLOWING YELLOW-AND-BLACK CONSTRUCTION BARRICADE STRIPE ---
  const [thC, thCtx] = makeCanvas(256, 64);
  thCtx.fillStyle = '#ffe11a';
  thCtx.fillRect(0, 0, 256, 64);
  thCtx.fillStyle = '#11121a';
  for (let x = -64; x < 320; x += 64) {
    thCtx.beginPath();
    thCtx.moveTo(x, 64);
    thCtx.lineTo(x + 32, 64);
    thCtx.lineTo(x + 64, 0);
    thCtx.lineTo(x + 32, 0);
    thCtx.closePath();
    thCtx.fill();
  }
  const tokyoHazard = track(finalizeTexture(thC, aniso, true));

  // --- 23. GLOWING TOKYO VENDING MACHINE FRONT ---
  const [vmC, vmCtx] = makeCanvas(256, 512);
  vmCtx.fillStyle = '#f2f7ff';
  vmCtx.fillRect(0, 0, 256, 512);
  vmCtx.fillStyle = '#ff2965';
  vmCtx.fillRect(0, 0, 256, 74);
  vmCtx.fillStyle = '#ffffff';
  vmCtx.font = 'bold 34px sans-serif';
  vmCtx.textAlign = 'center';
  vmCtx.fillText('DRINKS', 128, 48);
  // Glowing blue display bay with colorful cans/bottles!
  vmCtx.fillStyle = '#0d2240';
  vmCtx.fillRect(18, 92, 220, 244);
  const canColors = ['#00e5ff', '#ff3b78', '#ffd166', '#4ce67d', '#ffffff', '#ff7b2e'];
  for (let row = 0; row < 3; row++) {
    const ry = 108 + row * 74;
    vmCtx.fillStyle = '#1c3e6e';
    vmCtx.fillRect(24, ry + 54, 208, 8);
    for (let col = 0; col < 5; col++) {
      const cx = 32 + col * 40;
      vmCtx.fillStyle = canColors[(row * 5 + col) % canColors.length];
      vmCtx.fillRect(cx, ry + 8, 28, 44);
      vmCtx.fillStyle = '#ffffff';
      vmCtx.fillRect(cx, ry + 20, 28, 8);
    }
  }
  // Glowing cyan dispenser slot & coin panel
  vmCtx.fillStyle = '#151824';
  vmCtx.fillRect(26, 368, 204, 96);
  vmCtx.fillStyle = '#00f0ff';
  vmCtx.fillRect(160, 344, 62, 16);
  const tokyoVending = track(finalizeTexture(vmC, aniso, true));
  tokyoVending.wrapS = THREE.ClampToEdgeWrapping;
  tokyoVending.wrapT = THREE.ClampToEdgeWrapping;

  // --- 24. GLOWING CHOCHIN PAPER LANTERN ---
  const [lnC, lnCtx] = makeCanvas(256, 256);
  const lnGrad = lnCtx.createLinearGradient(0, 0, 0, 256);
  lnGrad.addColorStop(0, '#ff334b');
  lnGrad.addColorStop(0.5, '#ff8f52');
  lnGrad.addColorStop(1, '#ff334b');
  lnCtx.fillStyle = lnGrad;
  lnCtx.fillRect(0, 0, 256, 256);
  lnCtx.strokeStyle = 'rgba(40, 8, 12, 0.35)';
  lnCtx.lineWidth = 4;
  for (let y = 26; y < 240; y += 28) {
    lnCtx.beginPath();
    lnCtx.moveTo(0, y);
    lnCtx.lineTo(256, y);
    lnCtx.stroke();
  }
  lnCtx.fillStyle = '#1a080c';
  lnCtx.font = 'bold 88px sans-serif';
  lnCtx.textAlign = 'center';
  lnCtx.textBaseline = 'middle';
  lnCtx.fillText('祭', 128, 128);
  const tokyoLantern = track(finalizeTexture(lnC, aniso, true));

  // --- 25. TRANSLUCENT SAKURA CHERRY BLOSSOM PETAL ---
  const [skC, skCtx] = makeCanvas(128, 128);
  skCtx.clearRect(0, 0, 128, 128);
  const skGrad = skCtx.createRadialGradient(64, 70, 6, 64, 64, 52);
  skGrad.addColorStop(0, 'rgba(255, 232, 244, 1)');
  skGrad.addColorStop(0.55, 'rgba(255, 162, 206, 0.96)');
  skGrad.addColorStop(1, 'rgba(255, 108, 178, 0.0)');
  skCtx.fillStyle = skGrad;
  skCtx.beginPath();
  skCtx.moveTo(64, 114);
  skCtx.bezierCurveTo(18, 92, 16, 24, 54, 18);
  skCtx.lineTo(64, 34);
  skCtx.lineTo(74, 18);
  skCtx.bezierCurveTo(112, 24, 110, 92, 64, 114);
  skCtx.closePath();
  skCtx.fill();
  const sakuraPetal = track(finalizeTexture(skC, aniso, true));
  sakuraPetal.wrapS = THREE.ClampToEdgeWrapping;
  sakuraPetal.wrapT = THREE.ClampToEdgeWrapping;

  // --- 26. VENICE WEATHERED WARM-STONE PROMENADE (masegni slabs + Istrian white marble curbs!) ---
  const [vrC, vrCtx] = makeCanvas(512, 512);
  const [vrBC, vrBCtx] = makeCanvas(512, 512);
  vrCtx.fillStyle = '#756654'; // warm weathered mortar joints
  vrCtx.fillRect(0, 0, 512, 512);
  vrBCtx.fillStyle = '#404040';
  vrBCtx.fillRect(0, 0, 512, 512);
  const rVr = seededRand(1201);
  for (let row = 0; row < 8; row++) {
    const y = row * 64;
    const off = (row % 2) * 38;
    for (let col = -1; col < 8; col++) {
      const x = col * 76 + off + 4;
      const w = 69;
      const h = 56;
      const shade = 192 + Math.floor(rVr() * 34);
      const warm = Math.floor(rVr() * 16);
      vrCtx.fillStyle = `rgb(${shade}, ${shade - 16 - warm * 0.3}, ${shade - 40 - warm * 0.5})`;
      vrCtx.fillRect(x, y + 4, w, h);
      // Warm sunlit top bevel
      vrCtx.fillStyle = 'rgba(255, 245, 224, 0.25)';
      vrCtx.fillRect(x, y + 4, w, 5);
      vrCtx.fillStyle = 'rgba(65, 48, 30, 0.22)';
      vrCtx.fillRect(x, y + 4 + h - 5, w, 5);
      const bv = 175 + Math.floor(rVr() * 58);
      vrBCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      vrBCtx.fillRect(x, y + 4, w, h);
    }
  }
  // Crisp light Istrian marble outer curbs framing the promenade above the canals
  vrCtx.fillStyle = '#f2eadc';
  vrCtx.fillRect(0, 0, 32, 512);
  vrCtx.fillRect(480, 0, 32, 512);
  vrCtx.fillStyle = '#24a89e';
  vrCtx.fillRect(32, 0, 8, 512);
  vrCtx.fillRect(472, 0, 8, 512);
  vrCtx.fillStyle = 'rgba(245, 232, 200, 0.55)';
  for (let y = 16; y < 512; y += 96) {
    vrCtx.fillRect(250, y, 12, 48);
  }
  const veniceRoad = track(finalizeTexture(vrC, aniso, true));
  const veniceBump = track(finalizeTexture(vrBC, aniso, false));

  // --- 27. VENICE TURQUOISE-EMERALD CANAL WATER & RIPPLE NORMAL/BUMP ---
  const [vwC, vwCtx] = makeCanvas(512, 512);
  const [vwBC, vwBCtx] = makeCanvas(512, 512);
  const vwGrad = vwCtx.createLinearGradient(0, 0, 512, 512);
  vwGrad.addColorStop(0, '#0e6f6e');
  vwGrad.addColorStop(0.5, '#198f88');
  vwGrad.addColorStop(1, '#0c6064');
  vwCtx.fillStyle = vwGrad;
  vwCtx.fillRect(0, 0, 512, 512);
  vwBCtx.fillStyle = '#808080';
  vwBCtx.fillRect(0, 0, 512, 512);
  const rVw = seededRand(1217);
  for (let i = 0; i < 160; i++) {
    const x = rVw() * 512;
    const y = rVw() * 512;
    const rw = 26 + rVw() * 68;
    const rh = 6 + rVw() * 14;
    const glint = rVw() > 0.72;
    vwCtx.fillStyle = glint ? 'rgba(255, 224, 150, 0.28)' : 'rgba(95, 225, 212, 0.16)';
    vwCtx.beginPath();
    vwCtx.ellipse(x, y, rw * 0.5, rh * 0.5, 0, 0, Math.PI * 2);
    vwCtx.fill();
    vwBCtx.fillStyle = i % 2 === 0 ? 'rgba(225,225,225,0.52)' : 'rgba(40,40,40,0.48)';
    vwBCtx.beginPath();
    vwBCtx.ellipse(x, y, rw * 0.5, rh * 0.5, 0, 0, Math.PI * 2);
    vwBCtx.fill();
  }
  const veniceWater = track(finalizeTexture(vwC, aniso, true, 3, 2));
  const veniceWaterBump = track(finalizeTexture(vwBC, aniso, false, 3, 2));

  // --- 28. VENETIAN PALAZZO FACADE (neutral stucco tinted across pastel ochre/terracotta/rose/cream/sage!) ---
  const [vfC, vfCtx] = makeCanvas(256, 512);
  vfCtx.fillStyle = '#f2ece1';
  vfCtx.fillRect(0, 0, 256, 512);
  const rVf = seededRand(1229);
  // Subtle aged plaster patches
  for (let i = 0; i < 420; i++) {
    vfCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(80,55,40,0.08)';
    vfCtx.fillRect(rVf() * 256, rVf() * 512, 8 + rVf() * 18, 6 + rVf() * 16);
  }
  // White Istrian marble string courses between stories
  for (const by of [18, 174, 336]) {
    vfCtx.fillStyle = '#f7f2e8';
    vfCtx.fillRect(0, by, 256, 12);
    vfCtx.fillStyle = 'rgba(0,0,0,0.12)';
    vfCtx.fillRect(0, by + 12, 256, 4);
  }
  // Arched Gothic-Venetian windows + wooden green/dark shutters
  for (const wy of [48, 206]) {
    for (const wx of [34, 148]) {
      // Wooden shutters flanking window
      vfCtx.fillStyle = '#2d4f3d';
      vfCtx.fillRect(wx - 22, wy + 18, 20, 82);
      vfCtx.fillRect(wx + 76, wy + 18, 20, 82);
      // Marble arched window surround
      vfCtx.fillStyle = '#faf5ea';
      vfCtx.beginPath();
      vfCtx.arc(wx + 37, wy + 34, 41, Math.PI, 0);
      vfCtx.lineTo(wx + 78, wy + 102);
      vfCtx.lineTo(wx - 4, wy + 102);
      vfCtx.closePath();
      vfCtx.fill();
      // Warm sunlit window pane interior
      vfCtx.fillStyle = rVf() > 0.35 ? '#ffd480' : '#40485e';
      vfCtx.beginPath();
      vfCtx.arc(wx + 37, wy + 34, 33, Math.PI, 0);
      vfCtx.lineTo(wx + 70, wy + 96);
      vfCtx.lineTo(wx + 4, wy + 96);
      vfCtx.closePath();
      vfCtx.fill();
      // Wrought-iron balcony railing bar
      vfCtx.fillStyle = '#1e1c24';
      vfCtx.fillRect(wx - 6, wy + 80, 86, 5);
      vfCtx.fillRect(wx - 6, wy + 98, 86, 5);
      for (let rx = wx; rx <= wx + 76; rx += 14) {
        vfCtx.fillRect(rx, wy + 80, 3, 20);
      }
    }
  }
  // Ground-floor arched canal doorway / cafe loggia
  vfCtx.fillStyle = '#33241e';
  vfCtx.fillRect(0, 360, 256, 152);
  for (const ax of [18, 138]) {
    vfCtx.fillStyle = '#ffcf80';
    vfCtx.beginPath();
    vfCtx.arc(ax + 48, 418, 46, Math.PI, 0);
    vfCtx.lineTo(ax + 94, 512);
    vfCtx.lineTo(ax + 2, 512);
    vfCtx.closePath();
    vfCtx.fill();
    vfCtx.fillStyle = '#3d281f';
    vfCtx.fillRect(ax + 45, 372, 6, 140);
  }
  const veniceFacade = track(finalizeTexture(vfC, aniso, true));

  // --- 29. PALI DA CASADA (spiral-striped Venetian mooring poles!) ---
  const makeBarberPole = (c1: string, c2: string) => {
    const [pc, pctx] = makeCanvas(128, 256);
    pctx.fillStyle = c2;
    pctx.fillRect(0, 0, 128, 256);
    pctx.fillStyle = c1;
    for (let y = -128; y < 384; y += 64) {
      pctx.beginPath();
      pctx.moveTo(0, y);
      pctx.lineTo(128, y + 64);
      pctx.lineTo(128, y + 96);
      pctx.lineTo(0, y + 32);
      pctx.closePath();
      pctx.fill();
    }
    return track(finalizeTexture(pc, aniso, true));
  };
  const venicePoleRed = makeBarberPole('#b8242e', '#f7f1e3');
  const venicePoleBlue = makeBarberPole('#1b4f8c', '#f7f1e3');
  const venicePoleGold = makeBarberPole('#d49a2a', '#263859');

  // --- 30. VENETIAN CAFE AWNING ---
  const [vaC, vaCtx] = makeCanvas(256, 256);
  for (let i = 0; i < 8; i++) {
    vaCtx.fillStyle = i % 2 === 0 ? '#a82436' : '#f7f0e1';
    vaCtx.fillRect(i * 32, 0, 32, 256);
  }
  vaCtx.fillStyle = '#e6b13c';
  vaCtx.fillRect(0, 234, 256, 22);
  const veniceAwning = track(finalizeTexture(vaC, aniso, true));

  return {
    iceRoad,
    iceBump,
    iceRoughness,
    iceBank,
    iceBankBump,
    jungleRoad,
    jungleBump,
    jungleBank,
    jungleBankBump,
    saharaRoad,
    saharaBump,
    saharaBank,
    saharaBankBump,
    berlinRoad,
    berlinBump,
    berlinSidewalk,
    berlinSidewalkBump,
    mexicoRoad,
    mexicoBump,
    mexicoBank,
    mexicoBankBump,
    mexicoFacade,
    mexicoSignTacos,
    mexicoSignSalsa,
    mexicoSignBurritos,
    papelPicado,
    awningStripe,
    burritoWrap,
    tokyoRoad,
    tokyoRoadEmissive,
    tokyoRoadRoughness,
    tokyoBump,
    tokyoBank,
    tokyoSkyscraper,
    tokyoBillboardPink,
    tokyoBillboardCyan,
    tokyoBillboardAmber,
    tokyoBillboardBlue,
    tokyoHazard,
    tokyoVending,
    tokyoLantern,
    sakuraPetal,
    veniceRoad,
    veniceBump,
    veniceWater,
    veniceWaterBump,
    veniceFacade,
    venicePoleRed,
    venicePoleBlue,
    venicePoleGold,
    veniceAwning,
    hazardStripe,
    ubahnSign,
    berlinStreetSign,
    lampPool,
    buildingWindows,
    crateWood,
    shadowBlob,
    particleGlow,
    dispose: () => {
      textures.forEach((t) => t.dispose());
    },
  };
}

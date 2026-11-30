import * as THREE from "three";

/**
 * Procedural PBR Texture & Sky Atmosphere Generators for Smart Campus 3D Digital Twin.
 * Produces crisp daylight/night textures for turf grass, stone pavers, asphalt roads,
 * curtain-wall glass facades, brick cladding, sports surfaces, solar panels, and sky dome.
 */

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext("2d")];
}

/** Deterministic pseudo-random helper so textures remain crisp and reproducible. */
function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Realistic manicured campus turf grass texture with subtle mowing stripes and organic grain. */
export function createGrassTexture(isNight: boolean): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const rand = seededRand(42);
  const baseA = isNight ? "#123828" : "#4b8b3b";
  const baseB = isNight ? "#0f2f21" : "#448035";

  // Subtle alternating lawnmower stripes
  const stripeW = 64;
  for (let x = 0; x < 512; x += stripeW) {
    ctx.fillStyle = (x / stripeW) % 2 === 0 ? baseA : baseB;
    ctx.fillRect(x, 0, stripeW, 512);
  }

  // Fine organic turf blades and clover flecks
  for (let i = 0; i < 16000; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const v = rand();
    if (isNight) {
      ctx.fillStyle = v > 0.5 ? "rgba(34, 197, 94, 0.14)" : "rgba(6, 78, 59, 0.25)";
    } else {
      ctx.fillStyle =
        v > 0.65
          ? "rgba(134, 239, 172, 0.18)"
          : v > 0.3
          ? "rgba(34, 139, 34, 0.22)"
          : "rgba(21, 128, 61, 0.24)";
    }
    ctx.fillRect(x, y, 2, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Mineral aggregate asphalt texture with realistic tarmac grain. */
export function createAsphaltTexture(isNight: boolean): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const rand = seededRand(108);
  ctx.fillStyle = isNight ? "#111827" : "#3b4252";
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 6500; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const bright = rand();
    ctx.fillStyle =
      bright > 0.7
        ? isNight
          ? "rgba(148, 163, 184, 0.08)"
          : "rgba(226, 232, 240, 0.14)"
        : "rgba(15, 23, 42, 0.18)";
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Architectural travertine / limestone plaza paver texture. */
export function createPaverTexture(isNight: boolean): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const rand = seededRand(77);
  ctx.fillStyle = isNight ? "#1b263b" : "#dcd8cf";
  ctx.fillRect(0, 0, 256, 256);

  const tile = 32;
  for (let y = 0; y < 256; y += tile) {
    const rowShift = (y / tile) % 2 === 0 ? 0 : tile / 2;
    for (let x = -tile; x < 256 + tile; x += tile) {
      const shade = Math.floor((rand() - 0.5) * 14);
      if (isNight) {
        ctx.fillStyle = `rgb(${26 + shade}, ${38 + shade}, ${58 + shade})`;
      } else {
        ctx.fillStyle = `rgb(${220 + shade}, ${215 + shade}, ${205 + shade})`;
      }
      ctx.fillRect(x + rowShift + 1, y + 1, tile - 2, tile - 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Architectural glass & stone curtain-wall facade with mullions and sky reflection gradient. */
export function createFacadeTexture(
  cols: number,
  rows: number,
  wallColor: string,
  litWindowColor: string,
  unlitWindowColor: string,
  isDay: boolean
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = wallColor;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle horizontal concrete spandrel bands per floor
  const padX = 512 / cols;
  const padY = 512 / rows;
  const winW = padX * 0.68;
  const winH = padY * 0.66;

  for (let r = 0; r < rows; r++) {
    // Architectural floor slab accent line
    ctx.fillStyle = isDay ? "rgba(100, 116, 139, 0.25)" : "rgba(15, 23, 42, 0.55)";
    ctx.fillRect(0, r * padY, 512, 4);

    for (let c = 0; c < cols; c++) {
      const x = c * padX + (padX - winW) / 2;
      const y = r * padY + (padY - winH) / 2;
      const isLit = (c * 7 + r * 3) % 5 !== 0;

      if (isDay) {
        // Sky-reflected glass pane gradient in daylight
        const grad = ctx.createLinearGradient(x, y, x, y + winH);
        if (isLit) {
          grad.addColorStop(0, "#7dd3fc");
          grad.addColorStop(0.55, litWindowColor);
          grad.addColorStop(1, "#1e3a5f");
        } else {
          grad.addColorStop(0, "#94a3b8");
          grad.addColorStop(1, unlitWindowColor);
        }
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = isLit ? litWindowColor : unlitWindowColor;
      }
      ctx.fillRect(x, y, winW, winH);

      // Crisp aluminum mullion & sill shadow
      ctx.strokeStyle = isDay ? "rgba(30, 41, 59, 0.55)" : "rgba(0, 0, 0, 0.6)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, winW, winH);

      // Center vertical mullion bar
      ctx.fillStyle = isDay ? "rgba(71, 85, 105, 0.5)" : "rgba(15, 23, 42, 0.65)";
      ctx.fillRect(x + winW / 2 - 1, y, 2, winH);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Warm red university brick facade with cream mortar, window sills, and sunlit glass panes. */
export function createBrickFacadeTexture(isNight: boolean): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const rand = seededRand(303);
  ctx.fillStyle = isNight ? "#3f1d1d" : "#9b4432";
  ctx.fillRect(0, 0, 512, 512);

  // Subtle horizontal brick courses
  for (let y = 0; y < 512; y += 8) {
    ctx.fillStyle = isNight ? "rgba(15, 23, 42, 0.35)" : "rgba(226, 212, 195, 0.28)";
    ctx.fillRect(0, y, 512, 1);
    for (let x = ((y / 8) % 2) * 12; x < 512; x += 24) {
      const tint = (rand() - 0.5) * 20;
      ctx.fillStyle = isNight
        ? `rgba(${68 + tint}, 28, 28, 0.35)`
        : `rgba(${162 + tint}, ${68 + tint * 0.5}, ${48 + tint * 0.4}, 0.45)`;
      ctx.fillRect(x + 1, y + 1, 22, 6);
    }
  }

  // Residential dorm windows with limestone sills
  const cols = 6;
  const rows = 5;
  const padX = 512 / cols;
  const padY = 512 / rows;
  const winW = padX * 0.52;
  const winH = padY * 0.58;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * padX + (padX - winW) / 2;
      const y = r * padY + (padY - winH) / 2;
      // Limestone window trim & sill
      ctx.fillStyle = isNight ? "#475569" : "#e7e5e4";
      ctx.fillRect(x - 3, y + winH, winW + 6, 6);
      ctx.fillRect(x - 2, y - 4, winW + 4, 4);

      const isLit = (c + r * 2) % 3 !== 0;
      if (isNight) {
        ctx.fillStyle = isLit ? "#fde68a" : "#1e293b";
      } else {
        const g = ctx.createLinearGradient(x, y, x, y + winH);
        g.addColorStop(0, "#7dd3fc");
        g.addColorStop(1, "#1e3a5f");
        ctx.fillStyle = g;
      }
      ctx.fillRect(x, y, winW, winH);
      ctx.strokeStyle = isNight ? "#1e293b" : "#f5f5f4";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, winW, winH);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Photovoltaic rooftop solar panel grid texture. */
export function createSolarPanelTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, 256, 256);

  const cellW = 32;
  const cellH = 32;
  for (let y = 0; y < 256; y += cellH) {
    for (let x = 0; x < 256; x += cellW) {
      ctx.fillStyle = "#172554";
      ctx.fillRect(x + 2, y + 2, cellW - 4, cellH - 4);
      ctx.strokeStyle = "#60a5fa";
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 2, y + 2, cellW - 4, cellH - 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Striped soccer pitch texture with chalk lines and center circle. */
export function createSoccerPitchTexture(isNight: boolean): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const bands = 10;
  const bandW = 512 / bands;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle =
      i % 2 === 0
        ? isNight
          ? "#065f46"
          : "#22c55e"
        : isNight
        ? "#064e3b"
        : "#16a34a";
    ctx.fillRect(i * bandW, 0, bandW, 256);
  }

  ctx.strokeStyle = "rgba(255,255,255,0.92)";
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, 488, 232);
  ctx.beginPath();
  ctx.moveTo(256, 12);
  ctx.lineTo(256, 244);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(256, 128, 38, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeRect(12, 68, 56, 120);
  ctx.strokeRect(444, 68, 56, 120);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Classic analog clock tower face texture. */
export function createClockFaceTexture(isNight: boolean): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = isNight ? "#0f172a" : "#fefce8";
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = isNight ? "#38bdf8" : "#1e293b";
  ctx.lineWidth = 10;
  ctx.stroke();

  // Hour markers
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.save();
    ctx.translate(128, 128);
    ctx.rotate(a);
    ctx.fillStyle = isNight ? "#e0f2fe" : "#0f172a";
    ctx.fillRect(-4, -106, 8, 20);
    ctx.restore();
  }

  // Clock hands (10:10 classic architectural aesthetic)
  ctx.strokeStyle = isNight ? "#38bdf8" : "#0f172a";
  ctx.lineCap = "round";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(84, 96);
  ctx.stroke();

  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(182, 82);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Helipad surface texture with crisp 'H' emblem. */
export function createHelipadTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = "#475569";
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(128, 128, 100, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(78, 68, 22, 120);
  ctx.fillRect(156, 68, 22, 120);
  ctx.fillRect(78, 117, 100, 22);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Atmospheric Rayleigh daylight / starlit night Sky Dome shader material. */
export function createSkyDomeMaterial(
  isNight: boolean,
  sunDirection: THREE.Vector3
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: sunDirection.clone().normalize() },
      uIsNight: { value: isNight ? 1.0 : 0.0 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vWorldPos;
      uniform vec3 uSunDir;
      uniform float uIsNight;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);

        if (uIsNight < 0.5) {
          // Crisp sunny architectural daylight sky gradient
          vec3 zenith = vec3(0.14, 0.42, 0.85);
          vec3 midSky = vec3(0.42, 0.72, 0.97);
          vec3 horizon = vec3(0.86, 0.93, 0.99);
          vec3 col = mix(horizon, midSky, pow(h, 0.45));
          col = mix(col, zenith, pow(h, 1.25));

          // Sun disc & warm atmospheric halo
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          col += vec3(1.0, 0.94, 0.82) * pow(sunDot, 10.0) * 0.25;
          col += vec3(1.0, 0.98, 0.90) * pow(sunDot, 160.0) * 1.1;
          col += vec3(1.0, 1.0, 0.96) * smoothstep(0.9985, 0.9996, sunDot) * 1.8;

          gl_FragColor = vec4(col, 1.0);
        } else {
          // Twilight / Night sky with stars
          vec3 zenith = vec3(0.02, 0.04, 0.09);
          vec3 horizon = vec3(0.07, 0.13, 0.24);
          vec3 col = mix(horizon, zenith, pow(h, 0.55));
          float star = step(0.9965, hash(floor(dir * 260.0)));
          col += vec3(0.75, 0.88, 1.0) * star * smoothstep(0.05, 0.4, h);
          gl_FragColor = vec4(col, 1.0);
        }
      }
    `,
  });
}

/** Floating crisp 3D billboard badge above campus buildings. */
export function createBillboardSprite(
  text: string,
  role: "origin" | "dest" | "selected" | "normal",
  isNight: boolean
): THREE.Sprite {
  const [canvas, ctx] = makeCanvas(512, 128);
  if (!ctx) return new THREE.Sprite();

  const r = 26;
  ctx.beginPath();
  ctx.moveTo(r, 12);
  ctx.lineTo(512 - r, 12);
  ctx.quadraticCurveTo(512 - 12, 12, 512 - 12, 12 + r);
  ctx.lineTo(512 - 12, 128 - 12 - r);
  ctx.quadraticCurveTo(512 - 12, 128 - 12, 512 - r, 128 - 12);
  ctx.lineTo(r, 128 - 12);
  ctx.quadraticCurveTo(12, 128 - 12, 12, 128 - 12 - r);
  ctx.lineTo(12, 12 + r);
  ctx.quadraticCurveTo(12, 12, r, 12);
  ctx.closePath();

  if (role === "origin") {
    ctx.fillStyle = "rgba(5, 150, 105, 0.95)";
    ctx.strokeStyle = "#6ee7b7";
  } else if (role === "dest") {
    ctx.fillStyle = "rgba(225, 29, 72, 0.95)";
    ctx.strokeStyle = "#fda4af";
  } else if (role === "selected") {
    ctx.fillStyle = "rgba(2, 132, 199, 0.95)";
    ctx.strokeStyle = "#38bdf8";
  } else if (isNight) {
    ctx.fillStyle = "rgba(8, 15, 30, 0.9)";
    ctx.strokeStyle = "rgba(56, 189, 248, 0.7)";
  } else {
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.strokeStyle = "rgba(15, 23, 42, 0.25)";
  }

  ctx.fill();
  ctx.lineWidth = 4;
  ctx.stroke();

  const useDarkText = role === "normal" && !isNight;
  ctx.shadowColor = useDarkText ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.75)";
  ctx.shadowBlur = useDarkText ? 2 : 6;
  ctx.font = "bold 36px 'Segoe UI', system-ui, -apple-system, sans-serif";
  ctx.fillStyle = useDarkText ? "#0f172a" : "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text.replace(/_/g, " "), 256, 64);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(8.2, 2.05, 1);
  return sprite;
}

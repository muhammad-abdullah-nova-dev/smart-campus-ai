import * as THREE from "three";
import { CampusEdge, CampusNode } from "@/lib/types";
import {
  createAsphaltTexture,
  createBrickFacadeTexture,
  createClockFaceTexture,
  createFacadeTexture,
  createHelipadTexture,
  createPaverTexture,
  createSoccerPitchTexture,
  createSolarPanelTexture,
} from "@/lib/campus3dTextures";

export interface AnimatedObject {
  mesh: THREE.Object3D;
  update: (t: number) => void;
}

export interface SharedCampusMaterials {
  isNight: boolean;
  paver: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  limestone: THREE.MeshStandardMaterial;
  darkRoof: THREE.MeshStandardMaterial;
  slateRoof: THREE.MeshStandardMaterial;
  metalTrim: THREE.MeshStandardMaterial;
  woodDeck: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  glassDark: THREE.MeshPhysicalMaterial;
  towerFacade: THREE.MeshStandardMaterial;
  dormBrick: THREE.MeshStandardMaterial;
  labFacade: THREE.MeshStandardMaterial;
  solarMat: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
}

/** Build a shared PBR material library calibrated for daylight or night mode. */
export function createSharedCampusMaterials(isNight: boolean): SharedCampusMaterials {
  const wallHex = isNight ? "#111d33" : "#e5e7eb";
  const litWin = isNight ? "#fde047" : "#38bdf8";
  const unlitWin = isNight ? "#1e293b" : "#64748b";

  const towerTex = createFacadeTexture(8, 12, wallHex, litWin, unlitWin, !isNight);
  const labTex = createFacadeTexture(8, 8, isNight ? "#0f172a" : "#f1f5f9", "#38bdf8", unlitWin, !isNight);
  const brickTex = createBrickFacadeTexture(isNight);
  const paverTex = createPaverTexture(isNight);
  const asphaltTex = createAsphaltTexture(isNight);
  const solarTex = createSolarPanelTexture();

  return {
    isNight,
    paver: new THREE.MeshStandardMaterial({
      map: paverTex,
      roughness: 0.85,
      metalness: 0.05,
    }),
    concrete: new THREE.MeshStandardMaterial({
      color: isNight ? 0x334155 : 0xcbd5e1,
      roughness: 0.88,
      metalness: 0.05,
    }),
    limestone: new THREE.MeshStandardMaterial({
      color: isNight ? 0x475569 : 0xefe9dd,
      roughness: 0.78,
      metalness: 0.04,
    }),
    darkRoof: new THREE.MeshStandardMaterial({
      color: isNight ? 0x0f172a : 0x475569,
      roughness: 0.75,
      metalness: 0.25,
    }),
    slateRoof: new THREE.MeshStandardMaterial({
      color: isNight ? 0x1e293b : 0x334155,
      roughness: 0.65,
      metalness: 0.2,
    }),
    metalTrim: new THREE.MeshStandardMaterial({
      color: isNight ? 0x475569 : 0x64748b,
      roughness: 0.3,
      metalness: 0.85,
    }),
    woodDeck: new THREE.MeshStandardMaterial({
      color: isNight ? 0x451a03 : 0x9a6b42,
      roughness: 0.82,
      metalness: 0.02,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: isNight ? 0x38bdf8 : 0xbae6fd,
      roughness: 0.08,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.76,
      envMapIntensity: 1.8,
    }),
    glassDark: new THREE.MeshPhysicalMaterial({
      color: isNight ? 0x0284c7 : 0x1e3a5f,
      roughness: 0.1,
      metalness: 0.25,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
      envMapIntensity: 1.6,
    }),
    towerFacade: new THREE.MeshStandardMaterial({
      map: towerTex,
      roughness: 0.42,
      metalness: 0.35,
      envMapIntensity: 1.1,
    }),
    dormBrick: new THREE.MeshStandardMaterial({
      map: brickTex,
      roughness: 0.82,
      metalness: 0.05,
    }),
    labFacade: new THREE.MeshStandardMaterial({
      map: labTex,
      roughness: 0.36,
      metalness: 0.4,
      envMapIntensity: 1.2,
    }),
    solarMat: new THREE.MeshStandardMaterial({
      map: solarTex,
      roughness: 0.2,
      metalness: 0.7,
      envMapIntensity: 1.4,
    }),
    asphalt: new THREE.MeshStandardMaterial({
      map: asphaltTex,
      roughness: 0.88,
      metalness: 0.05,
    }),
  };
}

/** Enable shadow casting & receiving recursively for an architectural group. */
function enableShadows(obj: THREE.Object3D, cast = true, receive = true): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

/** Create an organic multi-canopy tree (broadleaf oak/maple or tall campus cypress). */
export function createOrganicTree(
  x: number,
  z: number,
  scale: number,
  variant: number,
  isNight: boolean
): THREE.Group {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);

  const barkMat = new THREE.MeshStandardMaterial({
    color: isNight ? 0x292524 : 0x5c4033,
    roughness: 0.95,
  });

  if (variant % 3 === 1) {
    // Tall Campus Pine / Cypress
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * scale, 0.24 * scale, 1.5 * scale, 7), barkMat);
    trunk.position.y = 0.75 * scale;
    trunk.castShadow = true;
    tree.add(trunk);

    const pineColor = isNight ? 0x064e3b : 0x166534;
    const pineMat = new THREE.MeshStandardMaterial({ color: pineColor, roughness: 0.82 });
    [
      [1.25, 2.0, 2.0],
      [0.98, 1.8, 3.0],
      [0.65, 1.5, 3.9],
    ].forEach(([r, h, yOff]) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r * scale, h * scale, 8), pineMat);
      cone.position.y = yOff * scale;
      cone.castShadow = true;
      cone.receiveShadow = true;
      tree.add(cone);
    });
  } else {
    // Lush Broadleaf Deciduous Tree (Oak / Maple)
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.28 * scale, 2.1 * scale, 7), barkMat);
    trunk.position.y = 1.05 * scale;
    trunk.castShadow = true;
    tree.add(trunk);

    const greens = isNight
      ? [0x065f46, 0x047857, 0x0f766e]
      : [0x2e7d32, 0x388e3c, 0x4caf50, 0x558b2f];
    const leafMat = new THREE.MeshStandardMaterial({
      color: greens[variant % greens.length],
      roughness: 0.85,
      flatShading: true,
    });

    const puffs: [number, number, number, number][] = [
      [0, 3.0, 0, 1.35],
      [0.75, 2.6, 0.45, 0.95],
      [-0.7, 2.7, -0.4, 1.0],
      [0.2, 2.6, -0.75, 0.9],
      [-0.3, 3.6, 0.25, 0.85],
    ];
    puffs.forEach(([px, py, pz, pr]) => {
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(pr * scale, 1), leafMat);
      crown.position.set(px * scale, py * scale, pz * scale);
      crown.castShadow = true;
      crown.receiveShadow = true;
      tree.add(crown);
    });
  }

  return tree;
}

/** Create a detailed multi-part vehicle (sedan/SUV) for parking decks. */
function createDetailedCar(
  x: number,
  y: number,
  z: number,
  color: number,
  mats: SharedCampusMaterials
): THREE.Group {
  const car = new THREE.Group();
  car.position.set(x, y, z);

  const bodyMat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.25,
    metalness: 0.65,
    envMapIntensity: 1.4,
  });

  // Lower chassis
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.34, 0.68), bodyMat);
  chassis.position.y = 0.24;
  car.add(chassis);

  // Tapered upper cabin & windshield glasshouse
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.28, 0.58), mats.glassDark);
  cabin.position.set(-0.05, 0.52, 0);
  car.add(cabin);

  // Roof cap
  const roof = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.54), bodyMat);
  roof.position.set(-0.08, 0.67, 0);
  car.add(roof);

  // 4 Wheels
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
  [
    [-0.42, 0.14, 0.34],
    [0.42, 0.14, 0.34],
    [-0.42, 0.14, -0.34],
    [0.42, 0.14, -0.34],
  ].forEach(([wx, wy, wz]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12), wheelMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, wy, wz);
    car.add(wheel);
  });

  enableShadows(car, true, true);
  return car;
}

/** Create a detailed Campus Electric Shuttle Bus. */
function createDetailedBus(
  x: number,
  y: number,
  z: number,
  mats: SharedCampusMaterials
): THREE.Group {
  const bus = new THREE.Group();
  bus.position.set(x, y, z);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.3,
    metalness: 0.4,
    envMapIntensity: 1.2,
  });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });

  const shell = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.35, 1.45), bodyMat);
  shell.position.y = 0.88;
  bus.add(shell);

  // Accent stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.02, 0.16, 1.47), stripeMat);
  stripe.position.y = 0.52;
  bus.add(stripe);

  // Panoramic side windows & front windshield
  const winBand = new THREE.Mesh(new THREE.BoxGeometry(3.75, 0.56, 1.48), mats.glassDark);
  winBand.position.y = 1.12;
  bus.add(winBand);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 1.28), mats.glass);
  windshield.position.set(2.0, 1.05, 0);
  bus.add(windshield);

  // Rooftop HVAC & destination LED
  const ac = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, 0.9), mats.concrete);
  ac.position.set(-0.4, 1.62, 0);
  bus.add(ac);

  // 4 Wheels
  [
    [-1.25, 0.28, 0.72],
    [1.25, 0.28, 0.72],
    [-1.25, 0.28, -0.72],
    [1.25, 0.28, -0.72],
  ].forEach(([wx, wy, wz]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 14), wheelMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, wy, wz);
    bus.add(wheel);
  });

  enableShadows(bus, true, true);
  return bus;
}

/** Add realistic drifting cumulus cloud clusters in the daylight sky. */
export function createCloudSystem(scene: THREE.Scene, isNight: boolean): AnimatedObject[] {
  const anims: AnimatedObject[] = [];
  const cloudMat = new THREE.MeshStandardMaterial({
    color: isNight ? 0x1e293b : 0xffffff,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: isNight ? 0.22 : 0.88,
  });

  const cloudSpecs: [number, number, number, number, number][] = [
    [-75, 62, -65, 1.4, 0.45],
    [-25, 68, -85, 1.8, 0.35],
    [45, 64, -75, 1.5, 0.5],
    [85, 60, -35, 1.2, 0.4],
    [-85, 58, 25, 1.6, 0.38],
    [15, 72, 65, 1.7, 0.42],
    [-40, 66, 75, 1.3, 0.48],
    [70, 65, 55, 1.5, 0.36],
  ];

  cloudSpecs.forEach(([cx, cy, cz, sc, speed]) => {
    const cloud = new THREE.Group();
    cloud.position.set(cx, cy, cz);

    const puffs: [number, number, number, number][] = [
      [0, 0, 0, 4.2],
      [3.5, -0.5, 0.6, 3.2],
      [-3.4, -0.6, -0.5, 3.4],
      [1.4, 1.1, -0.8, 2.8],
      [-1.5, 0.9, 0.9, 2.6],
    ];
    puffs.forEach(([px, py, pz, r]) => {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r * sc, 1), cloudMat);
      puff.position.set(px * sc, py * sc, pz * sc);
      puff.scale.set(1.2, 0.68, 1.0);
      cloud.add(puff);
    });

    scene.add(cloud);
    const startX = cx;
    anims.push({
      mesh: cloud,
      update: (t) => {
        const range = 220;
        const shifted = ((startX + 110 + t * speed) % range) - 110;
        cloud.position.x = shifted;
      },
    });
  });

  return anims;
}

/** Add undulating distant green hillside terrain ring & horizon forest framing the campus. */
export function createDistantTerrainHorizon(scene: THREE.Scene, isNight: boolean): void {
  const hillGeo = new THREE.RingGeometry(68, 260, 72, 12);
  hillGeo.rotateX(-Math.PI / 2);

  const posAttr = hillGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const dist = Math.sqrt(vx * vx + vz * vz);
    const t = Math.max(0, (dist - 72) / 140);
    const wave =
      (Math.sin(vx * 0.045) * Math.cos(vz * 0.045) + 1.0) * 6.5 +
      Math.sin(vx * 0.09 + vz * 0.06) * 2.4;
    posAttr.setY(i, t * wave - 0.12);
  }
  hillGeo.computeVertexNormals();

  const hillMat = new THREE.MeshStandardMaterial({
    color: isNight ? 0x0b1d17 : 0x4d8242,
    roughness: 0.95,
    metalness: 0.0,
  });
  const hills = new THREE.Mesh(hillGeo, hillMat);
  hills.receiveShadow = true;
  scene.add(hills);

  // Perimeter tree line around the campus outer meadow
  for (let i = 0; i < 44; i++) {
    const angle = (i / 44) * Math.PI * 2;
    const radius = 64 + (i % 5) * 4.5;
    const tx = Math.cos(angle) * radius * 1.12;
    const tz = Math.sin(angle) * radius * 0.78;
    const tree = createOrganicTree(tx, tz, 1.2 + (i % 3) * 0.35, i, isNight);
    scene.add(tree);
  }
}

/** Build the complete architectural campus road network with curbs, sidewalks, lane markings & lamps. */
export function createRoadNetwork(
  scene: THREE.Scene,
  edges: CampusEdge[],
  node3DPositions: Map<string, THREE.Vector3>,
  mats: SharedCampusMaterials
): void {
  const stripeMat = new THREE.MeshStandardMaterial({
    color: mats.isNight ? 0xfacc15 : 0xfef9c3,
    roughness: 0.6,
  });
  const crosswalkMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.7,
  });

  edges.forEach((edge) => {
    const u = node3DPositions.get(edge.source);
    const v = node3DPositions.get(edge.target);
    if (!u || !v) return;

    const dir = new THREE.Vector3().subVectors(v, u);
    const dist = dir.length();
    if (dist < 0.1) return;

    const mid = new THREE.Vector3().addVectors(u, v).multiplyScalar(0.5);
    const angle = Math.atan2(dir.x, dir.z);

    const roadGroup = new THREE.Group();
    roadGroup.position.set(mid.x, 0, mid.z);
    roadGroup.rotation.y = angle;

    // Concrete Sidewalk & Curb Base (underneath asphalt, slightly wider)
    const sidewalk = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.07, dist),
      mats.concrete
    );
    sidewalk.position.y = 0.035;
    sidewalk.receiveShadow = true;
    roadGroup.add(sidewalk);

    // Textured Asphalt Roadway
    const roadMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.09, dist),
      mats.asphalt
    );
    roadMesh.position.y = 0.045;
    roadMesh.receiveShadow = true;
    roadGroup.add(roadMesh);

    // 3D Painted Dashed Center Line Strips
    const dashStep = 2.4;
    const usable = Math.max(0, dist - 10.0);
    const count = Math.floor(usable / dashStep);
    for (let i = 0; i < count; i++) {
      const zOff = -usable / 2 + i * dashStep + dashStep / 2;
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.015, 1.15), stripeMat);
      dash.position.set(0, 0.095, zOff);
      roadGroup.add(dash);
    }

    // Zebra Crosswalk Stripes near building plaza exits
    if (dist > 14) {
      [-dist / 2 + 6.8, dist / 2 - 6.8].forEach((cwZ) => {
        [-0.8, -0.4, 0, 0.4, 0.8].forEach((cwX) => {
          const zebra = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.015, 1.1), crosswalkMat);
          zebra.position.set(cwX, 0.095, cwZ);
          roadGroup.add(zebra);
        });
      });
    }

    scene.add(roadGroup);
  });

  // Architectural Streetlamps & Wooden Park Benches along corridors
  const lampCoords: [number, number][] = [
    [-14, -2],
    [14, 2],
    [-4, 8],
    [4, -8],
    [-20, 4],
    [20, -4],
    [0, 0],
    [0, 10],
    [0, -10],
  ];
  lampCoords.forEach(([lx, lz]) => {
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0, lz);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.35, 8), mats.metalTrim);
    base.position.y = 0.175;
    lamp.add(base);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.6, 8), mats.metalTrim);
    pole.position.y = 1.8;
    lamp.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.08), mats.metalTrim);
    arm.position.set(0.28, 3.55, 0);
    lamp.add(arm);

    const bulb = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.1, 0.2),
      new THREE.MeshBasicMaterial({ color: mats.isNight ? 0xfef08a : 0xf8fafc })
    );
    bulb.position.set(0.55, 3.48, 0);
    lamp.add(bulb);

    enableShadows(lamp, true, false);
    scene.add(lamp);
  });

  // Campus Quad Park Benches
  const benchCoords: [number, number, number][] = [
    [-12, -5, 0.3],
    [12, 5, -0.5],
    [-4, 14, 0],
    [4, 14, Math.PI],
  ];
  benchCoords.forEach(([bx, bz, rot]) => {
    const bench = new THREE.Group();
    bench.position.set(bx, 0, bz);
    bench.rotation.y = rot;

    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 0.55), mats.woodDeck);
    seat.position.y = 0.42;
    bench.add(seat);

    const back = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.42, 0.08), mats.woodDeck);
    back.position.set(0, 0.68, -0.24);
    bench.add(back);

    [-0.65, 0.65].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.5), mats.metalTrim);
      leg.position.set(lx, 0.21, 0);
      bench.add(leg);
    });

    enableShadows(bench, true, true);
    scene.add(bench);
  });
}

/**
 * Construct detailed, sunlit PBR architectural compounds for every Smart Campus node.
 * Returns { group, maxRoofY, animations }.
 */
export function createBuildingCompound(
  node: CampusNode,
  pos: THREE.Vector3,
  mats: SharedCampusMaterials,
  statusColor: number
): { group: THREE.Group; maxRoofY: number; animations: AnimatedObject[] } {
  const group = new THREE.Group();
  group.position.copy(pos);
  group.name = `node-${node.id}`;
  (group as unknown as { userData: { node: CampusNode } }).userData = { node };

  const anims: AnimatedObject[] = [];

  // Textured Travertine Stone Plaza Foundation under every landmark
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(6.3, 6.7, 0.32, 32), mats.paver);
  plaza.position.y = 0.16;
  plaza.receiveShadow = true;
  group.add(plaza);

  // Clean subtle architectural curb rim around plaza
  const curbRing = new THREE.Mesh(new THREE.TorusGeometry(6.45, 0.12, 8, 40), mats.concrete);
  curbRing.rotation.x = Math.PI / 2;
  curbRing.position.y = 0.24;
  group.add(curbRing);

  let maxRoofY = 5.0;

  if (node.id === "Main_Gate") {
    maxRoofY = 6.5;
    // Grand Stone & Glass University Entrance Archway
    [-3.1, 3.1].forEach((xOff) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 6.2, 2.3), mats.limestone);
      pillar.position.set(xOff, 3.1, 0);
      group.add(pillar);

      const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.8, 2.6), mats.concrete);
      baseTrim.position.set(xOff, 0.5, 0);
      group.add(baseTrim);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.45, 2.65), mats.metalTrim);
      cap.position.set(xOff, 6.35, 0);
      group.add(cap);

      // Decorative planter boxes with shrubs
      const planter = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.5, 1.2), mats.concrete);
      planter.position.set(xOff, 0.4, 2.0);
      group.add(planter);

      const shrub = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.55, 1),
        new THREE.MeshStandardMaterial({ color: mats.isNight ? 0x065f46 : 0x2e7d32, roughness: 0.85 })
      );
      shrub.position.set(xOff, 0.85, 2.0);
      group.add(shrub);
    });

    // Overhead Cantilever Truss Canopy
    const arch = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.9, 1.8), mats.metalTrim);
    arch.position.set(0, 5.7, 0);
    group.add(arch);

    const glassCanopy = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.14, 2.8), mats.glass);
    glassCanopy.position.set(0, 5.2, 0);
    group.add(glassCanopy);

    // University Sign Plaque
    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.56, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
    );
    plaque.position.set(0, 5.7, 0.95);
    group.add(plaque);

    const signAccent = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 0.12, 0.2),
      new THREE.MeshBasicMaterial({ color: mats.isNight ? 0x38bdf8 : 0xfacc15 })
    );
    signAccent.position.set(0, 5.5, 0.96);
    group.add(signAccent);

    // Security Guardhouse & Barrier Arm
    const booth = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.2, 1.6), mats.glass);
    booth.position.set(0, 1.2, 0);
    group.add(booth);
    const boothRoof = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.2, 1.9), mats.darkRoof);
    boothRoof.position.set(0, 2.35, 0);
    group.add(boothRoof);

    const barrier = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 3.0, 8),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
    );
    barrier.rotation.z = Math.PI / 2;
    barrier.position.set(0, 1.05, 1.3);
    group.add(barrier);
  } else if (node.id === "Admin_Block") {
    maxRoofY = 16.5;
    // Executive 3-Tier Glass & Limestone Tower with Helipad & Rooftop Solar
    const t1 = new THREE.Mesh(new THREE.BoxGeometry(7.4, 4.2, 7.4), mats.towerFacade);
    t1.position.y = 2.1;
    group.add(t1);
    const ledge1 = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.35, 7.8), mats.limestone);
    ledge1.position.y = 4.25;
    group.add(ledge1);

    const t2 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 5.8, 5.6), mats.towerFacade);
    t2.position.y = 4.4 + 2.9;
    group.add(t2);
    const ledge2 = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.32, 6.0), mats.limestone);
    ledge2.position.y = 10.25;
    group.add(ledge2);

    const t3 = new THREE.Mesh(new THREE.BoxGeometry(4.0, 3.2, 4.0), mats.glass);
    t3.position.y = 10.4 + 1.6;
    group.add(t3);
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.3, 4.3), mats.darkRoof);
    roofCap.position.y = 13.7;
    group.add(roofCap);

    // Painted Helipad on Top Deck
    const heliMat = new THREE.MeshStandardMaterial({ map: createHelipadTexture(), roughness: 0.8 });
    const heli = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.16, 24), heliMat);
    heli.position.y = 13.92;
    group.add(heli);

    // Rooftop Communication Mast
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.16, 4.8, 8), mats.metalTrim);
    spire.position.set(1.3, 16.1, -1.3);
    group.add(spire);

    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e })
    );
    beacon.position.set(1.3, 18.6, -1.3);
    group.add(beacon);

    anims.push({
      mesh: beacon,
      update: (t) => {
        const pulse = Math.sin(t * 6) > 0 ? 1 : 0.25;
        (beacon.material as THREE.MeshBasicMaterial).color.setRGB(pulse, 0.12, 0.2);
      },
    });
  } else if (node.id === "Library") {
    maxRoofY = 7.8;
    // Neo-Classical Modern Atrium Library with Ribbed Glass Dome & Portico
    const atrium = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.1, 5.6, 24), mats.glass);
    atrium.position.y = 2.8;
    group.add(atrium);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(3.1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      mats.glass
    );
    dome.position.y = 5.6;
    group.add(dome);

    // Dome Structural Ribs
    for (let i = 0; i < 6; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(3.12, 0.06, 6, 24, Math.PI), mats.metalTrim);
      rib.position.y = 5.6;
      rib.rotation.y = (i / 6) * Math.PI;
      group.add(rib);
    }

    [-4.1, 4.1].forEach((xOff) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(3.6, 4.4, 5.8), mats.dormBrick);
      wing.position.set(xOff, 2.2, 0);
      group.add(wing);

      const cornice = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.35, 6.05), mats.limestone);
      cornice.position.set(xOff, 4.5, 0);
      group.add(cornice);
    });

    // Front Colonnade Portico & Steps
    [-2.2, -0.8, 0.8, 2.2].forEach((px) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 3.8, 12), mats.limestone);
      col.position.set(px, 2.0, 3.3);
      group.add(col);
    });
    const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.45, 1.8), mats.limestone);
    porticoRoof.position.set(0, 4.05, 3.3);
    group.add(porticoRoof);

    const steps = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.3, 1.4), mats.concrete);
    steps.position.set(0, 0.25, 3.9);
    group.add(steps);
  } else if (node.id === "Science_Block") {
    maxRoofY = 8.0;
    // Modern Science Research Center with Solar Array, HVAC Chillers & Radar Dish
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(6.6, 5.2, 3.6), mats.labFacade);
    b1.position.set(0, 2.6, -1.2);
    group.add(b1);

    const b2 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 4.8, 4.6), mats.labFacade);
    b2.position.set(-2.2, 2.4, 1.4);
    group.add(b2);

    const parapet1 = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.3, 3.8), mats.darkRoof);
    parapet1.position.set(0, 5.3, -1.2);
    group.add(parapet1);

    // Angled Rooftop Solar Panels
    [-2.0, -0.5].forEach((sx) => {
      const solar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 1.6), mats.solarMat);
      solar.position.set(sx, 5.65, -1.2);
      solar.rotation.x = 0.35;
      group.add(solar);
    });

    // Rotating Telemetry Dish
    const dishMount = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.4, 8), mats.metalTrim);
    dishMount.position.set(1.9, 5.9, -1.2);
    group.add(dishMount);

    const dish = new THREE.Mesh(
      new THREE.SphereGeometry(1.3, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2.8),
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.25,
        metalness: 0.75,
        side: THREE.DoubleSide,
      })
    );
    dish.position.set(1.9, 6.8, -1.2);
    dish.rotation.x = Math.PI / 4;
    group.add(dish);

    anims.push({
      mesh: dish,
      update: (t) => {
        dish.rotation.y = t * 0.65;
      },
    });
  } else if (node.id === "AI_Lab") {
    maxRoofY = 6.8;
    // Futuristic Apple-Park / MIT Media Lab Glass & Brushed Titanium Pavilion
    const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.0, 0.7, 32), mats.limestone);
    basePlinth.position.y = 0.5;
    group.add(basePlinth);

    const glassCurtain = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 3.6, 32), mats.glass);
    glassCurtain.position.y = 2.6;
    group.add(glassCurtain);

    // Overhanging Solar Halo Canopy Ring
    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(5.3, 5.1, 0.32, 32), mats.metalTrim);
    canopy.position.y = 4.45;
    group.add(canopy);

    const skylight = new THREE.Mesh(
      new THREE.SphereGeometry(2.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      mats.glass
    );
    skylight.position.y = 4.6;
    group.add(skylight);

    // Rotating Kinetic AI Sculpture inside glass atrium
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.25, 0),
      new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        emissive: 0x0ea5e9,
        emissiveIntensity: mats.isNight ? 1.2 : 0.35,
        metalness: 0.85,
        roughness: 0.15,
        wireframe: true,
      })
    );
    core.position.y = 5.4;
    group.add(core);

    anims.push({
      mesh: core,
      update: (t) => {
        core.rotation.y = t * 1.1;
        core.rotation.x = Math.sin(t * 0.8) * 0.4;
      },
    });
  } else if (node.id === "Hostel") {
    maxRoofY = 6.8;
    // Warm Brick H-Shaped University Dormitories with Pitched Slate Roofs
    [-3.0, 3.0].forEach((xOff) => {
      const dorm = new THREE.Mesh(new THREE.BoxGeometry(2.5, 4.8, 7.2), mats.dormBrick);
      dorm.position.set(xOff, 2.4, 0);
      group.add(dorm);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.9, 1.6, 4), mats.slateRoof);
      roof.position.set(xOff, 5.6, 0);
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(0.95, 1, 2.65);
      group.add(roof);
    });

    const skybridge = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.2, 2.2), mats.glass);
    skybridge.position.set(0, 2.8, 0);
    group.add(skybridge);

    const bridgeRoof = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.24, 2.3), mats.slateRoof);
    bridgeRoof.position.set(0, 4.0, 0);
    group.add(bridgeRoof);
  } else if (node.id === "Medical_Center") {
    maxRoofY = 5.8;
    // Crisp White Healthcare Pavilion with Ambulance Canopy & Red Cross
    const whiteWall = new THREE.MeshStandardMaterial({
      color: mats.isNight ? 0x1e293b : 0xf8fafc,
      roughness: 0.45,
      metalness: 0.1,
    });
    const clinic = new THREE.Mesh(new THREE.BoxGeometry(6.4, 4.2, 5.0), whiteWall);
    clinic.position.y = 2.1;
    group.add(clinic);

    const glassRibbon = new THREE.Mesh(new THREE.BoxGeometry(6.46, 1.3, 5.06), mats.glassDark);
    glassRibbon.position.y = 2.4;
    group.add(glassRibbon);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.25, 2.4), mats.metalTrim);
    canopy.position.set(0, 2.7, 2.8);
    group.add(canopy);

    const crossMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0xef4444,
      emissiveIntensity: mats.isNight ? 0.9 : 0.2,
      roughness: 0.3,
    });
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.5, 0.2), crossMat);
    crossV.position.set(0, 4.9, 2.55);
    group.add(crossV);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 0.2), crossMat);
    crossH.position.set(0, 4.9, 2.55);
    group.add(crossH);
  } else if (node.id === "Sports_Complex") {
    maxRoofY = 5.6;
    // Architectural Tension Stadium Arena + Striped Soccer Pitch & Track
    const arena = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.6, 3.0, 32), mats.limestone);
    arena.position.set(-2.2, 1.5, 0);
    arena.scale.set(1.15, 1, 0.88);
    group.add(arena);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(4.4, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      mats.glass
    );
    dome.position.set(-2.2, 3.0, 0);
    dome.scale.set(1.15, 0.65, 0.88);
    group.add(dome);

    // Terracotta Running Track Oval
    const track = new THREE.Mesh(
      new THREE.CylinderGeometry(3.4, 3.4, 0.1, 32),
      new THREE.MeshStandardMaterial({ color: mats.isNight ? 0x7f1d1d : 0xb91c1c, roughness: 0.88 })
    );
    track.position.set(4.1, 0.22, 0);
    track.scale.set(1.25, 1, 0.88);
    group.add(track);

    // Striped Lush Soccer Pitch
    const pitchMat = new THREE.MeshStandardMaterial({
      map: createSoccerPitchTexture(mats.isNight),
      roughness: 0.9,
    });
    const pitch = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 2.2), pitchMat);
    pitch.position.set(4.1, 0.27, 0);
    group.add(pitch);

    // 4 Stadium Floodlight Masts
    [
      [-5.4, -3.1],
      [-5.4, 3.1],
      [0.9, -3.1],
      [0.9, 3.1],
    ].forEach(([fx, fz]) => {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 5.2, 8), mats.metalTrim);
      mast.position.set(fx, 2.6, fz);
      group.add(mast);

      const head = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.28, 0.4),
        new THREE.MeshBasicMaterial({ color: mats.isNight ? 0xffffff : 0xe2e8f0 })
      );
      head.position.set(fx, 5.2, fz);
      group.add(head);
    });
  } else if (node.id === "Cafeteria") {
    maxRoofY = 4.4;
    // Timber & Glass Campus Dining Pavilion with Patio Terrace & Umbrellas
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.8, 0.22, 24), mats.woodDeck);
    deck.position.set(0.4, 0.25, 0);
    group.add(deck);

    const caf = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.8, 2.9, 24), mats.glass);
    caf.position.set(-1.1, 1.55, 0);
    group.add(caf);

    const roof = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 0.35, 24), mats.woodDeck);
    roof.position.set(-1.1, 3.15, 0);
    group.add(roof);

    // Patio Cafe Umbrellas & Tables
    [
      [3.0, -1.6, 0xdc2626],
      [3.4, 0.5, 0x0284c7],
      [2.2, 2.2, 0xeab308],
    ].forEach(([ux, uz, uCol]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.45, 8), mats.metalTrim);
      pole.position.set(ux as number, 0.85, uz as number);
      group.add(pole);

      const umbrella = new THREE.Mesh(
        new THREE.ConeGeometry(0.85, 0.36, 12),
        new THREE.MeshStandardMaterial({ color: uCol as number, roughness: 0.65 })
      );
      umbrella.position.set(ux as number, 1.58, uz as number);
      group.add(umbrella);

      const table = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.52, 12), mats.limestone);
      table.position.set(ux as number, 0.45, uz as number);
      group.add(table);
    });
  } else if (node.id === "Student_Services") {
    maxRoofY = 10.2;
    // Glass Student Union Rotunda & Classic Limestone Clock Tower
    const rotunda = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 3.6, 24), mats.glass);
    rotunda.position.set(-1.5, 1.9, 0);
    group.add(rotunda);
    const rotRoof = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.3, 24), mats.darkRoof);
    rotRoof.position.set(-1.5, 3.85, 0);
    group.add(rotRoof);

    const tower = new THREE.Mesh(new THREE.BoxGeometry(1.9, 8.6, 1.9), mats.limestone);
    tower.position.set(2.4, 4.3, 0);
    group.add(tower);

    const clockMat = new THREE.MeshStandardMaterial({
      map: createClockFaceTexture(mats.isNight),
      roughness: 0.4,
    });
    [
      [0, 0.97, 0],
      [0, -0.97, Math.PI],
      [0.97, 0, Math.PI / 2],
      [-0.97, 0, -Math.PI / 2],
    ].forEach(([cx, cz, rot]) => {
      const clockMesh = new THREE.Mesh(new THREE.CircleGeometry(0.56, 20), clockMat);
      clockMesh.position.set(2.4 + cx, 7.2, cz);
      clockMesh.rotation.y = rot;
      group.add(clockMesh);
    });

    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.2, 4), mats.slateRoof);
    spire.position.set(2.4, 8.6 + 1.1, 0);
    spire.rotation.y = Math.PI / 4;
    group.add(spire);
  } else if (node.id === "Exam_Hall") {
    maxRoofY = 6.4;
    // Grand Limestone Civic Auditorium & Columned Pediment
    const hall = new THREE.Mesh(new THREE.BoxGeometry(7.6, 4.5, 5.2), mats.limestone);
    hall.position.set(0, 2.25, -0.7);
    group.add(hall);

    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(7.66, 2.4, 3.6), mats.glassDark);
    sideWin.position.set(0, 2.4, -0.7);
    group.add(sideWin);

    [-3.0, -1.8, -0.6, 0.6, 1.8, 3.0].forEach((px) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 3.8, 12), mats.limestone);
      pillar.position.set(px, 2.0, 2.2);
      group.add(pillar);
    });

    const architrave = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.6, 1.6), mats.limestone);
    architrave.position.set(0, 4.2, 2.2);
    group.add(architrave);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.4, 5.5), mats.slateRoof);
    roof.position.set(0, 4.7, -0.7);
    group.add(roof);
  } else if (node.id === "Seminar_Room") {
    maxRoofY = 5.4;
    // Modern Angled Lecture Hall with Shimmering Courtyard Fountain
    const pod = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.8, 4.2), mats.labFacade);
    pod.position.set(0, 1.9, -1.0);
    pod.rotation.y = -Math.PI / 12;
    group.add(pod);

    const atrium = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.7, 3.2, 16), mats.glass);
    atrium.position.set(1.6, 1.6, 1.4);
    group.add(atrium);

    const poolRim = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.15, 0.34, 24), mats.limestone);
    poolRim.position.set(-2.2, 0.22, 2.0);
    group.add(poolRim);

    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      roughness: 0.05,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.85,
      envMapIntensity: 2.0,
    });
    const water = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.85, 0.14, 24), waterMat);
    water.position.set(-2.2, 0.35, 2.0);
    group.add(water);
  } else if (node.id === "Parking") {
    maxRoofY = 4.8;
    // Multi-Level Concrete Parking Structure with Detailed Cars & Rooftop Solar Canopy
    [0.25, 1.85, 3.45].forEach((dy) => {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.22, 5.2), mats.concrete);
      deck.position.set(0, dy, 0);
      group.add(deck);
    });

    // Concrete Support Columns
    [-3.2, 3.2].forEach((cx) => {
      [-2.3, 2.3].forEach((cz) => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.4, 0.32), mats.concrete);
        col.position.set(cx, 1.8, cz);
        group.add(col);
      });
    });

    // Solar Shade Canopy on Top Deck
    const solarCanopy = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.08, 1.9), mats.solarMat);
    solarCanopy.position.set(0, 4.95, -1.4);
    solarCanopy.rotation.x = 0.18;
    group.add(solarCanopy);

    const carColors = [0x0284c7, 0xdc2626, 0xeab308, 0xf8fafc, 0x16a34a, 0x334155];
    [
      [-2.0, 0.36, -1.4, carColors[0]],
      [0.0, 0.36, -1.4, carColors[1]],
      [2.0, 0.36, -1.4, carColors[2]],
      [-2.0, 3.56, 1.4, carColors[3]],
      [0.0, 3.56, 1.4, carColors[4]],
      [2.0, 3.56, 1.4, carColors[5]],
    ].forEach(([cx, cy, cz, cCol]) => {
      group.add(createDetailedCar(cx as number, cy as number, cz as number, cCol as number, mats));
    });
  } else if (node.id === "Bus_Stop") {
    maxRoofY = 3.8;
    // Glass & Steel Campus Shuttle Transit Terminal
    const apron = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.2, 4.6), mats.asphalt);
    apron.position.set(0, 0.14, 0);
    group.add(apron);

    [-2.4, 0, 2.4].forEach((sx) => {
      const shelter = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.2, 1.4), mats.glass);
      shelter.position.set(sx, 1.2, -0.9);
      group.add(shelter);

      const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.16, 1.65), mats.metalTrim);
      canopy.position.set(sx, 2.35, -0.9);
      group.add(canopy);
    });

    group.add(createDetailedBus(0.5, 0.24, 1.05, mats));
  } else {
    maxRoofY = 5.0;
    const fallback = new THREE.Mesh(new THREE.BoxGeometry(5.2, 4.0, 5.2), mats.labFacade);
    fallback.position.y = 2.0;
    group.add(fallback);
  }

  // Subtle architectural status accent ring ONLY if selected, origin, dest, or part of route
  if (statusColor !== 0) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(6.55, 6.95, 36),
      new THREE.MeshBasicMaterial({ color: statusColor, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.28;
    group.add(ring);
  }

  enableShadows(group, true, true);
  return { group, maxRoofY, animations: anims };
}

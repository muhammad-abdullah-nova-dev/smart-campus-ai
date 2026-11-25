"use client";

import React, { useEffect, useRef, useState, useMemo } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { CampusNode, CampusEdge } from "@/lib/types";
import { SoundEngine } from "@/lib/sound";
import {
  Compass,
  Sun,
  Moon,
  Camera,
  Layers,
  Sparkles,
  Maximize2,
  Navigation,
  Activity,
  Info,
} from "lucide-react";

interface CampusGraph3DProps {
  nodes: CampusNode[];
  edges: CampusEdge[];
  highlightedPath?: string[];
  selectedNodeId?: string | null;
  onSelectNode?: (node: CampusNode | null) => void;
  startNodeId?: string | null;
  destNodeId?: string | null;
}

/**
 * Procedurally generates realistic illuminated architectural window grid textures.
 */
function createFacadeTexture(
  cols: number,
  rows: number,
  wallColor: string,
  litWindowColor: string,
  unlitWindowColor: string
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  // Background wall
  ctx.fillStyle = wallColor;
  ctx.fillRect(0, 0, 256, 256);

  const padX = 256 / cols;
  const padY = 256 / rows;
  const winW = padX * 0.65;
  const winH = padY * 0.7;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const isLit = (c + r * 3) % 4 !== 0; // ~75% lit windows
      ctx.fillStyle = isLit ? litWindowColor : unlitWindowColor;
      const x = c * padX + (padX - winW) / 2;
      const y = r * padY + (padY - winH) / 2;
      ctx.fillRect(x, y, winW, winH);

      // Window frame
      ctx.strokeStyle = "rgba(0,0,0,0.4)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, winW, winH);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/**
 * Creates a floating 3D billboard text sprite for building landmarks.
 */
function createBillboardSprite(text: string, isKey = false): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Sprite();

  // Glassmorphic pill badge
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

  ctx.fillStyle = isKey ? "rgba(2, 132, 199, 0.95)" : "rgba(8, 15, 30, 0.92)";
  ctx.fill();
  ctx.strokeStyle = isKey ? "#00f0ff" : "rgba(56, 189, 248, 0.75)";
  ctx.lineWidth = 4;
  ctx.stroke();

  // Text label with shadow
  ctx.shadowColor = "rgba(0,0,0,0.85)";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetX = 1;
  ctx.shadowOffsetY = 2;
  ctx.font = "bold 38px 'Segoe UI', system-ui, -apple-system, sans-serif";
  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text.replace(/_/g, " "), 256, 64);

  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(8.5, 2.1, 1);
  return sprite;
}

export function CampusGraph3D({
  nodes,
  edges,
  highlightedPath = [],
  selectedNodeId,
  onSelectNode,
  startNodeId,
  destNodeId,
}: CampusGraph3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [lightingMode, setLightingMode] = useState<"night" | "day">("night");
  const [showLabels, setShowLabels] = useState(true);
  const [hoveredNode, setHoveredNode] = useState<CampusNode | null>(null);
  const [fps, setFps] = useState<number>(60);
  const [cameraView, setCameraView] = useState<"isometric" | "top" | "fly">("isometric");

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const buildingMeshesRef = useRef<Map<string, THREE.Group>>(new Map());
  const routeSplineRef = useRef<THREE.CatmullRomCurve3 | null>(null);
  const photonParticleRef = useRef<THREE.Mesh | null>(null);
  const animatedObjectsRef = useRef<Array<{ mesh: THREE.Object3D; update: (t: number) => void }>>([]);

  // Map 2D coordinate bounds to 3D spatial world coordinates
  const node3DPositions = useMemo(() => {
    const map = new Map<string, THREE.Vector3>();
    if (!nodes || nodes.length === 0) return map;

    nodes.forEach((n) => {
      // Map x in [0, 10] -> X in [-38, 38]
      const px = ((n.x - 5) / 5) * 38;
      // Map y in [0, 5] -> Z in [22, -22]
      const pz = -((n.y - 2.5) / 2.5) * 22;
      map.set(n.id, new THREE.Vector3(px, 0, pz));
    });
    return map;
  }, [nodes]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // --- 1. SCENE SETUP ---
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const width = container.clientWidth || 1200;
    const height = 780;

    // Wide panoramic perspective camera
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.5, 600);
    camera.position.set(38, 48, 62);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    rendererRef.current = renderer;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2.05; // Keep above ground plane
    controls.minDistance = 15;
    controls.maxDistance = 180;
    controls.target.set(0, 2, 0);
    controlsRef.current = controls;

    // --- 2. LIGHTING & ATMOSPHERE ---
    const isNight = lightingMode === "night";
    scene.background = new THREE.Color(isNight ? 0x050811 : 0xdde5f0);
    scene.fog = new THREE.FogExp2(isNight ? 0x050811 : 0xdde5f0, isNight ? 0.008 : 0.005);

    const ambientLight = new THREE.AmbientLight(
      isNight ? 0x18263e : 0xffffff,
      isNight ? 1.8 : 2.2
    );
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(
      isNight ? 0x38bdf8 : 0xfffaed,
      isNight ? 2.8 : 3.2
    );
    sunLight.position.set(50, 75, 45);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 200;
    sunLight.shadow.camera.left = -60;
    sunLight.shadow.camera.right = 60;
    sunLight.shadow.camera.top = 60;
    sunLight.shadow.camera.bottom = -60;
    scene.add(sunLight);

    const cyanRim = new THREE.PointLight(0x00f0ff, isNight ? 4.5 : 0.6, 200);
    cyanRim.position.set(-45, 35, -45);
    scene.add(cyanRim);

    const purpleFill = new THREE.PointLight(0xa855f7, isNight ? 3.0 : 0.5, 180);
    purpleFill.position.set(45, 20, -45);
    scene.add(purpleFill);

    // --- 3. GROUND DISTRICT & REFLECTIVE ASPHALT ---
    const groundGeo = new THREE.PlaneGeometry(240, 240);
    const groundMat = new THREE.MeshStandardMaterial({
      color: isNight ? 0x090f1d : 0xecf1f7,
      roughness: 0.6,
      metalness: 0.25,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.05;
    ground.receiveShadow = true;
    scene.add(ground);

    // Green Campus Park Lawns between building zones
    const parkZones = [
      [-15, -6, 24, 18],
      [15, 6, 26, 16],
      [0, 14, 32, 12],
      [-18, 12, 18, 14],
    ];
    parkZones.forEach(([px, pz, pw, pd]) => {
      const parkGeo = new THREE.PlaneGeometry(pw, pd);
      const parkMat = new THREE.MeshStandardMaterial({
        color: isNight ? 0x064e3b : 0x22c55e,
        roughness: 0.9,
      });
      const park = new THREE.Mesh(parkGeo, parkMat);
      park.rotation.x = -Math.PI / 2;
      park.position.set(px, 0.02, pz);
      scene.add(park);
    });

    // Cyber Grid overlay
    const grid = new THREE.GridHelper(
      200,
      100,
      isNight ? 0x0ea5e9 : 0x94a3b8,
      isNight ? 0x111c30 : 0xcfd8e3
    );
    grid.position.y = 0.01;
    scene.add(grid);

    // Reusable Materials
    const wallColorHex = isNight ? "#0d182b" : "#e2e8f0";
    const windowLitHex = isNight ? "#ffe082" : "#93c5fd";
    const windowUnlitHex = isNight ? "#111c2e" : "#cbd5e1";
    const towerFacade = createFacadeTexture(8, 14, wallColorHex, windowLitHex, windowUnlitHex);
    const dormFacade = createFacadeTexture(10, 8, wallColorHex, windowLitHex, windowUnlitHex);
    const labFacade = createFacadeTexture(8, 8, wallColorHex, "#38bdf8", windowUnlitHex);

    const roofDarkMat = new THREE.MeshStandardMaterial({
      color: isNight ? 0x0f172a : 0x475569,
      roughness: 0.8,
      metalness: 0.2,
    });
    const concreteMat = new THREE.MeshStandardMaterial({
      color: isNight ? 0x1e293b : 0x94a3b8,
      roughness: 0.9,
    });
    const glassCyanMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.1,
      metalness: 0.85,
      transparent: true,
      opacity: 0.8,
    });
    const metalTrimMat = new THREE.MeshStandardMaterial({
      color: isNight ? 0x334155 : 0x64748b,
      metalness: 0.8,
      roughness: 0.3,
    });

    // Helper: Add wireframe highlight to mesh
    const addWireframe = (mesh: THREE.Mesh, colorHex: number, opacity = 0.75) => {
      const edgeGeo = new THREE.EdgesGeometry(mesh.geometry);
      const edgeMat = new THREE.LineBasicMaterial({
        color: colorHex,
        linewidth: 1.5,
        transparent: true,
        opacity,
      });
      const wire = new THREE.LineSegments(edgeGeo, edgeMat);
      mesh.add(wire);
      return wire;
    };

    // --- 4. REALISTIC PROCEDURAL ARCHITECTURE FOR ALL 13 BUILDINGS ---
    const buildingMap = new Map<string, THREE.Group>();
    const animList: Array<{ mesh: THREE.Object3D; update: (t: number) => void }> = [];

    nodes.forEach((node) => {
      const pos = node3DPositions.get(node.id);
      if (!pos) return;

      const group = new THREE.Group();
      group.position.copy(pos);
      group.name = `node-${node.id}`;
      (group as any).userData = { node };

      const isStart = startNodeId === node.id;
      const isDest = destNodeId === node.id;
      const isSelected = selectedNodeId === node.id;
      const isInRoute = highlightedPath.includes(node.id);

      const statusColor = isStart
        ? 0x10b981
        : isDest
        ? 0xf43f5e
        : isSelected
        ? 0x00f0ff
        : isInRoute
        ? 0x38bdf8
        : isNight
        ? 0x0284c7
        : 0x2563eb;

      // Paved Plaza Base under each building
      const plazaGeo = new THREE.CylinderGeometry(6.4, 6.8, 0.3, 24);
      const plazaMat = new THREE.MeshStandardMaterial({
        color: isNight ? 0x111c30 : 0xd8e1ec,
        roughness: 0.85,
      });
      const plaza = new THREE.Mesh(plazaGeo, plazaMat);
      plaza.position.y = 0.15;
      plaza.receiveShadow = true;
      group.add(plaza);

      let maxRoofY = 5.0;

      // BUILDINGS ARCHITECTURAL DEFINITIONS:
      if (node.id === "Main_Gate") {
        maxRoofY = 6.2;
        // --- 1. MONUMENTAL TWIN ENTRANCE TOWERS & SECURITY ARCHWAY ---
        [-3.0, 3.0].forEach((xOff) => {
          const towerGeo = new THREE.BoxGeometry(2.0, 6.2, 2.2);
          const towerMat = new THREE.MeshStandardMaterial({
            color: isNight ? 0x1e2e48 : 0xf1f5f9,
            roughness: 0.4,
            metalness: 0.5,
          });
          const tower = new THREE.Mesh(towerGeo, towerMat);
          tower.position.set(xOff, 3.1, 0);
          tower.castShadow = true;
          tower.receiveShadow = true;
          addWireframe(tower, statusColor, 0.85);
          group.add(tower);

          const cap = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 2.6), metalTrimMat);
          cap.position.set(xOff, 6.4, 0);
          group.add(cap);
        });

        // Overhead Suspended Arch Beam
        const arch = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.9, 1.4), metalTrimMat);
        arch.position.set(0, 5.6, 0);
        addWireframe(arch, statusColor, 0.9);
        group.add(arch);

        // Glowing Welcome Display Sign
        const sign = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.6, 0.25), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
        sign.position.set(0, 5.6, 0.75);
        group.add(sign);

        // Security checkpoint guardhouse & barrier arms
        const booth = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.0, 1.6), glassCyanMat);
        booth.position.set(0, 1.0, 0);
        group.add(booth);

        const barrier = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.0, 8), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
        barrier.rotation.z = Math.PI / 2;
        barrier.position.set(0, 1.1, 1.1);
        group.add(barrier);
      } else if (node.id === "Admin_Block") {
        maxRoofY = 16.0;
        // --- 2. CENTRAL EXECUTIVE SKYSCRAPER WITH 3 SETBACK TIERS ---
        // Tier 1: Grand Podium
        const t1 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.0, 7.2), new THREE.MeshStandardMaterial({ map: towerFacade, roughness: 0.4, metalness: 0.6 }));
        t1.position.y = 2.0;
        t1.castShadow = true;
        addWireframe(t1, statusColor, 0.7);
        group.add(t1);

        // Tier 2: Mid Tower
        const t2 = new THREE.Mesh(new THREE.BoxGeometry(5.4, 5.6, 5.4), new THREE.MeshStandardMaterial({ map: towerFacade, roughness: 0.4, metalness: 0.6 }));
        t2.position.y = 4.0 + 2.8;
        t2.castShadow = true;
        addWireframe(t2, statusColor, 0.7);
        group.add(t2);

        // Tier 3: Penthouse / Executive Boardroom
        const t3 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.2, 3.8), glassCyanMat);
        t3.position.y = 4.0 + 5.6 + 1.6;
        addWireframe(t3, 0x00f0ff, 0.95);
        group.add(t3);

        // Rooftop Helipad
        const heli = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.2, 16), concreteMat);
        heli.position.y = 12.9;
        group.add(heli);

        const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.05, 0.25), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        hBar.position.y = 13.02;
        group.add(hBar);

        // Communication Spire with Blinking Beacon
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.2, 5.2, 8), metalTrimMat);
        spire.position.set(0, 15.5, 0);
        group.add(spire);

        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 12), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
        beacon.position.set(0, 18.2, 0);
        group.add(beacon);

        animList.push({
          mesh: beacon,
          update: (t) => {
            const intensity = Math.sin(t * 8) > 0 ? 1 : 0.2;
            (beacon.material as THREE.MeshBasicMaterial).color.setRGB(intensity, 0.1, 0.2);
          },
        });
      } else if (node.id === "Library") {
        maxRoofY = 7.5;
        // --- 3. MODERN ATRIUM LIBRARY WITH STEPPED WINGS & READING ROTUNDA ---
        const atrium = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.0, 5.8, 24), glassCyanMat);
        atrium.position.y = 2.9;
        addWireframe(atrium, 0x00f0ff, 0.9);
        group.add(atrium);

        const dome = new THREE.Mesh(new THREE.SphereGeometry(3.0, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), glassCyanMat);
        dome.position.y = 5.8;
        group.add(dome);

        [-4.0, 4.0].forEach((xOff) => {
          const wing = new THREE.Mesh(new THREE.BoxGeometry(3.6, 4.4, 5.8), new THREE.MeshStandardMaterial({ map: dormFacade, roughness: 0.5 }));
          wing.position.set(xOff, 2.2, 0);
          wing.castShadow = true;
          addWireframe(wing, statusColor, 0.7);
          group.add(wing);

          const rail = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.4, 5.7), metalTrimMat);
          rail.position.set(xOff, 4.6, 0);
          group.add(rail);
        });

        // Colonnade Portico
        [-2.2, -0.8, 0.8, 2.2].forEach((px) => {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 3.8, 12), concreteMat);
          col.position.set(px, 1.9, 3.2);
          group.add(col);
        });
        const portico = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.4, 1.8), concreteMat);
        portico.position.set(0, 3.9, 3.2);
        group.add(portico);
      } else if (node.id === "Science_Block") {
        maxRoofY = 7.8;
        // --- 4. HIGH-TECH LAB COMPLEX WITH ROTATING RADIO DISH & EXHAUST ---
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(6.4, 5.2, 3.4), new THREE.MeshStandardMaterial({ map: labFacade }));
        b1.position.set(0, 2.6, -1.2);
        b1.castShadow = true;
        addWireframe(b1, statusColor, 0.7);
        group.add(b1);

        const b2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.8, 4.6), new THREE.MeshStandardMaterial({ map: labFacade }));
        b2.position.set(-2.2, 2.4, 1.4);
        b2.castShadow = true;
        addWireframe(b2, statusColor, 0.7);
        group.add(b2);

        // Rooftop Parabolic Dish
        const dishMount = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.4, 8), metalTrimMat);
        dishMount.position.set(1.8, 5.2 + 0.7, -1.2);
        group.add(dishMount);

        const dish = new THREE.Mesh(
          new THREE.SphereGeometry(1.4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.8),
          new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 0.6, side: THREE.DoubleSide })
        );
        dish.position.set(1.8, 6.7, -1.2);
        dish.rotation.x = Math.PI / 4;
        group.add(dish);

        animList.push({
          mesh: dish,
          update: (t) => {
            dish.rotation.y = t * 0.8;
          },
        });

        // Exhaust stacks
        [-1.0, -0.3, 0.4].forEach((sx, i) => {
          const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 2.2 + i * 0.4, 10), metalTrimMat);
          stack.position.set(sx, 5.2 + (2.2 + i * 0.4) / 2, -1.4);
          group.add(stack);
        });
      } else if (node.id === "AI_Lab") {
        maxRoofY = 6.4;
        // --- 5. CYBER RESEARCH PAVILION WITH PULSING CRYSTAL CORE ---
        const oct = new THREE.Mesh(
          new THREE.CylinderGeometry(4.4, 4.6, 4.0, 8),
          new THREE.MeshStandardMaterial({ color: isNight ? 0x0d1c33 : 0x1e293b, roughness: 0.3, metalness: 0.85 })
        );
        oct.position.y = 2.0;
        oct.castShadow = true;
        addWireframe(oct, 0x00f0ff, 0.95);
        group.add(oct);

        const dome = new THREE.Mesh(new THREE.SphereGeometry(2.8, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), glassCyanMat);
        dome.position.y = 4.0;
        group.add(dome);

        // Pulsing Holographic Crystal Core
        const core = new THREE.Mesh(
          new THREE.IcosahedronGeometry(1.4, 0),
          new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.4, wireframe: true })
        );
        core.position.y = 5.2;
        group.add(core);

        animList.push({
          mesh: core,
          update: (t) => {
            core.rotation.y = t * 1.6;
            core.rotation.x = Math.sin(t) * 0.6;
            const s = 1.0 + Math.sin(t * 4) * 0.15;
            core.scale.set(s, s, s);
          },
        });

        const ventRing = new THREE.Mesh(
          new THREE.TorusGeometry(4.7, 0.1, 8, 32),
          new THREE.MeshBasicMaterial({ color: 0x00f0ff })
        );
        ventRing.rotation.x = Math.PI / 2;
        ventRing.position.y = 3.0;
        group.add(ventRing);
      } else if (node.id === "Hostel") {
        maxRoofY = 6.5;
        // --- 6. H-SHAPED RESIDENTIAL DORM COMPLEX ---
        [-3.0, 3.0].forEach((xOff) => {
          const dorm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 5.0, 7.4), new THREE.MeshStandardMaterial({ map: dormFacade, roughness: 0.6 }));
          dorm.position.set(xOff, 2.5, 0);
          dorm.castShadow = true;
          addWireframe(dorm, statusColor, 0.7);
          group.add(dorm);

          const roof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.4, 4), roofDarkMat);
          roof.position.set(xOff, 5.7, 0);
          roof.rotation.y = Math.PI / 4;
          roof.scale.set(1, 1, 2.8);
          group.add(roof);
        });

        const bridge = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.4, 2.2), glassCyanMat);
        bridge.position.set(0, 2.8, 0);
        addWireframe(bridge, statusColor, 0.8);
        group.add(bridge);
      } else if (node.id === "Medical_Center") {
        maxRoofY = 5.6;
        // --- MEDICAL CENTER & CAMPUS HEALTH CLINIC ---
        const clinicBody = new THREE.Mesh(
          new THREE.BoxGeometry(6.4, 4.4, 5.2),
          new THREE.MeshStandardMaterial({ map: labFacade, roughness: 0.4 })
        );
        clinicBody.position.y = 2.2;
        clinicBody.castShadow = true;
        addWireframe(clinicBody, statusColor, 0.75);
        group.add(clinicBody);

        // Emergency entrance portico
        const eCanopy = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.25, 2.2), metalTrimMat);
        eCanopy.position.set(0, 2.8, 2.8);
        group.add(eCanopy);

        // Luminous Red Medical Cross Sign on facade
        const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.6, 0.2), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        crossV.position.set(0, 5.4, 2.5);
        group.add(crossV);
        const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 0.2), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        crossH.position.set(0, 5.4, 2.5);
        group.add(crossH);
      } else if (node.id === "Sports_Complex") {
        maxRoofY = 5.2;
        // --- 7. DOMED STADIUM ARENA & SOCCER PITCH ---
        const arena = new THREE.Mesh(
          new THREE.CylinderGeometry(4.4, 4.6, 3.2, 32),
          new THREE.MeshStandardMaterial({ color: isNight ? 0x111c30 : 0xe2e8f0, roughness: 0.4, metalness: 0.6 })
        );
        arena.position.set(-2.2, 1.6, 0);
        arena.scale.set(1.2, 1, 0.9);
        arena.castShadow = true;
        addWireframe(arena, statusColor, 0.7);
        group.add(arena);

        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(4.4, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.8, transparent: true, opacity: 0.8 })
        );
        dome.position.set(-2.2, 3.2, 0);
        dome.scale.set(1.2, 0.65, 0.9);
        group.add(dome);

        // Running Track Oval & Soccer Pitch
        const track = new THREE.Mesh(
          new THREE.CylinderGeometry(3.4, 3.4, 0.08, 24),
          new THREE.MeshStandardMaterial({ color: isNight ? 0x991b1b : 0xef4444, roughness: 0.9 })
        );
        track.position.set(4.2, 0.16, 0);
        track.scale.set(1.3, 1, 0.9);
        group.add(track);

        const pitch = new THREE.Mesh(
          new THREE.BoxGeometry(3.0, 0.1, 2.0),
          new THREE.MeshStandardMaterial({ color: isNight ? 0x064e3b : 0x22c55e })
        );
        pitch.position.set(4.2, 0.24, 0);
        group.add(pitch);

        // 4 Stadium Floodlight Towers
        [
          [-5.5, -3.2],
          [-5.5, 3.2],
          [1.0, -3.2],
          [1.0, 3.2],
        ].forEach(([fx, fz]) => {
          const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 5.2, 8), metalTrimMat);
          tower.position.set(fx, 2.6, fz);
          group.add(tower);

          const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.3, 0.5), new THREE.MeshBasicMaterial({ color: 0xffffff }));
          lamp.position.set(fx, 5.2, fz);
          group.add(lamp);
        });
      } else if (node.id === "Cafeteria") {
        maxRoofY = 4.2;
        // --- 8. DINING PAVILION WITH OUTDOOR TERRACE & UMBRELLAS ---
        const caf = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.0, 3.0, 24), new THREE.MeshStandardMaterial({ map: labFacade, roughness: 0.3 }));
        caf.position.set(-1.0, 1.5, 0);
        caf.castShadow = true;
        addWireframe(caf, statusColor, 0.7);
        group.add(caf);

        const roof = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 0.4, 24), metalTrimMat);
        roof.position.set(-1.0, 3.1, 0);
        group.add(roof);

        // 3 Patio Cafe Umbrellas & Tables
        [
          [3.0, -1.5, 0xef4444],
          [3.4, 0.6, 0x0ea5e9],
          [2.2, 2.2, 0xfacc15],
        ].forEach(([ux, uz, uCol]) => {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 8), metalTrimMat);
          pole.position.set(ux as number, 0.7, uz as number);
          group.add(pole);

          const umbrella = new THREE.Mesh(new THREE.ConeGeometry(0.8, 0.35, 12), new THREE.MeshStandardMaterial({ color: uCol as number }));
          umbrella.position.set(ux as number, 1.4, uz as number);
          group.add(umbrella);

          const table = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.5, 12), concreteMat);
          table.position.set(ux as number, 0.25, uz as number);
          group.add(table);
        });
      } else if (node.id === "Student_Services") {
        maxRoofY = 9.8;
        // --- 9. STUDENT UNION ROTUNDA & CLOCK TOWER ---
        const rotunda = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 3.8, 24), glassCyanMat);
        rotunda.position.set(-1.5, 1.9, 0);
        addWireframe(rotunda, 0x00f0ff, 0.85);
        group.add(rotunda);

        // Clock Tower
        const tower = new THREE.Mesh(new THREE.BoxGeometry(1.8, 8.8, 1.8), concreteMat);
        tower.position.set(2.4, 4.4, 0);
        tower.castShadow = true;
        addWireframe(tower, statusColor, 0.7);
        group.add(tower);

        // 4 Illuminated Clock Faces
        [
          [0, 0.92, 0],
          [0, -0.92, Math.PI],
          [0.92, 0, Math.PI / 2],
          [-0.92, 0, -Math.PI / 2],
        ].forEach(([cx, cz, rot]) => {
          const clockMesh = new THREE.Mesh(
            new THREE.CircleGeometry(0.5, 16),
            new THREE.MeshBasicMaterial({ color: 0x00f0ff, side: THREE.DoubleSide })
          );
          clockMesh.position.set(2.4 + cx, 7.5, cz);
          clockMesh.rotation.y = rot;
          group.add(clockMesh);
        });

        const spire = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.0, 4), metalTrimMat);
        spire.position.set(2.4, 8.8 + 1.0, 0);
        spire.rotation.y = Math.PI / 4;
        group.add(spire);
      } else if (node.id === "Exam_Hall") {
        maxRoofY = 6.2;
        // --- 10. GRAND EXAMINATION HALL & AUDITORIUM CONVENTION ---
        const hall = new THREE.Mesh(new THREE.BoxGeometry(7.6, 4.5, 5.2), new THREE.MeshStandardMaterial({ map: towerFacade }));
        hall.position.set(0, 2.25, -0.7);
        hall.castShadow = true;
        addWireframe(hall, statusColor, 0.7);
        group.add(hall);

        [-3.0, -1.8, -0.6, 0.6, 1.8, 3.0].forEach((px) => {
          const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 3.8, 12), concreteMat);
          pillar.position.set(px, 1.9, 2.2);
          group.add(pillar);
        });

        const pediment = new THREE.Mesh(new THREE.ConeGeometry(4.2, 1.5, 3), concreteMat);
        pediment.position.set(0, 4.5, 2.2);
        pediment.rotation.z = Math.PI;
        pediment.rotation.y = Math.PI / 2;
        group.add(pediment);
      } else if (node.id === "Seminar_Room") {
        maxRoofY = 5.2;
        // --- 11. ANGLED MODERN AUDITORIUM POD WITH WATER FOUNTAIN ---
        const pod = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.8, 4.2), new THREE.MeshStandardMaterial({ map: labFacade }));
        pod.position.set(0, 1.9, -1.0);
        pod.rotation.y = -Math.PI / 12;
        pod.castShadow = true;
        addWireframe(pod, statusColor, 0.8);
        group.add(pod);

        const sloped = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 3.2, 16), glassCyanMat);
        sloped.position.set(1.6, 1.6, 1.4);
        group.add(sloped);

        // Water Fountain Pool
        const pool = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.1, 0.3, 20), concreteMat);
        pool.position.set(-2.2, 0.15, 2.0);
        group.add(pool);

        const water = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.12, 20), new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.85 }));
        water.position.set(-2.2, 0.32, 2.0);
        group.add(water);
      } else if (node.id === "Parking") {
        maxRoofY = 4.8;
        // --- 12. MULTI-LEVEL PARKING GARAGE WITH CARS & SPIRAL RAMP ---
        [0.2, 1.8, 3.4].forEach((dy) => {
          const deck = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.22, 5.2), concreteMat);
          deck.position.set(0, dy, 0);
          deck.receiveShadow = true;
          group.add(deck);
        });

        const ramp = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 3.6, 16, 1, true), metalTrimMat);
        ramp.position.set(4.0, 1.8, 0);
        group.add(ramp);

        // Parked Cars
        const carColors = [0x00f0ff, 0xef4444, 0xfacc15, 0xffffff, 0x10b981, 0xa855f7];
        [
          [-2.0, 0.45, -1.4, carColors[0]],
          [0.0, 0.45, -1.4, carColors[1]],
          [2.0, 0.45, -1.4, carColors[2]],
          [-2.0, 3.65, 1.4, carColors[3]],
          [0.0, 3.65, 1.4, carColors[4]],
          [2.0, 3.65, 1.4, carColors[5]],
        ].forEach(([cx, cy, cz, cCol]) => {
          const carBody = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.4, 0.7), new THREE.MeshStandardMaterial({ color: cCol as number }));
          carBody.position.set(cx as number, cy as number, cz as number);
          group.add(carBody);
        });
      } else if (node.id === "Bus_Stop") {
        maxRoofY = 3.6;
        // --- 13. CAMPUS TRANSIT HUB & SHUTTLE TERMINAL ---
        const apron = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.18, 4.4), new THREE.MeshStandardMaterial({ color: isNight ? 0x1a2638 : 0x475569 }));
        apron.position.set(0, 0.12, 0);
        group.add(apron);

        [-2.4, 0, 2.4].forEach((sx) => {
          const shelter = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.2, 1.4), glassCyanMat);
          shelter.position.set(sx, 1.1, -0.8);
          addWireframe(shelter, 0x00f0ff, 0.75);
          group.add(shelter);

          const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 1.6), metalTrimMat);
          canopy.position.set(sx, 2.25, -0.8);
          group.add(canopy);
        });

        // Shuttle Bus
        const busBody = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.3, 1.4), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
        busBody.position.set(0.6, 0.8, 1.1);
        group.add(busBody);

        const busWin = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.55, 1.45), glassCyanMat);
        busWin.position.set(0.6, 1.05, 1.1);
        group.add(busWin);
      } else {
        maxRoofY = 5.0;
        const fallbackMesh = new THREE.Mesh(
          new THREE.BoxGeometry(5.2, 4.0, 5.2),
          new THREE.MeshStandardMaterial({ map: labFacade, roughness: 0.5 })
        );
        fallbackMesh.position.y = 2.0;
        fallbackMesh.castShadow = true;
        addWireframe(fallbackMesh, statusColor, 0.7);
        group.add(fallbackMesh);
      }

      // --- FLOATING 3D BILLBOARD SPRITE BADGE ABOVE BUILDING ---
      const sprite = createBillboardSprite(node.label, isStart || isDest || isSelected);
      sprite.position.set(0, maxRoofY + 2.8, 0);
      sprite.visible = showLabels;
      group.add(sprite);

      // Volumetric holographic light pillar for Origin & Destination
      if (isStart || isDest) {
        const beaconGeo = new THREE.CylinderGeometry(0.35, 1.2, 16, 16, 1, true);
        const beaconMat = new THREE.MeshBasicMaterial({
          color: isStart ? 0x10b981 : 0xf43f5e,
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const beacon = new THREE.Mesh(beaconGeo, beaconMat);
        beacon.position.y = 8;
        group.add(beacon);

        // Ground Target Ring
        const ringGeo = new THREE.RingGeometry(3.6, 4.4, 32);
        const ringMat = new THREE.MeshBasicMaterial({
          color: isStart ? 0x10b981 : 0xf43f5e,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.2;
        group.add(ring);
      }

      scene.add(group);
      buildingMap.set(node.id, group);
    });

    buildingMeshesRef.current = buildingMap;
    animatedObjectsRef.current = animList;

    // --- 5. REALISTIC ASPHALT CAMPUS ROADS & PEDESTRIAN CROSSWALKS ---
    edges.forEach((edge) => {
      const u = node3DPositions.get(edge.source);
      const v = node3DPositions.get(edge.target);
      if (!u || !v) return;

      const dir = new THREE.Vector3().subVectors(v, u);
      const dist = dir.length();
      const mid = new THREE.Vector3().addVectors(u, v).multiplyScalar(0.5);

      // Wide Asphalt Roadway
      const roadGeo = new THREE.PlaneGeometry(2.4, dist);
      const roadMat = new THREE.MeshStandardMaterial({
        color: isNight ? 0x0c1322 : 0x475569,
        roughness: 0.75,
      });
      const road = new THREE.Mesh(roadGeo, roadMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(mid.x, 0.05, mid.z);

      const angle = Math.atan2(dir.x, dir.z);
      road.rotation.z = -angle;
      scene.add(road);

      // Glowing Center Dashed Line
      const pts = [
        new THREE.Vector3(u.x, 0.09, u.z),
        new THREE.Vector3(v.x, 0.09, v.z),
      ];
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const lineMat = new THREE.LineDashedMaterial({
        color: isNight ? 0x0284c7 : 0x94a3b8,
        dashSize: 1.8,
        gapSize: 1.0,
        linewidth: 2,
        transparent: true,
        opacity: 0.7,
      });
      const centerLine = new THREE.Line(lineGeo, lineMat);
      centerLine.computeLineDistances();
      scene.add(centerLine);

      // Road Curb Edges
      [-1.2, 1.2].forEach((cOff) => {
        const curbPts = [
          new THREE.Vector3(u.x, 0.07, u.z).add(new THREE.Vector3(Math.cos(angle) * cOff, 0, -Math.sin(angle) * cOff)),
          new THREE.Vector3(v.x, 0.07, v.z).add(new THREE.Vector3(Math.cos(angle) * cOff, 0, -Math.sin(angle) * cOff)),
        ];
        const curbGeo = new THREE.BufferGeometry().setFromPoints(curbPts);
        const curbMat = new THREE.LineBasicMaterial({ color: isNight ? 0x1e3a5f : 0x94a3b8, transparent: true, opacity: 0.4 });
        scene.add(new THREE.Line(curbGeo, curbMat));
      });
    });

    // --- 6. STREETLIGHTS & EXTENSIVE CAMPUS TREES ---
    const foliageColors = isNight ? [0x059669, 0x0284c7, 0x10b981] : [0x16a34a, 0x22c55e, 0x15803d];
    const treeCoords = [
      [-16, -10], [16, -10], [-24, 10], [24, 10],
      [-8, 14], [8, 14], [-18, -16], [18, -16],
      [-30, 0], [30, 0], [-4, -4], [4, 6],
      [-12, 8], [12, -6], [-22, -8], [22, 16],
      [-2, 18], [2, -18], [-28, 14], [28, -14],
      [-14, 2], [14, 2], [-8, -12], [8, -12]
    ];

    treeCoords.forEach(([tx, tz], i) => {
      const treeGroup = new THREE.Group();
      treeGroup.position.set(tx, 0, tz);

      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.22, 1.4, 6),
        new THREE.MeshStandardMaterial({ color: isNight ? 0x1e293b : 0x78350f })
      );
      trunk.position.y = 0.7;
      treeGroup.add(trunk);

      const crownCol = foliageColors[i % foliageColors.length];
      const crown = new THREE.Mesh(
        new THREE.ConeGeometry(1.1, 2.2, 6),
        new THREE.MeshStandardMaterial({ color: crownCol, roughness: 0.7 })
      );
      crown.position.y = 2.1;
      crown.castShadow = true;
      treeGroup.add(crown);

      scene.add(treeGroup);
    });

    // Streetlamps along road corridors
    const lampCoords = [
      [-14, -2], [14, 2], [-4, 8], [4, -8],
      [-20, 4], [20, -4], [0, 0], [0, 10], [0, -10]
    ];
    lampCoords.forEach(([lx, lz]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 8), metalTrimMat);
      pole.position.set(lx, 1.6, lz);
      scene.add(pole);

      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      lantern.position.set(lx, 3.2, lz);
      scene.add(lantern);
    });

    // --- 7. HIGHLIGHTED ROUTE SPLINE & PHOTON PARTICLE FLOW ---
    if (highlightedPath && highlightedPath.length >= 2) {
      const curvePoints: THREE.Vector3[] = [];
      highlightedPath.forEach((id) => {
        const pt = node3DPositions.get(id);
        if (pt) {
          curvePoints.push(new THREE.Vector3(pt.x, 2.8, pt.z));
        }
      });

      if (curvePoints.length >= 2) {
        const spline = new THREE.CatmullRomCurve3(curvePoints);
        routeSplineRef.current = spline;

        // Elevated Glowing 3D Route Tube
        const tubeGeo = new THREE.TubeGeometry(spline, 80, 0.48, 14, false);
        const tubeMat = new THREE.MeshStandardMaterial({
          color: 0x00f0ff,
          emissive: 0x00f0ff,
          emissiveIntensity: 1.5,
          roughness: 0.1,
          metalness: 0.9,
          transparent: true,
          opacity: 0.95,
        });
        const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
        scene.add(tubeMesh);

        // High-speed Glowing Photon Particle Orb
        const particleGeo = new THREE.SphereGeometry(1.0, 16, 16);
        const particleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const photon = new THREE.Mesh(particleGeo, particleMat);
        photon.position.copy(curvePoints[0]);
        scene.add(photon);
        photonParticleRef.current = photon;
      }
    }

    // --- 8. RAYCASTING INTERACTION ---
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2(-999, -999);

    const handlePointerMove = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(scene.children, true);

      let foundNode: CampusNode | null = null;
      for (const hit of intersects) {
        let parent = hit.object.parent;
        while (parent && parent !== scene) {
          if ((parent as any).userData?.node) {
            foundNode = (parent as any).userData.node;
            break;
          }
          parent = parent.parent;
        }
        if (foundNode) break;
      }

      setHoveredNode(foundNode);
      renderer.domElement.style.cursor = foundNode ? "pointer" : "grab";
    };

    const handleClick = () => {
      if (hoveredNode && onSelectNode) {
        SoundEngine.playClick();
        onSelectNode(hoveredNode);
      }
    };

    renderer.domElement.addEventListener("mousemove", handlePointerMove);
    renderer.domElement.addEventListener("click", handleClick);

    // --- 9. RENDER LOOP & FPS MONITOR ---
    let frameId: number;
    let lastTime = performance.now();
    let frameCount = 0;
    let fpsTimer = 0;

    const animate = (time: number) => {
      frameId = requestAnimationFrame(animate);

      const delta = (time - lastTime) / 1000;
      lastTime = time;

      frameCount++;
      fpsTimer += delta;
      if (fpsTimer >= 0.5) {
        setFps(Math.round(frameCount / fpsTimer));
        frameCount = 0;
        fpsTimer = 0;
      }

      controls.update();

      // Update animated objects (spire beacons, rotating crystal core)
      animatedObjectsRef.current.forEach((obj) => obj.update(time / 1000));

      // Animate photon particle traversing along computed route
      if (routeSplineRef.current && photonParticleRef.current) {
        const loopDuration = 3.6;
        const t = (time / 1000 / loopDuration) % 1.0;
        const pt = routeSplineRef.current.getPointAt(t);
        photonParticleRef.current.position.copy(pt);

        // Safe Elevated Panoramic Fly-through camera mode
        if (cameraView === "fly") {
          const lookAhead = (t + 0.08) % 1.0;
          const targetPt = routeSplineRef.current.getPointAt(lookAhead);
          camera.position.set(pt.x + 14, pt.y + 24, pt.z + 22);
          controls.target.set(targetPt.x, targetPt.y + 3, targetPt.z);
        }
      }

      renderer.render(scene, camera);
    };

    animate(performance.now());

    // Window Resize Handler
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 1200;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };

    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", handleResize);
      renderer.domElement.removeEventListener("mousemove", handlePointerMove);
      renderer.domElement.removeEventListener("click", handleClick);
      renderer.dispose();
      controls.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [nodes, edges, highlightedPath, selectedNodeId, startNodeId, destNodeId, lightingMode, cameraView, showLabels]);

  // Camera preset handlers
  const handleSetCamera = (view: "isometric" | "top" | "fly") => {
    setCameraView(view);
    SoundEngine.playClick();
    if (!cameraRef.current || !controlsRef.current) return;

    if (view === "isometric") {
      cameraRef.current.position.set(38, 48, 62);
      controlsRef.current.target.set(0, 2, 0);
    } else if (view === "top") {
      cameraRef.current.position.set(0, 95, 0.1);
      controlsRef.current.target.set(0, 0, 0);
    }
    controlsRef.current.update();
  };

  return (
    <div
      style={{
        position: "relative",
        borderRadius: "var(--radius-lg)",
        overflow: "hidden",
        border: "1px solid var(--border)",
        background: "radial-gradient(ellipse at 50% 0%, #0d1b2e 0%, #050b14 100%)",
        boxShadow: "0 16px 48px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.06)",
        width: "100%",
      }}
    >
      {/* 3D WebGL Canvas */}
      <div ref={containerRef} style={{ width: "100%", height: "780px" }} />

      {/* Top Left HUD: Engine Status */}
      <div
        style={{
          position: "absolute",
          top: "16px",
          left: "16px",
          display: "flex",
          gap: "8px",
          alignItems: "center",
          pointerEvents: "none",
          zIndex: 10,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "8px 16px",
            backgroundColor: "rgba(10, 18, 32, 0.88)",
            backdropFilter: "blur(14px)",
            borderRadius: "var(--radius-md)",
            border: "1px solid rgba(56, 189, 248, 0.3)",
            boxShadow: "0 4px 20px rgba(0, 0, 0, 0.5)",
          }}
        >
          <Activity size={15} style={{ color: "#00f0ff" }} />
          <span style={{ fontSize: "12.5px", fontWeight: 700, color: "var(--ink)", letterSpacing: "0.4px" }}>
            3D Digital Twin Full-Pane
          </span>
          <span
            style={{
              fontSize: "11px",
              color: "var(--ink-muted)",
              marginLeft: "4px",
              paddingLeft: "8px",
              borderLeft: "1px solid var(--border)",
            }}
          >
            {fps} FPS
          </span>
        </div>

        <div
          style={{
            padding: "8px 14px",
            backgroundColor: "rgba(10, 18, 32, 0.88)",
            backdropFilter: "blur(14px)",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--border)",
            fontSize: "12px",
            color: "var(--ink-soft)",
          }}
        >
          13 Architectural Landmarks • 19 Road Conduits
        </div>
      </div>

      {/* Top Right HUD: Controls Toolbar */}
      <div
        style={{
          position: "absolute",
          top: "16px",
          right: "16px",
          display: "flex",
          gap: "8px",
          alignItems: "center",
          zIndex: 10,
        }}
      >
        {/* Camera Presets */}
        <div
          style={{
            display: "inline-flex",
            backgroundColor: "rgba(10, 18, 32, 0.88)",
            backdropFilter: "blur(14px)",
            padding: "4px",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--border)",
          }}
        >
          <button
            type="button"
            onClick={() => handleSetCamera("isometric")}
            style={{
              padding: "5px 12px",
              borderRadius: "var(--radius-sm)",
              fontSize: "12px",
              fontWeight: 600,
              backgroundColor: cameraView === "isometric" ? "var(--primary)" : "transparent",
              color: cameraView === "isometric" ? "#030712" : "var(--ink-soft)",
              boxShadow: cameraView === "isometric" ? "0 0 12px rgba(0, 240, 255, 0.4)" : "none",
            }}
          >
            Isometric
          </button>
          <button
            type="button"
            onClick={() => handleSetCamera("top")}
            style={{
              padding: "5px 12px",
              borderRadius: "var(--radius-sm)",
              fontSize: "12px",
              fontWeight: 600,
              backgroundColor: cameraView === "top" ? "var(--primary)" : "transparent",
              color: cameraView === "top" ? "#030712" : "var(--ink-soft)",
              boxShadow: cameraView === "top" ? "0 0 12px rgba(0, 240, 255, 0.4)" : "none",
            }}
          >
            Top-Down
          </button>
          {highlightedPath.length >= 2 && (
            <button
              type="button"
              onClick={() => handleSetCamera("fly")}
              style={{
                padding: "5px 12px",
                borderRadius: "var(--radius-sm)",
                fontSize: "12px",
                fontWeight: 600,
                backgroundColor: cameraView === "fly" ? "var(--primary)" : "transparent",
                color: cameraView === "fly" ? "#030712" : "var(--ink-soft)",
                boxShadow: cameraView === "fly" ? "0 0 12px rgba(0, 240, 255, 0.4)" : "none",
              }}
            >
              Route Fly
            </button>
          )}
        </div>

        {/* Building Labels Toggle */}
        <button
          type="button"
          onClick={() => {
            setShowLabels((prev) => !prev);
            SoundEngine.playClick();
          }}
          title={showLabels ? "Hide 3D Building Labels" : "Show 3D Building Labels"}
          style={{
            padding: "8px 12px",
            backgroundColor: "rgba(10, 18, 32, 0.88)",
            backdropFilter: "blur(14px)",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--border)",
            color: showLabels ? "#00f0ff" : "var(--ink-soft)",
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            fontSize: "12px",
            fontWeight: 600,
            cursor: "pointer",
            boxShadow: showLabels ? "0 0 10px rgba(0, 240, 255, 0.25)" : "none",
          }}
        >
          <Layers size={14} />
          <span>Labels</span>
        </button>

        {/* Lighting Mode Toggle */}
        <button
          type="button"
          onClick={() => {
            setLightingMode((prev) => (prev === "night" ? "day" : "night"));
            SoundEngine.playClick();
          }}
          title={lightingMode === "night" ? "Switch to Architectural Daylight" : "Switch to Cyberpunk Twilight"}
          style={{
            padding: "8px 12px",
            backgroundColor: "rgba(10, 18, 32, 0.88)",
            backdropFilter: "blur(14px)",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--border)",
            color: lightingMode === "night" ? "#facc15" : "#38bdf8",
            display: "flex",
            alignItems: "center",
            cursor: "pointer",
          }}
        >
          {lightingMode === "night" ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>

      {/* Floating Hover Card HUD */}
      {hoveredNode && (
        <div
          style={{
            position: "absolute",
            bottom: "20px",
            left: "20px",
            padding: "12px 18px",
            backgroundColor: "rgba(10, 18, 32, 0.94)",
            backdropFilter: "blur(16px)",
            border: "1px solid rgba(0, 240, 255, 0.4)",
            borderRadius: "var(--radius-md)",
            boxShadow: "0 8px 30px rgba(0, 0, 0, 0.6), 0 0 20px rgba(0, 240, 255, 0.2)",
            pointerEvents: "none",
            animation: "fadeIn 0.15s ease",
            zIndex: 15,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "3px" }}>
            <span style={{ width: "9px", height: "9px", borderRadius: "50%", backgroundColor: "#00f0ff", boxShadow: "0 0 10px #00f0ff" }} />
            <span style={{ fontSize: "14px", fontWeight: 700, color: "#fff" }}>
              {hoveredNode.label}
            </span>
            <span className="font-mono" style={{ fontSize: "11.5px", color: "var(--ink-muted)" }}>
              [{hoveredNode.id}]
            </span>
          </div>
          <div style={{ fontSize: "12px", color: "var(--ink-soft)" }}>
            Campus Coordinates: ({hoveredNode.x}, {hoveredNode.y}) • Click building to set as route endpoint
          </div>
        </div>
      )}

      {/* Bottom Right Legend */}
      <div
        style={{
          position: "absolute",
          bottom: "20px",
          right: "20px",
          padding: "8px 16px",
          backgroundColor: "rgba(10, 18, 32, 0.88)",
          backdropFilter: "blur(14px)",
          borderRadius: "var(--radius-md)",
          border: "1px solid var(--border)",
          fontSize: "11.5px",
          color: "var(--ink-muted)",
          display: "flex",
          gap: "16px",
          pointerEvents: "none",
          zIndex: 10,
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <span style={{ width: "9px", height: "9px", borderRadius: "50%", backgroundColor: "#10b981", boxShadow: "0 0 8px #10b981" }} />
          Origin
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <span style={{ width: "9px", height: "9px", borderRadius: "50%", backgroundColor: "#f43f5e", boxShadow: "0 0 8px #f43f5e" }} />
          Destination
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <span style={{ width: "16px", height: "3px", backgroundColor: "#00f0ff", boxShadow: "0 0 8px #00f0ff" }} />
          Route Spline
        </span>
      </div>
    </div>
  );
}

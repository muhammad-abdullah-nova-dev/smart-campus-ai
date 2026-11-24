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

      // Window border/frame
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
      // Map x in [0, 10] -> X in [-34, 34]
      const px = ((n.x - 5) / 5) * 34;
      // Map y in [0, 5] -> Z in [20, -20]
      const pz = -((n.y - 2.5) / 2.5) * 20;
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

    const width = container.clientWidth || 920;
    const height = 560;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 500);
    camera.position.set(28, 36, 48);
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
    renderer.toneMappingExposure = 1.25;
    rendererRef.current = renderer;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2.05; // Keep above ground plane
    controls.minDistance = 12;
    controls.maxDistance = 140;
    controls.target.set(0, 0, 0);
    controlsRef.current = controls;

    // --- 2. LIGHTING & ATMOSPHERE ---
    const isNight = lightingMode === "night";
    scene.background = new THREE.Color(isNight ? 0x050811 : 0xdfe6f0);
    scene.fog = new THREE.FogExp2(isNight ? 0x050811 : 0xdfe6f0, isNight ? 0.01 : 0.006);

    const ambientLight = new THREE.AmbientLight(
      isNight ? 0x162238 : 0xffffff,
      isNight ? 1.6 : 2.0
    );
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(
      isNight ? 0x38bdf8 : 0xfffaed,
      isNight ? 2.5 : 3.0
    );
    sunLight.position.set(45, 60, 35);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 150;
    sunLight.shadow.camera.left = -50;
    sunLight.shadow.camera.right = 50;
    sunLight.shadow.camera.top = 50;
    sunLight.shadow.camera.bottom = -50;
    scene.add(sunLight);

    const cyanRim = new THREE.PointLight(0x00f0ff, isNight ? 4.0 : 0.5, 160);
    cyanRim.position.set(-35, 25, -35);
    scene.add(cyanRim);

    const purpleFill = new THREE.PointLight(0xa855f7, isNight ? 2.5 : 0.4, 140);
    purpleFill.position.set(35, 15, -35);
    scene.add(purpleFill);

    // --- 3. GROUND DISTRICT & REFLECTIVE ASPHALT ---
    const groundGeo = new THREE.PlaneGeometry(180, 180);
    const groundMat = new THREE.MeshStandardMaterial({
      color: isNight ? 0x090f1d : 0xf1f5f9,
      roughness: 0.65,
      metalness: 0.25,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.05;
    ground.receiveShadow = true;
    scene.add(ground);

    // Grid helper overlay
    const grid = new THREE.GridHelper(
      160,
      80,
      isNight ? 0x0ea5e9 : 0x94a3b8,
      isNight ? 0x111c30 : 0xcfd8e3
    );
    grid.position.y = 0.01;
    scene.add(grid);

    // Reusable Materials
    const wallColorHex = isNight ? "#0d182b" : "#e2e8f0";
    const windowLitHex = isNight ? "#ffe082" : "#93c5fd";
    const windowUnlitHex = isNight ? "#111c2e" : "#cbd5e1";
    const towerFacade = createFacadeTexture(6, 12, wallColorHex, windowLitHex, windowUnlitHex);
    const dormFacade = createFacadeTexture(8, 6, wallColorHex, windowLitHex, windowUnlitHex);
    const labFacade = createFacadeTexture(6, 6, wallColorHex, "#38bdf8", windowUnlitHex);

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
      opacity: 0.75,
    });
    const metalTrimMat = new THREE.MeshStandardMaterial({
      color: isNight ? 0x334155 : 0x64748b,
      metalness: 0.8,
      roughness: 0.3,
    });

    // Helper: Add wireframe highlight to mesh
    const addWireframe = (mesh: THREE.Mesh, colorHex: number, opacity = 0.7) => {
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
      const plazaGeo = new THREE.CylinderGeometry(5.2, 5.5, 0.25, 24);
      const plazaMat = new THREE.MeshStandardMaterial({
        color: isNight ? 0x111c30 : 0xd8e1ec,
        roughness: 0.85,
      });
      const plaza = new THREE.Mesh(plazaGeo, plazaMat);
      plaza.position.y = 0.12;
      plaza.receiveShadow = true;
      group.add(plaza);

      // BUILDINGS SWITCH:
      if (node.id === "Main_Gate") {
        // --- 1. MONUMENTAL TWIN ENTRANCE TOWERS & SECURITY ARCHWAY ---
        [-2.4, 2.4].forEach((xOff) => {
          const towerGeo = new THREE.BoxGeometry(1.6, 5.2, 1.8);
          const towerMat = new THREE.MeshStandardMaterial({
            color: isNight ? 0x1e2e48 : 0xf1f5f9,
            roughness: 0.4,
            metalness: 0.5,
          });
          const tower = new THREE.Mesh(towerGeo, towerMat);
          tower.position.set(xOff, 2.6, 0);
          tower.castShadow = true;
          tower.receiveShadow = true;
          addWireframe(tower, statusColor, 0.8);
          group.add(tower);

          // Tower decorative top capital
          const capGeo = new THREE.BoxGeometry(1.9, 0.4, 2.1);
          const cap = new THREE.Mesh(capGeo, metalTrimMat);
          cap.position.set(xOff, 5.3, 0);
          group.add(cap);
        });

        // Overhead Suspended Arch Beam
        const archGeo = new THREE.BoxGeometry(6.4, 0.7, 1.2);
        const archMat = new THREE.MeshStandardMaterial({
          color: isNight ? 0x0b1322 : 0x334155,
          metalness: 0.8,
          roughness: 0.2,
        });
        const arch = new THREE.Mesh(archGeo, archMat);
        arch.position.set(0, 4.6, 0);
        addWireframe(arch, statusColor, 0.9);
        group.add(arch);

        // Glowing Welcome Display Pylon
        const signGeo = new THREE.BoxGeometry(4.0, 0.5, 0.2);
        const signMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
        const sign = new THREE.Mesh(signGeo, signMat);
        sign.position.set(0, 4.6, 0.65);
        group.add(sign);

        // Security checkpoint booth & barrier arms
        const boothGeo = new THREE.BoxGeometry(1.2, 1.6, 1.2);
        const booth = new THREE.Mesh(boothGeo, glassCyanMat);
        booth.position.set(0, 0.8, 0);
        group.add(booth);

        const barrierGeo = new THREE.CylinderGeometry(0.04, 0.04, 2.2, 8);
        const barrierMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
        const barrier = new THREE.Mesh(barrierGeo, barrierMat);
        barrier.rotation.z = Math.PI / 2;
        barrier.position.set(0, 1.0, 0.9);
        group.add(barrier);
      } else if (node.id === "Admin_Block") {
        // --- 2. CENTRAL EXECUTIVE SKYSCRAPER WITH 3 SETBACK TIERS ---
        // Tier 1: Grand Podium
        const t1Geo = new THREE.BoxGeometry(5.8, 3.2, 5.8);
        const t1Mat = new THREE.MeshStandardMaterial({
          map: towerFacade,
          roughness: 0.4,
          metalness: 0.6,
        });
        const t1 = new THREE.Mesh(t1Geo, t1Mat);
        t1.position.y = 1.6;
        t1.castShadow = true;
        addWireframe(t1, statusColor, 0.7);
        group.add(t1);

        // Tier 2: Mid Tower
        const t2Geo = new THREE.BoxGeometry(4.4, 4.6, 4.4);
        const t2 = new THREE.Mesh(t2Geo, t1Mat);
        t2.position.y = 3.2 + 2.3;
        t2.castShadow = true;
        addWireframe(t2, statusColor, 0.7);
        group.add(t2);

        // Tier 3: Penthouse / Executive Boardroom
        const t3Geo = new THREE.BoxGeometry(3.2, 2.4, 3.2);
        const t3 = new THREE.Mesh(t3Geo, glassCyanMat);
        t3.position.y = 3.2 + 4.6 + 1.2;
        addWireframe(t3, 0x00f0ff, 0.9);
        group.add(t3);

        // Rooftop Helipad
        const heliGeo = new THREE.CylinderGeometry(1.4, 1.4, 0.15, 16);
        const heliMat = new THREE.MeshStandardMaterial({
          color: isNight ? 0x1e293b : 0x64748b,
          roughness: 0.7,
        });
        const heli = new THREE.Mesh(heliGeo, heliMat);
        heli.position.y = 3.2 + 4.6 + 2.4 + 0.08;
        group.add(heli);

        // Helipad Yellow 'H'
        const hBarGeo = new THREE.BoxGeometry(0.8, 0.05, 0.18);
        const hMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
        const hBar = new THREE.Mesh(hBarGeo, hMat);
        hBar.position.y = heli.position.y + 0.08;
        group.add(hBar);

        // Communication Spire with Blinking Beacon
        const spireGeo = new THREE.CylinderGeometry(0.06, 0.18, 4.2, 8);
        const spire = new THREE.Mesh(spireGeo, metalTrimMat);
        spire.position.set(0, 11.5 + 2.1, 0);
        group.add(spire);

        const beaconGeo = new THREE.SphereGeometry(0.2, 12, 12);
        const beaconMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
        const beacon = new THREE.Mesh(beaconGeo, beaconMat);
        beacon.position.set(0, 11.5 + 4.2, 0);
        group.add(beacon);

        animList.push({
          mesh: beacon,
          update: (t) => {
            const intensity = Math.sin(t * 8) > 0 ? 1 : 0.2;
            (beacon.material as THREE.MeshBasicMaterial).color.setRGB(intensity, 0.1, 0.2);
          },
        });
      } else if (node.id === "Library") {
        // --- 3. MODERN ATRIUM LIBRARY WITH STEPPED WINGS & READING ROTUNDA ---
        // Central Glass Barrel Vault Atrium
        const atriumGeo = new THREE.CylinderGeometry(2.4, 2.4, 4.8, 24);
        const atrium = new THREE.Mesh(atriumGeo, glassCyanMat);
        atrium.position.y = 2.4;
        addWireframe(atrium, 0x00f0ff, 0.85);
        group.add(atrium);

        // Dome Skylight
        const domeGeo = new THREE.SphereGeometry(2.4, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
        const dome = new THREE.Mesh(domeGeo, glassCyanMat);
        dome.position.y = 4.8;
        group.add(dome);

        // Flanking Reading Wings (East & West)
        [-3.2, 3.2].forEach((xOff) => {
          const wingGeo = new THREE.BoxGeometry(2.8, 3.6, 4.8);
          const wingMat = new THREE.MeshStandardMaterial({
            map: dormFacade,
            roughness: 0.5,
          });
          const wing = new THREE.Mesh(wingGeo, wingMat);
          wing.position.set(xOff, 1.8, 0);
          wing.castShadow = true;
          addWireframe(wing, statusColor, 0.7);
          group.add(wing);

          // Rooftop study terrace railing
          const railGeo = new THREE.BoxGeometry(2.7, 0.4, 4.7);
          const rail = new THREE.Mesh(railGeo, metalTrimMat);
          rail.position.set(xOff, 3.8, 0);
          group.add(rail);
        });

        // Grand Colonnade Entrance Portico (4 pillars)
        [-1.8, -0.6, 0.6, 1.8].forEach((px) => {
          const colGeo = new THREE.CylinderGeometry(0.12, 0.15, 3.0, 12);
          const col = new THREE.Mesh(colGeo, concreteMat);
          col.position.set(px, 1.5, 2.6);
          group.add(col);
        });
        const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.35, 1.4), concreteMat);
        porticoRoof.position.set(0, 3.1, 2.6);
        group.add(porticoRoof);
      } else if (node.id === "Science_Block") {
        // --- 4. HIGH-TECH MULTI-WING LAB COMPLEX WITH RADIO DISH & EXHAUST ---
        // Main L-shaped building
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 4.5, 2.8), new THREE.MeshStandardMaterial({ map: labFacade }));
        b1.position.set(0, 2.25, -1.0);
        b1.castShadow = true;
        addWireframe(b1, statusColor, 0.7);
        group.add(b1);

        const b2 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 4.0, 3.8), new THREE.MeshStandardMaterial({ map: labFacade }));
        b2.position.set(-1.8, 2.0, 1.2);
        b2.castShadow = true;
        addWireframe(b2, statusColor, 0.7);
        group.add(b2);

        // Rooftop Parabolic Satellite Dish
        const dishMount = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 1.2, 8), metalTrimMat);
        dishMount.position.set(1.4, 4.5 + 0.6, -1.0);
        group.add(dishMount);

        const dishGeo = new THREE.SphereGeometry(1.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.8);
        const dishMat = new THREE.MeshStandardMaterial({
          color: 0x00f0ff,
          emissive: 0x00f0ff,
          emissiveIntensity: 0.6,
          side: THREE.DoubleSide,
        });
        const dish = new THREE.Mesh(dishGeo, dishMat);
        dish.position.set(1.4, 5.7, -1.0);
        dish.rotation.x = Math.PI / 4;
        dish.rotation.y = Math.PI / 6;
        group.add(dish);

        // 3 Stainless Steel Cleanroom Exhaust Stacks
        [-0.8, -0.2, 0.4].forEach((sx, i) => {
          const stackGeo = new THREE.CylinderGeometry(0.12, 0.12, 1.8 + i * 0.3, 10);
          const stack = new THREE.Mesh(stackGeo, metalTrimMat);
          stack.position.set(sx, 4.5 + (1.8 + i * 0.3) / 2, -1.2);
          group.add(stack);
        });

        // HVAC Chiller Box
        const hvac = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 1.4), metalTrimMat);
        hvac.position.set(-1.8, 4.4, 1.2);
        group.add(hvac);
      } else if (node.id === "AI_Lab") {
        // --- 5. CYBER RESEARCH OCTAGONAL PAVILION WITH PULSING CRYSTAL CORE ---
        const octGeo = new THREE.CylinderGeometry(3.6, 3.8, 3.4, 8);
        const octMat = new THREE.MeshStandardMaterial({
          color: isNight ? 0x0d1c33 : 0x1e293b,
          roughness: 0.3,
          metalness: 0.8,
        });
        const octMesh = new THREE.Mesh(octGeo, octMat);
        octMesh.position.y = 1.7;
        octMesh.castShadow = true;
        addWireframe(octMesh, 0x00f0ff, 0.95);
        group.add(octMesh);

        // Elevated Glass Observation Dome
        const domeGeo = new THREE.SphereGeometry(2.2, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2);
        const dome = new THREE.Mesh(domeGeo, glassCyanMat);
        dome.position.y = 3.4;
        group.add(dome);

        // Pulsing Holographic Crystal Core (floating rotating icosahedron)
        const coreGeo = new THREE.IcosahedronGeometry(1.1, 0);
        const coreMat = new THREE.MeshStandardMaterial({
          color: 0x00f0ff,
          emissive: 0x00f0ff,
          emissiveIntensity: 1.2,
          wireframe: true,
        });
        const core = new THREE.Mesh(coreGeo, coreMat);
        core.position.y = 4.4;
        group.add(core);

        animList.push({
          mesh: core,
          update: (t) => {
            core.rotation.y = t * 1.5;
            core.rotation.x = Math.sin(t) * 0.5;
            const s = 1.0 + Math.sin(t * 4) * 0.15;
            core.scale.set(s, s, s);
          },
        });

        // Cybernetic Server Exhaust Vents (glowing blue rings)
        const ventRingGeo = new THREE.TorusGeometry(3.85, 0.08, 8, 32);
        const ventRingMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
        const ventRing = new THREE.Mesh(ventRingGeo, ventRingMat);
        ventRing.rotation.x = Math.PI / 2;
        ventRing.position.y = 2.5;
        group.add(ventRing);
      } else if (node.id === "Hostel") {
        // --- 6. H-SHAPED MULTI-STORY RESIDENTIAL DORM COMPLEX ---
        // Parallel Dorm Blocks
        [-2.4, 2.4].forEach((xOff) => {
          const dormGeo = new THREE.BoxGeometry(2.0, 4.2, 6.2);
          const dormMat = new THREE.MeshStandardMaterial({
            map: dormFacade,
            roughness: 0.6,
          });
          const dorm = new THREE.Mesh(dormGeo, dormMat);
          dorm.position.set(xOff, 2.1, 0);
          dorm.castShadow = true;
          addWireframe(dorm, statusColor, 0.7);
          group.add(dorm);

          // Pitched Dorm Roof
          const roofGeo = new THREE.ConeGeometry(2.3, 1.2, 4);
          const roof = new THREE.Mesh(roofGeo, roofDarkMat);
          roof.position.set(xOff, 4.8, 0);
          roof.rotation.y = Math.PI / 4;
          roof.scale.set(1, 1, 2.6);
          group.add(roof);
        });

        // Central Connecting Lounge Bridge
        const bridgeGeo = new THREE.BoxGeometry(3.2, 2.0, 1.8);
        const bridge = new THREE.Mesh(bridgeGeo, glassCyanMat);
        bridge.position.set(0, 2.4, 0);
        addWireframe(bridge, statusColor, 0.8);
        group.add(bridge);

        // Inner Courtyard Grass & Bench
        const grassGeo = new THREE.CylinderGeometry(1.6, 1.6, 0.1, 16);
        const grassMat = new THREE.MeshStandardMaterial({ color: isNight ? 0x064e3b : 0x15803d });
        const grass = new THREE.Mesh(grassGeo, grassMat);
        grass.position.set(0, 0.28, -1.8);
        group.add(grass);
      } else if (node.id === "Sports_Complex") {
        // --- 7. DOMED STADIUM ARENA & OLYMPIC TRACK SOCCER PITCH ---
        // Elliptical Stadium Arena
        const arenaGeo = new THREE.CylinderGeometry(3.6, 3.8, 2.6, 32);
        const arenaMat = new THREE.MeshStandardMaterial({
          color: isNight ? 0x111c30 : 0xe2e8f0,
          roughness: 0.4,
          metalness: 0.6,
        });
        const arena = new THREE.Mesh(arenaGeo, arenaMat);
        arena.position.set(-1.8, 1.3, 0);
        arena.scale.set(1.2, 1, 0.9);
        arena.castShadow = true;
        addWireframe(arena, statusColor, 0.7);
        group.add(arena);

        // Translucent Dome Truss Roof
        const domeGeo = new THREE.SphereGeometry(3.6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
        const domeMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          roughness: 0.15,
          metalness: 0.8,
          transparent: true,
          opacity: 0.8,
        });
        const dome = new THREE.Mesh(domeGeo, domeMat);
        dome.position.set(-1.8, 2.6, 0);
        dome.scale.set(1.2, 0.6, 0.9);
        group.add(dome);

        // Outdoor Running Track Oval (Red Tartan)
        const trackGeo = new THREE.CylinderGeometry(2.8, 2.8, 0.08, 24);
        const trackMat = new THREE.MeshStandardMaterial({
          color: isNight ? 0x991b1b : 0xef4444,
          roughness: 0.9,
        });
        const track = new THREE.Mesh(trackGeo, trackMat);
        track.position.set(3.4, 0.15, 0);
        track.scale.set(1.3, 1, 0.9);
        group.add(track);

        // Inner Green Soccer Pitch
        const pitchGeo = new THREE.BoxGeometry(2.4, 0.1, 1.6);
        const pitchMat = new THREE.MeshStandardMaterial({ color: isNight ? 0x064e3b : 0x22c55e });
        const pitch = new THREE.Mesh(pitchGeo, pitchMat);
        pitch.position.set(3.4, 0.22, 0);
        group.add(pitch);

        // 4 Stadium Floodlight Towers
        [
          [-4.5, -2.5],
          [-4.5, 2.5],
          [0.8, -2.5],
          [0.8, 2.5],
        ].forEach(([fx, fz]) => {
          const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 4.2, 8), metalTrimMat);
          tower.position.set(fx, 2.1, fz);
          group.add(tower);

          const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 0.4), new THREE.MeshBasicMaterial({ color: 0xffffff }));
          lamp.position.set(fx, 4.2, fz);
          group.add(lamp);
        });
      } else if (node.id === "Cafeteria") {
        // --- 8. DINING PAVILION WITH OUTDOOR TERRACE & UMBRELLAS ---
        const cafGeo = new THREE.CylinderGeometry(3.2, 3.4, 2.4, 24);
        const cafMat = new THREE.MeshStandardMaterial({
          map: labFacade,
          roughness: 0.3,
        });
        const caf = new THREE.Mesh(cafGeo, cafMat);
        caf.position.set(-0.8, 1.2, 0);
        caf.castShadow = true;
        addWireframe(caf, statusColor, 0.7);
        group.add(caf);

        // Cantilevered Organic Timber Roof
        const roofGeo = new THREE.CylinderGeometry(3.8, 3.8, 0.35, 24);
        const roof = new THREE.Mesh(roofGeo, metalTrimMat);
        roof.position.set(-0.8, 2.5, 0);
        group.add(roof);

        // 3 Patio Cafe Umbrellas & Tables
        [
          [2.4, -1.2, 0xef4444],
          [2.8, 0.5, 0x0ea5e9],
          [1.8, 1.8, 0xfacc15],
        ].forEach(([ux, uz, uCol]) => {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 8), metalTrimMat);
          pole.position.set(ux as number, 0.6, uz as number);
          group.add(pole);

          const umbrella = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.3, 12), new THREE.MeshStandardMaterial({ color: uCol as number }));
          umbrella.position.set(ux as number, 1.2, uz as number);
          group.add(umbrella);

          const table = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.45, 12), concreteMat);
          table.position.set(ux as number, 0.25, uz as number);
          group.add(table);
        });
      } else if (node.id === "Student_Services") {
        // --- 9. STUDENT UNION ROTUNDA & CLOCK TOWER ---
        const rotundaGeo = new THREE.CylinderGeometry(2.8, 2.8, 3.2, 24);
        const rotunda = new THREE.Mesh(rotundaGeo, glassCyanMat);
        rotunda.position.set(-1.2, 1.6, 0);
        addWireframe(rotunda, 0x00f0ff, 0.85);
        group.add(rotunda);

        // Clock Tower
        const towerGeo = new THREE.BoxGeometry(1.4, 7.2, 1.4);
        const tower = new THREE.Mesh(towerGeo, concreteMat);
        tower.position.set(2.0, 3.6, 0);
        tower.castShadow = true;
        addWireframe(tower, statusColor, 0.7);
        group.add(tower);

        // 4 Illuminated Clock Faces
        [
          [0, 0.72, 0],
          [0, -0.72, Math.PI],
          [0.72, 0, Math.PI / 2],
          [-0.72, 0, -Math.PI / 2],
        ].forEach(([cx, cz, rot]) => {
          const clockMesh = new THREE.Mesh(
            new THREE.CircleGeometry(0.4, 16),
            new THREE.MeshBasicMaterial({ color: 0x00f0ff, side: THREE.DoubleSide })
          );
          clockMesh.position.set(2.0 + cx, 6.2, cz);
          clockMesh.rotation.y = rot;
          group.add(clockMesh);
        });

        // Pyramidal Tower Spire
        const spire = new THREE.Mesh(new THREE.ConeGeometry(1.0, 1.6, 4), metalTrimMat);
        spire.position.set(2.0, 7.2 + 0.8, 0);
        spire.rotation.y = Math.PI / 4;
        group.add(spire);
      } else if (node.id === "Exam_Hall") {
        // --- 10. GRAND EXAMINATION HALL & AUDITORIUM CONVENTION ---
        const hallGeo = new THREE.BoxGeometry(6.4, 3.8, 4.4);
        const hall = new THREE.Mesh(hallGeo, new THREE.MeshStandardMaterial({ map: towerFacade }));
        hall.position.set(0, 1.9, -0.6);
        hall.castShadow = true;
        addWireframe(hall, statusColor, 0.7);
        group.add(hall);

        // Ceremonial Colonnade (6 pillars)
        [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].forEach((px) => {
          const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.2, 12), concreteMat);
          pillar.position.set(px, 1.6, 1.8);
          group.add(pillar);
        });

        // Triangular Pediment Entablature
        const pedimentGeo = new THREE.ConeGeometry(3.6, 1.2, 3);
        const pediment = new THREE.Mesh(pedimentGeo, concreteMat);
        pediment.position.set(0, 3.8, 1.8);
        pediment.rotation.z = Math.PI;
        pediment.rotation.y = Math.PI / 2;
        group.add(pediment);
      } else if (node.id === "Seminar_Room") {
        // --- 11. ANGLED MODERN AUDITORIUM POD WITH WATER FOUNTAIN ---
        const podGeo = new THREE.BoxGeometry(4.8, 3.2, 3.6);
        const pod = new THREE.Mesh(podGeo, new THREE.MeshStandardMaterial({ map: labFacade }));
        pod.position.set(0, 1.6, -0.8);
        pod.rotation.y = -Math.PI / 12;
        pod.castShadow = true;
        addWireframe(pod, statusColor, 0.8);
        group.add(pod);

        // Sloped Glass Auditorium Front
        const slopedGeo = new THREE.CylinderGeometry(1.8, 2.4, 2.6, 16);
        const sloped = new THREE.Mesh(slopedGeo, glassCyanMat);
        sloped.position.set(1.4, 1.3, 1.2);
        group.add(sloped);

        // Roundabout Fountain
        const poolGeo = new THREE.CylinderGeometry(1.6, 1.7, 0.25, 20);
        const pool = new THREE.Mesh(poolGeo, concreteMat);
        pool.position.set(-1.8, 0.15, 1.8);
        group.add(pool);

        const waterGeo = new THREE.CylinderGeometry(1.4, 1.4, 0.1, 20);
        const water = new THREE.Mesh(waterGeo, new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.8 }));
        water.position.set(-1.8, 0.28, 1.8);
        group.add(water);
      } else if (node.id === "Parking") {
        // --- 12. MULTI-LEVEL PARKING GARAGE WITH CARS & SPIRAL RAMP ---
        // 3 Concrete Parking Decks
        [0.2, 1.6, 3.0].forEach((dy, level) => {
          const deckGeo = new THREE.BoxGeometry(5.8, 0.2, 4.4);
          const deck = new THREE.Mesh(deckGeo, concreteMat);
          deck.position.set(0, dy, 0);
          deck.receiveShadow = true;
          group.add(deck);

          // Support pillars
          if (level < 2) {
            [-2.4, 2.4].forEach((px) => {
              [-1.8, 1.8].forEach((pz) => {
                const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.4, 0.3), concreteMat);
                pillar.position.set(px, dy + 0.7, pz);
                group.add(pillar);
              });
            });
          }
        });

        // Spiral Access Ramp Cylinder
        const rampGeo = new THREE.CylinderGeometry(1.2, 1.2, 3.2, 16, 1, true);
        const ramp = new THREE.Mesh(rampGeo, metalTrimMat);
        ramp.position.set(3.4, 1.6, 0);
        group.add(ramp);

        // Parked Low-Poly Miniature Cars (6 cars across levels)
        const carColors = [0x00f0ff, 0xef4444, 0xfacc15, 0xffffff, 0x10b981, 0xa855f7];
        [
          [-1.6, 0.45, -1.2, carColors[0]],
          [0.0, 0.45, -1.2, carColors[1]],
          [1.6, 0.45, -1.2, carColors[2]],
          [-1.6, 3.25, 1.2, carColors[3]],
          [0.0, 3.25, 1.2, carColors[4]],
          [1.6, 3.25, 1.2, carColors[5]],
        ].forEach(([cx, cy, cz, cCol]) => {
          const carBody = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.35, 0.6), new THREE.MeshStandardMaterial({ color: cCol as number }));
          carBody.position.set(cx as number, cy as number, cz as number);
          group.add(carBody);

          const carCabin = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 0.5), glassCyanMat);
          carCabin.position.set(cx as number, (cy as number) + 0.28, cz as number);
          group.add(carCabin);
        });
      } else if (node.id === "Bus_Stop") {
        // --- 13. CAMPUS TRANSIT HUB & SHUTTLE TERMINAL ---
        // Paved Transit Apron with Yellow Line
        const apronGeo = new THREE.BoxGeometry(6.4, 0.15, 3.6);
        const apronMat = new THREE.MeshStandardMaterial({ color: isNight ? 0x1a2638 : 0x475569 });
        const apron = new THREE.Mesh(apronGeo, apronMat);
        apron.position.set(0, 0.1, 0);
        group.add(apron);

        // 3 Modern Glass Passenger Shelters
        [-2.0, 0, 2.0].forEach((sx) => {
          // Curved Glass Canopy
          const shelterGeo = new THREE.BoxGeometry(1.6, 1.8, 1.2);
          const shelter = new THREE.Mesh(shelterGeo, glassCyanMat);
          shelter.position.set(sx, 0.9, -0.6);
          addWireframe(shelter, 0x00f0ff, 0.7);
          group.add(shelter);

          // Roof Canopy
          const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.15, 1.4), metalTrimMat);
          canopy.position.set(sx, 1.85, -0.6);
          group.add(canopy);

          // Digital Route Info Totem
          const totem = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.4, 0.15), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
          totem.position.set(sx + 0.9, 0.7, -0.6);
          group.add(totem);
        });

        // Miniature Campus Shuttle Bus
        const busBody = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 1.2), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
        busBody.position.set(0.5, 0.7, 0.9);
        group.add(busBody);

        const busWindows = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.45, 1.25), glassCyanMat);
        busWindows.position.set(0.5, 0.9, 0.9);
        group.add(busWindows);

        // Bus Headlights
        [-0.4, 0.4].forEach((hz) => {
          const headlight = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
          headlight.position.set(2.12, 0.5, 0.9 + hz);
          group.add(headlight);
        });
      }

      // Vertical energy beacon for Origin & Destination
      if (isStart || isDest) {
        const beaconGeo = new THREE.CylinderGeometry(0.4, 0.4, 40, 12, 1, true);
        const beaconMat = new THREE.MeshBasicMaterial({
          color: isStart ? 0x10b981 : 0xf43f5e,
          transparent: true,
          opacity: 0.35,
          side: THREE.DoubleSide,
        });
        const beacon = new THREE.Mesh(beaconGeo, beaconMat);
        beacon.position.y = 20;
        group.add(beacon);

        // Ground Target Ring
        const ringGeo = new THREE.RingGeometry(3.0, 3.8, 32);
        const ringMat = new THREE.MeshBasicMaterial({
          color: isStart ? 0x10b981 : 0xf43f5e,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.15;
        group.add(ring);
      }

      scene.add(group);
      buildingMap.set(node.id, group);
    });

    buildingMeshesRef.current = buildingMap;
    animatedObjectsRef.current = animList;

    // --- 5. REALISTIC CAMPUS ROADS & NEON EDGES ---
    edges.forEach((edge) => {
      const u = node3DPositions.get(edge.source);
      const v = node3DPositions.get(edge.target);
      if (!u || !v) return;

      const dir = new THREE.Vector3().subVectors(v, u);
      const dist = dir.length();
      const mid = new THREE.Vector3().addVectors(u, v).multiplyScalar(0.5);

      // Asphalt Road Mesh (wide plane connecting nodes)
      const roadGeo = new THREE.PlaneGeometry(1.6, dist);
      const roadMat = new THREE.MeshStandardMaterial({
        color: isNight ? 0x0d1525 : 0x64748b,
        roughness: 0.8,
      });
      const road = new THREE.Mesh(roadGeo, roadMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(mid.x, 0.04, mid.z);

      const angle = Math.atan2(dir.x, dir.z);
      road.rotation.z = -angle;
      scene.add(road);

      // Glowing Center Dashed Line
      const pts = [
        new THREE.Vector3(u.x, 0.08, u.z),
        new THREE.Vector3(v.x, 0.08, v.z),
      ];
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const lineMat = new THREE.LineDashedMaterial({
        color: isNight ? 0x0284c7 : 0x94a3b8,
        dashSize: 1.5,
        gapSize: 0.8,
        linewidth: 2,
        transparent: true,
        opacity: 0.6,
      });
      const centerLine = new THREE.Line(lineGeo, lineMat);
      centerLine.computeLineDistances();
      scene.add(centerLine);
    });

    // --- 6. LANDSCAPING: LOW-POLY CYBER TREES & STREETLAMPS ---
    const foliageColors = isNight ? [0x059669, 0x0284c7, 0x10b981] : [0x16a34a, 0x22c55e, 0x15803d];
    const treeCoords = [
      [-12, -8], [12, -8], [-20, 8], [20, 8],
      [-6, 12], [6, 12], [-14, -14], [14, -14],
      [-26, 0], [26, 0], [-2, -2], [2, 4],
      [-10, 6], [10, -4], [-18, -6], [18, 14]
    ];

    treeCoords.forEach(([tx, tz], i) => {
      const treeGroup = new THREE.Group();
      treeGroup.position.set(tx, 0, tz);

      // Dark Trunk
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.18, 1.2, 6),
        new THREE.MeshStandardMaterial({ color: isNight ? 0x1e293b : 0x78350f })
      );
      trunk.position.y = 0.6;
      treeGroup.add(trunk);

      // Low-Poly Faceted Foliage Crown (Hexagonal Cone)
      const crownCol = foliageColors[i % foliageColors.length];
      const crown = new THREE.Mesh(
        new THREE.ConeGeometry(0.9, 1.8, 6),
        new THREE.MeshStandardMaterial({ color: crownCol, roughness: 0.7 })
      );
      crown.position.y = 1.8;
      crown.castShadow = true;
      treeGroup.add(crown);

      scene.add(treeGroup);
    });

    // --- 7. HIGHLIGHTED ROUTE SPLINE & PHOTON PARTICLE FLOW ---
    if (highlightedPath && highlightedPath.length >= 2) {
      const curvePoints: THREE.Vector3[] = [];
      highlightedPath.forEach((id) => {
        const pt = node3DPositions.get(id);
        if (pt) {
          curvePoints.push(new THREE.Vector3(pt.x, 2.2, pt.z));
        }
      });

      if (curvePoints.length >= 2) {
        const spline = new THREE.CatmullRomCurve3(curvePoints);
        routeSplineRef.current = spline;

        // Elevated Glowing 3D Route Tube
        const tubeGeo = new THREE.TubeGeometry(spline, 72, 0.42, 14, false);
        const tubeMat = new THREE.MeshStandardMaterial({
          color: 0x00f0ff,
          emissive: 0x00f0ff,
          emissiveIntensity: 1.4,
          roughness: 0.1,
          metalness: 0.9,
          transparent: true,
          opacity: 0.95,
        });
        const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
        scene.add(tubeMesh);

        // High-speed Glowing Photon Particle Orb
        const particleGeo = new THREE.SphereGeometry(0.85, 16, 16);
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
        const loopDuration = 3.2;
        const t = (time / 1000 / loopDuration) % 1.0;
        const pt = routeSplineRef.current.getPointAt(t);
        photonParticleRef.current.position.copy(pt);

        if (cameraView === "fly") {
          const lookAhead = (t + 0.05) % 1.0;
          const targetPt = routeSplineRef.current.getPointAt(lookAhead);
          camera.position.set(pt.x, pt.y + 6, pt.z + 10);
          controls.target.copy(targetPt);
        }
      }

      renderer.render(scene, camera);
    };

    animate(performance.now());

    // Window Resize Handler
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 920;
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
  }, [nodes, edges, highlightedPath, selectedNodeId, startNodeId, destNodeId, lightingMode, cameraView]);

  // Camera preset handlers
  const handleSetCamera = (view: "isometric" | "top" | "fly") => {
    setCameraView(view);
    SoundEngine.playClick();
    if (!cameraRef.current || !controlsRef.current) return;

    if (view === "isometric") {
      cameraRef.current.position.set(28, 36, 48);
      controlsRef.current.target.set(0, 0, 0);
    } else if (view === "top") {
      cameraRef.current.position.set(0, 75, 0.1);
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
        boxShadow: "0 12px 40px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.06)",
      }}
    >
      {/* 3D WebGL Canvas */}
      <div ref={containerRef} style={{ width: "100%", height: "560px" }} />

      {/* Top Left HUD: Engine Status */}
      <div
        style={{
          position: "absolute",
          top: "14px",
          left: "14px",
          display: "flex",
          gap: "8px",
          alignItems: "center",
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "6px 14px",
            backgroundColor: "rgba(10, 18, 32, 0.85)",
            backdropFilter: "blur(12px)",
            borderRadius: "var(--radius-md)",
            border: "1px solid rgba(56, 189, 248, 0.25)",
            boxShadow: "0 4px 16px rgba(0, 0, 0, 0.4)",
          }}
        >
          <Activity size={14} style={{ color: "#00f0ff" }} />
          <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--ink)", letterSpacing: "0.4px" }}>
            3D Digital Twin v2.0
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
            padding: "6px 12px",
            backgroundColor: "rgba(10, 18, 32, 0.85)",
            backdropFilter: "blur(12px)",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--border)",
            fontSize: "11.5px",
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
          top: "14px",
          right: "14px",
          display: "flex",
          gap: "8px",
          alignItems: "center",
        }}
      >
        {/* Camera Presets */}
        <div
          style={{
            display: "inline-flex",
            backgroundColor: "rgba(10, 18, 32, 0.85)",
            backdropFilter: "blur(12px)",
            padding: "3px",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--border)",
          }}
        >
          <button
            type="button"
            onClick={() => handleSetCamera("isometric")}
            style={{
              padding: "4px 10px",
              borderRadius: "var(--radius-sm)",
              fontSize: "11.5px",
              fontWeight: 600,
              backgroundColor: cameraView === "isometric" ? "var(--primary)" : "transparent",
              color: cameraView === "isometric" ? "#030712" : "var(--ink-soft)",
              boxShadow: cameraView === "isometric" ? "0 0 10px rgba(0, 240, 255, 0.35)" : "none",
            }}
          >
            Isometric
          </button>
          <button
            type="button"
            onClick={() => handleSetCamera("top")}
            style={{
              padding: "4px 10px",
              borderRadius: "var(--radius-sm)",
              fontSize: "11.5px",
              fontWeight: 600,
              backgroundColor: cameraView === "top" ? "var(--primary)" : "transparent",
              color: cameraView === "top" ? "#030712" : "var(--ink-soft)",
              boxShadow: cameraView === "top" ? "0 0 10px rgba(0, 240, 255, 0.35)" : "none",
            }}
          >
            Top-Down
          </button>
          {highlightedPath.length >= 2 && (
            <button
              type="button"
              onClick={() => handleSetCamera("fly")}
              style={{
                padding: "4px 10px",
                borderRadius: "var(--radius-sm)",
                fontSize: "11.5px",
                fontWeight: 600,
                backgroundColor: cameraView === "fly" ? "var(--primary)" : "transparent",
                color: cameraView === "fly" ? "#030712" : "var(--ink-soft)",
                boxShadow: cameraView === "fly" ? "0 0 10px rgba(0, 240, 255, 0.35)" : "none",
              }}
            >
              Route Fly
            </button>
          )}
        </div>

        {/* Lighting Mode Toggle */}
        <button
          type="button"
          onClick={() => {
            setLightingMode((prev) => (prev === "night" ? "day" : "night"));
            SoundEngine.playClick();
          }}
          title={lightingMode === "night" ? "Switch to Architectural Daylight" : "Switch to Cyberpunk Twilight"}
          style={{
            padding: "7px 10px",
            backgroundColor: "rgba(10, 18, 32, 0.85)",
            backdropFilter: "blur(12px)",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--border)",
            color: lightingMode === "night" ? "#facc15" : "#38bdf8",
            display: "flex",
            alignItems: "center",
          }}
        >
          {lightingMode === "night" ? <Sun size={15} /> : <Moon size={15} />}
        </button>
      </div>

      {/* Floating Hover Card HUD */}
      {hoveredNode && (
        <div
          style={{
            position: "absolute",
            bottom: "16px",
            left: "16px",
            padding: "10px 16px",
            backgroundColor: "rgba(10, 18, 32, 0.92)",
            backdropFilter: "blur(14px)",
            border: "1px solid rgba(0, 240, 255, 0.35)",
            borderRadius: "var(--radius-md)",
            boxShadow: "0 8px 24px rgba(0, 0, 0, 0.5), 0 0 16px rgba(0, 240, 255, 0.15)",
            pointerEvents: "none",
            animation: "fadeIn 0.15s ease",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "2px" }}>
            <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#00f0ff", boxShadow: "0 0 8px #00f0ff" }} />
            <span style={{ fontSize: "13.5px", fontWeight: 700, color: "#fff" }}>
              {hoveredNode.label}
            </span>
            <span className="font-mono" style={{ fontSize: "11px", color: "var(--ink-muted)" }}>
              [{hoveredNode.id}]
            </span>
          </div>
          <div style={{ fontSize: "11.5px", color: "var(--ink-soft)" }}>
            Coordinates: ({hoveredNode.x}, {hoveredNode.y}) • Click to select as endpoint
          </div>
        </div>
      )}

      {/* Bottom Right Legend */}
      <div
        style={{
          position: "absolute",
          bottom: "16px",
          right: "16px",
          padding: "6px 14px",
          backgroundColor: "rgba(10, 18, 32, 0.85)",
          backdropFilter: "blur(12px)",
          borderRadius: "var(--radius-md)",
          border: "1px solid var(--border)",
          fontSize: "11px",
          color: "var(--ink-muted)",
          display: "flex",
          gap: "14px",
          pointerEvents: "none",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
          <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#10b981", boxShadow: "0 0 6px #10b981" }} />
          Origin
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
          <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#f43f5e", boxShadow: "0 0 6px #f43f5e" }} />
          Destination
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
          <span style={{ width: "14px", height: "3px", backgroundColor: "#00f0ff", boxShadow: "0 0 6px #00f0ff" }} />
          Route Spline
        </span>
      </div>
    </div>
  );
}

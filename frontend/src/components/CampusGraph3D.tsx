"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { CampusEdge, CampusNode } from "@/lib/types";
import { SoundEngine } from "@/lib/sound";
import {
  AnimatedObject,
  createBuildingCompound,
  createCloudSystem,
  createDistantTerrainHorizon,
  createOrganicTree,
  createRoadNetwork,
  createSharedCampusMaterials,
} from "@/lib/campus3dBuilders";
import {
  createBillboardSprite,
  createGrassTexture,
  createSkyDomeMaterial,
} from "@/lib/campus3dTextures";
import { Activity, Layers, Moon, Sun } from "lucide-react";

interface CampusGraph3DProps {
  nodes: CampusNode[];
  edges: CampusEdge[];
  highlightedPath?: string[];
  selectedNodeId?: string | null;
  onSelectNode?: (node: CampusNode | null) => void;
  startNodeId?: string | null;
  destNodeId?: string | null;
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
  const [lightingMode, setLightingMode] = useState<"day" | "night">("day");
  const [showLabels, setShowLabels] = useState(true);
  const [hoveredNode, setHoveredNode] = useState<CampusNode | null>(null);
  const [fps, setFps] = useState<number>(60);
  const [cameraView, setCameraView] = useState<"isometric" | "top" | "street" | "fly">("isometric");

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const routeSplineRef = useRef<THREE.CatmullRomCurve3 | null>(null);
  const photonParticleRef = useRef<THREE.Mesh | null>(null);
  const animatedObjectsRef = useRef<AnimatedObject[]>([]);
  const cameraViewRef = useRef<"isometric" | "top" | "street" | "fly">(cameraView);
  const onSelectNodeRef = useRef(onSelectNode);

  useEffect(() => {
    cameraViewRef.current = cameraView;
  }, [cameraView]);

  useEffect(() => {
    onSelectNodeRef.current = onSelectNode;
  }, [onSelectNode]);

  // Map 2D coordinate bounds to 3D spatial world coordinates
  const node3DPositions = useMemo(() => {
    const map = new Map<string, THREE.Vector3>();
    if (!nodes || nodes.length === 0) return map;

    nodes.forEach((n) => {
      const px = ((n.x - 5) / 5) * 38;
      const pz = -((n.y - 2.5) / 2.5) * 22;
      map.set(n.id, new THREE.Vector3(px, 0, pz));
    });
    return map;
  }, [nodes]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isNight = lightingMode === "night";

    // --- 1. SCENE & RENDERER SETUP ---
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const width = container.clientWidth || 1200;
    const height = 780;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 650);
    if (cameraViewRef.current === "top") {
      camera.position.set(0, 96, 0.1);
    } else if (cameraViewRef.current === "street") {
      camera.position.set(-28, 12, 34);
    } else {
      camera.position.set(36, 44, 60);
    }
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
    renderer.toneMappingExposure = isNight ? 1.2 : 1.08;
    rendererRef.current = renderer;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.04;
    controls.minDistance = 12;
    controls.maxDistance = 185;
    controls.target.set(0, 2.5, 0);
    controlsRef.current = controls;

    // --- 2. ATMOSPHERIC SKY DOME, FOG & PMREM ENVIRONMENT REFLECTIONS ---
    const sunDirection = new THREE.Vector3(65, 85, 55);
    const skyGeo = new THREE.SphereGeometry(320, 48, 32);
    const skyMat = createSkyDomeMaterial(isNight, sunDirection);
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyDome);

    scene.background = new THREE.Color(isNight ? 0x081020 : 0xd6e9fb);
    scene.fog = new THREE.FogExp2(isNight ? 0x0a1324 : 0xd8ebfc, isNight ? 0.0048 : 0.0032);

    // Bake procedural sky+ground reflection cubemap so glass & metal reflect the daytime sky
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), createSkyDomeMaterial(isNight, sunDirection)));
    const envGround = new THREE.Mesh(
      new THREE.CircleGeometry(48, 24),
      new THREE.MeshBasicMaterial({ color: isNight ? 0x0b1d17 : 0x4b8b3b })
    );
    envGround.rotation.x = -Math.PI / 2;
    envGround.position.y = -1;
    envScene.add(envGround);
    const envRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    // --- 3. PHYSICALLY CALIBRATED DAYLIGHT / NIGHT LIGHTING RIG ---
    const hemiLight = new THREE.HemisphereLight(
      isNight ? 0x38bdf8 : 0xbae6fd,
      isNight ? 0x064e3b : 0x5c7c3e,
      isNight ? 0.85 : 1.15
    );
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(
      isNight ? 0x7dd3fc : 0xfff4de,
      isNight ? 1.8 : 2.85
    );
    sunLight.position.copy(sunDirection);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 15;
    sunLight.shadow.camera.far = 220;
    sunLight.shadow.camera.left = -68;
    sunLight.shadow.camera.right = 68;
    sunLight.shadow.camera.top = 68;
    sunLight.shadow.camera.bottom = -68;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.normalBias = 0.03;
    scene.add(sunLight);

    // Cool sky bounce fill from opposite horizon so shadows stay softly illuminated
    const skyFill = new THREE.DirectionalLight(isNight ? 0x6366f1 : 0x93c5fd, isNight ? 0.55 : 0.65);
    skyFill.position.set(-55, 38, -45);
    scene.add(skyFill);

    // --- 4. LUSH TURF TERRAIN, DISTANT HILLS & DRIFTING CLOUDS ---
    const grassTex = createGrassTexture(isNight);
    const groundGeo = new THREE.CircleGeometry(74, 72);
    const groundMat = new THREE.MeshStandardMaterial({
      map: grassTex,
      roughness: 0.92,
      metalness: 0.0,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0;
    ground.receiveShadow = true;
    scene.add(ground);

    createDistantTerrainHorizon(scene, isNight);
    const animList: AnimatedObject[] = [...createCloudSystem(scene, isNight)];

    // --- 5. ARCHITECTURAL ROADS, SIDEWALKS, BENCHES & STREETLAMPS ---
    const mats = createSharedCampusMaterials(isNight);
    createRoadNetwork(scene, edges, node3DPositions, mats);

    // --- 6. BESPOKE 3D ARCHITECTURAL COMPOUNDS (13 LANDMARKS) ---
    nodes.forEach((node) => {
      const pos = node3DPositions.get(node.id);
      if (!pos) return;

      const isStart = startNodeId === node.id;
      const isDest = destNodeId === node.id;
      const isSelected = selectedNodeId === node.id;
      const isInRoute = highlightedPath.includes(node.id);

      const statusColor = isStart
        ? 0x10b981
        : isDest
        ? 0xf43f5e
        : isSelected
        ? 0x0ea5e9
        : isInRoute
        ? 0x38bdf8
        : 0;

      const { group, maxRoofY, animations } = createBuildingCompound(node, pos, mats, statusColor);
      animList.push(...animations);

      // Floating crisp architectural landmark badge
      const role = isStart ? "origin" : isDest ? "dest" : isSelected ? "selected" : "normal";
      const sprite = createBillboardSprite(node.label, role, isNight);
      sprite.position.set(0, maxRoofY + 2.6, 0);
      sprite.visible = showLabels;
      group.add(sprite);

      // Subtle translucent vertical marker beam for Origin & Destination
      if (isStart || isDest) {
        const beamMat = new THREE.MeshBasicMaterial({
          color: isStart ? 0x10b981 : 0xf43f5e,
          transparent: true,
          opacity: isNight ? 0.28 : 0.16,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.95, 16, 16, 1, true), beamMat);
        beam.position.y = 8;
        group.add(beam);
      }

      scene.add(group);
    });

    // --- 7. ORGANIC MULTI-SPECIES CAMPUS TREES ---
    const treeCoords: [number, number, number][] = [
      [-16, -10, 1.15],
      [16, -10, 1.05],
      [-24, 10, 1.2],
      [24, 10, 1.1],
      [-8, 14, 1.0],
      [8, 14, 1.25],
      [-18, -16, 1.15],
      [18, -16, 1.0],
      [-30, 0, 1.2],
      [30, 0, 1.15],
      [-4, -4, 0.95],
      [4, 6, 1.05],
      [-12, 8, 1.1],
      [12, -6, 1.2],
      [-22, -8, 1.0],
      [22, 16, 1.15],
      [-2, 18, 1.25],
      [2, -18, 1.1],
      [-28, 14, 1.05],
      [28, -14, 1.2],
      [-14, 2, 0.95],
      [14, 2, 1.05],
      [-8, -12, 1.15],
      [8, -12, 1.0],
      [-34, -12, 1.25],
      [34, 12, 1.2],
      [-36, 8, 1.1],
      [36, -8, 1.15],
      [-10, 26, 1.25],
      [10, 26, 1.1],
      [-20, -24, 1.2],
      [20, -24, 1.15],
    ];
    treeCoords.forEach(([tx, tz, sc], i) => {
      scene.add(createOrganicTree(tx, tz, sc, i, isNight));
    });

    animatedObjectsRef.current = animList;

    // --- 8. HIGHLIGHTED ROUTE SPLINE & ANIMATED BEACON SHUTTLE ---
    routeSplineRef.current = null;
    photonParticleRef.current = null;
    if (highlightedPath && highlightedPath.length >= 2) {
      const curvePoints: THREE.Vector3[] = [];
      highlightedPath.forEach((id) => {
        const pt = node3DPositions.get(id);
        if (pt) {
          curvePoints.push(new THREE.Vector3(pt.x, 2.4, pt.z));
        }
      });

      if (curvePoints.length >= 2) {
        const spline = new THREE.CatmullRomCurve3(curvePoints);
        routeSplineRef.current = spline;

        const tubeGeo = new THREE.TubeGeometry(spline, 84, 0.42, 14, false);
        const tubeMat = new THREE.MeshStandardMaterial({
          color: isNight ? 0x00f0ff : 0x0284c7,
          emissive: isNight ? 0x00f0ff : 0x0ea5e9,
          emissiveIntensity: isNight ? 1.4 : 0.65,
          roughness: 0.15,
          metalness: 0.6,
          transparent: true,
          opacity: 0.92,
        });
        scene.add(new THREE.Mesh(tubeGeo, tubeMat));

        const orbMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: 0x38bdf8,
          emissiveIntensity: 1.1,
          roughness: 0.1,
        });
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 16), orbMat);
        orb.position.copy(curvePoints[0]);
        orb.castShadow = true;
        scene.add(orb);
        photonParticleRef.current = orb;
      }
    }

    // --- 9. RAYCASTING INTERACTION ---
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2(-999, -999);
    let latestHovered: CampusNode | null = null;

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
          const ud = (parent as unknown as { userData?: { node?: CampusNode } }).userData;
          if (ud?.node) {
            foundNode = ud.node;
            break;
          }
          parent = parent.parent;
        }
        if (foundNode) break;
      }

      latestHovered = foundNode;
      setHoveredNode(foundNode);
      renderer.domElement.style.cursor = foundNode ? "pointer" : "grab";
    };

    const handleClick = () => {
      if (latestHovered && onSelectNodeRef.current) {
        SoundEngine.playClick();
        onSelectNodeRef.current(latestHovered);
      }
    };

    renderer.domElement.addEventListener("mousemove", handlePointerMove);
    renderer.domElement.addEventListener("click", handleClick);

    // --- 10. RENDER LOOP & FPS MONITOR ---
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
      animatedObjectsRef.current.forEach((obj) => obj.update(time / 1000));

      if (routeSplineRef.current && photonParticleRef.current) {
        const loopDuration = 4.0;
        const t = (time / 1000 / loopDuration) % 1.0;
        const pt = routeSplineRef.current.getPointAt(t);
        photonParticleRef.current.position.copy(pt);

        if (cameraViewRef.current === "fly") {
          const lookAhead = (t + 0.08) % 1.0;
          const targetPt = routeSplineRef.current.getPointAt(lookAhead);
          camera.position.set(pt.x + 14, pt.y + 20, pt.z + 20);
          controls.target.set(targetPt.x, targetPt.y + 2, targetPt.z);
        }
      }

      renderer.render(scene, camera);
    };

    animate(performance.now());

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
      envRT.dispose();
      renderer.dispose();
      controls.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [nodes, edges, highlightedPath, selectedNodeId, startNodeId, destNodeId, lightingMode, showLabels, node3DPositions]);

  const handleSetCamera = (view: "isometric" | "top" | "street" | "fly") => {
    setCameraView(view);
    SoundEngine.playClick();
    if (!cameraRef.current || !controlsRef.current) return;

    if (view === "isometric") {
      cameraRef.current.position.set(36, 44, 60);
      controlsRef.current.target.set(0, 2.5, 0);
    } else if (view === "top") {
      cameraRef.current.position.set(0, 96, 0.1);
      controlsRef.current.target.set(0, 0, 0);
    } else if (view === "street") {
      cameraRef.current.position.set(-28, 12, 34);
      controlsRef.current.target.set(0, 3, 0);
    }
    controlsRef.current.update();
  };

  const isDay = lightingMode === "day";

  return (
    <div
      style={{
        position: "relative",
        borderRadius: "var(--radius-lg)",
        overflow: "hidden",
        border: "1px solid var(--border)",
        background: isDay
          ? "linear-gradient(180deg, #60a5fa 0%, #dbeafe 100%)"
          : "radial-gradient(ellipse at 50% 0%, #0d1b2e 0%, #050b14 100%)",
        boxShadow: "0 16px 48px rgba(0, 0, 0, 0.55)",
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
            backgroundColor: "rgba(10, 18, 32, 0.84)",
            backdropFilter: "blur(14px)",
            borderRadius: "var(--radius-md)",
            border: "1px solid rgba(56, 189, 248, 0.35)",
            boxShadow: "0 4px 20px rgba(0, 0, 0, 0.35)",
          }}
        >
          <Activity size={15} style={{ color: "#38bdf8" }} />
          <span style={{ fontSize: "12.5px", fontWeight: 700, color: "#f8fafc", letterSpacing: "0.3px" }}>
            3D Digital Twin • {isDay ? "Daylight" : "Night"}
          </span>
          <span
            style={{
              fontSize: "11px",
              color: "#94a3b8",
              marginLeft: "4px",
              paddingLeft: "8px",
              borderLeft: "1px solid rgba(148, 163, 184, 0.25)",
            }}
          >
            {fps} FPS
          </span>
        </div>

        <div
          style={{
            padding: "8px 14px",
            backgroundColor: "rgba(10, 18, 32, 0.84)",
            backdropFilter: "blur(14px)",
            borderRadius: "var(--radius-md)",
            border: "1px solid rgba(148, 163, 184, 0.25)",
            fontSize: "12px",
            color: "#e2e8f0",
          }}
        >
          13 Architectural Landmarks • 19 Paved Corridors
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
            backgroundColor: "rgba(10, 18, 32, 0.84)",
            backdropFilter: "blur(14px)",
            padding: "4px",
            borderRadius: "var(--radius-md)",
            border: "1px solid rgba(148, 163, 184, 0.25)",
          }}
        >
          {(["isometric", "street", "top"] as const).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => handleSetCamera(preset)}
              style={{
                padding: "5px 11px",
                borderRadius: "var(--radius-sm)",
                fontSize: "12px",
                fontWeight: 600,
                border: "none",
                cursor: "pointer",
                backgroundColor: cameraView === preset ? "#38bdf8" : "transparent",
                color: cameraView === preset ? "#030712" : "#e2e8f0",
              }}
            >
              {preset === "isometric" ? "Isometric" : preset === "street" ? "Quad View" : "Top-Down"}
            </button>
          ))}

          {highlightedPath.length >= 2 && (
            <button
              type="button"
              onClick={() => handleSetCamera("fly")}
              style={{
                padding: "5px 11px",
                borderRadius: "var(--radius-sm)",
                fontSize: "12px",
                fontWeight: 600,
                border: "none",
                cursor: "pointer",
                backgroundColor: cameraView === "fly" ? "#38bdf8" : "transparent",
                color: cameraView === "fly" ? "#030712" : "#e2e8f0",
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
            backgroundColor: "rgba(10, 18, 32, 0.84)",
            backdropFilter: "blur(14px)",
            borderRadius: "var(--radius-md)",
            border: "1px solid rgba(148, 163, 184, 0.25)",
            color: showLabels ? "#38bdf8" : "#cbd5e1",
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            fontSize: "12px",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          <Layers size={14} />
          <span>Labels</span>
        </button>

        {/* Lighting Mode Toggle */}
        <button
          type="button"
          onClick={() => {
            setLightingMode((prev) => (prev === "day" ? "night" : "day"));
            SoundEngine.playClick();
          }}
          title={isDay ? "Switch to Night Mode" : "Switch to Architectural Daylight"}
          style={{
            padding: "8px 12px",
            backgroundColor: "rgba(10, 18, 32, 0.84)",
            backdropFilter: "blur(14px)",
            borderRadius: "var(--radius-md)",
            border: "1px solid rgba(148, 163, 184, 0.25)",
            color: isDay ? "#facc15" : "#38bdf8",
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            fontSize: "12px",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          {isDay ? <Sun size={15} /> : <Moon size={15} />}
          <span>{isDay ? "Day" : "Night"}</span>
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
            backgroundColor: "rgba(10, 18, 32, 0.92)",
            backdropFilter: "blur(16px)",
            border: "1px solid rgba(56, 189, 248, 0.45)",
            borderRadius: "var(--radius-md)",
            boxShadow: "0 8px 30px rgba(0, 0, 0, 0.5)",
            pointerEvents: "none",
            zIndex: 15,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "3px" }}>
            <span style={{ width: "9px", height: "9px", borderRadius: "50%", backgroundColor: "#38bdf8" }} />
            <span style={{ fontSize: "14px", fontWeight: 700, color: "#ffffff" }}>
              {hoveredNode.label}
            </span>
            <span className="font-mono" style={{ fontSize: "11.5px", color: "#94a3b8" }}>
              [{hoveredNode.id}]
            </span>
          </div>
          <div style={{ fontSize: "12px", color: "#cbd5e1" }}>
            Campus Coordinates: ({hoveredNode.x}, {hoveredNode.y}) • Click building to inspect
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
          backgroundColor: "rgba(10, 18, 32, 0.84)",
          backdropFilter: "blur(14px)",
          borderRadius: "var(--radius-md)",
          border: "1px solid rgba(148, 163, 184, 0.25)",
          fontSize: "11.5px",
          color: "#cbd5e1",
          display: "flex",
          gap: "16px",
          pointerEvents: "none",
          zIndex: 10,
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <span style={{ width: "9px", height: "9px", borderRadius: "50%", backgroundColor: "#10b981" }} />
          Origin
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <span style={{ width: "9px", height: "9px", borderRadius: "50%", backgroundColor: "#f43f5e" }} />
          Destination
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <span style={{ width: "16px", height: "3px", backgroundColor: "#38bdf8" }} />
          Active Route
        </span>
      </div>
    </div>
  );
}

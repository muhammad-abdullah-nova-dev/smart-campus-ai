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

  // Keep references for live animation updates
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const buildingMeshesRef = useRef<Map<string, THREE.Group>>(new Map());
  const routeSplineRef = useRef<THREE.CatmullRomCurve3 | null>(null);
  const photonParticleRef = useRef<THREE.Mesh | null>(null);
  const flyProgressRef = useRef<number>(0);
  const isFlyingRef = useRef<boolean>(false);

  // Map 2D coordinate bounds to 3D spatial coordinates
  const node3DPositions = useMemo(() => {
    const map = new Map<string, THREE.Vector3>();
    if (!nodes || nodes.length === 0) return map;

    nodes.forEach((n) => {
      // Map x in [0, 10] -> X in [-28, 28]
      const px = ((n.x - 5) / 5) * 28;
      // Map y in [0, 5] -> Z in [16, -16]
      const pz = -((n.y - 2.5) / 2.5) * 16;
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
    const height = 540;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 500);
    camera.position.set(22, 28, 38);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2.05; // Don't go below ground
    controls.minDistance = 10;
    controls.maxDistance = 120;
    controls.target.set(0, 0, 0);
    controlsRef.current = controls;

    // --- 2. ENVIRONMENT & LIGHTING ---
    const isNight = lightingMode === "night";
    scene.background = new THREE.Color(isNight ? 0x070d17 : 0xe8eef5);
    scene.fog = new THREE.FogExp2(isNight ? 0x070d17 : 0xe8eef5, isNight ? 0.012 : 0.008);

    const ambientLight = new THREE.AmbientLight(isNight ? 0x1e293b : 0xffffff, isNight ? 1.2 : 1.8);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(isNight ? 0x38bdf8 : 0xfffaed, isNight ? 2.2 : 2.8);
    dirLight.position.set(30, 45, 25);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    scene.add(dirLight);

    // Subtle blue rim light for cybernetic glow in night mode
    const rimLight = new THREE.PointLight(0x00f0ff, isNight ? 3.5 : 0.5, 120);
    rimLight.position.set(-25, 20, -25);
    scene.add(rimLight);

    // --- 3. GROUND PLANE & HOLOGRAPHIC GRID ---
    const groundGeo = new THREE.PlaneGeometry(160, 160);
    const groundMat = new THREE.MeshStandardMaterial({
      color: isNight ? 0x0a111e : 0xf1f5f9,
      roughness: 0.85,
      metalness: 0.2,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.05;
    ground.receiveShadow = true;
    scene.add(ground);

    const gridHelper = new THREE.GridHelper(140, 70, isNight ? 0x0284c7 : 0x94a3b8, isNight ? 0x1e293b : 0xcfd8e3);
    gridHelper.position.y = 0.01;
    scene.add(gridHelper);

    // --- 4. PROCEDURAL BUILDINGS ---
    const buildingMap = new Map<string, THREE.Group>();

    nodes.forEach((node) => {
      const pos = node3DPositions.get(node.id);
      if (!pos) return;

      const buildingGroup = new THREE.Group();
      buildingGroup.position.copy(pos);
      buildingGroup.name = `node-${node.id}`;
      (buildingGroup as any).userData = { node };

      // Distinct procedural architecture per building type
      const isStart = startNodeId === node.id;
      const isDest = destNodeId === node.id;
      const isSelected = selectedNodeId === node.id;
      const isInRoute = highlightedPath.includes(node.id);

      const accentColor = isStart
        ? 0x10b981
        : isDest
        ? 0xef4444
        : isSelected
        ? 0x38bdf8
        : isInRoute
        ? 0x00f0ff
        : isNight
        ? 0x3b82f6
        : 0x2563eb;

      // Base building dimensions
      let width = 3.5;
      let height = 3.2;
      let depth = 3.5;

      if (node.id === "Admin_Block") {
        height = 7.5;
        width = 4.2;
      } else if (node.id === "Library") {
        width = 6.0;
        height = 4.2;
        depth = 3.8;
      } else if (node.id === "AI_Lab") {
        height = 5.0;
        width = 4.5;
      } else if (node.id === "Science_Block") {
        height = 5.8;
        width = 4.0;
      } else if (node.id === "Sports_Complex") {
        width = 6.5;
        height = 3.5;
        depth = 5.0;
      } else if (node.id === "Hostel") {
        width = 5.5;
        height = 4.5;
      } else if (node.id === "Main_Gate") {
        height = 3.0;
        width = 4.8;
        depth = 1.6;
      }

      // Building main body
      const bodyGeo = new THREE.BoxGeometry(width, height, depth);
      const bodyMat = new THREE.MeshStandardMaterial({
        color: isNight ? 0x131f33 : 0xffffff,
        roughness: 0.35,
        metalness: 0.6,
        emissive: accentColor,
        emissiveIntensity: isStart || isDest || isSelected || isInRoute ? 0.35 : isNight ? 0.05 : 0.0,
      });
      const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
      bodyMesh.position.y = height / 2;
      bodyMesh.castShadow = true;
      bodyMesh.receiveShadow = true;
      buildingGroup.add(bodyMesh);

      // Luminous architectural edge wireframe
      const edgesGeo = new THREE.EdgesGeometry(bodyGeo);
      const edgesMat = new THREE.LineBasicMaterial({
        color: accentColor,
        linewidth: 2,
        transparent: true,
        opacity: isStart || isDest || isSelected || isInRoute ? 1.0 : isNight ? 0.45 : 0.75,
      });
      const wireframe = new THREE.LineSegments(edgesGeo, edgesMat);
      wireframe.position.copy(bodyMesh.position);
      buildingGroup.add(wireframe);

      // Building Rooftop Feature (Spire, Antennas, Core)
      if (node.id === "AI_Lab" || node.id === "Science_Block") {
        const dishGeo = new THREE.ConeGeometry(1.0, 1.4, 6);
        const dishMat = new THREE.MeshStandardMaterial({
          color: 0x00f0ff,
          emissive: 0x00f0ff,
          emissiveIntensity: 0.8,
        });
        const dish = new THREE.Mesh(dishGeo, dishMat);
        dish.position.y = height + 0.7;
        buildingGroup.add(dish);
      } else if (node.id === "Admin_Block") {
        const spireGeo = new THREE.CylinderGeometry(0.08, 0.2, 3.0, 8);
        const spireMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
        const spire = new THREE.Mesh(spireGeo, spireMat);
        spire.position.y = height + 1.5;
        buildingGroup.add(spire);
      } else if (node.id === "Sports_Complex") {
        const domeGeo = new THREE.SphereGeometry(width * 0.45, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2);
        const domeMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          roughness: 0.2,
          metalness: 0.8,
          transparent: true,
          opacity: 0.7,
        });
        const dome = new THREE.Mesh(domeGeo, domeMat);
        dome.position.y = height;
        buildingGroup.add(dome);
      }

      // Vertical energy beacon for Origin & Destination
      if (isStart || isDest) {
        const beaconGeo = new THREE.CylinderGeometry(0.3, 0.3, 30, 8, 1, true);
        const beaconMat = new THREE.MeshBasicMaterial({
          color: isStart ? 0x10b981 : 0xef4444,
          transparent: true,
          opacity: 0.35,
          side: THREE.DoubleSide,
        });
        const beacon = new THREE.Mesh(beaconGeo, beaconMat);
        beacon.position.y = 15;
        buildingGroup.add(beacon);

        // Ground ring
        const ringGeo = new THREE.RingGeometry(2.5, 3.2, 32);
        const ringMat = new THREE.MeshBasicMaterial({
          color: isStart ? 0x10b981 : 0xef4444,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.8,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.05;
        buildingGroup.add(ring);
      }

      scene.add(buildingGroup);
      buildingMap.set(node.id, buildingGroup);
    });

    buildingMeshesRef.current = buildingMap;

    // --- 5. GRAPH EDGES (FIBER-OPTIC GROUND PATHWAYS) ---
    edges.forEach((edge) => {
      const u = node3DPositions.get(edge.source);
      const v = node3DPositions.get(edge.target);
      if (!u || !v) return;

      const points = [
        new THREE.Vector3(u.x, 0.1, u.z),
        new THREE.Vector3(v.x, 0.1, v.z),
      ];
      const edgeGeo = new THREE.BufferGeometry().setFromPoints(points);
      const edgeMat = new THREE.LineBasicMaterial({
        color: isNight ? 0x1e3a5f : 0x94a3b8,
        transparent: true,
        opacity: 0.45,
      });
      const edgeLine = new THREE.Line(edgeGeo, edgeMat);
      scene.add(edgeLine);
    });

    // --- 6. HIGHLIGHTED ROUTE SPLINE & PHOTON PARTICLE ---
    if (highlightedPath && highlightedPath.length >= 2) {
      const curvePoints: THREE.Vector3[] = [];
      highlightedPath.forEach((id) => {
        const pt = node3DPositions.get(id);
        if (pt) {
          curvePoints.push(new THREE.Vector3(pt.x, 1.8, pt.z));
        }
      });

      if (curvePoints.length >= 2) {
        const spline = new THREE.CatmullRomCurve3(curvePoints);
        routeSplineRef.current = spline;

        // Glowing Catmull-Rom route tube
        const tubeGeo = new THREE.TubeGeometry(spline, 64, 0.35, 12, false);
        const tubeMat = new THREE.MeshStandardMaterial({
          color: 0x00f0ff,
          emissive: 0x00f0ff,
          emissiveIntensity: 1.2,
          roughness: 0.1,
          metalness: 0.9,
          transparent: true,
          opacity: 0.92,
        });
        const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
        scene.add(tubeMesh);

        // High-speed photon particle
        const particleGeo = new THREE.SphereGeometry(0.75, 16, 16);
        const particleMat = new THREE.MeshBasicMaterial({
          color: 0xffffff,
        });
        const photon = new THREE.Mesh(particleGeo, particleMat);
        photon.position.copy(curvePoints[0]);
        scene.add(photon);
        photonParticleRef.current = photon;
      }
    }

    // --- 7. RAYCASTING INTERACTION ---
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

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
    };

    const handleClick = () => {
      if (hoveredNode && onSelectNode) {
        SoundEngine.playClick();
        onSelectNode(hoveredNode);
      }
    };

    renderer.domElement.addEventListener("mousemove", handlePointerMove);
    renderer.domElement.addEventListener("click", handleClick);

    // --- 8. RENDER LOOP & CAMERA ANIMATIONS ---
    let frameId: number;
    let lastTime = performance.now();
    let frameCount = 0;
    let fpsTimer = 0;

    const animate = (time: number) => {
      frameId = requestAnimationFrame(animate);

      const delta = (time - lastTime) / 1000;
      lastTime = time;

      // Calculate live FPS
      frameCount++;
      fpsTimer += delta;
      if (fpsTimer >= 0.5) {
        setFps(Math.round(frameCount / fpsTimer));
        frameCount = 0;
        fpsTimer = 0;
      }

      // Animate photon particle traversing along route
      if (routeSplineRef.current && photonParticleRef.current) {
        const loopDuration = 3.5; // seconds
        const t = (time / 1000 / loopDuration) % 1.0;
        const pt = routeSplineRef.current.getPointAt(t);
        photonParticleRef.current.position.copy(pt);

        // Fly-through camera mode follows the path
        if (isFlyingRef.current && cameraRef.current) {
          const camPt = routeSplineRef.current.getPointAt((t + 0.05) % 1.0);
          cameraRef.current.position.set(camPt.x, camPt.y + 6, camPt.z + 10);
          controls.target.copy(pt);
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };

    frameId = requestAnimationFrame(animate);

    // --- 9. RESIZE OBSERVER ---
    const handleResize = () => {
      if (!container || !renderer || !camera) return;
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
      controls.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [nodes, edges, highlightedPath, selectedNodeId, startNodeId, destNodeId, lightingMode]);

  // Camera Presets
  const handleSetCameraView = (view: "isometric" | "top" | "fly") => {
    SoundEngine.playClick();
    setCameraView(view);
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    if (view === "isometric") {
      isFlyingRef.current = false;
      camera.position.set(22, 28, 38);
      controls.target.set(0, 0, 0);
    } else if (view === "top") {
      isFlyingRef.current = false;
      camera.position.set(0, 55, 0.01);
      controls.target.set(0, 0, 0);
    } else if (view === "fly") {
      if (routeSplineRef.current) {
        isFlyingRef.current = true;
      }
    }
  };

  const toggleLighting = () => {
    SoundEngine.playScan();
    setLightingMode((prev) => (prev === "night" ? "day" : "night"));
  };

  return (
    <div style={{ position: "relative", width: "100%", borderRadius: "var(--radius-lg)", overflow: "hidden", boxShadow: "var(--shadow-md)" }}>
      {/* 3D WebGL Canvas Container */}
      <div ref={containerRef} style={{ width: "100%", height: "540px", backgroundColor: lightingMode === "night" ? "#070d17" : "#e8eef5" }} />

      {/* Top Cyber-HUD Overlay Toolbar */}
      <div
        style={{
          position: "absolute",
          top: "14px",
          left: "14px",
          right: "14px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          pointerEvents: "none",
        }}
      >
        {/* Left: Mode Badge & Telemetry */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px", pointerEvents: "auto" }}>
          <div
            style={{
              padding: "6px 12px",
              backgroundColor: "rgba(15, 23, 42, 0.8)",
              backdropFilter: "blur(8px)",
              border: "1px solid rgba(56, 189, 248, 0.3)",
              borderRadius: "8px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              color: "#38bdf8",
              fontSize: "12px",
              fontWeight: 700,
            }}
          >
            <Activity size={14} className="animate-pulse" />
            <span>3D Digital Twin</span>
            <span style={{ color: "rgba(255, 255, 255, 0.3)" }}>|</span>
            <span className="font-mono" style={{ color: "#94a3b8", fontSize: "11px" }}>{fps} FPS</span>
          </div>

          <div
            style={{
              padding: "6px 12px",
              backgroundColor: "rgba(15, 23, 42, 0.8)",
              backdropFilter: "blur(8px)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              borderRadius: "8px",
              color: "#e2e8f0",
              fontSize: "12px",
            }}
          >
            {nodes.length} Buildings • {edges.length} Conduits
          </div>
        </div>

        {/* Right: Camera Presets & Lighting Controls */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", pointerEvents: "auto" }}>
          <div
            style={{
              backgroundColor: "rgba(15, 23, 42, 0.8)",
              backdropFilter: "blur(8px)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              borderRadius: "8px",
              padding: "3px",
              display: "flex",
              gap: "4px",
            }}
          >
            <button
              type="button"
              onClick={() => handleSetCameraView("isometric")}
              className={`btn-secondary ${cameraView === "isometric" ? "active" : ""}`}
              style={{
                height: "28px",
                padding: "0 10px",
                fontSize: "11.5px",
                backgroundColor: cameraView === "isometric" ? "var(--primary)" : "transparent",
                color: cameraView === "isometric" ? "#ffffff" : "#94a3b8",
                border: "none",
              }}
              title="Isometric 45° Camera"
            >
              Isometric
            </button>
            <button
              type="button"
              onClick={() => handleSetCameraView("top")}
              style={{
                height: "28px",
                padding: "0 10px",
                fontSize: "11.5px",
                backgroundColor: cameraView === "top" ? "var(--primary)" : "transparent",
                color: cameraView === "top" ? "#ffffff" : "#94a3b8",
                borderRadius: "6px",
                border: "none",
                cursor: "pointer",
              }}
              title="Tactical Top-Down View"
            >
              Top-Down
            </button>
            {highlightedPath.length >= 2 && (
              <button
                type="button"
                onClick={() => handleSetCameraView("fly")}
                style={{
                  height: "28px",
                  padding: "0 10px",
                  fontSize: "11.5px",
                  backgroundColor: cameraView === "fly" ? "#10b981" : "transparent",
                  color: cameraView === "fly" ? "#ffffff" : "#34d399",
                  borderRadius: "6px",
                  border: "none",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                }}
                title="Follow Computed Route"
              >
                <Navigation size={12} />
                <span>Fly-Through</span>
              </button>
            )}
          </div>

          {/* Lighting Mode Toggle */}
          <button
            type="button"
            onClick={toggleLighting}
            style={{
              height: "34px",
              width: "34px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "rgba(15, 23, 42, 0.8)",
              backdropFilter: "blur(8px)",
              border: "1px solid rgba(255, 255, 255, 0.15)",
              borderRadius: "8px",
              color: lightingMode === "night" ? "#38bdf8" : "#f59e0b",
              cursor: "pointer",
            }}
            title={lightingMode === "night" ? "Switch to Daylight Mode" : "Switch to Cyberpunk Night Mode"}
          >
            {lightingMode === "night" ? <Moon size={15} /> : <Sun size={15} />}
          </button>
        </div>
      </div>

      {/* Floating Raycast Hover HUD Tooltip */}
      {hoveredNode && (
        <div
          style={{
            position: "absolute",
            bottom: "16px",
            left: "16px",
            padding: "10px 14px",
            backgroundColor: "rgba(15, 23, 42, 0.88)",
            backdropFilter: "blur(12px)",
            border: "1px solid rgba(56, 189, 248, 0.4)",
            borderRadius: "8px",
            color: "#f8fafc",
            display: "flex",
            flexDirection: "column",
            gap: "4px",
            pointerEvents: "none",
            boxShadow: "0 8px 24px rgba(0, 0, 0, 0.4)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#38bdf8" }} />
            <strong style={{ fontSize: "13px" }}>{hoveredNode.label}</strong>
            <span className="font-mono" style={{ fontSize: "11px", color: "#94a3b8" }}>({hoveredNode.id})</span>
          </div>
          <span style={{ fontSize: "11.5px", color: "#94a3b8" }}>
            Grid Location: ({hoveredNode.x}, {hoveredNode.y}) • Click to select endpoint
          </span>
        </div>
      )}

      {/* Bottom Hint */}
      <div
        style={{
          position: "absolute",
          bottom: "12px",
          right: "14px",
          fontSize: "11px",
          color: "rgba(255, 255, 255, 0.5)",
          backgroundColor: "rgba(0, 0, 0, 0.5)",
          padding: "4px 8px",
          borderRadius: "4px",
          pointerEvents: "none",
        }}
      >
        Left Click + Drag to Orbit • Scroll to Zoom • Right Click to Pan
      </div>
    </div>
  );
}

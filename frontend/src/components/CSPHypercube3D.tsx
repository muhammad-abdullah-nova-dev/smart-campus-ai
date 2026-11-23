"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { soundEngine } from "@/lib/sound";
import { RotateCcw, Eye, Play, Sparkles } from "lucide-react";

interface Assignment {
  variable: string;
  resource: string;
  slot: string;
}

interface CSPHypercube3DProps {
  assignments?: Assignment[];
  status?: "satisfiable" | "unsatisfiable" | null;
  running?: boolean;
  onRunDemo?: () => void;
}

const VARIABLES = [
  { id: "G1", label: "G1: CS101 Lecture", color: 0x38bdf8 },
  { id: "G2", label: "G2: CS102 Lab", color: 0x818cf8 },
  { id: "G3", label: "G3: AI Seminar", color: 0xa855f7 },
  { id: "G4", label: "G4: Robotics Lab", color: 0xec4899 },
  { id: "G5", label: "G5: Math Tutorial", color: 0xf59e0b },
  { id: "G6", label: "G6: Physics Lab", color: 0x10b981 },
];

const SLOTS = ["S1 (09:00)", "S2 (11:30)", "S3 (14:00)", "S4 (16:00)"];
const RESOURCES = ["R1: Hall A", "R2: Lab 3", "R3: Audit."];

// Known conflict pairs in the timetable CSP
const CONFLICT_PAIRS: [string, string, string][] = [
  ["G1", "G2", "Instructor Overlap: Dr. Vance"],
  ["G3", "G4", "Robotics Equipment Contention"],
  ["G1", "G5", "Cohort Conflict: CS Year-1"],
];

export function CSPHypercube3D({
  assignments,
  status,
  running = false,
  onRunDemo,
}: CSPHypercube3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredCell, setHoveredCell] = useState<string | null>(null);
  const [selectedCell, setSelectedCell] = useState<{ v: string; s: string; r: string } | null>(null);

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 700;
    const height = 440;

    // 1. Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060c16);
    scene.fog = new THREE.FogExp2(0x060c16, 0.035);

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(11, 8, 13);
    cameraRef.current = camera;

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // 4. Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxDistance = 28;
    controls.minDistance = 5;
    controls.target.set(0, 0, 0);
    controlsRef.current = controls;

    // 5. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0x38bdf8, 2.0);
    dirLight1.position.set(10, 15, 10);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xa855f7, 1.5);
    dirLight2.position.set(-10, -5, -10);
    scene.add(dirLight2);

    // 6. Grid Helper at bottom
    const gridHelper = new THREE.GridHelper(16, 16, 0x1e3a8a, 0x0f172a);
    gridHelper.position.y = -3.5;
    scene.add(gridHelper);

    // 7. Build Hypercube Spatial Matrix
    // Variables on X (-5 to +5, 6 items)
    // Slots on Y (-2 to +2, 4 items)
    // Resources on Z (-2.5 to +2.5, 3 items)
    const varPositions: Record<string, number> = {
      G1: -5,
      G2: -3,
      G3: -1,
      G4: 1,
      G5: 3,
      G6: 5,
    };

    const slotPositions: Record<string, number> = {
      "S1 (09:00)": -2.2,
      "S2 (11:30)": -0.7,
      "S3 (14:00)": 0.8,
      "S4 (16:00)": 2.3,
      S1: -2.2,
      S2: -0.7,
      S3: 0.8,
      S4: 2.3,
    };

    const resPositions: Record<string, number> = {
      "R1: Hall A": -2.5,
      "R2: Lab 3": 0,
      "R3: Audit.": 2.5,
      R1: -2.5,
      R2: 0,
      R3: 2.5,
    };

    const cellMeshes: THREE.Mesh[] = [];
    const cellBoxGeo = new THREE.BoxGeometry(0.55, 0.45, 0.55);
    const sphereGeo = new THREE.SphereGeometry(0.22, 16, 16);

    // Determine assigned lookup set
    const assignedMap = new Map<string, string>();
    if (assignments && assignments.length > 0) {
      assignments.forEach((a) => {
        assignedMap.set(a.variable, `${a.slot}__${a.resource}`);
      });
    }

    VARIABLES.forEach((v) => {
      const vx = varPositions[v.id];

      // Variable baseline column pole
      const poleGeo = new THREE.CylinderGeometry(0.04, 0.04, 5.5, 8);
      const poleMat = new THREE.MeshBasicMaterial({
        color: v.color,
        transparent: true,
        opacity: 0.25,
      });
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(vx, 0, 0);
      scene.add(pole);

      // Top Variable Marker Sphere
      const markerMat = new THREE.MeshStandardMaterial({
        color: v.color,
        emissive: v.color,
        emissiveIntensity: 0.6,
        roughness: 0.2,
      });
      const marker = new THREE.Mesh(sphereGeo, markerMat);
      marker.position.set(vx, 2.9, 0);
      scene.add(marker);

      // Generate cell slots across Slots (Y) & Resources (Z)
      SLOTS.forEach((slot, sIdx) => {
        const sy = slotPositions[slot];
        const slotKey = `S${sIdx + 1}`;

        RESOURCES.forEach((res, rIdx) => {
          const rz = resPositions[res];
          const resKey = `R${rIdx + 1}`;

          const isAssigned =
            assignedMap.get(v.id) === `${slotKey}__${resKey}` ||
            assignedMap.get(v.id) === `${slot}__${res}`;

          let boxMat: THREE.Material;
          if (isAssigned) {
            boxMat = new THREE.MeshStandardMaterial({
              color: 0x10b981,
              emissive: 0x10b981,
              emissiveIntensity: 0.8,
              roughness: 0.2,
            });
          } else if (status === "unsatisfiable") {
            boxMat = new THREE.MeshStandardMaterial({
              color: 0xef4444,
              emissive: 0xef4444,
              emissiveIntensity: 0.4,
              transparent: true,
              opacity: 0.4,
              wireframe: true,
            });
          } else {
            boxMat = new THREE.MeshStandardMaterial({
              color: v.color,
              transparent: true,
              opacity: assignedMap.size > 0 ? 0.12 : 0.35,
              roughness: 0.8,
              wireframe: assignedMap.size > 0,
            });
          }

          const cell = new THREE.Mesh(cellBoxGeo, boxMat);
          cell.position.set(vx, sy, rz);
          cell.userData = {
            variable: v.id,
            slot: slotKey,
            resource: resKey,
            fullSlot: slot,
            fullResource: res,
            isAssigned,
          };
          scene.add(cell);
          cellMeshes.push(cell);

          // If assigned, add a pulsing internal diamond / star core
          if (isAssigned) {
            const coreGeo = new THREE.OctahedronGeometry(0.32, 0);
            const coreMat = new THREE.MeshBasicMaterial({ color: 0x34d399, wireframe: true });
            const coreMesh = new THREE.Mesh(coreGeo, coreMat);
            coreMesh.position.set(vx, sy, rz);
            scene.add(coreMesh);
          }
        });
      });
    });

    // 8. Conflict Tension Cords (Red glowing curves between mutually exclusive variables)
    const cordLines: THREE.Line[] = [];
    CONFLICT_PAIRS.forEach(([v1, v2]) => {
      const x1 = varPositions[v1];
      const x2 = varPositions[v2];
      if (x1 === undefined || x2 === undefined) return;

      const p1 = new THREE.Vector3(x1, 2.9, 0);
      const p2 = new THREE.Vector3(x2, 2.9, 0);
      const mid = new THREE.Vector3((x1 + x2) / 2, 3.8 + Math.abs(x1 - x2) * 0.15, 0.8);

      const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
      const points = curve.getPoints(24);
      const cordGeo = new THREE.BufferGeometry().setFromPoints(points);

      const cordMat = new THREE.LineBasicMaterial({
        color: status === "unsatisfiable" ? 0xff0044 : assignments?.length ? 0x10b981 : 0xf43f5e,
        linewidth: 2,
        transparent: true,
        opacity: status === "unsatisfiable" ? 0.95 : assignments?.length ? 0.3 : 0.75,
      });

      const cord = new THREE.Line(cordGeo, cordMat);
      scene.add(cord);
      cordLines.push(cord);
    });

    // 9. Raycasting for hover HUD
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2(-999, -999);

    const onPointerMove = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onClick = () => {
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(cellMeshes);
      if (intersects.length > 0) {
        const u = intersects[0].object.userData;
        setSelectedCell({ v: u.variable, s: u.fullSlot, r: u.fullResource });
        soundEngine.playClick();
      }
    };

    renderer.domElement.addEventListener("mousemove", onPointerMove);
    renderer.domElement.addEventListener("click", onClick);

    // 10. Animation Loop
    let animId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const time = clock.getElapsedTime();

      controls.update();

      // Subtle float animation for conflict cords when running
      if (running) {
        cordLines.forEach((cord, idx) => {
          cord.position.y = Math.sin(time * 6 + idx) * 0.08;
          (cord.material as THREE.LineBasicMaterial).color.setHex(
            Math.sin(time * 10) > 0 ? 0xff0055 : 0x38bdf8
          );
        });
      }

      // Raycast check
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(cellMeshes);
      if (intersects.length > 0) {
        const u = intersects[0].object.userData;
        setHoveredCell(`${u.variable} ⨉ ${u.slot} (${u.resource})${u.isAssigned ? " [ASSIGNED]" : ""}`);
        renderer.domElement.style.cursor = "pointer";
      } else {
        setHoveredCell(null);
        renderer.domElement.style.cursor = "grab";
      }

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 700;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };

    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      renderer.domElement.removeEventListener("mousemove", onPointerMove);
      renderer.domElement.removeEventListener("click", onClick);
      renderer.dispose();
      controls.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [assignments, status, running]);

  const handleResetCamera = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(11, 8, 13);
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
      soundEngine.playClick();
    }
  };

  return (
    <div
      style={{
        position: "relative",
        borderRadius: "var(--radius-lg)",
        overflow: "hidden",
        border: "1px solid var(--border)",
        background: "radial-gradient(ellipse at 50% 0%, #0d1b2e 0%, #050b14 100%)",
      }}
    >
      {/* 3D WebGL Canvas */}
      <div ref={containerRef} style={{ width: "100%", height: "440px" }} />

      {/* Top HUD Controls Overlay */}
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
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "6px 12px",
            backgroundColor: "rgba(10, 18, 32, 0.82)",
            backdropFilter: "blur(8px)",
            borderRadius: "var(--radius-md)",
            border: "1px solid rgba(56, 189, 248, 0.25)",
            pointerEvents: "auto",
          }}
        >
          <div
            style={{
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              backgroundColor: running
                ? "#f59e0b"
                : status === "satisfiable"
                ? "#10b981"
                : status === "unsatisfiable"
                ? "#ef4444"
                : "#38bdf8",
              boxShadow: "0 0 8px currentColor",
            }}
          />
          <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--ink)", letterSpacing: "0.2px" }}>
            3D CSP Timetable Hypercube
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
            6 Variables × 4 Slots × 3 Rooms
          </span>
        </div>

        <div style={{ display: "flex", gap: "8px", pointerEvents: "auto" }}>
          {onRunDemo && (
            <button
              type="button"
              onClick={onRunDemo}
              disabled={running}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "6px 12px",
                backgroundColor: "var(--primary)",
                color: "#fff",
                border: "none",
                borderRadius: "var(--radius-md)",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
                boxShadow: "0 2px 8px rgba(14, 165, 233, 0.4)",
              }}
            >
              <Sparkles size={13} />
              <span>{running ? "Solving..." : "Solve Matrix"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleResetCamera}
            title="Reset Camera View"
            style={{
              padding: "6px 10px",
              backgroundColor: "rgba(10, 18, 32, 0.82)",
              backdropFilter: "blur(8px)",
              color: "var(--ink-soft)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-md)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
            }}
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {/* Bottom Floating Hover Status / Selected Cell */}
      <div
        style={{
          position: "absolute",
          bottom: "12px",
          left: "14px",
          display: "flex",
          gap: "10px",
          alignItems: "center",
          pointerEvents: "none",
        }}
      >
        {hoveredCell && (
          <div
            style={{
              padding: "5px 12px",
              backgroundColor: "rgba(15, 23, 42, 0.9)",
              backdropFilter: "blur(6px)",
              border: "1px solid rgba(56, 189, 248, 0.3)",
              borderRadius: "var(--radius-sm)",
              fontSize: "11.5px",
              color: "#38bdf8",
              fontFamily: "var(--font-mono)",
            }}
          >
            {hoveredCell}
          </div>
        )}

        {selectedCell && (
          <div
            style={{
              padding: "5px 12px",
              backgroundColor: "rgba(16, 185, 129, 0.15)",
              border: "1px solid rgba(16, 185, 129, 0.35)",
              borderRadius: "var(--radius-sm)",
              fontSize: "11.5px",
              color: "#10b981",
              fontFamily: "var(--font-mono)",
            }}
          >
            Selected: {selectedCell.v} | {selectedCell.s} | {selectedCell.r}
          </div>
        )}
      </div>

      {/* Bottom-right Legend Overlay */}
      <div
        style={{
          position: "absolute",
          bottom: "12px",
          right: "14px",
          padding: "6px 12px",
          backgroundColor: "rgba(10, 18, 32, 0.8)",
          backdropFilter: "blur(8px)",
          borderRadius: "var(--radius-sm)",
          border: "1px solid var(--border)",
          fontSize: "11px",
          color: "var(--ink-muted)",
          display: "flex",
          gap: "14px",
          pointerEvents: "none",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
          <span style={{ width: "8px", height: "8px", backgroundColor: "#f43f5e", borderRadius: "2px" }} />
          Conflict Tension Cord
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
          <span style={{ width: "8px", height: "8px", backgroundColor: "#10b981", borderRadius: "2px" }} />
          Locked Assignment
        </span>
      </div>
    </div>
  );
}

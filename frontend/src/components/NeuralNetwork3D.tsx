"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { SoundEngine } from "@/lib/sound";
import { Play, Sparkles, Activity } from "lucide-react";

interface NeuralNetwork3DProps {
  activePriority?: string;
  isSimulating?: boolean;
}

export function NeuralNetwork3D({ activePriority = "P1_Urgent" }: NeuralNetwork3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFiring, setIsFiring] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 500;
    const height = 340;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070d17);
    scene.fog = new THREE.FogExp2(0x070d17, 0.015);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 200);
    camera.position.set(0, 5, 28);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxDistance = 50;
    controls.minDistance = 10;

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
    scene.add(ambientLight);

    const pointLight = new THREE.PointLight(0xa855f7, 3, 50);
    pointLight.position.set(0, 10, 10);
    scene.add(pointLight);

    // Layer specifications: [7, 4, 3, 4]
    const layerSizes = [7, 4, 3, 4];
    const layerX = [-12, -4, 4, 12];
    const layerNodes: THREE.Vector3[][] = [];
    const nodeMeshes: THREE.Mesh[] = [];

    const inputLabels = ["Role", "Type", "Severity", "Time", "Crowd", "Distance", "Signal"];
    const outputLabels = ["P1_Urgent", "P2_High", "P3_Medium", "P4_Low"];

    // Build Nodes
    layerSizes.forEach((size, layerIdx) => {
      const nodesInLayer: THREE.Vector3[] = [];
      const x = layerX[layerIdx];
      const spacing = 2.4;
      const startY = ((size - 1) * spacing) / 2;

      for (let i = 0; i < size; i++) {
        const y = startY - i * spacing;
        const z = 0;
        const pos = new THREE.Vector3(x, y, z);
        nodesInLayer.push(pos);

        const isOutput = layerIdx === 3;
        const isTargetOutput = isOutput && outputLabels[i] === activePriority;

        const nodeGeo = new THREE.SphereGeometry(isTargetOutput ? 0.9 : 0.6, 16, 16);
        const nodeMat = new THREE.MeshStandardMaterial({
          color: isTargetOutput
            ? 0xef4444
            : layerIdx === 0
            ? 0x38bdf8
            : layerIdx === 3
            ? 0x10b981
            : 0xa855f7,
          emissive: isTargetOutput ? 0xef4444 : layerIdx === 0 ? 0x38bdf8 : 0xa855f7,
          emissiveIntensity: isTargetOutput ? 0.8 : 0.3,
          roughness: 0.2,
          metalness: 0.8,
        });
        const mesh = new THREE.Mesh(nodeGeo, nodeMat);
        mesh.position.copy(pos);
        scene.add(mesh);
        nodeMeshes.push(mesh);
      }
      layerNodes.push(nodesInLayer);
    });

    // Build Synaptic Connections
    const linesGroup = new THREE.Group();
    const particlePoints: { start: THREE.Vector3; end: THREE.Vector3; progress: number; mesh: THREE.Mesh }[] = [];

    for (let l = 0; l < layerNodes.length - 1; l++) {
      const currentLayer = layerNodes[l];
      const nextLayer = layerNodes[l + 1];

      currentLayer.forEach((from) => {
        nextLayer.forEach((to) => {
          const points = [from, to];
          const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
          const lineMat = new THREE.LineBasicMaterial({
            color: 0x475569,
            transparent: true,
            opacity: 0.25,
          });
          const line = new THREE.Line(lineGeo, lineMat);
          linesGroup.add(line);

          // Add a firing particle mesh
          const pGeo = new THREE.SphereGeometry(0.12, 8, 8);
          const pMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
          const pMesh = new THREE.Mesh(pGeo, pMat);
          pMesh.position.copy(from);
          scene.add(pMesh);

          particlePoints.push({
            start: from,
            end: to,
            progress: Math.random(),
            mesh: pMesh,
          });
        });
      });
    }
    scene.add(linesGroup);

    // Animation Loop
    let frameId: number;
    let time = 0;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      time += 0.02;

      // Animate synapses firing
      particlePoints.forEach((p) => {
        p.progress = (p.progress + 0.015) % 1.0;
        p.mesh.position.lerpVectors(p.start, p.end, p.progress);
      });

      controls.update();
      renderer.render(scene, camera);
    };

    frameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frameId);
      controls.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [activePriority]);

  const triggerSignalPulse = () => {
    SoundEngine.playScan();
    setIsFiring(true);
    setTimeout(() => setIsFiring(false), 1200);
  };

  return (
    <div style={{ position: "relative", width: "100%", borderRadius: "var(--radius-lg)", overflow: "hidden", backgroundColor: "#070d17", border: "1px solid rgba(168, 85, 247, 0.3)" }}>
      <div ref={containerRef} style={{ width: "100%", height: "340px" }} />

      {/* Top Header Badge */}
      <div
        style={{
          position: "absolute",
          top: "12px",
          left: "12px",
          display: "flex",
          alignItems: "center",
          gap: "8px",
          padding: "4px 10px",
          backgroundColor: "rgba(15, 23, 42, 0.8)",
          borderRadius: "6px",
          border: "1px solid rgba(168, 85, 247, 0.3)",
          color: "#c084fc",
          fontSize: "12px",
          fontWeight: 700,
        }}
      >
        <Activity size={14} className="animate-spin" />
        <span>3D Operational Neural Network (MLP 7-4-3-4)</span>
      </div>

      {/* Interactive Trigger Button */}
      <div style={{ position: "absolute", bottom: "12px", right: "12px" }}>
        <button
          type="button"
          onClick={triggerSignalPulse}
          className="btn-primary"
          style={{ height: "30px", fontSize: "11.5px", padding: "0 10px" }}
        >
          <Sparkles size={13} />
          <span>Simulate Synaptic Pulse</span>
        </button>
      </div>
    </div>
  );
}

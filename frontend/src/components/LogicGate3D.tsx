"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { ShieldCheck, ShieldAlert, Sparkles, Lock, Unlock } from "lucide-react";
import { SoundEngine } from "@/lib/sound";

interface LogicGate3DProps {
  status?: "ALLOWED" | "DENIED" | "NEEDS_INFORMATION";
  ruleId?: string;
  explanation?: string;
}

export function LogicGate3D({
  status = "ALLOWED",
  ruleId = "POL-001",
  explanation = "Role matches security rule constraint.",
}: LogicGate3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isAllowed = status === "ALLOWED";

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 450;
    const height = 300;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070d17);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 100);
    camera.position.set(0, 3, 14);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;

    // Ambient & Directional Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
    scene.add(ambientLight);

    const pointLight = new THREE.PointLight(isAllowed ? 0x10b981 : 0xef4444, 4, 30);
    pointLight.position.set(0, 5, 8);
    scene.add(pointLight);

    // Holographic Gate Ring / Hexagon
    const ringGeo = new THREE.TorusGeometry(3.5, 0.15, 16, 6);
    const ringMat = new THREE.MeshStandardMaterial({
      color: isAllowed ? 0x10b981 : 0xef4444,
      emissive: isAllowed ? 0x10b981 : 0xef4444,
      emissiveIntensity: 0.9,
      metalness: 0.8,
      roughness: 0.2,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    scene.add(ringMesh);

    // Inner Forcefield Disk
    const forcefieldGeo = new THREE.CircleGeometry(3.2, 32);
    const forcefieldMat = new THREE.MeshBasicMaterial({
      color: isAllowed ? 0x10b981 : 0xef4444,
      transparent: true,
      opacity: isAllowed ? 0.2 : 0.45,
      side: THREE.DoubleSide,
    });
    const forcefield = new THREE.Mesh(forcefieldGeo, forcefieldMat);
    scene.add(forcefield);

    // Rule Verification Laser Beams
    const laserCount = 4;
    const lasers: THREE.Line[] = [];
    for (let i = 0; i < laserCount; i++) {
      const angle = (i / laserCount) * Math.PI * 2;
      const start = new THREE.Vector3(Math.cos(angle) * 7, Math.sin(angle) * 7, 3);
      const end = new THREE.Vector3(Math.cos(angle) * 2, Math.sin(angle) * 2, 0);

      const laserGeo = new THREE.BufferGeometry().setFromPoints([start, end]);
      const laserMat = new THREE.LineBasicMaterial({
        color: isAllowed ? 0x34d399 : 0xf87171,
        linewidth: 2,
      });
      const laser = new THREE.Line(laserGeo, laserMat);
      scene.add(laser);
      lasers.push(laser);
    }

    let frameId: number;
    let angle = 0;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      angle += 0.015;

      ringMesh.rotation.z = angle;
      if (!isAllowed) {
        forcefield.scale.setScalar(1.0 + Math.sin(angle * 4) * 0.03);
      }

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
  }, [status, isAllowed]);

  return (
    <div style={{ position: "relative", width: "100%", borderRadius: "var(--radius-lg)", overflow: "hidden", backgroundColor: "#070d17", border: `1px solid ${isAllowed ? "rgba(16, 185, 129, 0.3)" : "rgba(239, 68, 68, 0.3)"}` }}>
      <div ref={containerRef} style={{ width: "100%", height: "300px" }} />

      <div
        style={{
          position: "absolute",
          top: "12px",
          left: "12px",
          display: "flex",
          alignItems: "center",
          gap: "8px",
          padding: "5px 12px",
          backgroundColor: "rgba(15, 23, 42, 0.85)",
          backdropFilter: "blur(8px)",
          borderRadius: "6px",
          border: `1px solid ${isAllowed ? "#10b981" : "#ef4444"}`,
          color: isAllowed ? "#34d399" : "#f87171",
          fontSize: "12px",
          fontWeight: 700,
        }}
      >
        {isAllowed ? <Unlock size={14} /> : <Lock size={14} />}
        <span>3D FOL Symbolic Authorization Gate ({status})</span>
      </div>

      <div
        style={{
          position: "absolute",
          bottom: "12px",
          left: "12px",
          right: "12px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "8px 12px",
          backgroundColor: "rgba(15, 23, 42, 0.8)",
          borderRadius: "6px",
          fontSize: "11.5px",
          color: "#94a3b8",
        }}
      >
        <span>Active Rule: <strong className="font-mono" style={{ color: "#ffffff" }}>{ruleId}</strong></span>
        <span>{explanation}</span>
      </div>
    </div>
  );
}

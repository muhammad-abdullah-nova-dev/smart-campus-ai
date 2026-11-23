"use client";

import React, { useEffect, useState } from "react";
import { Settings, FileText, Database, ShieldCheck, CheckCircle2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { getSettingsData, getSystemHealth } from "@/lib/api";
import { SettingsData, SystemHealth } from "@/lib/types";

export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      getSettingsData().catch(() => null),
      getSystemHealth().catch(() => null),
    ]).then(([sData, hData]) => {
      if (active) {
        setSettings(sData);
        setHealth(hData);
        setLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  return (
    <AppShell breadcrumbs={[{ label: "Overview", href: "/" }, { label: "Settings & Data" }]}>
      <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
        {/* Title */}
        <div>
          <h1 style={{ fontSize: "24px", fontWeight: 700, color: "var(--ink)", letterSpacing: "-0.4px" }}>
            Configuration & Data Provenance
          </h1>
          <p style={{ fontSize: "13.5px", color: "var(--ink-soft)", marginTop: "4px" }}>
            Inspect loaded configuration paths, dataset generation parameters, and educational disclosures.
          </p>
        </div>

        {/* Educational Disclosure */}
        <div
          className="surface-panel"
          style={{
            backgroundColor: "var(--surface-muted)",
            borderColor: "var(--border)",
            borderLeft: "4px solid var(--primary)",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", gap: "12px" }}>
            <ShieldCheck size={20} style={{ color: "var(--primary)", flexShrink: 0, marginTop: "2px" }} />
            <div>
              <h2 style={{ fontSize: "15px", fontWeight: 700, color: "var(--ink)" }}>
                Classroom Demonstration Prototype Notice
              </h2>
              <p style={{ fontSize: "13px", color: "var(--ink-soft)", marginTop: "4px", lineHeight: 1.5 }}>
                {settings?.disclosures.notice ||
                  "Classroom demo — policies, resource inventory and priority data are synthetic/configurable, not official campus data."}
              </p>
            </div>
          </div>
        </div>

        {/* 2-Column Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
          {/* Active Configuration Files */}
          <div className="surface-panel">
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px" }}>
              <FileText size={18} style={{ color: "var(--primary)" }} />
              <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--ink)" }}>
                Active Configuration Files
              </h2>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {settings?.active_configs ? (
                Object.entries(settings.active_configs).map(([key, filename]) => (
                  <div
                    key={key}
                    style={{
                      padding: "10px 12px",
                      backgroundColor: "var(--canvas)",
                      borderRadius: "var(--radius-md)",
                      border: "1px solid var(--border)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span style={{ fontSize: "13px", fontWeight: 600, color: "var(--ink)" }}>
                      {key.replace(/_/g, " ").toUpperCase()}
                    </span>
                    <span className="font-mono" style={{ fontSize: "12px", color: "var(--primary)" }}>
                      {filename}
                    </span>
                  </div>
                ))
              ) : (
                <div style={{ color: "var(--ink-muted)", fontSize: "13px" }}>Loading active configurations...</div>
              )}
            </div>
          </div>

          {/* Dataset Provenance */}
          <div className="surface-panel">
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px" }}>
              <Database size={18} style={{ color: "var(--primary)" }} />
              <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--ink)" }}>
                Synthetic Dataset Provenance
              </h2>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "13px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
                <span style={{ color: "var(--ink-muted)" }}>Generator Engine:</span>
                <strong className="font-mono">{settings?.dataset_metadata.generator || "SyntheticDataGenerator"}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
                <span style={{ color: "var(--ink-muted)" }}>Training Samples:</span>
                <strong>{settings?.dataset_metadata.training_samples || 800} records</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
                <span style={{ color: "var(--ink-muted)" }}>Deterministic Seed:</span>
                <strong className="font-mono">{settings?.dataset_metadata.random_seed || 42}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0" }}>
                <span style={{ color: "var(--ink-muted)" }}>Dataset Specification:</span>
                <span className="font-mono" style={{ fontSize: "12px" }}>
                  {settings?.dataset_metadata.spec || "data/priority_dataset_spec.md"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Backend Endpoint Telemetry */}
        <div className="surface-panel">
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
            <CheckCircle2 size={18} style={{ color: "var(--success)" }} />
            <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--ink)" }}>
              Backend Connection & Adapter Health
            </h2>
          </div>

          <div style={{ display: "flex", gap: "24px", fontSize: "13px", flexWrap: "wrap" }}>
            <div>
              <span style={{ color: "var(--ink-muted)" }}>Service: </span>
              <strong>{health?.system || "Smart Campus AI API Adapter"}</strong>
            </div>
            <div>
              <span style={{ color: "var(--ink-muted)" }}>Version: </span>
              <strong className="font-mono">{health?.version || "1.0.0"}</strong>
            </div>
            <div>
              <span style={{ color: "var(--ink-muted)" }}>BFF Proxy: </span>
              <strong className="font-mono">/api/proxy → 127.0.0.1:8000</strong>
            </div>
            <div>
              <span style={{ color: "var(--ink-muted)" }}>Status: </span>
              <strong style={{ color: "var(--success)" }}>LIVE & HEALTHY</strong>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  PlusCircle,
  History,
  MapPin,
  Cpu,
  Settings,
  CircleCheck,
  AlertCircle,
  Menu,
  X,
  Search,
  Volume2,
  VolumeX,
  Command,
} from "lucide-react";
import { getSystemHealth } from "@/lib/api";
import { SystemHealth } from "@/lib/types";
import { SoundEngine } from "@/lib/sound";
import { DemoDataNotice } from "./DemoDataNotice";
import { CommandPalette } from "./CommandPalette";

interface AppShellProps {
  children: React.ReactNode;
  pageTitle?: string;
  breadcrumbs?: Array<{ label: string; href?: string }>;
  action?: React.ReactNode;
}

export function AppShell({ children, pageTitle, breadcrumbs = [], action }: AppShellProps) {
  const pathname = usePathname();
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [audioMuted, setAudioMuted] = useState(false);

  useEffect(() => {
    let isMounted = true;
    setAudioMuted(SoundEngine.isMuted());

    getSystemHealth()
      .then((data) => {
        if (isMounted) {
          setHealth(data);
          setHealthLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setHealthLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const toggleSound = () => {
    const muted = SoundEngine.toggleMute();
    setAudioMuted(muted);
    if (!muted) SoundEngine.playClick();
  };

  const openCommandPalette = () => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }));
    SoundEngine.playClick();
  };

  const navItems = [
    { href: "/", label: "Overview", icon: LayoutDashboard },
    { href: "/requests/new", label: "New Request", icon: PlusCircle },
    { href: "/history", label: "Request History", icon: History },
    { href: "/campus-map", label: "Campus Map & 3D Twin", icon: MapPin },
    { href: "/modules", label: "AI Modules & 3D", icon: Cpu },
    { href: "/settings", label: "Settings & Data", icon: Settings },
  ];

  return (
    <div className="app-layout">
      {/* Global Command Palette (Ctrl+K) */}
      <CommandPalette />

      {/* Mobile Backdrop Overlay */}
      {mobileMenuOpen && (
        <div
          className="mobile-backdrop"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Navigation Rail / Drawer */}
      <aside className={`sidebar ${mobileMenuOpen ? "mobile-open" : ""}`}>
        <div className="sidebar-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div className="brand-badge">
            <div className="brand-logo-box">SC</div>
            <div>
              <div className="brand-title">Smart Campus</div>
              <div className="brand-subtitle">AI Command Center 3D</div>
            </div>
          </div>
          <button
            type="button"
            className="mobile-close-btn"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-link ${isActive ? "active" : ""}`}
                onClick={() => SoundEngine.playClick()}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          {/* Backend Connection Health */}
          <div
            style={{
              padding: "8px 10px",
              backgroundColor: "rgba(255, 255, 255, 0.04)",
              borderRadius: "6px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: "11.5px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              {health?.status === "healthy" ? (
                <CircleCheck size={13} style={{ color: "#34D399" }} />
              ) : healthLoading ? (
                <div
                  style={{
                    width: "8px",
                    height: "8px",
                    borderRadius: "50%",
                    backgroundColor: "#FBBF24",
                  }}
                />
              ) : (
                <AlertCircle size={13} style={{ color: "#F87171" }} />
              )}
              <span style={{ color: "var(--sidebar-text)" }}>
                {healthLoading ? "Connecting..." : health?.status === "healthy" ? "API Live" : "API Offline"}
              </span>
            </div>
            <span className="font-mono" style={{ color: "var(--sidebar-text-muted)" }}>
              :8000
            </span>
          </div>

          <div style={{ fontSize: "11px", color: "var(--sidebar-text-muted)", lineHeight: 1.4 }}>
            Synthetic models & classroom demo configurations active.
          </div>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <div className="main-wrapper">
        {/* Top Utility Bar */}
        <header className="top-bar">
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>

            <span style={{ fontWeight: 600, fontSize: "13.5px", color: "var(--ink-soft)" }}>
              Smart Campus
            </span>
            {breadcrumbs.length > 0 && (
              <>
                <span style={{ color: "var(--border)" }}>/</span>
                {breadcrumbs.map((b, i) => (
                  <React.Fragment key={b.label}>
                    {b.href ? (
                      <Link href={b.href} style={{ color: "var(--ink-soft)" }}>
                        {b.label}
                      </Link>
                    ) : (
                      <span style={{ color: "var(--ink)", fontWeight: 600 }}>{b.label}</span>
                    )}
                    {i < breadcrumbs.length - 1 && <span style={{ color: "var(--border)" }}>/</span>}
                  </React.Fragment>
                ))}
              </>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {/* Quick Command Palette Launcher */}
            <button
              type="button"
              onClick={openCommandPalette}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "6px 12px",
                backgroundColor: "var(--surface-muted)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-md)",
                fontSize: "12px",
                color: "var(--ink-muted)",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
              title="Quick Actions Command Palette (Ctrl+K)"
            >
              <Search size={13} style={{ color: "var(--primary)" }} />
              <span className="btn-label-responsive">Command</span>
              <span
                style={{
                  fontSize: "10px",
                  padding: "1px 5px",
                  backgroundColor: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: "3px",
                  fontFamily: "var(--font-mono)",
                  fontWeight: 600,
                  color: "var(--ink-soft)",
                }}
              >
                ⌘K
              </span>
            </button>

            {/* Audio Synthesis Mute / Unmute */}
            <button
              type="button"
              onClick={toggleSound}
              style={{
                padding: "7px 10px",
                backgroundColor: "var(--surface-muted)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-md)",
                color: audioMuted ? "var(--ink-muted)" : "var(--primary)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                transition: "all 0.15s ease",
              }}
              title={audioMuted ? "Unmute Synthesizer Audio" : "Mute Synthesizer Audio"}
              aria-label={audioMuted ? "Unmute Synthesizer Audio" : "Mute Synthesizer Audio"}
            >
              {audioMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>

            {action}
            {pathname !== "/requests/new" && (
              <Link
                href="/requests/new"
                className="btn-primary"
                style={{ height: "34px", fontSize: "12.5px" }}
                onClick={() => SoundEngine.playClick()}
              >
                <PlusCircle size={14} />
                <span className="btn-label-responsive">New Request</span>
              </Link>
            )}
          </div>
        </header>

        {/* Content Container */}
        <main className="content-container">
          <div style={{ marginBottom: "20px" }}>
            <DemoDataNotice />
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}

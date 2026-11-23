"use client";

import React, { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  LayoutDashboard,
  PlusCircle,
  History,
  MapPin,
  Cpu,
  Settings,
  Volume2,
  VolumeX,
  Sparkles,
  Command,
  ArrowRight,
  Compass,
  CheckCircle,
  X,
} from "lucide-react";
import { soundEngine } from "@/lib/sound";
import confetti from "canvas-confetti";

interface CommandItem {
  id: string;
  title: string;
  subtitle: string;
  category: "Navigation" | "AI Diagnostics" | "Audio & Controls";
  icon: React.ElementType;
  action: () => void;
  shortcut?: string;
}

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  // Global hotkey Ctrl+K / Cmd+K listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
        soundEngine.playClick();
      } else if (e.key === "Escape" && open) {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  // Focus input when opened
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setSelectedIndex(0);
    }
  }, [open]);

  const commands: CommandItem[] = [
    {
      id: "nav-overview",
      title: "Campus Command Center",
      subtitle: "Executive KPIs, pending approvals, and active dispatches",
      category: "Navigation",
      icon: LayoutDashboard,
      action: () => {
        router.push("/");
        setOpen(false);
      },
    },
    {
      id: "nav-new-request",
      title: "New AI Resource Request",
      subtitle: "Submit request for triage, authorization, and dispatch",
      category: "Navigation",
      icon: PlusCircle,
      action: () => {
        router.push("/requests/new");
        setOpen(false);
      },
      shortcut: "N",
    },
    {
      id: "nav-history",
      title: "Request Audit Ledger",
      subtitle: "Filterable history of all past AI automated decisions",
      category: "Navigation",
      icon: History,
      action: () => {
        router.push("/history");
        setOpen(false);
      },
    },
    {
      id: "nav-map",
      title: "3D Campus Digital Twin & Pathfinding",
      subtitle: "Procedural 3D WebGL graph with A*, BFS, and UCS routing",
      category: "Navigation",
      icon: MapPin,
      action: () => {
        router.push("/campus-map");
        setOpen(false);
      },
      shortcut: "M",
    },
    {
      id: "nav-modules",
      title: "AI Subsystems & Models",
      subtitle: "ANN weights, FOL rule vault, and CSP timetable hypercube",
      category: "Navigation",
      icon: Cpu,
      action: () => {
        router.push("/modules");
        setOpen(false);
      },
    },
    {
      id: "nav-settings",
      title: "System Settings & Demo Reset",
      subtitle: "Database reset to canonical 6-scenario seed pack",
      category: "Navigation",
      icon: Settings,
      action: () => {
        router.push("/settings");
        setOpen(false);
      },
    },
    {
      id: "diag-sound",
      title: "Run Audio Diagnostic Chime",
      subtitle: "Test procedural Web Audio API synthesizer tone",
      category: "Audio & Controls",
      icon: Volume2,
      action: () => {
        soundEngine.playSuccess();
        confetti({ particleCount: 30, spread: 60, origin: { y: 0.8 } });
      },
    },
    {
      id: "diag-toggle-mute",
      title: soundEngine.isMuted() ? "Unmute Audio Feedback" : "Mute Audio Feedback",
      subtitle: soundEngine.isMuted() ? "Enable UI synthesized sound effects" : "Silence all UI audio cues",
      category: "Audio & Controls",
      icon: soundEngine.isMuted() ? VolumeX : Volume2,
      action: () => {
        soundEngine.toggleMute();
      },
    },
    {
      id: "diag-celebrate",
      title: "Trigger Victory Confetti Burst",
      subtitle: "Deploy visual particle celebration on screen",
      category: "AI Diagnostics",
      icon: Sparkles,
      action: () => {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
          colors: ["#38bdf8", "#818cf8", "#10b981", "#f59e0b"],
        });
        soundEngine.playSuccess();
        setOpen(false);
      },
    },
  ];

  const filteredCommands = commands.filter((cmd) => {
    const q = query.toLowerCase().trim();
    return (
      cmd.title.toLowerCase().includes(q) ||
      cmd.subtitle.toLowerCase().includes(q) ||
      cmd.category.toLowerCase().includes(q)
    );
  });

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % filteredCommands.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredCommands.length) % filteredCommands.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filteredCommands[selectedIndex]) {
        filteredCommands[selectedIndex].action();
      }
    }
  };

  if (!open) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        backgroundColor: "rgba(3, 7, 18, 0.75)",
        backdropFilter: "blur(12px)",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        paddingTop: "14vh",
        paddingLeft: "16px",
        paddingRight: "16px",
      }}
      onClick={() => setOpen(false)}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "620px",
          backgroundColor: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-lg)",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 20px rgba(56, 189, 248, 0.15)",
          overflow: "hidden",
          animation: "scaleIn 0.15s ease-out",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            padding: "16px 20px",
            borderBottom: "1px solid var(--border)",
          }}
        >
          <Search size={18} style={{ color: "var(--primary)" }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Type a command, search pages, or trigger AI diagnostics..."
            style={{
              flex: 1,
              background: "transparent",
              border: "none",
              outline: "none",
              color: "var(--ink)",
              fontSize: "15px",
            }}
          />
          <span
            style={{
              fontSize: "11px",
              padding: "2px 6px",
              backgroundColor: "var(--surface-muted)",
              border: "1px solid var(--border)",
              borderRadius: "4px",
              color: "var(--ink-muted)",
              fontWeight: 600,
            }}
          >
            ESC
          </span>
        </div>

        {/* Command Results List */}
        <div style={{ maxHeight: "360px", overflowY: "auto", padding: "8px" }}>
          {filteredCommands.length === 0 ? (
            <div style={{ padding: "32px", textAlign: "center", color: "var(--ink-muted)", fontSize: "13px" }}>
              No matching commands found for "{query}".
            </div>
          ) : (
            filteredCommands.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    item.action();
                    soundEngine.playClick();
                  }}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "10px 14px",
                    borderRadius: "var(--radius-md)",
                    backgroundColor: isSelected ? "var(--primary-soft)" : "transparent",
                    border: isSelected ? "1px solid var(--primary-border)" : "1px solid transparent",
                    cursor: "pointer",
                    transition: "all 0.1s ease",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <div
                      style={{
                        padding: "8px",
                        borderRadius: "var(--radius-sm)",
                        backgroundColor: isSelected ? "var(--primary)" : "var(--surface-muted)",
                        color: isSelected ? "#fff" : "var(--primary)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icon size={16} />
                    </div>
                    <div>
                      <div
                        style={{
                          fontSize: "13.5px",
                          fontWeight: 600,
                          color: isSelected ? "var(--primary)" : "var(--ink)",
                        }}
                      >
                        {item.title}
                      </div>
                      <div style={{ fontSize: "11.5px", color: "var(--ink-soft)" }}>
                        {item.subtitle}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span
                      style={{
                        fontSize: "10.5px",
                        fontWeight: 600,
                        padding: "2px 6px",
                        borderRadius: "4px",
                        backgroundColor: "var(--surface-muted)",
                        color: "var(--ink-muted)",
                        textTransform: "uppercase",
                      }}
                    >
                      {item.category}
                    </span>
                    {isSelected && <ArrowRight size={14} style={{ color: "var(--primary)" }} />}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Shortcut Helper */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "10px 18px",
            backgroundColor: "var(--canvas)",
            borderTop: "1px solid var(--border)",
            fontSize: "11px",
            color: "var(--ink-muted)",
          }}
        >
          <div style={{ display: "flex", gap: "12px" }}>
            <span><strong style={{ color: "var(--ink)" }}>↑↓</strong> to navigate</span>
            <span><strong style={{ color: "var(--ink)" }}>↵</strong> to select</span>
            <span><strong style={{ color: "var(--ink)" }}>esc</strong> to dismiss</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <Command size={12} />
            <span>AI Command Center v2.0</span>
          </div>
        </div>
      </div>
    </div>
  );
}

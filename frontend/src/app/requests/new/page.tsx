"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Send,
  Loader2,
  AlertCircle,
  HelpCircle,
  ShieldCheck,
  Calendar,
  Compass,
  Layers,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { submitRequest, getCampusGraph } from "@/lib/api";
import { RequestType, Role, Severity, CrowdLevel, CampusNode } from "@/lib/types";

function NewRequestForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialType = (searchParams.get("type") as RequestType) || "Full_Service_Request";

  const [requestType, setRequestType] = useState<RequestType>(initialType);
  const [userId, setUserId] = useState("U-1001");
  const [role, setRole] = useState<Role>("Student");
  const [requestedAction, setRequestedAction] = useState("borrow");
  const [resourceType, setResourceType] = useState("equipment");
  const [courseId, setCourseId] = useState("");
  const [program, setProgram] = useState("CS");
  const [requestedSlot, setRequestedSlot] = useState("Morning_Slot_1");
  const [origin, setOrigin] = useState("Main_Gate");
  const [destination, setDestination] = useState("Library");
  const [routeGuidance, setRouteGuidance] = useState(true);
  const [requiresAllocation, setRequiresAllocation] = useState(true);
  const [severity, setSeverity] = useState<Severity>("medium");
  const [timeSensitivity, setTimeSensitivity] = useState(false);
  const [crowdLevel, setCrowdLevel] = useState<CrowdLevel>("moderate");
  const [eligibilitySignal, setEligibilitySignal] = useState("unknown");

  const [availableNodes, setAvailableNodes] = useState<CampusNode[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    getCampusGraph("weighted")
      .then((g) => {
        if (g.nodes) setAvailableNodes(g.nodes);
      })
      .catch(() => {});
  }, []);

  const requestTypeOptions: Array<{
    type: RequestType;
    title: string;
    desc: string;
    flow: string;
  }> = [
    {
      type: "Navigation_Only",
      title: "Navigation Only",
      desc: "Origin to destination campus pathfinding with search algorithms.",
      flow: "Search (A* / BFS / UCS)",
    },
    {
      type: "Eligibility_Check",
      title: "Eligibility Check",
      desc: "First-Order Logic evaluation for security permissions or course prerequisites.",
      flow: "Priority Triage → Logic / KB",
    },
    {
      type: "Booking_or_Scheduling",
      title: "Booking / Scheduling",
      desc: "Timetable slot allocation with CSP MRV + Degree + LCV heuristics.",
      flow: "Logic Gate → CSP Scheduler",
    },
    {
      type: "Urgent_Service_Request",
      title: "Urgent Service Request",
      desc: "Emergency triage, authorization verification, and fast-track navigation.",
      flow: "Priority → Logic → CSP → Search",
    },
    {
      type: "Full_Service_Request",
      title: "Full Service Request",
      desc: "Full comprehensive pipeline invoking all four intelligent AI subsystems.",
      flow: "All Modules Executed",
    },
  ];

  const handleApplyPreset = (presetName: string) => {
    setErrorMessage(null);
    if (presetName === "student_allowed") {
      setRequestType("Eligibility_Check");
      setUserId("U-1001");
      setRole("Student");
      setRequestedAction("access");
      setResourceType("library");
      setRouteGuidance(false);
      setRequiresAllocation(false);
    } else if (presetName === "student_denied") {
      setRequestType("Eligibility_Check");
      setUserId("U-1001");
      setRole("Student");
      setRequestedAction("admin_access");
      setResourceType("server_room");
      setRouteGuidance(false);
      setRequiresAllocation(false);
    } else if (presetName === "booking_csp") {
      setRequestType("Booking_or_Scheduling");
      setUserId("U-1002");
      setRole("Instructor");
      setRequestedAction("reserve");
      setResourceType("seminar_hall");
      setRequestedSlot("Morning_Slot_1");
      setRequiresAllocation(true);
      setRouteGuidance(false);
    } else if (presetName === "full_service") {
      setRequestType("Full_Service_Request");
      setUserId("U-1002");
      setRole("Instructor");
      setRequestedAction("reserve");
      setResourceType("seminar_hall");
      setOrigin("Main_Gate");
      setDestination("Seminar_Room");
      setRequestedSlot("Morning_Slot_1");
      setSeverity("high");
      setRequiresAllocation(true);
      setRouteGuidance(true);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);

    const payload: Record<string, any> = {
      user_id: userId.trim(),
      role: role,
      request_type: requestType,
      severity: severity,
      time_sensitivity: timeSensitivity,
      crowd_level: crowdLevel,
      eligibility_signal: eligibilitySignal,
    };

    if (requestType !== "Navigation_Only") {
      payload.requested_action = requestedAction;
      payload.resource_type = resourceType;
    }

    if (requestType === "Eligibility_Check") {
      if (courseId.trim()) payload.course_id = courseId.trim();
      if (program.trim()) payload.program = program.trim();
    }

    if (
      requestType === "Booking_or_Scheduling" ||
      requestType === "Urgent_Service_Request" ||
      requestType === "Full_Service_Request"
    ) {
      payload.requires_allocation = requiresAllocation;
      if (requestedSlot.trim()) payload.requested_slot = requestedSlot.trim();
    }

    if (
      requestType === "Navigation_Only" ||
      requestType === "Urgent_Service_Request" ||
      requestType === "Full_Service_Request" ||
      routeGuidance
    ) {
      payload.origin = origin;
      payload.destination = destination;
      payload.route_guidance_required = true;
    }

    try {
      const response = await submitRequest(payload);
      router.push(`/requests/${encodeURIComponent(response.request_id)}`);
    } catch (err: any) {
      setErrorMessage(err.message || "Request submission failed. Check backend connectivity.");
      setSubmitting(false);
    }
  };

  return (
    <AppShell breadcrumbs={[{ label: "Overview", href: "/" }, { label: "New Request" }]}>
      <div style={{ maxWidth: "860px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "24px" }}>
        {/* Title & Presets Bar */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <h1 style={{ fontSize: "24px", fontWeight: 700, color: "var(--ink)", letterSpacing: "-0.4px" }}>
              Submit Campus Service Request
            </h1>
            <p style={{ fontSize: "13.5px", color: "var(--ink-soft)", marginTop: "4px" }}>
              Configure request parameters to execute the orchestrated AI decision support pipeline.
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
            <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--ink-muted)" }}>Presets:</span>
            <button
              type="button"
              className="btn-secondary"
              style={{ height: "30px", fontSize: "11.5px", padding: "0 10px" }}
              onClick={() => handleApplyPreset("student_allowed")}
            >
              Allowed (Library)
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ height: "30px", fontSize: "11.5px", padding: "0 10px" }}
              onClick={() => handleApplyPreset("student_denied")}
            >
              Denied (Security)
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ height: "30px", fontSize: "11.5px", padding: "0 10px" }}
              onClick={() => handleApplyPreset("booking_csp")}
            >
              Booking CSP
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ height: "30px", fontSize: "11.5px", padding: "0 10px" }}
              onClick={() => handleApplyPreset("full_service")}
            >
              Full Service
            </button>
          </div>
        </div>

        {errorMessage && (
          <div
            style={{
              padding: "14px 18px",
              backgroundColor: "var(--danger-soft)",
              border: "1px solid var(--danger-border)",
              borderRadius: "var(--radius-md)",
              color: "var(--danger)",
              fontSize: "13.5px",
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <AlertCircle size={18} />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* Step 1: Request Type Selector */}
          <div className="surface-panel">
            <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--ink)", marginBottom: "4px" }}>
              1. Select Request Type
            </h2>
            <p style={{ fontSize: "12.5px", color: "var(--ink-soft)", marginBottom: "16px" }}>
              Controls module routing and which AI engines are engaged.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "10px" }}>
              {requestTypeOptions.map((opt) => (
                <div
                  key={opt.type}
                  className={`type-card ${requestType === opt.type ? "selected" : ""}`}
                  onClick={() => setRequestType(opt.type)}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <input
                        type="radio"
                        name="request_type"
                        value={opt.type}
                        checked={requestType === opt.type}
                        onChange={() => setRequestType(opt.type)}
                        style={{ accentColor: "var(--primary)" }}
                      />
                      <span style={{ fontWeight: 700, fontSize: "14px", color: "var(--ink)" }}>
                        {opt.title}
                      </span>
                    </div>
                    <span
                      style={{
                        fontSize: "11.5px",
                        fontWeight: 600,
                        color: "var(--primary)",
                        padding: "2px 8px",
                        backgroundColor: "var(--primary-soft)",
                        borderRadius: "4px",
                      }}
                    >
                      {opt.flow}
                    </span>
                  </div>
                  <p style={{ fontSize: "12.5px", color: "var(--ink-soft)", marginLeft: "24px" }}>
                    {opt.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Step 2: Requester Profile */}
          <div className="surface-panel">
            <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--ink)", marginBottom: "4px" }}>
              2. Requester Profile
            </h2>
            <p style={{ fontSize: "12.5px", color: "var(--ink-soft)", marginBottom: "16px" }}>
              User identity and canonical role for symbolic First-Order Logic policy evaluation.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
              <div className="form-group">
                <label className="form-label">User ID</label>
                <input
                  type="text"
                  className="form-control font-mono"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="e.g. U-1001, U-1002"
                  required
                />
                <span className="form-hint">Registered demo users: U-1001 (Student), U-1002 (Instructor), U-1003 (Staff)</span>
              </div>

              <div className="form-group">
                <label className="form-label">Role</label>
                <select
                  className="form-control"
                  value={role}
                  onChange={(e) => setRole(e.target.value as Role)}
                >
                  <option value="Student">Student</option>
                  <option value="Instructor">Instructor</option>
                  <option value="Staff">Staff</option>
                </select>
                <span className="form-hint">Governs permission entitlements under First-Order Logic</span>
              </div>
            </div>
          </div>

          {/* Step 3: Details & Allocation (if not pure Navigation) */}
          {requestType !== "Navigation_Only" && (
            <div className="surface-panel">
              <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--ink)", marginBottom: "4px" }}>
                3. Request Details & Resource Allocation
              </h2>
              <p style={{ fontSize: "12.5px", color: "var(--ink-soft)", marginBottom: "16px" }}>
                Specify requested action and campus resource. Logic gate must ALLOW before CSP allocates.
              </p>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                <div className="form-group">
                  <label className="form-label">Requested Action</label>
                  <select
                    className="form-control"
                    value={requestedAction}
                    onChange={(e) => setRequestedAction(e.target.value)}
                  >
                    <option value="borrow">borrow</option>
                    <option value="access">access</option>
                    <option value="reserve">reserve</option>
                    <option value="admin_access">admin_access</option>
                    <option value="enroll">enroll</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Resource Type</label>
                  <select
                    className="form-control"
                    value={resourceType}
                    onChange={(e) => setResourceType(e.target.value)}
                  >
                    <option value="equipment">equipment</option>
                    <option value="library">library</option>
                    <option value="seminar_hall">seminar_hall</option>
                    <option value="classroom">classroom</option>
                    <option value="lab">lab</option>
                    <option value="server_room">server_room</option>
                  </select>
                </div>

                {(requestType === "Booking_or_Scheduling" ||
                  requestType === "Full_Service_Request") && (
                  <>
                    <div className="form-group">
                      <label className="form-label">Requested Time Slot</label>
                      <select
                        className="form-control"
                        value={requestedSlot}
                        onChange={(e) => setRequestedSlot(e.target.value)}
                      >
                        <option value="Morning_Slot_1">Morning Slot 1 (09:00 - 10:30)</option>
                        <option value="Morning_Slot_2">Morning Slot 2 (10:45 - 12:15)</option>
                        <option value="Afternoon_Slot_1">Afternoon Slot 1 (13:30 - 15:00)</option>
                        <option value="Afternoon_Slot_2">Afternoon Slot 2 (15:15 - 16:45)</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="form-label">CSP Timetable Allocation</label>
                      <label style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "10px", fontSize: "13px" }}>
                        <input
                          type="checkbox"
                          checked={requiresAllocation}
                          onChange={(e) => setRequiresAllocation(e.target.checked)}
                          style={{ accentColor: "var(--primary)" }}
                        />
                        <span>Require CSP timetable assignment</span>
                      </label>
                      <span className="form-hint">
                        Logic gate must approve request before scheduler engages
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Step 4: Navigation & Route Guidance (if applicable) */}
          {(requestType === "Navigation_Only" ||
            requestType === "Urgent_Service_Request" ||
            requestType === "Full_Service_Request") && (
            <div className="surface-panel">
              <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--ink)", marginBottom: "4px" }}>
                4. Campus Navigation & Pathfinding
              </h2>
              <p style={{ fontSize: "12.5px", color: "var(--ink-soft)", marginBottom: "16px" }}>
                Real graph nodes from configured campus map data.
              </p>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                <div className="form-group">
                  <label className="form-label">Origin Campus Node</label>
                  <select
                    className="form-control"
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                  >
                    {availableNodes.map((n) => (
                      <option key={`origin-${n.id}`} value={n.id}>
                        {n.label} ({n.id})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Destination Campus Node</label>
                  <select
                    className="form-control"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                  >
                    {availableNodes.map((n) => (
                      <option key={`dest-${n.id}`} value={n.id}>
                        {n.label} ({n.id})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Step 5: Triage Features (Operational Context) */}
          <div className="surface-panel">
            <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--ink)", marginBottom: "4px" }}>
              5. Priority Triage Signals
            </h2>
            <p style={{ fontSize: "12.5px", color: "var(--ink-soft)", marginBottom: "16px" }}>
              Inputs for Perceptron (binary) and MLP (4-class) models. Triage sorting only; does not authorize.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px" }}>
              <div className="form-group">
                <label className="form-label">Severity</label>
                <select
                  className="form-control"
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as Severity)}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Crowd Level</label>
                <select
                  className="form-control"
                  value={crowdLevel}
                  onChange={(e) => setCrowdLevel(e.target.value as CrowdLevel)}
                >
                  <option value="low">Low</option>
                  <option value="moderate">Moderate</option>
                  <option value="high">High</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Eligibility Signal (ANN)</label>
                <select
                  className="form-control"
                  value={eligibilitySignal}
                  onChange={(e) => setEligibilitySignal(e.target.value)}
                >
                  <option value="unknown">Unknown</option>
                  <option value="eligible">Eligible</option>
                  <option value="ineligible">Ineligible</option>
                </select>
                <span className="form-hint">ANN triage feature only; NOT authoritative evidence</span>
              </div>
            </div>
          </div>

          {/* Submit Action Bar */}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", alignItems: "center" }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => router.push("/")}
              disabled={submitting}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="btn-primary"
              style={{ minWidth: "160px" }}
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Executing Pipeline...</span>
                </>
              ) : (
                <>
                  <Send size={15} />
                  <span>Execute Request</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}

export default function NewRequestPage() {
  return (
    <React.Suspense
      fallback={
        <div className="surface-panel" style={{ padding: "40px", textAlign: "center" }}>
          Loading request configuration form...
        </div>
      }
    >
      <NewRequestForm />
    </React.Suspense>
  );
}

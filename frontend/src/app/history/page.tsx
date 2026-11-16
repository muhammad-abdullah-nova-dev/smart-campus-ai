"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { PlusCircle, Search, Filter, RefreshCw } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { getRequestHistory } from "@/lib/api";
import { SessionRequestItem } from "@/lib/types";

export default function HistoryPage() {
  const [requests, setRequests] = useState<SessionRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");

  const loadData = () => {
    setLoading(true);
    getRequestHistory()
      .then((data) => {
        setRequests(data);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredRequests = requests.filter((r) => {
    const matchesSearch =
      r.request_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.summary.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = selectedType === "all" || r.request_type === selectedType;
    const matchesStatus = selectedStatus === "all" || r.status === selectedStatus;
    return matchesSearch && matchesType && matchesStatus;
  });

  return (
    <AppShell breadcrumbs={[{ label: "Overview", href: "/" }, { label: "Request History" }]}>
      <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
        {/* Header Bar */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <h1 style={{ fontSize: "24px", fontWeight: 700, color: "var(--ink)", letterSpacing: "-0.4px" }}>
                Request History
              </h1>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 600,
                  backgroundColor: "var(--surface-muted)",
                  color: "var(--ink-soft)",
                  padding: "2px 8px",
                  borderRadius: "4px",
                  border: "1px solid var(--border)",
                }}
              >
                This session
              </span>
            </div>
            <p style={{ fontSize: "13.5px", color: "var(--ink-soft)", marginTop: "4px" }}>
              In-memory log of executed service requests for the active server session (resets on restart).
            </p>
          </div>

          <div style={{ display: "flex", gap: "8px" }}>
            <button type="button" className="btn-secondary" onClick={loadData} style={{ height: "34px", fontSize: "12px" }}>
              <RefreshCw size={13} />
              <span>Refresh</span>
            </button>
            <Link href="/requests/new" className="btn-primary" style={{ height: "34px", fontSize: "12.5px" }}>
              <PlusCircle size={14} />
              <span>New Request</span>
            </Link>
          </div>
        </div>

        {/* Filters Strip */}
        <div
          className="surface-panel"
          style={{
            padding: "14px 18px",
            display: "flex",
            gap: "12px",
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <div style={{ flex: 1, minWidth: "220px", display: "flex", alignItems: "center", gap: "8px" }}>
            <Search size={15} style={{ color: "var(--ink-muted)" }} />
            <input
              type="text"
              placeholder="Filter by request ID or summary keywords..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-control"
              style={{ height: "34px", width: "100%", fontSize: "13px" }}
            />
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--ink-muted)" }}>Type:</span>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="form-control"
              style={{ height: "34px", fontSize: "12.5px", padding: "0 8px" }}
            >
              <option value="all">All Types</option>
              <option value="Navigation_Only">Navigation Only</option>
              <option value="Eligibility_Check">Eligibility Check</option>
              <option value="Booking_or_Scheduling">Booking / Scheduling</option>
              <option value="Urgent_Service_Request">Urgent Service</option>
              <option value="Full_Service_Request">Full Service</option>
            </select>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--ink-muted)" }}>Status:</span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="form-control"
              style={{ height: "34px", fontSize: "12.5px", padding: "0 8px" }}
            >
              <option value="all">All Statuses</option>
              <option value="SUCCESS">Success</option>
              <option value="REJECTED">Rejected</option>
              <option value="INCOMPLETE">Incomplete</option>
            </select>
          </div>
        </div>

        {/* Requests Table */}
        <div className="surface-panel" style={{ padding: "0", overflow: "hidden" }}>
          {loading ? (
            <div style={{ padding: "40px", textAlign: "center", color: "var(--ink-muted)" }}>
              Loading session requests...
            </div>
          ) : filteredRequests.length === 0 ? (
            <div style={{ padding: "48px 24px", textAlign: "center" }}>
              <p style={{ fontSize: "14px", fontWeight: 600, color: "var(--ink)" }}>
                {requests.length === 0 ? "No requests executed in this session yet." : "No requests match the selected filters."}
              </p>
              <p style={{ fontSize: "12.5px", color: "var(--ink-soft)", marginTop: "4px", marginBottom: "16px" }}>
                Create a new request to run the intelligent campus decision pipeline.
              </p>
              <Link href="/requests/new" className="btn-primary">
                <span>Create Request</span>
              </Link>
            </div>
          ) : (
            <div className="data-table-container" style={{ border: "none" }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th>Summary</th>
                    <th>Modules Trace</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRequests.map((r) => (
                    <tr key={r.request_id}>
                      <td className="font-mono">
                        <Link
                          href={`/requests/${encodeURIComponent(r.request_id)}`}
                          style={{ color: "var(--primary)", fontWeight: 600 }}
                        >
                          {r.request_id}
                        </Link>
                      </td>
                      <td style={{ fontWeight: 500 }}>{r.request_type}</td>
                      <td>
                        <StatusBadge status={r.status} size="sm" />
                      </td>
                      <td style={{ maxWidth: "340px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {r.summary}
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
                          {r.modules_executed.map((m) => (
                            <span
                              key={m}
                              className="font-mono"
                              style={{
                                fontSize: "10.5px",
                                padding: "2px 6px",
                                backgroundColor: "var(--canvas)",
                                border: "1px solid var(--border)",
                                borderRadius: "3px",
                                color: "var(--ink-soft)",
                              }}
                            >
                              {m.replace("Service", "")}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="font-mono" style={{ fontSize: "11.5px", color: "var(--ink-muted)", whiteSpace: "nowrap" }}>
                        {new Date(r.created_at).toLocaleTimeString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

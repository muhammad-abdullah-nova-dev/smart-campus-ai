import {
  AIModulesMetadata,
  CampusGraphData,
  FinalResponse,
  RouteResult,
  SessionRequestItem,
  SettingsData,
  SystemHealth,
} from "./types";

const PROXY_BASE = "/api/proxy";

/**
 * Fetch system health and graph status.
 */
export async function getSystemHealth(): Promise<SystemHealth> {
  const res = await fetch(`${PROXY_BASE}/health`, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Failed to fetch system health: ${res.statusText}`);
  }
  return res.json();
}

/**
 * Fetch campus graph nodes and edges for weighted or unweighted mode.
 */
export async function getCampusGraph(
  mode: "weighted" | "unweighted" = "weighted"
): Promise<CampusGraphData> {
  const res = await fetch(`${PROXY_BASE}/graph?mode=${mode}`, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Failed to fetch campus graph: ${res.statusText}`);
  }
  return res.json();
}

/**
 * Submit a route calculation request directly to the navigation module.
 */
export async function calculateRoute(
  originOrPayload: string | { origin: string; destination: string; mode?: string; graph_mode?: string; algorithm?: string },
  destinationArg?: string,
  algorithmArg?: string,
  weightedArg?: boolean
): Promise<RouteResult> {
  let bodyPayload: any;
  if (typeof originOrPayload === "object") {
    bodyPayload = {
      origin: originOrPayload.origin,
      destination: originOrPayload.destination,
      algorithm: originOrPayload.algorithm || "A*",
      graph_mode: originOrPayload.graph_mode || (originOrPayload.mode ? originOrPayload.mode : "weighted"),
    };
  } else {
    bodyPayload = {
      origin: originOrPayload,
      destination: destinationArg,
      algorithm: algorithmArg || "A*",
      graph_mode: weightedArg !== false ? "weighted" : "unweighted",
    };
  }

  const res = await fetch(`${PROXY_BASE}/route`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(bodyPayload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Route calculation failed");
  }
  return res.json();
}

/**
 * Submit a full service request through the AI pipeline orchestrator.
 */
export async function submitRequest(payload: Record<string, any>): Promise<FinalResponse> {
  const res = await fetch(`${PROXY_BASE}/requests`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.detail || "Request execution failed");
  }
  return data;
}

/**
 * Retrieve session history of processed requests.
 */
export async function getRequestHistory(): Promise<SessionRequestItem[]> {
  const res = await fetch(`${PROXY_BASE}/requests`, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Failed to fetch requests history: ${res.statusText}`);
  }
  return res.json();
}

/**
 * Retrieve the full execution trace and result for a specific request ID.
 */
export async function getRequestDetail(requestId: string): Promise<FinalResponse> {
  const res = await fetch(`${PROXY_BASE}/requests/${encodeURIComponent(requestId)}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Request '${requestId}' not found`);
  }
  return res.json();
}

/**
 * Retrieve technical introspection data for all four AI subsystems.
 */
export async function getAIModulesMetadata(): Promise<AIModulesMetadata> {
  const res = await fetch(`${PROXY_BASE}/modules`, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Failed to fetch AI modules data: ${res.statusText}`);
  }
  return res.json();
}

/**
 * Run the CSP demo solver on satisfiable or unsatisfiable fixture.
 */
export async function runCSPDemo(fixture: "satisfiable" | "unsatisfiable"): Promise<any> {
  const res = await fetch(`${PROXY_BASE}/csp/demo`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fixture }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "CSP demo failed");
  }
  return res.json();
}

/**
 * Retrieve active configuration filenames and provenance disclosures.
 */
export async function getSettingsData(): Promise<SettingsData> {
  const res = await fetch(`${PROXY_BASE}/settings`, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Failed to fetch settings: ${res.statusText}`);
  }
  return res.json();
}

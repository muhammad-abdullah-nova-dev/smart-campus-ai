/**
 * TypeScript definitions for the Smart Campus AI Decision Support System.
 * Strict contracts matching backend Python domain models and JSON schemas.
 */

export type Role = "Student" | "Instructor" | "Staff";

export type RequestType =
  | "Navigation_Only"
  | "Eligibility_Check"
  | "Booking_or_Scheduling"
  | "Urgent_Service_Request"
  | "Full_Service_Request";

export type Severity = "low" | "medium" | "high" | "critical";

export type CrowdLevel = "low" | "moderate" | "high";

export type FinalStatus = "SUCCESS" | "REJECTED" | "INCOMPLETE" | "ERROR";

export type LogicStatus = "ALLOWED" | "DENIED" | "NEEDS_INFORMATION" | "NOT_APPLICABLE";

export type CSPStatus = "ASSIGNMENT_FOUND" | "NO_SOLUTION" | "NOT_APPLICABLE";

export type RouteStatus = "ROUTE_FOUND" | "NO_ROUTE" | "NOT_APPLICABLE";

export interface PriorityResult {
  model: string;
  label: "urgent" | "high" | "normal" | "low" | "not_urgent";
  binary_urgent?: boolean;
  probabilities?: Record<string, number> | null;
  explanation: string;
}

export interface LogicResult {
  status: LogicStatus;
  eligible?: boolean | null;
  authorized?: boolean | null;
  matched_rules: string[];
  facts_used: string[];
  reason_code?: string | null;
  explanation: string;
  missing_facts: string[];
}

export interface AssignmentResult {
  status: CSPStatus;
  assignments: Array<{
    variable: string;
    resource: string;
    slot: string;
  }>;
  search_stats: {
    backtracks?: number;
    assigned_count?: number;
    pruned_domains_count?: number;
    elapsed_ms?: number;
  };
  heuristics_used: string[];
  explanation: string;
}

export interface RouteResult {
  status: RouteStatus;
  path: string[];
  expanded_count: number;
  total_cost?: number | null;
  hops: number;
  algorithm_used: string;
  heuristic_used?: string | null;
  explanation: string;
}

export interface FinalResponse {
  request_id: string;
  request_type: RequestType;
  status: FinalStatus;
  summary: string;
  modules_executed: string[];
  priority?: PriorityResult | null;
  logic?: LogicResult | null;
  csp?: AssignmentResult | null;
  navigation?: RouteResult | null;
  metadata?: Record<string, any>;
  errors?: string[];
  warnings?: string[];
}

export interface SessionRequestItem {
  request_id: string;
  request_type: RequestType;
  status: FinalStatus;
  created_at: string;
  summary: string;
  modules_executed: string[];
}

export interface CampusNode {
  id: string;
  label: string;
  x: number;
  y: number;
}

export interface CampusEdge {
  source: string;
  target: string;
  weight: number;
}

export interface CampusGraphData {
  mode: "weighted" | "unweighted";
  scale_factor?: number;
  nodes: CampusNode[];
  edges: CampusEdge[];
}

export interface SystemHealth {
  status: string;
  system: string;
  version: string;
  timestamp: string;
  graph: {
    unweighted_nodes: number;
    weighted_nodes: number;
    weighted_edges: number;
    scale_factor: number;
  };
  models: {
    perceptron: boolean;
    mlp: boolean;
    mlp_iterations: number;
    synthetic_data: boolean;
  };
  policies: {
    rules_count: number;
    users_count: number;
    courses_count: number;
  };
  requests_processed: number;
}

export interface AIModulesMetadata {
  priority: {
    baseline: {
      name: string;
      trained: boolean;
      metrics: Record<string, any>;
    };
    operational: {
      name: string;
      trained: boolean;
      metrics: Record<string, any>;
      hidden_layers: number[];
    };
    feature_order: string[];
    synthetic_notice: string;
  };
  logic: {
    rules: Array<{
      id: string;
      role?: string;
      action?: string;
      resource_type?: string;
      effect?: string;
      reason?: string;
    }>;
    facts_count: number;
    policy_model: string;
  };
  csp: {
    heuristics: string[];
    variables: string[];
    constraints_count: number;
  };
  search: {
    algorithms: string[];
    euclidean_scale_factor: number;
    fallback_policy: string;
  };
}

export interface SettingsData {
  active_configs: Record<string, string>;
  dataset_metadata: {
    generator: string;
    spec: string;
    training_samples: number;
    random_seed: number;
  };
  disclosures: {
    educational_prototype: boolean;
    notice: string;
  };
}

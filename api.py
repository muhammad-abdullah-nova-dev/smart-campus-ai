"""FastAPI backend adapter for the Smart Campus AI Decision Support System.

Exposes REST API endpoints connecting the Next.js premium interface to the core
Python AI services: RequestRouter, PriorityService, KnowledgeBase, CSPScheduler,
and SearchService without duplicating algorithmic logic in TypeScript.
"""

from datetime import datetime, timezone
from pathlib import Path
import sys
from typing import Any, Dict, List, Optional

PROJECT_ROOT = Path(__file__).resolve().parent
if str(PROJECT_ROOT / "src") not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT / "src"))

from fastapi import FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from smart_campus.config.loader import ConfigLoader
from smart_campus.csp.scheduler import CSPScheduler
from smart_campus.domain.models import NormalizedRequest
from smart_campus.logic.engine import KnowledgeBase
from smart_campus.logic.facts import FactStore
from smart_campus.navigation.graph import CampusGraph
from smart_campus.navigation.service import SearchService
from smart_campus.preprocessing.validator import RequestPreprocessor
from smart_campus.priority.service import PriorityService
from smart_campus.response.aggregator import ResponseAggregator
from smart_campus.routing.orchestrator import RequestRouter

app = FastAPI(
    title="Smart Campus AI API",
    description="Backend API adapter for Smart Campus AI Decision Support and Automation System",
    version="1.0.0",
)

# Enable CORS for Next.js frontend development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

PROJECT_ROOT = Path(__file__).resolve().parent

# Global service container initialized on startup
class SystemServices:
    """Container holding singletons of all Smart Campus AI domain services."""

    def __init__(self) -> None:
        """Initialize and configure all domain services from editable JSON configurations."""
        self.config_loader = ConfigLoader(PROJECT_ROOT / "config")
        self.unweighted_config = self.config_loader.load_unweighted_graph()
        self.weighted_config = self.config_loader.load_weighted_graph()
        self.policy_config = self.config_loader.load_policies()
        self.resources_config = self.config_loader.load_resources()
        self.csp_demo_config = self.config_loader.load_scheduling_problem()

        self.knowledge_base = KnowledgeBase(self.policy_config)
        self.fact_store = self.knowledge_base.fact_store

        # Initialize and train synthetic ANN priority models
        self.priority_service = PriorityService(auto_train=True)

        # High level search service
        self.search_service = SearchService(
            weighted_graph_data=self.weighted_config,
            unweighted_graph_data=self.unweighted_config,
        )

        self.preprocessor = RequestPreprocessor(valid_campus_nodes=self.search_service.get_campus_node_ids())
        self.csp_scheduler = CSPScheduler(self.resources_config, self.csp_demo_config)

        # Request Router and Aggregator
        self.router = RequestRouter(
            priority_service=self.priority_service,
            knowledge_base=self.knowledge_base,
            csp_scheduler=self.csp_scheduler,
            search_service=self.search_service,
        )
        self.aggregator = ResponseAggregator()

        # In-memory session history for requests
        self.history: List[Dict[str, Any]] = []


_services: Optional[SystemServices] = None


def get_services() -> SystemServices:
    """Retrieve or lazily initialize the singleton service container."""
    global _services
    if _services is None:
        _services = SystemServices()
    return _services


class RoutePlanRequest(BaseModel):
    """Payload for direct campus route planning."""
    origin: str = Field(..., description="Starting campus node ID")
    destination: str = Field(..., description="Target destination campus node ID")
    algorithm: Optional[str] = Field("A*", description="Algorithm: BFS, UCS, or A*")
    graph_mode: Optional[str] = Field("weighted", description="Graph mode: weighted or unweighted")


class CSPDemoRequest(BaseModel):
    """Payload for running the multi-variable G1-G6 CSP scheduling demonstration."""
    fixture: str = Field("satisfiable", description="Fixture type: satisfiable or unsatisfiable")


@app.get("/api/health")
def health_check() -> Dict[str, Any]:
    """Return backend health status, loaded model states, and configuration metadata."""
    services = get_services()
    return {
        "status": "healthy",
        "system": "Smart Campus AI Decision Support & Automation",
        "version": "1.0.0",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "graph": {
            "unweighted_nodes": len(services.search_service.unweighted_graph.nodes) if services.search_service.unweighted_graph else 0,
            "weighted_nodes": len(services.search_service.weighted_graph.nodes) if services.search_service.weighted_graph else 0,
            "weighted_edges": (sum(len(adj) for adj in services.search_service.weighted_graph.adjacency.values()) // 2) if services.search_service.weighted_graph else 0,
            "scale_factor": getattr(services.search_service.weighted_graph, "scale_factor", 1.0),
        },
        "models": {
            "perceptron": services.priority_service.perceptron.is_trained,
            "mlp": services.priority_service.mlp.is_trained,
            "mlp_iterations": services.priority_service.mlp.metrics.get("iterations_run", 0),
            "synthetic_data": True,
        },
        "policies": {
            "rules_count": len(services.fact_store.permissions),
            "users_count": len(services.fact_store.users),
            "courses_count": len(services.fact_store.courses),
        },
        "requests_processed": len(services.history),
    }


@app.get("/api/graph")
def get_graph_data(mode: str = Query("weighted", pattern="^(weighted|unweighted)$")) -> Dict[str, Any]:
    """Return graph geometry and adjacency data for interactive canvas visualization."""
    services = get_services()
    target_graph = (
        services.search_service.weighted_graph
        if mode == "weighted"
        else services.search_service.unweighted_graph
    )
    if not target_graph:
        return {"mode": mode, "nodes": [], "edges": []}

    nodes_data = [
        {
            "id": n.id,
            "label": n.name or n.id.replace("_", " "),
            "x": n.x,
            "y": n.y,
        }
        for n in target_graph.nodes.values()
    ]

    edges_data = []
    seen = set()
    for u, neighbors in target_graph.adjacency.items():
        for v, cost in neighbors.items():
            pair = tuple(sorted([u, v]))
            if pair not in seen:
                seen.add(pair)
                edges_data.append({"source": u, "target": v, "cost": cost})

    return {
        "mode": mode,
        "nodes": nodes_data,
        "edges": edges_data,
        "scale_factor": getattr(target_graph, "scale_factor", 1.0),
    }


@app.post("/api/route")
def calculate_route(payload: RoutePlanRequest) -> Dict[str, Any]:
    """Execute direct pathfinding using BFS, UCS, or A* on the configured campus graph."""
    services = get_services()
    use_weighted = (payload.graph_mode.lower() == "weighted") if payload.graph_mode else True
    algo = payload.algorithm if payload.algorithm in ("BFS", "UCS", "A*") else "A*"

    result = services.search_service.find_route(
        origin=payload.origin,
        destination=payload.destination,
        use_weighted=use_weighted,
        preferred_algorithm=algo,
    )
    res_dict = result.to_dict()
    res_dict["hops"] = res_dict.get("hop_count") if res_dict.get("hop_count") is not None else (len(result.path) - 1 if result.path else 0)
    res_dict["algorithm_used"] = res_dict.get("algorithm", algo)
    return res_dict


@app.post("/api/requests", status_code=status.HTTP_201_CREATED)
def submit_service_request(request_data: Dict[str, Any]) -> Dict[str, Any]:
    """Validate, orchestrate, and execute a campus service request through the AI pipeline."""
    services = get_services()
    clean_data = dict(request_data)
    if "action" in clean_data and "requested_action" not in clean_data:
        clean_data["requested_action"] = clean_data["action"]
    if "source" in clean_data and "origin" not in clean_data:
        clean_data["origin"] = clean_data["source"]
    try:
        normalized: NormalizedRequest = services.preprocessor.normalize(clean_data)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    final_response = services.router.execute(normalized)
    response_dict = final_response.to_dict()

    # Ensure frontend contract compatibility (route -> navigation, assignment -> csp)
    if "route" in response_dict and "navigation" not in response_dict:
        response_dict["navigation"] = response_dict["route"]
    if "assignment" in response_dict and "csp" not in response_dict:
        response_dict["csp"] = response_dict["assignment"]
        # Format assignments for frontend display if needed
        if response_dict["csp"] and "assignments" in response_dict["csp"]:
            formatted_assignments = []
            for item in response_dict["csp"]["assignments"]:
                formatted_assignments.append({
                    "variable": item.get("variable", "BOOKING"),
                    "resource": item.get("display_name", item.get("resource_id", "Resource")),
                    "slot": item.get("slot_id", item.get("assigned_slot", "Slot")),
                })
            response_dict["csp"]["assignments"] = formatted_assignments

    # Prepend to session history
    services.history.insert(0, {
        "request_id": response_dict["request_id"],
        "request_type": response_dict["request_type"],
        "status": response_dict["status"],
        "created_at": datetime.now(timezone.utc).isoformat(),
        "summary": response_dict.get("summary", ""),
        "modules_executed": response_dict.get("modules_executed", []),
        "full_response": response_dict,
    })

    return response_dict


@app.get("/api/requests")
def list_requests() -> List[Dict[str, Any]]:
    """Return the recent request execution history for the current session."""
    services = get_services()
    return [
        {
            "request_id": r["request_id"],
            "request_type": r["request_type"],
            "status": r["status"],
            "created_at": r["created_at"],
            "summary": r["summary"],
            "modules_executed": r["modules_executed"],
        }
        for r in services.history
    ]


@app.get("/api/requests/{request_id}")
def get_request_detail(request_id: str) -> Dict[str, Any]:
    """Retrieve full execution trace and module outputs for a specific request ID."""
    services = get_services()
    for item in services.history:
        if item["request_id"] == request_id:
            return item["full_response"]
    raise HTTPException(status_code=404, detail=f"Request '{request_id}' not found in active session history.")


@app.get("/api/modules")
def get_ai_modules_metadata() -> Dict[str, Any]:
    """Return technical introspection data for all four AI subsystems."""
    services = get_services()
    return {
        "priority": {
            "baseline": {
                "name": "Perceptron (binary baseline)",
                "trained": services.priority_service.perceptron.is_trained,
                "metrics": services.priority_service.perceptron.metrics,
            },
            "operational": {
                "name": "MLP (4-class operational)",
                "trained": services.priority_service.mlp.is_trained,
                "metrics": services.priority_service.mlp.metrics,
                "hidden_layers": [4, 3],
            },
            "feature_order": [
                "role", "request_type", "severity", "time_sensitivity",
                "crowd_level", "distance", "eligibility_signal"
            ],
            "synthetic_notice": "Priority models trained on deterministic synthetic data. Predictions serve as triage signals only.",
        },
        "logic": {
            "rules": [
                {
                    "id": p.rule_id,
                    "role": p.role,
                    "action": p.action,
                    "resource_type": p.resource_type,
                    "effect": p.effect,
                    "reason": p.reason,
                }
                for p in services.fact_store.permissions
            ],
            "facts_count": len(services.fact_store.permissions) + len(services.fact_store.users) + len(services.fact_store.courses),
            "policy_model": "First-Order Logic (Fail-Closed Default)",
        },
        "csp": {
            "heuristics": ["Minimum Remaining Values (MRV)", "Degree Tie-Breaker", "Least Constraining Value (LCV)", "Forward Checking with Domain Restoration"],
            "variables": list(services.csp_demo_config.get("variables", {}).keys()),
            "constraints_count": len(services.csp_demo_config.get("constraints", [])),
        },
        "search": {
            "algorithms": ["BFS (Unweighted Min-Hop)", "UCS (Weighted Least-Cost)", "A* (Weighted with Scaled Admissible Euclidean Heuristic)"],
            "euclidean_scale_factor": getattr(services.search_service.weighted_graph, "scale_factor", 1.0),
            "fallback_policy": "If heuristic is inadmissible (scale <= 0), automatically falls back to UCS.",
        },
    }


@app.post("/api/csp/demo")
def run_csp_demo(payload: CSPDemoRequest) -> Dict[str, Any]:
    """Execute the multi-variable G1-G6 activity scheduling demonstration."""
    services = get_services()
    from smart_campus.csp.scheduler import CSPScheduler
    scheduler = CSPScheduler(services.resources_config)
    res = scheduler.solve_multi_variable_problem(
        services.csp_demo_config,
        unsatisfiable=(payload.fixture == "unsatisfiable"),
    )
    return res.to_dict()


@app.get("/api/settings")
def get_settings_data() -> Dict[str, Any]:
    """Return loaded configurations, data provenance, and educational disclosures."""
    services = get_services()
    return {
        "active_configs": {
            "campus_graph_unweighted": "config/campus_graph_unweighted.json",
            "campus_graph_weighted": "config/campus_graph_weighted.json",
            "policies": "config/policies.json",
            "resources": "config/resources.json",
            "scheduling_problem": "config/scheduling_problem.json",
        },
        "dataset_metadata": {
            "generator": "SyntheticDataGenerator",
            "spec": "data/priority_dataset_spec.md",
            "training_samples": 800,
            "random_seed": 42,
        },
        "disclosures": {
            "educational_prototype": True,
            "notice": "Classroom demo — policies, resource inventory and priority data are synthetic/configurable, not official campus data.",
        },
    }

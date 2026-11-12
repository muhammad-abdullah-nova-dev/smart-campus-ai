"""Interactive Streamlit Web Application for the Smart Campus AI Decision Support System.

Provides a user-friendly browser interface for structured request submission,
pipeline orchestration inspection, model telemetry, CSP scheduling demos,
and optimal multi-algorithm navigation comparisons.
"""

from pathlib import Path
import sys
from typing import Any, Dict, List, Optional
import streamlit as st

# Configure sys.path so src/ is discoverable
PROJECT_ROOT = Path(__file__).resolve().parent
SRC_DIR = PROJECT_ROOT / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from smart_campus.config.loader import ConfigLoader
from smart_campus.domain.enums import (
    CrowdLevel,
    CSPStatus,
    EligibilitySignal,
    LogicStatus,
    OverallStatus,
    PriorityClass,
    RequestType,
    Role,
    RouteStatus,
    Severity,
)
from smart_campus.domain.errors import ValidationError
from smart_campus.domain.models import FinalResponse, NormalizedRequest
from smart_campus.logic.engine import KnowledgeBase
from smart_campus.navigation.service import SearchService
from smart_campus.preprocessing.validator import RequestPreprocessor
from smart_campus.priority.service import PriorityService
from smart_campus.csp.scheduler import CSPScheduler
from smart_campus.routing.orchestrator import RequestRouter


@st.cache_resource
def get_system_services() -> Dict[str, Any]:
    """Initialize and cache core domain services, models, and configuration loaders."""
    loader = ConfigLoader()
    weighted_graph_data = loader.load_weighted_graph()
    unweighted_graph_data = loader.load_unweighted_graph()
    policy_data = loader.load_policies()
    resource_data = loader.load_resources()
    scheduling_data = loader.load_scheduling_problem()

    # Domain services
    priority_service = PriorityService(auto_train=True)
    knowledge_base = KnowledgeBase(policy_data)
    csp_scheduler = CSPScheduler(resource_data, scheduling_data)
    search_service = SearchService(weighted_graph_data, unweighted_graph_data)

    preprocessor = RequestPreprocessor(valid_campus_nodes=search_service.get_campus_node_ids())
    router = RequestRouter(
        priority_service=priority_service,
        knowledge_base=knowledge_base,
        csp_scheduler=csp_scheduler,
        search_service=search_service,
    )

    return {
        "loader": loader,
        "preprocessor": preprocessor,
        "router": router,
        "priority_service": priority_service,
        "knowledge_base": knowledge_base,
        "csp_scheduler": csp_scheduler,
        "search_service": search_service,
        "policy_data": policy_data,
        "resource_data": resource_data,
        "scheduling_data": scheduling_data,
    }


def get_demo_scenarios() -> Dict[str, Dict[str, Any]]:
    """Return pre-configured sample request scenarios corresponding to test demos D1 through D8."""
    return {
        "D1: Navigation Only (Main Gate -> AI Lab)": {
            "request_type": RequestType.NAVIGATION_ONLY.value,
            "role": Role.STUDENT.value,
            "user_id": "demo-student-01",
            "origin": "Main_Gate",
            "destination": "AI_Lab",
            "route_guidance_required": True,
            "requires_allocation": False,
            "severity": Severity.LOW.value,
            "time_sensitivity": False,
            "crowd_level": CrowdLevel.LOW.value,
            "distance": 350.0,
        },
        "D2: Eligibility Check Allowed (AI101 Prereqs Met)": {
            "request_type": RequestType.ELIGIBILITY_CHECK.value,
            "role": Role.STUDENT.value,
            "user_id": "demo-student-01",
            "requested_action": "check_course_eligibility",
            "course_id": "AI101",
            "program": "SE",
            "completed_prerequisites": ["PRG101", "MATH101"],
            "requires_allocation": False,
            "route_guidance_required": False,
        },
        "D3: Booking Rejected (Student Booking Exam Hall)": {
            "request_type": RequestType.BOOKING_OR_SCHEDULING.value,
            "role": Role.STUDENT.value,
            "user_id": "demo-student-01",
            "requested_action": "book",
            "resource_type": "exam_hall",
            "requires_allocation": True,
            "route_guidance_required": False,
        },
        "D4: Booking Assigned (Student Booking Study Room)": {
            "request_type": RequestType.BOOKING_OR_SCHEDULING.value,
            "role": Role.STUDENT.value,
            "user_id": "demo-student-01",
            "requested_action": "book",
            "resource_type": "study_room",
            "requested_slot": "S1",
            "requires_allocation": True,
            "route_guidance_required": True,
            "origin": "Main_Gate",
        },
        "D5: Urgent Service Request (High Triage & Validation)": {
            "request_type": RequestType.URGENT_SERVICE_REQUEST.value,
            "role": Role.STUDENT.value,
            "user_id": "demo-student-01",
            "requested_action": "request_urgent_service",
            "resource_type": "campus_service",
            "severity": Severity.CRITICAL.value,
            "time_sensitivity": True,
            "crowd_level": CrowdLevel.HIGH.value,
            "distance": 800.0,
            "eligibility_signal": EligibilitySignal.ELIGIBLE.value,
            "requires_allocation": False,
            "route_guidance_required": False,
        },
        "D6: Full Service Request (End-to-End Complete Flow)": {
            "request_type": RequestType.FULL_SERVICE_REQUEST.value,
            "role": Role.STUDENT.value,
            "user_id": "demo-student-01",
            "requested_action": "book",
            "resource_type": "study_room",
            "requested_slot": "S1",
            "severity": Severity.HIGH.value,
            "time_sensitivity": True,
            "crowd_level": CrowdLevel.MODERATE.value,
            "distance": 400.0,
            "origin": "Main_Gate",
            "route_guidance_required": True,
            "requires_allocation": True,
        },
        "D7: Eligibility Needs Info (Missing Prerequisite)": {
            "request_type": RequestType.ELIGIBILITY_CHECK.value,
            "role": Role.STUDENT.value,
            "user_id": "demo-student-01",
            "requested_action": "check_course_eligibility",
            "course_id": "AI201",
            "program": "SE",
            "completed_prerequisites": ["PRG101"],  # Missing AI101 and MATH101
            "requires_allocation": False,
            "route_guidance_required": False,
        },
    }


def render_header() -> None:
    """Render the application header with titles and mandatory educational disclosures."""
    st.markdown(
        """
        <div style="background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%);
                    padding: 24px 30px; border-radius: 12px; color: white; margin-bottom: 25px;
                    box-shadow: 0 4px 15px rgba(0,0,0,0.1);">
            <h1 style="color: white; margin: 0; font-size: 2.2rem; font-weight: 700;">
                🏫 Smart Campus AI Decision Support & Automation System
            </h1>
            <p style="margin: 8px 0 0 0; font-size: 1.05rem; opacity: 0.95;">
                Unified Autonomous Architecture combining Classical AI (BFS, UCS, A*, CSP) and Neural Priority Classification (Perceptron, MLP)
            </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    st.warning(
        "⚠️ **Classroom Demonstration & Synthetic Data Disclosure**: "
        "This application is an educational prototype. Priority predictions are trained on deterministic synthetic data. "
        "Security policies, resource inventory, and schedules are illustrative configurable demo records, not official university rules.",
        icon="⚠️",
    )


def render_response_dashboard(response: FinalResponse) -> None:
    """Render a comprehensive visual dashboard presenting the aggregated response and technical traces."""
    st.markdown("### 📊 Request Execution Outcome")

    status_colors = {
        OverallStatus.SUCCESS: "#10b981",
        OverallStatus.PARTIAL_SUCCESS: "#f59e0b",
        OverallStatus.REJECTED: "#ef4444",
        OverallStatus.NEEDS_INFORMATION: "#3b82f6",
        OverallStatus.INVALID_REQUEST: "#dc2626",
        OverallStatus.NO_SOLUTION: "#d97706",
        OverallStatus.NO_ROUTE: "#6b7280",
        OverallStatus.MODULE_ERROR: "#991b1b",
    }
    badge_color = status_colors.get(response.status, "#4b5563")

    col1, col2, col3 = st.columns([2, 1, 1])
    with col1:
        st.markdown(
            f"""
            <div style="background-color: #f8fafc; border-left: 6px solid {badge_color};
                        padding: 16px 20px; border-radius: 8px; box-shadow: 0 2px 5px rgba(0,0,0,0.05);">
                <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 6px;">
                    <span style="font-size: 1.1rem; font-weight: 700; color: #1e293b;">Overall Status:</span>
                    <span style="background-color: {badge_color}; color: white; padding: 4px 12px;
                                 border-radius: 16px; font-weight: 600; font-size: 0.9rem;">
                        {response.status.value}
                    </span>
                </div>
                <div style="font-size: 1.05rem; color: #334155; font-weight: 500;">
                    {response.summary}
                </div>
            </div>
            """,
            unsafe_allow_html=True,
        )
    with col2:
        st.metric(label="Request ID", value=response.request_id)
    with col3:
        st.metric(label="Pipeline Type", value=response.request_type)

    # Detailed natural language explanation
    with st.expander("📝 Detailed Decision Explanation", expanded=True):
        st.write(response.explanation)

    # Modules Executed & Routing Timeline
    st.markdown("#### 🔄 Pipeline Execution Trace")
    step_cols = st.columns(len(response.modules_executed))
    for i, mod in enumerate(response.modules_executed):
        with step_cols[i]:
            st.info(f"**Step {i+1}**\n\n`{mod}`")

    if response.routing_decisions:
        with st.expander("🔍 Routing Decisions & Branch Explanations"):
            for dec in response.routing_decisions:
                st.write(f"- {dec}")

    # Tabs for module-specific results
    tab_priority, tab_logic, tab_csp, tab_route, tab_json = st.tabs(
        ["🧠 Priority (ANN)", "⚖️ Logic / KB", "📅 CSP Allocation", "🗺️ Navigation (Search)", "📄 JSON Contract"]
    )

    # Tab 1: Priority
    with tab_priority:
        if response.priority:
            st.markdown("#### Neural Priority Assessment")
            p_col1, p_col2 = st.columns(2)
            with p_col1:
                st.metric(label="Predicted Class", value=response.priority.label)
                st.caption(f"Model: {response.priority.model}")
                if response.priority.binary_urgent is not None:
                    urgent_str = "YES (Urgent)" if response.priority.binary_urgent else "NO (Standard)"
                    st.write(f"**Urgent Binary Flag:** `{urgent_str}`")
            with p_col2:
                if response.priority.probabilities:
                    st.write("**Class Probability Distribution:**")
                    prob_df = {
                        "Priority Class": list(response.priority.probabilities.keys()),
                        "Probability": list(response.priority.probabilities.values()),
                    }
                    st.dataframe(prob_df, use_container_width=True)
            st.info(f"ℹ️ **Triage Note:** {response.priority.explanation}")
        else:
            st.write("ANN Priority was not executed for this request pipeline.")

    # Tab 2: Logic / KB
    with tab_logic:
        if response.logic:
            st.markdown("#### Symbolic Knowledge Base Evaluation")
            l_col1, l_col2 = st.columns(2)
            with l_col1:
                st.metric(label="Logic Status", value=response.logic.status.value)
                st.write(f"**Reason Code:** `{response.logic.reason_code or 'N/A'}`")
                auth_str = "Allowed" if response.logic.authorized else "Denied / Unverified"
                st.write(f"**Authorization:** `{auth_str}`")
            with l_col2:
                st.write(f"**Matched Rules:** `{response.logic.matched_rules}`")
                st.write(f"**Facts Evaluated:** `{response.logic.facts_used}`")
                if response.logic.missing_facts:
                    st.warning(f"**Missing Required Facts:** {response.logic.missing_facts}")
            st.success(f"📌 **Rule Trace Explanation:** {response.logic.explanation}")
        else:
            st.write("Logic / KB was not executed for this request pipeline.")

    # Tab 3: CSP Allocation
    with tab_csp:
        if response.assignment:
            st.markdown("#### Constraint Satisfaction Problem Scheduling")
            c_col1, c_col2 = st.columns(2)
            with c_col1:
                st.metric(label="CSP Status", value=response.assignment.status.value)
                st.write(f"**Heuristics Utilized:**")
                for h in response.assignment.heuristics_used:
                    st.write(f"- {h}")
            with c_col2:
                st.write("**Search Statistics:**")
                st.json(response.assignment.search_stats)

            if response.assignment.assignments:
                st.write("**Resource Assignments:**")
                st.dataframe(response.assignment.assignments, use_container_width=True)
            st.info(f"📌 **CSP Details:** {response.assignment.explanation}")
        else:
            st.write("CSP Scheduler was not executed for this request pipeline.")

    # Tab 4: Navigation (Search)
    with tab_route:
        if response.route:
            st.markdown("#### Optimal Campus Navigation")
            r_col1, r_col2, r_col3 = st.columns(3)
            with r_col1:
                st.metric(label="Route Status", value=response.route.status.value)
                st.write(f"**Algorithm:** `{response.route.algorithm}`")
            with r_col2:
                st.metric(label="Total Cost", value=str(response.route.total_cost or "N/A"))
                st.metric(label="Hop Count", value=str(response.route.hop_count or "N/A"))
            with r_col3:
                st.metric(label="Expanded Nodes Count", value=str(response.route.expanded_count))
                st.write(f"**Graph Mode:** `{response.route.graph_type}`")

            if response.route.path:
                st.markdown(f"**Navigated Path ({len(response.route.path)} nodes):**")
                path_html = " ➔ ".join(
                    [f"<span style='background:#e2e8f0; padding:2px 8px; border-radius:4px;'><b>{n}</b></span>"
                     for n in response.route.path]
                )
                st.markdown(path_html, unsafe_allow_html=True)
                with st.expander("📍 Node Expansion Sequence"):
                    st.write(" -> ".join(response.route.expanded_nodes))
            st.info(f"📌 **Route Trace:** {response.route.explanation}")
        else:
            st.write("Search & Navigation was not executed for this request pipeline.")

    # Tab 5: JSON Contract
    with tab_json:
        st.markdown("#### Validated Response Schema Payload (`contracts/response.schema.json`)")
        st.json(response.to_dict())


def main() -> None:
    """Streamlit application main entry point."""
    st.set_page_config(
        page_title="Smart Campus AI System",
        page_icon="🏫",
        layout="wide",
        initial_sidebar_state="expanded",
    )

    services = get_system_services()
    preprocessor: RequestPreprocessor = services["preprocessor"]
    router: RequestRouter = services["router"]
    search_service: SearchService = services["search_service"]
    priority_service: PriorityService = services["priority_service"]
    csp_scheduler: CSPScheduler = services["csp_scheduler"]

    render_header()

    # Sidebar: Navigation and Demo presets
    st.sidebar.title("🎛️ Control Panel")
    app_mode = st.sidebar.radio(
        "Application Mode",
        [
            "Interactive Service Request",
            "Multi-Variable CSP Demo (G1-G6)",
            "Search Algorithm Comparison",
            "ANN Model Metrics & Evaluation",
        ],
    )

    if app_mode == "Interactive Service Request":
        st.sidebar.markdown("---")
        st.sidebar.subheader("🚀 Quick Demo Scenarios")
        demo_presets = get_demo_scenarios()
        selected_preset = st.sidebar.selectbox("Choose a Pre-configured Scenario", ["Custom Request"] + list(demo_presets.keys()))

        preset_data = demo_presets.get(selected_preset, {})

        st.subheader("📋 Submit Campus Service Request")

        # Form Layout
        col_type, col_role, col_user = st.columns(3)
        with col_type:
            req_type_opts = [e.value for e in RequestType]
            default_req_type = preset_data.get("request_type", RequestType.FULL_SERVICE_REQUEST.value)
            req_type_idx = req_type_opts.index(default_req_type) if default_req_type in req_type_opts else 0
            req_type = st.selectbox("Request Type", req_type_opts, index=req_type_idx)

        with col_role:
            role_opts = [e.value for e in Role]
            default_role = preset_data.get("role", Role.STUDENT.value)
            role_idx = role_opts.index(default_role) if default_role in role_opts else 0
            user_role = st.selectbox("User Role (Simulated Demo Identity)", role_opts, index=role_idx)

        with col_user:
            default_user_id = preset_data.get("user_id", "demo-student-01")
            user_id = st.text_input("User ID", value=default_user_id)

        # Dynamic Form Fields based on request type
        st.markdown("##### ⚙️ Request Context & Parameters")
        c1, c2, c3 = st.columns(3)

        with c1:
            sev_opts = [e.value for e in Severity]
            default_sev = preset_data.get("severity", Severity.MEDIUM.value)
            sev_idx = sev_opts.index(default_sev) if default_sev in sev_opts else 1
            severity = st.selectbox("Severity Level", sev_opts, index=sev_idx)

            time_sens = st.checkbox("Time Sensitive", value=bool(preset_data.get("time_sensitivity", False)))

        with c2:
            crowd_opts = [e.value for e in CrowdLevel]
            default_crowd = preset_data.get("crowd_level", CrowdLevel.MODERATE.value)
            crowd_idx = crowd_opts.index(default_crowd) if default_crowd in crowd_opts else 1
            crowd = st.selectbox("Crowd Level", crowd_opts, index=crowd_idx)

            distance = st.number_input(
                "Distance (meters)",
                min_value=0.0,
                max_value=5000.0,
                value=float(preset_data.get("distance", 300.0)),
                step=50.0,
            )

        with c3:
            elig_opts = [e.value for e in EligibilitySignal]
            default_elig = preset_data.get("eligibility_signal", EligibilitySignal.UNKNOWN.value)
            elig_idx = elig_opts.index(default_elig) if default_elig in elig_opts else 1
            elig_signal = st.selectbox("Eligibility Signal (ANN Input Feature Only)", elig_opts, index=elig_idx)
            st.caption("ℹ️ Non-authoritative signal; does not grant permission.")

        # Conditional Context for Action, Course, Booking, and Route
        st.markdown("##### 🏢 Action, Resource & Route Configuration")
        rc1, rc2, rc3, rc4 = st.columns(4)

        with rc1:
            req_action = st.text_input(
                "Requested Action",
                value=preset_data.get("requested_action", "book" if req_type in (RequestType.BOOKING_OR_SCHEDULING.value, RequestType.FULL_SERVICE_REQUEST.value) else "check_course_eligibility" if req_type == RequestType.ELIGIBILITY_CHECK.value else ""),
            )

        with rc2:
            res_type = st.text_input(
                "Resource Type",
                value=preset_data.get("resource_type", "study_room" if req_type in (RequestType.BOOKING_OR_SCHEDULING.value, RequestType.FULL_SERVICE_REQUEST.value) else "campus_service" if req_type == RequestType.URGENT_SERVICE_REQUEST.value else ""),
            )

        with rc3:
            campus_nodes = sorted(list(search_service.get_campus_node_ids()))
            def_origin = preset_data.get("origin", "Main_Gate")
            origin_idx = campus_nodes.index(def_origin) if def_origin in campus_nodes else 0
            origin_node = st.selectbox("Origin Campus Node", campus_nodes, index=origin_idx)

        with rc4:
            dest_nodes = ["(Auto from allocation)"] + campus_nodes
            def_dest = preset_data.get("destination", "")
            dest_idx = dest_nodes.index(def_dest) if def_dest in dest_nodes else 0
            dest_node = st.selectbox("Destination Campus Node", dest_nodes, index=dest_idx)

        # Advanced options (Slots, Courses, Flags)
        with st.expander("🛠️ Advanced Parameters (Prerequisites, Slots, Routing Flags)"):
            ac1, ac2, ac3 = st.columns(3)
            with ac1:
                course_id = st.text_input("Course ID", value=preset_data.get("course_id", "AI101"))
                program = st.text_input("Academic Program", value=preset_data.get("program", "SE"))
            with ac2:
                req_slot = st.text_input("Preferred Slot (e.g. S1, S2)", value=preset_data.get("requested_slot", ""))
                default_prereqs = ", ".join(preset_data.get("completed_prerequisites", ["PRG101", "MATH101"]))
                prereqs_str = st.text_input("Completed Prerequisites (comma-separated)", value=default_prereqs)
            with ac3:
                requires_alloc = st.checkbox(
                    "Requires Resource Allocation (CSP)",
                    value=bool(preset_data.get("requires_allocation", req_type in (RequestType.BOOKING_OR_SCHEDULING.value, RequestType.FULL_SERVICE_REQUEST.value))),
                )
                route_guidance = st.checkbox(
                    "Route Guidance Required (Search)",
                    value=bool(preset_data.get("route_guidance_required", req_type in (RequestType.NAVIGATION_ONLY.value, RequestType.FULL_SERVICE_REQUEST.value))),
                )
                use_weighted = st.checkbox("Use Weighted Campus Graph", value=True)

        if st.button("🚀 Process Service Request", type="primary"):
            prereq_list = [p.strip() for p in prereqs_str.split(",") if p.strip()] if prereqs_str else []
            dest_val = None if dest_node == "(Auto from allocation)" else dest_node

            raw_dict = {
                "request_id": f"REQ-{selected_preset[:2] if selected_preset != 'Custom Request' else 'CUSTOM'}",
                "user_id": user_id,
                "role": user_role,
                "request_type": req_type,
                "severity": severity,
                "time_sensitivity": time_sens,
                "crowd_level": crowd,
                "distance": distance,
                "eligibility_signal": elig_signal,
                "origin": origin_node,
                "destination": dest_val,
                "route_guidance_required": route_guidance,
                "requires_allocation": requires_alloc,
                "resource_type": res_type or None,
                "requested_action": req_action or None,
                "course_id": course_id or None,
                "program": program or None,
                "completed_prerequisites": prereq_list,
                "requested_slot": req_slot or None,
            }

            try:
                normalized = preprocessor.normalize(raw_dict)
                response = router.execute(
                    normalized,
                    use_weighted_search=use_weighted,
                )
                render_response_dashboard(response)
            except ValidationError as ve:
                st.error(f"❌ Input Validation Error: {ve.message} (Field: {ve.field or 'General'}, Code: {ve.code.value})")
            except Exception as e:
                st.error(f"❌ Unexpected Error: {str(e)}")

    elif app_mode == "Multi-Variable CSP Demo (G1-G6)":
        st.subheader("🧩 Multi-Variable Constraint Scheduling Demonstration")
        st.write(
            "Solves the assignment's six-variable graph coloring / scheduling problem (`G1`–`G6`) "
            "with conflict, examiner-clash, supervisor-clash, and precedence constraints (`G4 < G3`). "
            "Genuinely executes backtracking with MRV, Degree heuristic, LCV, and Forward Checking."
        )

        c1, c2 = st.columns(2)
        with c1:
            if st.button("▶️ Solve Satisfiable Campus Schedule (G1-G6)", type="primary"):
                result = csp_scheduler.solve_multivariable_demo()
                st.success("✅ Complete Assignment Found!")
                st.dataframe(result.assignments, use_container_width=True)
                st.write("**Search Statistics:**")
                st.json(result.search_stats)
                st.write("**Heuristics Executed:**")
                for h in result.heuristics_used:
                    st.write(f"- {h}")
        with c2:
            if st.button("⚠️ Test Unsatisfiable CSP Fixture (Domain Wipeout)"):
                un_result = csp_scheduler.solve_unsatisfiable_fixture()
                st.error(f"❌ Problem Proven Unsatisfiable: {un_result.status.value}")
                st.write(un_result.explanation)
                st.write("**Search Statistics:**")
                st.json(un_result.search_stats)

    elif app_mode == "Search Algorithm Comparison":
        st.subheader("🧭 Pathfinding Algorithm Comparison: BFS vs UCS vs A*")
        st.write("Compare traversal order, path cost, hop count, and expanded node efficiency across search algorithms.")

        campus_nodes = sorted(list(search_service.get_campus_node_ids()))
        sc1, sc2 = st.columns(2)
        with sc1:
            start_node = st.selectbox("Start Node", campus_nodes, index=campus_nodes.index("Main_Gate"))
        with sc2:
            goal_node = st.selectbox("Goal Node", campus_nodes, index=campus_nodes.index("AI_Lab"))

        if st.button("🔍 Compare Algorithms", type="primary"):
            comp_results = search_service.compare_algorithms(start_node, goal_node)
            cols = st.columns(len(comp_results))
            for i, (algo_name, res) in enumerate(comp_results.items()):
                with cols[i]:
                    st.markdown(f"#### {algo_name}")
                    st.write(f"**Status:** `{res.status.value}`")
                    st.write(f"**Total Cost:** `{res.total_cost}`")
                    st.write(f"**Hops:** `{res.hop_count}`")
                    st.write(f"**Expanded Nodes:** `{res.expanded_count}`")
                    st.write(f"**Path:** {' ➔ '.join(res.path)}")
                    with st.expander("Expanded Node Sequence"):
                        st.write(" -> ".join(res.expanded_nodes))

    elif app_mode == "ANN Model Metrics & Evaluation":
        st.subheader("📊 ANN Priority Classification Models & Evaluation")
        st.write("Actual computed evaluation metrics on held-out test data from the deterministic synthetic dataset.")

        metrics = priority_service.get_metrics()

        col_perc, col_mlp = st.columns(2)
        with col_perc:
            st.markdown("### 🔹 Perceptron Binary Baseline")
            p_data = metrics.get("perceptron", {})
            st.write(f"**Model Name:** `{p_data.get('model_name')}`")
            st.metric("Test Accuracy", f"{p_data.get('accuracy', 0)*100:.2f}%")
            st.metric("Precision", f"{p_data.get('precision', 0):.4f}")
            st.metric("Recall", f"{p_data.get('recall', 0):.4f}")
            st.metric("F1 Score", f"{p_data.get('f1_score', 0):.4f}")
            st.write(f"**Dataset Split:** {p_data.get('train_samples')} train / {p_data.get('test_samples')} test")

        with col_mlp:
            st.markdown("### 🔸 Multiclass MLP Operational Model")
            m_data = metrics.get("mlp", {})
            st.write(f"**Architecture:** Hidden layers `{m_data.get('hidden_layers')}`")
            st.metric("Test Accuracy", f"{m_data.get('accuracy', 0)*100:.2f}%")
            st.metric("Weighted Precision", f"{m_data.get('weighted_precision', 0):.4f}")
            st.metric("Weighted Recall", f"{m_data.get('weighted_recall', 0):.4f}")
            st.metric("Weighted F1 Score", f"{m_data.get('weighted_f1', 0):.4f}")
            st.write(f"**Converged:** `{m_data.get('converged')}` (Iterations: `{m_data.get('iterations_run')}`)")

            if "per_class_report" in m_data:
                with st.expander("📋 Per-Class Classification Report"):
                    st.json(m_data["per_class_report"])


if __name__ == "__main__":
    main()

"""Pytest configuration and shared test fixtures for the Smart Campus AI System.

Sets up test graphs, sample policy configurations, resource inventories,
and pre-configured domain services for isolated unit and integration testing.
"""

from pathlib import Path
import sys
from typing import Any, Dict
import pytest

# Ensure src/ is on Python search path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = PROJECT_ROOT / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from smart_campus.config.loader import ConfigLoader
from smart_campus.csp.scheduler import CSPScheduler
from smart_campus.logic.engine import KnowledgeBase
from smart_campus.navigation.graph import CampusGraph
from smart_campus.navigation.service import SearchService
from smart_campus.preprocessing.validator import RequestPreprocessor
from smart_campus.priority.service import PriorityService
from smart_campus.routing.orchestrator import RequestRouter


@pytest.fixture(scope="session")
def project_root() -> Path:
    """Return the absolute path to the project root directory."""
    return PROJECT_ROOT


@pytest.fixture(scope="session")
def config_loader() -> ConfigLoader:
    """Fixture providing a configured ConfigLoader instance."""
    return ConfigLoader()


@pytest.fixture(scope="session")
def sample_policy_data(config_loader: ConfigLoader) -> Dict[str, Any]:
    """Fixture providing loaded and validated security policy configuration."""
    return config_loader.load_policies()


@pytest.fixture(scope="session")
def sample_resource_data(config_loader: ConfigLoader) -> Dict[str, Any]:
    """Fixture providing loaded campus resource inventory configuration."""
    return config_loader.load_resources()


@pytest.fixture(scope="session")
def sample_scheduling_data(config_loader: ConfigLoader) -> Dict[str, Any]:
    """Fixture providing loaded CSP scheduling problem configuration."""
    return config_loader.load_scheduling_problem()


@pytest.fixture(scope="session")
def sample_weighted_graph_data(config_loader: ConfigLoader) -> Dict[str, Any]:
    """Fixture providing loaded weighted campus graph configuration."""
    return config_loader.load_weighted_graph()


@pytest.fixture(scope="session")
def sample_unweighted_graph_data(config_loader: ConfigLoader) -> Dict[str, Any]:
    """Fixture providing loaded unweighted campus graph configuration."""
    return config_loader.load_unweighted_graph()


@pytest.fixture(scope="session")
def priority_service() -> PriorityService:
    """Fixture providing a trained PriorityService instance."""
    return PriorityService(auto_train=True, random_seed=42)


@pytest.fixture(scope="session")
def knowledge_base(sample_policy_data: Dict[str, Any]) -> KnowledgeBase:
    """Fixture providing an initialized KnowledgeBase reasoning engine."""
    return KnowledgeBase(sample_policy_data)


@pytest.fixture(scope="session")
def csp_scheduler(
    sample_resource_data: Dict[str, Any],
    sample_scheduling_data: Dict[str, Any],
) -> CSPScheduler:
    """Fixture providing an initialized CSPScheduler service."""
    return CSPScheduler(sample_resource_data, sample_scheduling_data)


@pytest.fixture(scope="session")
def search_service(
    sample_weighted_graph_data: Dict[str, Any],
    sample_unweighted_graph_data: Dict[str, Any],
) -> SearchService:
    """Fixture providing an initialized SearchService pathfinding engine."""
    return SearchService(sample_weighted_graph_data, sample_unweighted_graph_data)


@pytest.fixture(scope="session")
def request_router(
    priority_service: PriorityService,
    knowledge_base: KnowledgeBase,
    csp_scheduler: CSPScheduler,
    search_service: SearchService,
) -> RequestRouter:
    """Fixture providing an integrated RequestRouter orchestrator."""
    return RequestRouter(
        priority_service=priority_service,
        knowledge_base=knowledge_base,
        csp_scheduler=csp_scheduler,
        search_service=search_service,
    )

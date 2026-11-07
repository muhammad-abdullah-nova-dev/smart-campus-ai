"""Configuration loading and validation service for Smart Campus AI.

Loads JSON configurations for graphs, security policies, campus resources,
and constraint scheduling scenarios with strict integrity validation.
"""

import json
from pathlib import Path
from typing import Any, Dict, List, Optional
from smart_campus.domain.errors import ConfigurationError


class ConfigLoader:
    """Loads and validates Smart Campus configuration files."""

    def __init__(self, config_dir: Optional[Path] = None) -> None:
        """Initialize the ConfigLoader with a configuration directory path."""
        if config_dir is None:
            # Default to config/ directory in project root
            self.config_dir = Path(__file__).resolve().parent.parent.parent.parent / "config"
            if not self.config_dir.exists():
                # Fallback to local cwd config
                self.config_dir = Path("config").resolve()
        else:
            self.config_dir = Path(config_dir).resolve()

    def _read_json_file(self, filename: str) -> Dict[str, Any]:
        """Read and parse a JSON configuration file, raising ConfigurationError on failure."""
        file_path = self.config_dir / filename
        if not file_path.is_file():
            raise ConfigurationError(
                f"Configuration file '{filename}' not found in directory '{self.config_dir}'.",
                field=filename,
            )
        try:
            with open(file_path, "r", encoding="utf-8") as f:
                data = json.load(f)
            if not isinstance(data, dict):
                raise ConfigurationError(
                    f"Configuration file '{filename}' must contain a JSON object at its root.",
                    field=filename,
                )
            return data
        except json.JSONDecodeError as exc:
            raise ConfigurationError(
                f"Configuration file '{filename}' contains invalid JSON: {exc}",
                field=filename,
            ) from exc

    def load_weighted_graph(self, filename: str = "campus_graph_weighted.json") -> Dict[str, Any]:
        """Load and validate the weighted campus graph configuration."""
        data = self._read_json_file(filename)
        nodes = data.get("nodes")
        edges = data.get("edges")

        if not isinstance(nodes, list) or not nodes:
            raise ConfigurationError("Weighted graph requires a non-empty 'nodes' list.", field="nodes")
        if not isinstance(edges, list):
            raise ConfigurationError("Weighted graph requires an 'edges' list.", field="edges")

        node_ids = set()
        for node in nodes:
            if not isinstance(node, dict) or "id" not in node:
                raise ConfigurationError("Every graph node must have an 'id' attribute.", field="nodes")
            node_ids.add(node["id"])

        for edge in edges:
            if not isinstance(edge, dict):
                raise ConfigurationError("Graph edge must be a dictionary.", field="edges")
            source = edge.get("source")
            target = edge.get("target")
            weight = edge.get("weight")

            if source not in node_ids:
                raise ConfigurationError(f"Edge source '{source}' does not exist in graph nodes.", field="edges")
            if target not in node_ids:
                raise ConfigurationError(f"Edge target '{target}' does not exist in graph nodes.", field="edges")
            if weight is None or not isinstance(weight, (int, float)) or weight < 0:
                raise ConfigurationError(
                    f"Weighted graph edge '{source}' -> '{target}' must have a non-negative numeric weight.",
                    field="edges",
                )

        return data

    def load_unweighted_graph(self, filename: str = "campus_graph_unweighted.json") -> Dict[str, Any]:
        """Load and validate the unweighted campus graph configuration."""
        data = self._read_json_file(filename)
        nodes = data.get("nodes")
        edges = data.get("edges")

        if not isinstance(nodes, list) or not nodes:
            raise ConfigurationError("Unweighted graph requires a non-empty 'nodes' list.", field="nodes")
        if not isinstance(edges, list):
            raise ConfigurationError("Unweighted graph requires an 'edges' list.", field="edges")

        node_ids = set()
        for node in nodes:
            if not isinstance(node, dict) or "id" not in node:
                raise ConfigurationError("Every graph node must have an 'id' attribute.", field="nodes")
            node_ids.add(node["id"])

        for edge in edges:
            if not isinstance(edge, dict):
                raise ConfigurationError("Graph edge must be a dictionary.", field="edges")
            source = edge.get("source")
            target = edge.get("target")
            if source not in node_ids:
                raise ConfigurationError(f"Edge source '{source}' does not exist in graph nodes.", field="edges")
            if target not in node_ids:
                raise ConfigurationError(f"Edge target '{target}' does not exist in graph nodes.", field="edges")

        return data

    def load_policies(self, filename: str = "policies.json") -> Dict[str, Any]:
        """Load and validate the campus security and eligibility policy configuration."""
        data = self._read_json_file(filename)
        if "permissions" not in data or not isinstance(data["permissions"], list):
            raise ConfigurationError("Policies configuration requires a 'permissions' list.", field="permissions")
        if "demo_users" not in data or not isinstance(data["demo_users"], list):
            raise ConfigurationError("Policies configuration requires a 'demo_users' list.", field="demo_users")
        return data

    def load_resources(self, filename: str = "resources.json") -> Dict[str, Any]:
        """Load and validate the campus resource inventory configuration."""
        data = self._read_json_file(filename)
        if "slots" not in data or not isinstance(data["slots"], list):
            raise ConfigurationError("Resources configuration requires a 'slots' list.", field="slots")
        if "resources" not in data or not isinstance(data["resources"], list):
            raise ConfigurationError("Resources configuration requires a 'resources' list.", field="resources")
        return data

    def load_scheduling_problem(self, filename: str = "scheduling_problem.json") -> Dict[str, Any]:
        """Load and validate the CSP scheduling problem demonstration configuration."""
        data = self._read_json_file(filename)
        if "variable_order" not in data or "domains" not in data:
            raise ConfigurationError(
                "Scheduling problem requires 'variable_order' and 'domains'.",
                field="scheduling_problem",
            )
        return data

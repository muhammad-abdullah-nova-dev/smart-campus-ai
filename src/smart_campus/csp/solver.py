"""Generic finite-domain Constraint Satisfaction Problem (CSP) solver.

Implements backtracking search with Minimum Remaining Values (MRV) variable selection,
degree heuristic tie-breaking, Least Constraining Value (LCV) domain ordering,
and Forward Checking with full domain restoration on backtrack.
"""

from dataclasses import dataclass, field
from typing import Any, Callable, Dict, List, Optional, Set, Tuple


@dataclass
class Constraint:
    """Base constraint representation for CSP variables."""

    variables: List[str]
    name: str = "constraint"

    def is_satisfied(self, assignment: Dict[str, Any]) -> bool:
        """Check if the constraint is satisfied given the current partial assignment."""
        raise NotImplementedError


class NotEqualConstraint(Constraint):
    """Binary inequality constraint enforcing left_var != right_var."""

    def __init__(self, var1: str, var2: str, name: str = "conflict") -> None:
        """Initialize NotEqualConstraint between two variables."""
        super().__init__(variables=[var1, var2], name=name)
        self.var1 = var1
        self.var2 = var2

    def is_satisfied(self, assignment: Dict[str, Any]) -> bool:
        """Verify that var1 and var2 do not share identical assigned values."""
        if self.var1 not in assignment or self.var2 not in assignment:
            return True
        return assignment[self.var1] != assignment[self.var2]


class PrecedenceConstraint(Constraint):
    """Directed precedence constraint enforcing slot(before_var) < slot(after_var)."""

    def __init__(
        self,
        before_var: str,
        after_var: str,
        slot_order: List[str],
        name: str = "precedence",
    ) -> None:
        """Initialize PrecedenceConstraint enforcing before_var precedes after_var."""
        super().__init__(variables=[before_var, after_var], name=name)
        self.before_var = before_var
        self.after_var = after_var
        self.order_map = {slot: idx for idx, slot in enumerate(slot_order)}

    def is_satisfied(self, assignment: Dict[str, Any]) -> bool:
        """Verify before_var is assigned to an earlier slot than after_var."""
        if self.before_var not in assignment or self.after_var not in assignment:
            return True
        val_before = assignment[self.before_var]
        val_after = assignment[self.after_var]

        # Extract slot ID if value is a dict or string
        slot_b = val_before if isinstance(val_before, str) else val_before.get("slot_id")
        slot_a = val_after if isinstance(val_after, str) else val_after.get("slot_id")

        if slot_b not in self.order_map or slot_a not in self.order_map:
            return True
        return self.order_map[slot_b] < self.order_map[slot_a]


class CSPProblem:
    """Defines variables, initial domains, and constraints of a CSP instance."""

    def __init__(
        self,
        variables: List[str],
        domains: Dict[str, List[Any]],
        constraints: Optional[List[Constraint]] = None,
    ) -> None:
        """Initialize a CSP problem specification."""
        self.variables = list(variables)
        self.domains = {v: list(domains.get(v, [])) for v in self.variables}
        self.constraints = list(constraints) if constraints else []

        # Build adjacency mapping for constraints
        self.neighbors: Dict[str, Set[str]] = {v: set() for v in self.variables}
        self.var_constraints: Dict[str, List[Constraint]] = {v: [] for v in self.variables}

        for c in self.constraints:
            for v in c.variables:
                if v in self.var_constraints:
                    self.var_constraints[v].append(c)
                for other in c.variables:
                    if other != v and other in self.neighbors:
                        self.neighbors[v].add(other)

    def add_constraint(self, constraint: Constraint) -> None:
        """Add a constraint to the problem and update adjacency structures."""
        self.constraints.append(constraint)
        for v in constraint.variables:
            if v in self.var_constraints:
                self.var_constraints[v].append(constraint)
            for other in constraint.variables:
                if other != v and other in self.neighbors:
                    self.neighbors[v].add(other)


class CSPSolver:
    """Solves CSP instances using MRV, degree tie-break, LCV, and Forward Checking."""

    def __init__(self) -> None:
        """Initialize the solver and execution telemetry structures."""
        self.assignments_tried = 0
        self.backtracks = 0
        self.domain_prunes = 0
        self.heuristics_used: List[str] = [
            "Minimum Remaining Values (MRV)",
            "Degree Heuristic (MRV tie-breaker)",
            "Least Constraining Value (LCV)",
            "Forward Checking",
        ]
        self.trace_log: List[str] = []

    def solve(self, problem: CSPProblem) -> Optional[Dict[str, Any]]:
        """Solve the CSP problem and return a complete assignment, or None if unsatisfiable."""
        self.assignments_tried = 0
        self.backtracks = 0
        self.domain_prunes = 0
        self.trace_log = []

        current_domains = {v: list(problem.domains[v]) for v in problem.variables}
        assignment: Dict[str, Any] = {}

        # Pre-check initial domains for immediate empties
        for v in problem.variables:
            if not current_domains[v]:
                self.trace_log.append(f"Initial domain for variable '{v}' is empty. Problem unsatisfiable.")
                return None

        result = self._backtrack(problem, assignment, current_domains)
        return result

    def _select_unassigned_variable(
        self,
        problem: CSPProblem,
        assignment: Dict[str, Any],
        current_domains: Dict[str, List[Any]],
    ) -> str:
        """Select next variable using MRV with degree heuristic tie-breaking."""
        unassigned = [v for v in problem.variables if v not in assignment]

        # 1. MRV: Find variables with minimum domain size
        min_domain_size = min(len(current_domains[v]) for v in unassigned)
        mrv_candidates = [v for v in unassigned if len(current_domains[v]) == min_domain_size]

        if len(mrv_candidates) == 1:
            return mrv_candidates[0]

        # 2. Degree Heuristic: Break ties by most constraints to other unassigned variables
        def degree(v: str) -> int:
            """Count constraints connected to other currently unassigned variables."""
            return sum(1 for neighbor in problem.neighbors[v] if neighbor not in assignment)

        max_deg = -1
        best_candidate = mrv_candidates[0]
        for candidate in mrv_candidates:
            d = degree(candidate)
            if d > max_deg:
                max_deg = d
                best_candidate = candidate

        return best_candidate

    def _order_domain_values(
        self,
        var: str,
        problem: CSPProblem,
        assignment: Dict[str, Any],
        current_domains: Dict[str, List[Any]],
    ) -> List[Any]:
        """Order candidate values using Least Constraining Value (LCV)."""
        values = current_domains[var]
        if len(values) <= 1:
            return list(values)

        def count_conflicts(val: Any) -> int:
            """Count how many values this choice rules out for adjacent unassigned variables."""
            conflicts = 0
            temp_assignment = dict(assignment)
            temp_assignment[var] = val

            for neighbor in problem.neighbors[var]:
                if neighbor not in assignment:
                    for n_val in current_domains[neighbor]:
                        temp_assignment[neighbor] = n_val
                        # Check constraints between var and neighbor
                        for c in problem.var_constraints[neighbor]:
                            if var in c.variables and not c.is_satisfied(temp_assignment):
                                conflicts += 1
                                break
                        del temp_assignment[neighbor]
            return conflicts

        # Sort values ascending by ruled-out conflict count (least constraining first)
        return sorted(values, key=count_conflicts)

    def _forward_check(
        self,
        var: str,
        value: Any,
        problem: CSPProblem,
        assignment: Dict[str, Any],
        current_domains: Dict[str, List[Any]],
    ) -> Tuple[bool, Dict[str, List[Any]]]:
        """Prune inconsistent values from adjacent unassigned variables; returns success and pruned dict."""
        pruned: Dict[str, List[Any]] = {v: [] for v in problem.variables if v not in assignment}

        for neighbor in problem.neighbors[var]:
            if neighbor not in assignment:
                valid_values = []
                for n_val in current_domains[neighbor]:
                    assignment[neighbor] = n_val
                    satisfied = True
                    for c in problem.var_constraints[neighbor]:
                        if var in c.variables and not c.is_satisfied(assignment):
                            satisfied = False
                            break
                    del assignment[neighbor]

                    if satisfied:
                        valid_values.append(n_val)
                    else:
                        pruned[neighbor].append(n_val)
                        self.domain_prunes += 1

                current_domains[neighbor] = valid_values
                if not current_domains[neighbor]:
                    # Domain wipeout detected
                    return False, pruned

        return True, pruned

    def _restore_domains(
        self,
        current_domains: Dict[str, List[Any]],
        pruned: Dict[str, List[Any]],
    ) -> None:
        """Restore pruned values to variable domains upon backtracking."""
        for v, pruned_vals in pruned.items():
            current_domains[v].extend(pruned_vals)

    def _backtrack(
        self,
        problem: CSPProblem,
        assignment: Dict[str, Any],
        current_domains: Dict[str, List[Any]],
    ) -> Optional[Dict[str, Any]]:
        """Recursive backtracking search loop with forward checking."""
        if len(assignment) == len(problem.variables):
            return dict(assignment)

        var = self._select_unassigned_variable(problem, assignment, current_domains)
        ordered_values = self._order_domain_values(var, problem, assignment, current_domains)

        for val in ordered_values:
            self.assignments_tried += 1
            assignment[var] = val

            # Check local constraint consistency
            consistent = True
            for c in problem.var_constraints[var]:
                if not c.is_satisfied(assignment):
                    consistent = False
                    break

            if consistent:
                # Run forward checking
                success, pruned = self._forward_check(var, val, problem, assignment, current_domains)
                if success:
                    result = self._backtrack(problem, assignment, current_domains)
                    if result is not None:
                        return result

                # Backtrack: restore pruned domain values
                self._restore_domains(current_domains, pruned)

            # Failure for this value: remove assignment and increment backtracks
            del assignment[var]
            self.backtracks += 1

        return None

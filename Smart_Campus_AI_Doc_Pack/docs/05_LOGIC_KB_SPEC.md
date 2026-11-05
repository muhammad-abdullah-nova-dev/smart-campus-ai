# 05 - Logic / Knowledge Base Specification

## 1. Purpose

Implement a transparent rule-based reasoning gate for eligibility, role authorization, entitlement/access, and rule/fact entailment. This module is authoritative for allowed/denied decisions in the demo. It must run before CSP.

## 2. Result type

Return a typed object with:

- `status`: `ALLOWED | DENIED | NEEDS_INFORMATION | NOT_APPLICABLE`
- `eligible`: `true | false | null`
- `authorized`: `true | false | null`
- `matched_rules`: list of rule IDs/names
- `facts_used`: list of relevant facts
- `reason_code`: stable machine-readable code
- `explanation`: plain language
- `missing_facts`: list when more information is needed

`null` means unknown/not assessed, not false. No rule match must not default to ALLOWED.

## 3. Suggested fact vocabulary

Use a compact and inspectable representation rather than an opaque language-model call:

- `User(user_id)`
- `Role(user_id, role)`
- `ActiveUser(user_id)` (demo fact; may be assumed true for a selected demo role, but disclose this assumption)
- `EnrolledIn(user_id, course_id)`
- `ProgramOf(user_id, program)`
- `CompletedPrerequisite(user_id, prerequisite_id)`
- `Requests(user_id, action, resource)`
- `ResourceType(resource, resource_type)`
- `ResourceAvailable(resource, slot)`
- `AuthorizedRole(role, action, resource_type)`
- `EligibleFor(user_id, course_id)` derived by configured rules
- `CanAccess(user_id, resource)` derived by configured rules

The exact storage format can be dictionaries/sets or JSON, provided each inference is explainable and tested.

## 4. Illustrative rules

These are **demo policies**, not official campus rules. Keep them in `config/policies.json` and make them easy to edit.

- L-001: A request needs a known user role; otherwise status is `NEEDS_INFORMATION` or invalid.
- L-002: A user must be active for protected actions.
- L-003: `AuthorizedRole(role, action, resource_type)` permits the action only when the rule explicitly exists.
- L-004: A course eligibility result requires the requested course and required enrollment/program/prerequisite facts.
- L-005: If a required fact is missing, return `NEEDS_INFORMATION`; do not infer an affirmative result.
- L-006: An explicit disqualifying fact or absent mandatory permission results in `DENIED` with the matched policy rule.
- L-007: Navigation-only requests do not use this module in the standard pipeline, because the assignment specifies route-only requests can go directly to Search.

Build the sample policy so every major state (allowed, denied, missing information) is demonstrable. Sample rules are only for coursework demonstration and must be labeled as such.

## 5. Gate invariant

For any request requiring an allocation:

```text
if LogicResult.status != ALLOWED:
    CSP must not run
    assignment must be absent
```

This must be enforced by orchestration and tested. ANN output cannot change `LogicResult.status`.

## 6. Explanation trace

Example:

```text
DENIED
- Rule L-003 evaluated action=book, resource_type=exam_room, role=Student
- No configured permission permits this tuple
- CSP skipped because authorization was not ALLOWED
```

Provide matched/failed rule details, but avoid printing irrelevant private input. In this classroom prototype the data is synthetic; still avoid collecting unnecessary personal information.

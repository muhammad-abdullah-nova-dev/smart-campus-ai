# 15 - Assumptions, Risks, and Open Items

## 1. Assumptions to disclose

- The UI is a local Streamlit app; this is not mandated by the assignment.
- The ANN training dataset is synthetic and rule-labeled unless the team supplies a real labeled dataset.
- Permission/eligibility policies and resource inventory are illustrative editable demo config, not official university policy.
- The graph JSON files transcribe the supplied diagrams to the best of visible evidence; graph labels/captions in the handout appear inconsistent.
- Staff role is enabled for demonstration, though the handout marks Staff as optional.
- Slots, rooms, and scheduling domains are demonstrative because actual schedules were not supplied.

## 2. Risks and mitigations

| Risk | Mitigation |
|---|---|
| ANN appears to approve access | Hard separation of PriorityResult and LogicResult; test denial invariant; use explicit UI text. |
| Poor synthetic model metrics misrepresented | Show generated metrics, explain synthetic label rule, do not claim real-world validity. |
| Graph transcription error | Keep graph in editable JSON; compare against original image; test algorithms on known toy graphs. |
| CSP overengineered or never integrated | Start with generic finite-domain solver plus small scheduling examples; test integration before polishing UI. |
| Every request runs all modules | Explicit routing matrix and tests for skipped modules. |
| Missing rule facts incorrectly pass | Three-valued status and fail-closed behavior for protected actions. |
| Streamlit code dominates algorithms | Keep UI in thin presentation layer. |
| Agent reports tests/screenshots without performing them | Prompt requires actual command execution, real screenshots, and honest reporting. |

## 3. Questions to resolve if the user/instructor can answer

1. Is Python/Streamlit acceptable, or is a particular language/UI required?
2. Are the two graph labels/captions reversed in the PDF, and is there a higher-resolution official graph/data file?
3. Are there official policy rules, role permissions, course prerequisites, resources, or real priority labels to use?
4. What are the exact team names/IDs and prescribed ZIP filename?
5. Does the instructor require the entire source code pasted into the report in addition to source ZIP, or are key code snippets accepted?

The implementation must still proceed using documented demo defaults if these answers are unavailable; it must not silently invent the missing information as official facts.

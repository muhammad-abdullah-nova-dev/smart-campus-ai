# Smart Campus AI Decision Support and Automation System

**Course:** AL2002 - Artificial Intelligence - Lab (Fall 2026)  
**Department:** Computer Science  
**Team members:** [Insert exact names and student IDs]  
**Sections:** [Confirm section(s)]  
**Submission date:** [Insert date]

> Replace every bracketed placeholder after implementation. Do not claim a module, test, metric, or screenshot exists until it has been implemented and verified. Label synthetic data and demo policies honestly.

## 1. Project Overview

[Describe the problem, intended users, five request types, and value of a unified service workflow.]

## 2. Objectives and Scope

[Map the implementation to the objectives in the assignment: unified campus platform, classical AI + ANN integration, request routing, explainability, modularity.]

## 3. Requirements and Assumptions

[Summarize functional requirements and clearly state implementation choices, synthetic data, editable demo policy, and campus-map transcription limitations.]

## 4. System Architecture

[Insert the architecture/component diagram. Explain preprocessing, router, ANN, Logic/KB, CSP, Search, and final response.]

## 5. Request Lifecycle and Routing

[Include a routing table and a diagram/sequence showing which modules run for each request type. Explain conditional allocation and route guidance.]

## 6. AI Concepts and Algorithms

### 6.1 Input Preprocessing
[Validation, normalization, canonical request and ANN vector.]

### 6.2 Perceptron Binary Classifier
[Seven input features, binary target, training approach, sample prediction, limitations.]

### 6.3 MLP Multiclass Priority Classifier
[Four-class output, layer shape, training data provenance, actual evaluation metrics from a held-out split.]

### 6.4 Logic / Knowledge Base
[Facts, rule vocabulary, allow/deny/needs-information behavior, rule trace. Clarify it is the authority for permissions.]

### 6.5 CSP Scheduler
[Variables, domains, constraints, MRV, degree tie-break, LCV, forward checking, actual assignment/no-solution result.]

### 6.6 Search and Navigation
[Explain BFS, UCS, A*, graph data and one actual example route with path/cost/hops/expanded nodes.]

### 6.7 Final Response Aggregation
[Explain the output contract, module trace, status values and partial-success behavior.]

## 7. User Interface and Demonstrations

[Explain form fields and show genuine screenshots with captions. Include navigation, eligibility, denied booking, successful assignment, urgent request, full service, CSP failure, and route failure where demonstrated.]

### Screenshot 1 - Request Form
[Insert genuine screenshot and explain what it proves.]

### Screenshot 2 - Navigation Result
[Insert genuine screenshot and explain what it proves.]

### Screenshot 3 - ANN Priority Prediction
[Insert genuine screenshot and explain that priority does not authorize access.]

### Screenshot 4 - Logic/KB Decision
[Insert genuine allowed and/or denied result with rule trace.]

### Screenshot 5 - CSP Assignment
[Insert genuine assignment and show constraints/heuristics.]

### Screenshot 6 - Full Service Result
[Insert genuine end-to-end response and module execution order.]

### Screenshot 7 - Validation / No-Solution Case
[Insert genuine recovery/error path.]

## 8. Implementation Details and Code Snippets

[Insert selected snippets from the actual source: router, shared feature encoder, rule gate, CSP heuristic, BFS/UCS/A*, response aggregator. The assignment asks for code in the report; coordinate with the instructor on whether the full code appendix is required in addition to the source ZIP.]

## 9. Testing and Results

**Environment:** [Python version, OS, key dependencies]  
**Test command:** [Exact command executed]  
**Observed result:** [Actual pass/fail counts, not invented]  
**End-to-end results:** [Summarize every canonical request type and important negative path.]

[Include terminal screenshot/log excerpt if appropriate.]

## 10. Setup and Run Instructions

1. [How to create and activate the virtual environment]
2. [How to install dependencies]
3. [How to run tests]
4. [Exact command to launch the app]
5. [How to navigate the UI and load/edit sample configuration]
6. [How to package the project]

## 11. Work Division

| Team member | Student ID | Contribution |
|---|---|---|
| [Member 1] | [ID] | [Actual contribution] |
| [Member 2] | [ID] | [Actual contribution] |
| [Member 3] | [ID] | [Actual contribution] |

## 12. Limitations and Future Work

[Discuss synthetic ANN labels, ordinal feature encoding, demo role policies, campus map transcription, non-live resource availability, no real identity integration, and possible extensions.]

## 13. Conclusion

[Summarize completed modules and evidence without overclaiming readiness or accuracy.]

## Appendix A - Full Source Code (if required)

[Paste source files as required by the course instructor, or reference the complete source ZIP when permitted.]

## Appendix B - Test Evidence

[Include actual test log and any additional screenshots.]

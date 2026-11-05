# 14 - Report and Submission Requirements

## 1. Required report sections

Create the final report only after the application and tests exist. Use `report/Project_Report_Template.md` as the scaffold. Include:

1. Title page and team member identifiers (ask the user; never invent student names/IDs).
2. Project overview, objectives, and scope.
3. Architecture and end-to-end request lifecycle.
4. Module-by-module explanations: preprocessing/router, Perceptron, MLP, Logic/KB, CSP, Search, response aggregation.
5. AI concepts and algorithm pseudocode/flow diagrams as relevant.
6. Config/data provenance and demo limitations.
7. Key code snippets taken from the actual final repository.
8. Screenshots of every module/task and end-to-end scenario; include captions and state what each proves.
9. Installation, environment setup, exact command to run, and how to use the application.
10. Actual test command and observed test summary.
11. Team work division (obtain/confirm instead of inventing).
12. Known limitations and future extensions.
13. Appendix containing required code if the instructor truly requires all code pasted into the report; otherwise at minimum include key snippets and full code in the source ZIP, clearly matching the assignment instructions.

## 2. Screenshots to capture

At minimum: home/form; preprocessing validation error; navigation route; Perceptron/MLP priority prediction; Logic/KB allowed and denied cases; CSP successful assignment and no-solution case; complete full-service response; test suite run; project tree or setup instructions. Capture actual rendered application output after implementation. Do not fabricate screenshots or create screenshots from mockups.

## 3. Report format

The assignment asks for a Microsoft Word report and states the submission report is PDF. Maintain an editable DOCX and export a final PDF. Render the final PDF and inspect every page for clipping, broken tables, missing screenshots, and unreadable text. If a table of contents is included, update it before export.

## 4. ZIP contents

Include source, tests, config, sample data or generator, README, requirements, report, and assets needed to run the project. Exclude `.venv/`, `venv/`, `__pycache__/`, `.pytest_cache/`, `.git/` if the instructor wants a clean code archive, model binaries that can be reproducibly regenerated unless documented otherwise, secrets, and temporary renders.

The assignment filename template appears to contain repeated placeholder student IDs. Ask for the exact IDs before naming the final archive; otherwise use a neutral descriptive name and instruct the user to rename it.

## 5. Submission checklist

- [ ] App launches using README instructions.
- [ ] Tests actually ran and passed (report the real result).
- [ ] Screenshots are genuine and labeled.
- [ ] DOCX report is editable.
- [ ] PDF report is exported and visually reviewed.
- [ ] Source ZIP extracts cleanly and excludes caches/secrets.
- [ ] Team IDs and division of work are correct.
- [ ] Archive name matches the instructor's required format.
- [ ] Final ZIP is uploaded to the required course platform by the team.

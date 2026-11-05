# 09 - Campus Data, Resource Inventory, and Seed Policy

## 1. Editable campus graph

The two JSON graph files are editable example transcriptions from the supplied figures. They separate edge-count route demonstrations from weighted travel-cost demonstrations. Review the edges before claiming exact reproduction of the professor's figure because the handout's graph captions appear shifted/mixed with the graphics.

### Visible node identifiers and coordinates (from the cost-labelled drawing)

| Node | Coordinates |
|---|---|
| Main_Gate | (0,4) |
| Parking | (2,4) |
| Bus_Stop | (0,1) |
| Medical_Center | (1,1) |
| Hostel | (2,0) |
| Admin_Block | (3,5) |
| Student_Services | (6,5) |
| Exam_Hall | (8,5) |
| Seminar_Room | (10,4) |
| Library | (6,2) |
| Science_Block | (7,1) |
| AI_Lab | (9,2) |
| Cafeteria | (4,1) |

The coordinates are used for a drawing/heuristic candidate only; they are not GPS coordinates.

## 2. Example weighted edge data

The included weighted graph encodes the visibly labeled costs from the handout as a best-effort editable transcription. It includes the visually apparent edges between Main Gate/Parking/Bus Stop/Admin Block/Hostel, Bus Stop/Medical Center/Hostel, Hostel/Cafeteria, Parking/Science Block, Admin Block/Student Services/Exam Hall, Student Services/Library, Exam Hall/Science Block/Seminar Room, Library/AI Lab/Cafeteria, and Science Block/AI Lab/Seminar Room. Check exact weights and crossings against `assets/master_ai_diagram.png` and the PDF.

## 3. Resource inventory

Since the source does not name official rooms, slots, capacities, or current reservations, add an editable `resources.json` with demo records such as:

- resource ID, resource type, display name, campus node ID;
- supported actions/roles as policy references;
- capacity (if applicable);
- available slot IDs;
- existing bookings/reservations;
- optional required course/program facts.

Every resource should refer to a known graph node when it can be a route destination. Do not create an assignment to a location not present in the graph unless the response reports that route guidance is unavailable.

## 4. Example permission policy

The config may contain demo permissions for each tuple `(role, action, resource_type)`. At least one student action should be allowed and at least one action should be denied so both flows can be demonstrated. Instructor/Staff defaults are also editable. These policies are illustrative; display `Demo policy` in the UI and report.

## 5. Example CSP

The supplied scheduling-constraint illustration names `G1` ... `G6`, marks several `!=` conflict edges including examiner/supervisor conflicts, and shows a precedence arrow `G4 < G3`. The exact domains and formal rule interpretation are not fully stated; `config/scheduling_problem.example.json` makes a finite-domain demo interpretation explicit and editable.

## 6. Data provenance labels

All data should indicate one of:

- `assignment_transcribed`: visually transcribed from supplied handout;
- `synthetic_demo`: generated for demonstration/training;
- `configurable_policy`: instructor/user editable policy, not official;
- `user_input`: current request field.

Include these distinctions in the report's limitations section.

---
description: "Implementation tasks for TeamFlow Task Management"
---

# Tasks: Task Management

**Input**: Design documents in `specs/004-task-management/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `quickstart.md`

**Tests**: Tests are included to satisfy the constitution's test-first and verification
requirements. Add or update the focused test before its corresponding implementation.

**Organization**: Tasks are grouped by user story and ordered by priority. Each story phase has
an independent test criterion; shared task storage and data-shape prerequisites are completed
first.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Add task-specific persistence access using the existing shared storage helpers.

- [X] T001 Add load/save tests for task and task-activity arrays in `tests/data/task-storage.test.js`.
- [X] T002 Implement task and task-activity storage keys and `loadArray`/`saveArray` wrappers in `js/services/task-storage.js`.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Establish validated task/activity records and safe coordinated persistence before
user-story work begins.

- [X] T003 [P] Add normalization tests for valid and malformed task and activity records in `tests/data/task-domain.test.js`.
- [X] T004 [P] Implement task and activity normalization for `Task.id`, `Task.title`, `Task.description`, `Task.projectId`, `Task.assigneeId`, `Task.priority`, `Task.deadline`, `Task.status`, `Task.createdAt`, `Task.updatedAt`, and `Task Activity.id`, `Task Activity.taskId`, `Task Activity.projectId`, `Task Activity.action`, `Task Activity.description`, `Task Activity.timestamp`, using the canonical definitions in [data-model.md](./data-model.md), in `js/modules/task-domain.js`.
- [X] T005 [P] Add tests for coordinated multi-key writes, failed writes, and rollback failures in `tests/data/task-storage.test.js`.
- [X] T006 Implement validated coordinated task-storage writes with compensating rollback and surfaced rollback errors in `js/services/task-storage.js`.

**Checkpoint**: Task/activity records and persistence operations are ready for all user stories.

---

## Phase 3: User Story 1 - Create and maintain tasks (Priority: P1) 🎯 MVP

**Goal**: Create, edit, and delete project tasks with field validation, confirmation, and persisted
task activity.

**Independent Test**: Add valid and invalid tasks, edit one, cancel a deletion, confirm another
deletion, then reload and verify that only successful changes and their activity records persist.

### Tests for User Story 1

- [X] T007 [P] [US1] Add task validation tests for required values, valid project/member links, priority, status, and deadline rules in `tests/data/task-domain.test.js`.
- [X] T008 [P] [US1] Add task create/edit/delete persistence and failed-save tests in `tests/ui/task-crud.test.js`.

### Implementation for User Story 1

- [X] T009 [US1] Implement task validation for `Task.id`, `Task.title`, `Task.description`, `Task.projectId`, `Task.assigneeId`, `Task.priority`, `Task.deadline`, `Task.status`, `Task.createdAt`, and `Task.updatedAt` according to [data-model.md](./data-model.md) in `js/modules/task-domain.js`.
- [X] T010 [US1] Implement task list, add/edit form, field-specific errors, delete confirmation, persistence, and task activity creation for `Task Activity.id`, `Task Activity.taskId`, `Task Activity.projectId`, `Task Activity.action`, `Task Activity.description`, and `Task Activity.timestamp` as defined in [data-model.md](./data-model.md), in `js/modules/tasks.js`; use `.task-view`, `.task-row`, `.task-form`, `.task-actions`, `.task-feedback`, and `.task-empty` as the view selectors.
- [X] T011 [US1] Route the Tasks destination to `renderTasks` while retaining placeholders for other unfinished destinations in `js/app.js`.
- [X] T012 [P] [US1] Style `.task-view`, `.task-row`, `.task-form`, `.task-actions`, feedback, and empty states in `css/components.css` and add narrow-screen layout rules in `css/responsive.css`.

**Checkpoint**: Task CRUD and persistence work independently with valid project/member records.

---

## Phase 4: User Story 2 - Move task status through the workflow (Priority: P1)

**Goal**: Enforce permitted task status changes and save activity for accepted status transitions.

**Independent Test**: Starting from saved tasks, verify each permitted transition, reject every
disallowed transition, and confirm the saved status and activity history after reload.

### Tests for User Story 2

- [X] T013 [P] [US2] Add unit tests for allowed and forbidden `Task.status` transitions in `tests/data/task-domain.test.js`.
- [X] T014 [P] [US2] Add tests for status-change activity records in `tests/ui/task-status.test.js`.

### Implementation for User Story 2

- [X] T015 [US2] Implement the status-transition validator for `Task.status` using [data-model.md](./data-model.md) in `js/modules/task-domain.js`.
- [X] T016 [US2] Add status-change controls that expose only legal next statuses and persist `Task.updatedAt` plus `Task Activity.id`, `Task Activity.taskId`, `Task Activity.projectId`, `Task Activity.action`, `Task Activity.description`, and `Task Activity.timestamp` per [data-model.md](./data-model.md) in `js/modules/tasks.js`.

**Checkpoint**: Existing tasks cannot bypass the approved transition graph; accepted changes persist with history.

---

## Phase 5: User Story 4 - Highlight overdue work (Priority: P1)

**Goal**: Make past-due incomplete tasks visually distinct without marking due-today, future, or
completed tasks overdue.

**Independent Test**: Compare past, today, and future deadlines across incomplete and Done tasks;
only past-due incomplete tasks receive the overdue treatment.

### Tests for User Story 4

- [X] T017 [P] [US4] Add local-date boundary tests for overdue `Task.deadline` and `Task.status` cases in `tests/data/task-domain.test.js`.
- [X] T018 [P] [US4] Add task-list presentation tests for overdue and non-overdue tasks in `tests/ui/task-overdue.test.js`.

### Implementation for User Story 4

- [X] T019 [US4] Implement an injectable-local-date overdue predicate using `Task.deadline` and `Task.status` as defined in [data-model.md](./data-model.md) in `js/modules/task-domain.js`.
- [X] T020 [US4] Apply the `.task-overdue` indicator and an accessible overdue label to matching task rows in `js/modules/tasks.js`.
- [X] T021 [P] [US4] Style `.task-overdue` rows and labels in `css/components.css`, including readable narrow-screen behavior in `css/responsive.css`.

**Checkpoint**: The task list highlights only tasks whose deadline is before the local current date and whose status is not Done.

---

## Phase 6: User Story 5 - Show real dashboard task information (Priority: P1)

**Goal**: Replace sample task summaries and sample recent activities with saved task counts and
the five newest task activities.

**Independent Test**: Seed task/activity arrays in each status, load the dashboard, and verify
total/status counts, newest-first activity, five-item limit, zero counts, and the empty activity
state.

### Tests for User Story 5

- [X] T022 [P] [US5] Add dashboard summary and activity-ordering tests for `Task.status` and `Task Activity.timestamp` in `tests/data/task-dashboard.test.js`.
- [X] T023 [P] [US5] Add dashboard empty, zero-count, and recent-activity rendering tests in `tests/ui/dashboard-tasks.test.js`.

### Implementation for User Story 5

- [X] T024 [US5] Implement total/per-status summaries from `Task.status` and newest-first activity ordering from `Task Activity.timestamp`, following [data-model.md](./data-model.md), in `js/modules/task-domain.js`.
- [X] T025 [US5] Load saved tasks and activities and render all five task counts, up to five recent task activities, and empty states instead of sample task/activity data in `js/modules/dashboard.js` and call the dashboard without sample summaries in `js/app.js`.

**Checkpoint**: Dashboard task information always derives from saved records, including the empty-storage case.

---

## Phase 7: User Story 6 - Reconcile deleted projects and members (Priority: P1)

**Goal**: Remove tasks when a project is deleted, clear task assignees when a member or project
assignment is removed, and preserve a cleanup activity without stale live references.

**Independent Test**: Delete a project with tasks and a member assigned to tasks; also remove a
member from project assignments and shorten a project deadline. Verify cleanup, retained history,
blocked invalid deadline changes, and no stale task references.

### Tests for User Story 6

- [X] T026 [P] [US6] Add persistence tests for project task cascades, cleanup activity, member unassignment, and rollback outcomes in `tests/data/task-reconciliation.test.js`.
- [X] T027 [P] [US6] Add project-delete, project-edit, and member-delete reconciliation tests in `tests/ui/task-reconciliation.test.js`.

### Implementation for User Story 6

- [X] T028 [US6] Implement pure reconciliation for `Task.projectId`, `Task.assigneeId`, and cleanup `Task Activity` fields according to [data-model.md](./data-model.md) in `js/modules/task-domain.js`.
- [X] T029 [US6] Implement coordinated project/member cleanup operations that update project, member, task, and activity arrays with rollback on write failure in `js/services/task-storage.js`.
- [X] T030 [P] [US6] Integrate project deletion, project-membership unassignment, and task-deadline validation before project saves in `js/modules/projects.js`.
- [X] T031 [P] [US6] Integrate member deletion with project and task assignee reconciliation and explicit persistence feedback in `js/modules/team-members.js`.

**Checkpoint**: Completed reconciliation leaves no task with a deleted project/member reference and reports persistence failures without success-shaped feedback.

---

## Phase 8: User Story 3 - Find and prioritize tasks (Priority: P2)

**Goal**: Search task titles/descriptions and combine project, assignee, and status filters.

**Independent Test**: Create tasks across projects, assignees, and statuses; verify each filter,
search by title and description, combine all criteria, and confirm the no-match state.

### Tests for User Story 3

- [X] T032 [P] [US3] Add search/filter combination tests for `Task.title`, `Task.description`, `Task.projectId`, `Task.assigneeId`, and `Task.status` per [data-model.md](./data-model.md) in `tests/data/task-domain.test.js`.
- [X] T033 [P] [US3] Add task-view tests for search, all three filters, and the no-match state in `tests/ui/task-filters.test.js`.

### Implementation for User Story 3

- [X] T034 [US3] Implement case-insensitive title/description search and conjunctive project/assignee/status filtering for `Task.title`, `Task.description`, `Task.projectId`, `Task.assigneeId`, and `Task.status` as defined in [data-model.md](./data-model.md) in `js/modules/task-domain.js`.
- [X] T035 [US3] Add in-memory search and project/assignee/status filter controls, update the visible list on input, and show the no-match message in `js/modules/tasks.js`.

**Checkpoint**: Combined search and filters return only matching tasks, while an empty list remains distinguishable from no matches.

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Verify the full implementation against its plan, spec, and manual scenarios.

- [X] T036 Run `npm test` and complete the persistence, workflow, reconciliation, dashboard, responsive, and keyboard scenarios in `specs/004-task-management/quickstart.md`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 precedes T002; both prepare task persistence.
- **Foundational (Phase 2)**: T003 precedes T004; T005 follows T002; T006 requires T004 and T005. All user stories require T006.
- **User Stories (Phases 3–8)**: US1 is the MVP base and must complete before the other stories can be integrated. US2, US4, US5, US6, and US3 also depend on shared task records and the task view delivered by US1.
- **Polish (Phase 9)**: T036 follows all selected user stories.

### User Story Dependencies

- **US1 (P1)**: Starts after the foundational phase; no other user-story dependency.
- **US2 (P1)**: Depends on US1's task view and persistence.
- **US4 (P1)**: Depends on US1's task rows; uses the status values defined in the foundation.
- **US5 (P1)**: Depends on US1's saved tasks and task activity records.
- **US6 (P1)**: Depends on US1's task schema/storage and the existing project/member modules.
- **US3 (P2)**: Depends on US1's task list and data.

The story phases are intentionally sequential for integration because US2, US4, and US3 extend
the same task view/domain files. Within a phase, only tasks marked `[P]` may be executed in
parallel.

### Task Dependencies

- **Setup**: T002 follows T001.
- **Foundational**: T004 follows T003; T005 follows T002; T006 follows both T004 and T005.
- **US1**: T007 and T008 can run together; T009 follows T007; T010 follows T008 and T009; T011 follows T010. T012 can run in parallel with T010 using the selectors specified in T010.
- **US2**: T013 and T014 can run together; T015 follows T013; T016 follows T014, T015, and US1.
- **US4**: T017 and T018 can run together; T019 follows T017; T020 and T021 follow T019 and can run together using the `.task-overdue` selector; both follow US1.
- **US5**: T022 and T023 can run together; T024 follows T022; T025 follows T023, T024, and US1.
- **US6**: T026 and T027 can run together; T028 follows T026; T029 follows T028 and T026; T030 and T031 follow T027 and T029 and can run together.
- **US3**: T032 and T033 can run together; T034 follows T032; T035 follows T033, T034, and US1.
- **Polish**: T036 follows all selected story tasks.

### Parallel Opportunities

- **Foundational**: T004 and T005 can proceed in parallel after T003 and T002 respectively; they touch the domain and storage test files.
- **US1**: T007 and T008 are independent test files; T012 styles separate CSS files and may run alongside the task-view implementation once the listed task selectors are agreed.
- **US2**: T013 and T014 test different files and can be written together before T015/T016.
- **US4**: T017 and T018 tests can be written together; T020 and T021 can proceed in parallel after T019 because they modify JS and CSS respectively.
- **US5**: T022 and T023 are independent domain/dashboard test files.
- **US6**: T026 and T027 are independent test files; after T029, T030 and T031 modify separate UI modules and can proceed in parallel.
- **US3**: T032 and T033 are independent domain/UI test files.

### Parallel Execution Examples

```text
US1 tests: T007 (task validation) || T008 (CRUD persistence)
US2 tests: T013 (transition rules) || T014 (status activity)
US4 tests: T017 (date boundaries) || T018 (overdue rendering)
US5 tests: T022 (summary/order) || T023 (dashboard states)
US6 tests: T026 (storage reconciliation) || T027 (UI reconciliation)
US6 integration after T029: T030 (projects.js) || T031 (team-members.js)
US3 tests: T032 (filter logic) || T033 (filter view)
```

## Implementation Strategy

### MVP First (User Story 1)

1. Complete setup and foundational phases.
2. Complete US1 task validation, CRUD, persistence, and responsive list/form.
3. Run US1 automated tests and the matching create/edit/delete/reload quickstart scenarios.
4. Stop for an independently testable task-management MVP before adding workflow, overdue, dashboard, reconciliation, and filtering increments.

### Incremental Delivery

1. Deliver US1 CRUD and persistence.
2. Add US2 status transitions and activity.
3. Add US4 overdue highlighting.
4. Add US5 live dashboard summaries and activity.
5. Add US6 project/member reconciliation.
6. Add US3 combined search and filters.
7. Complete Phase 9 verification.

## Format Validation

All implementation tasks use the required `- [ ] Tnnn [P?] [USn?] description with file path`
format. Setup/foundational/polish tasks omit story labels; every user-story task includes its
matching story label. `[P]` is used only for tasks designed to touch independent files without
unfinished prerequisites.

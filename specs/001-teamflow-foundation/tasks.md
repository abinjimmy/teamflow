# Tasks: TeamFlow Initial Project Foundation

**Input**: Design documents from `/specs/001-teamflow-foundation/`

**Prerequisites**: plan.md (required), spec.md (required for user stories),
research.md, data-model.md, contracts/

**Tests**: Test tasks are included because the project constitution requires test-first delivery
and every completed feature to have repeatable verification.

**Organization**: Tasks are grouped by user story to enable independent implementation and
testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the static application structure and browser entry point.

- [X] T001 Create the root entry file and source directories in `index.html`, `css/`, `js/`, and `tests/`
- [X] T002 Create the semantic application shell in `index.html` with sidebar, top bar,
  main content, notification panel, and profile panel regions
- [X] T003 [P] Add base design tokens and reset styles in `css/base.css`
- [X] T004 [P] Add the main shell layout grid in `css/layout.css`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core shared modules that every user story depends on.

**CRITICAL**: No user story work can begin until this phase is complete.

- [X] T005 Create static sample exports for projects, tasks, activity, notifications, and profile
  in `js/data/sample-data.js`, constrained by `data-model.md` fields: `Project Summary.id`,
  `Project Summary.name`, `Project Summary.status`, `Project Summary.completionPercent`,
  `Task Summary.id`, `Task Summary.label`, `Task Summary.count`, `Task Summary.status`,
  `Activity.id`, `Activity.description`, `Activity.timestamp`, `Notification.id`,
  `Notification.message`, `Notification.read`, `Profile.name`, and `Profile.roleLabel`
- [X] T006 [P] Implement reusable DOM, empty-state, and fallback helpers in `js/utils/render.js`
- [X] T007 [P] Implement sample-data normalization and validation for each entity in
  `js/data/sample-data.js`; enforce non-empty names/statuses, 0–100 completion, non-negative
  counts, ISO timestamps, and newest-first activity ordering as defined in `data-model.md`
- [X] T008 [P] Add reusable card, table, panel, and navigation component styles in
  `css/components.css`
- [X] T009 [P] Add responsive desktop, tablet, and mobile rules in `css/responsive.css`
- [X] T010 Create the application initializer in `js/app.js` that imports and connects shared data,
  navigation, dashboard, and top-bar modules

**Checkpoint**: Foundation ready - user story implementation can now begin.

---

## Phase 3: User Story 1 - View the project dashboard (Priority: P1) MVP

**Goal**: Deliver an initial dashboard that displays project and task summaries, recent records,
notifications, and profile context.

**Independent Test**: Open the application and verify that all primary dashboard regions render
without authentication or CRUD controls.

### Tests for User Story 1

- [X] T011 [P] [US1] Add Node validation tests for normalized project and task display records
  in `tests/data/dashboard-data.test.js`, covering `data-model.md` fields
  `Project Summary.name`, `Project Summary.status`, `Project Summary.completionPercent`,
  `Task Summary.label`, `Task Summary.count`, and `Task Summary.status`
- [X] T012 [P] [US1] Add browser verification steps for dashboard loading and primary element
  visibility in `specs/001-teamflow-foundation/quickstart.md`

### Implementation for User Story 1

- [X] T013 [P] [US1] Implement project and task summary rendering in `js/modules/dashboard.js`
- [X] T014 [P] [US1] Implement recent-project and recent-activity list rendering in
  `js/modules/dashboard.js`
- [X] T015 [US1] Add section-specific empty and fallback states in `js/modules/dashboard.js`
- [X] T016 [US1] Integrate dashboard initialization and render calls in `js/app.js`
- [X] T017 [US1] Style dashboard summary cards and recent lists in `css/components.css`
- [X] T018 [US1] Add dashboard responsive grid behavior in `css/responsive.css`

**Checkpoint**: User Story 1 is independently functional and testable.

---

## Phase 4: User Story 2 - Navigate between application areas (Priority: P1)

**Goal**: Provide sidebar and top-bar navigation with active state, mobile behavior, and static
placeholder or panel views.

**Independent Test**: Activate all six destinations and both top-bar controls; verify active
selection and panels use the UI contract.

### Tests for User Story 2

- [X] T019 [P] [US2] Add Node or browser-independent navigation contract tests in
  `tests/ui/navigation.test.js` for `dashboard`, `projects`, `tasks`, `team-members`, `reports`,
  and `settings`
- [X] T020 [P] [US2] Add browser verification steps for sidebar open/close and top-bar panel
  behavior in `specs/001-teamflow-foundation/quickstart.md`

### Implementation for User Story 2

- [X] T021 [P] [US2] Implement destination selection and active-state handling in
  `js/modules/navigation.js` according to `contracts/ui-contract.md`
- [X] T022 [P] [US2] Implement clearly labeled placeholder views for all non-dashboard destinations
  in `js/modules/navigation.js`
- [X] T023 [US2] Implement mobile sidebar open/close behavior in `js/modules/navigation.js`
- [X] T024 [P] [US2] Implement notification and profile static panel behavior in
  `js/modules/topbar.js`, covering `Notification.id`, `Notification.message`,
  `Notification.read`, `Profile.name`, and `Profile.roleLabel` from `data-model.md`
- [X] T025 [US2] Integrate navigation and top-bar event wiring in `js/app.js`
- [X] T026 [US2] Add sidebar, active, mobile-menu, and panel styles in `css/components.css`
  and `css/responsive.css`

**Checkpoint**: User Stories 1 and 2 both work independently.

---

## Phase 5: User Story 3 - Review static project and task summaries (Priority: P2)

**Goal**: Demonstrate accurate, ordered representative project, task, and activity information
before live modules exist.

**Independent Test**: Compare rendered dashboard records against the static sample dataset and
verify malformed or empty sections recover independently.

### Tests for User Story 3

- [X] T027 [P] [US3] Add record-normalization tests for `Project Summary.id`,
  `Project Summary.name`, `Project Summary.status`, `Project Summary.completionPercent`,
  `Task Summary.id`, `Task Summary.label`, `Task Summary.count`, `Task Summary.status`,
  `Activity.id`, `Activity.description`, and `Activity.timestamp` in
  `tests/data/sample-data.test.js`
- [X] T028 [P] [US3] Add browser verification steps for correct sample counts, ordering,
  empty states, and malformed-section fallback in
  `specs/001-teamflow-foundation/quickstart.md`

### Implementation for User Story 3

- [X] T029 [P] [US3] Populate representative project, task, and activity records in
  `js/data/sample-data.js`
- [X] T030 [US3] Sort recent activities newest-first and render them in `js/modules/dashboard.js`
- [X] T031 [US3] Ensure invalid project/task/activity records produce section-local fallbacks in
  `js/utils/render.js`
- [X] T032 [US3] Add reusable status and deadline display formatting in `js/modules/dashboard.js`

**Checkpoint**: All user stories are independently functional.

---

## Phase N: Polish & Cross-Cutting Concerns

**Purpose**: Accessibility, visual consistency, browser validation, and final cleanup.

- [X] T033 [P] Audit and improve keyboard focus, labels, and `aria-current` behavior across
  `index.html`, `css/components.css`, and `js/modules/`
- [X] T034 [P] Standardize success, error, fallback, and empty-state messaging in
  `js/utils/render.js` and `css/components.css`
- [X] T035 [P] Remove unused files and verify exact source separation across `index.html`,
  `css/`, and `js/`
- [X] T036 Run the complete validation guide in
  `specs/001-teamflow-foundation/quickstart.md` across representative desktop, tablet, and
  mobile widths
- [X] T037 Verify no authentication, CRUD, backend, framework, or unnecessary dependency was added
  across `index.html`, `css/`, `js/`, and `tests/`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Starts immediately.
- **Foundational (Phase 2)**: Depends on Setup; blocks all user stories.
- **User Stories (Phase 3+)**: Depend on Foundational and may proceed in priority order or in
  parallel after foundation completion.
- **Polish (Final Phase)**: Depends on all desired user stories.

### User Story Dependencies

- **User Story 1 (P1)**: Independent after Foundational.
- **User Story 2 (P1)**: Independent after Foundational; integrates with the shared shell.
- **User Story 3 (P2)**: Builds on shared sample data and dashboard rendering but remains
  independently testable.

### Within Each User Story

- Tests are written or added before implementation.
- Shared data and normalizers come before story renderers.
- Core implementation precedes integration and polish.
- Each story checkpoint is validated before its next priority phase.

---

## Parallel Execution Examples

### User Story 1

- T013 and T014 can run in parallel because they implement separate dashboard rendering sections.
- T011 can run while T013/T014 are being implemented.

### User Story 2

- T021 and T024 can run in parallel in separate navigation and top-bar modules.
- T019 and T020 can run while implementation proceeds.

### User Story 3

- T027 and T029 can run in parallel: tests and sample record authoring use separate files.
- T031 and T032 can run in parallel because fallback and formatting helpers are separate concerns.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phases 1 and 2.
2. Complete Phase 3: User Story 1.
3. Stop and validate the dashboard independently.
4. Demo only after the MVP dashboard passes its test criteria.

### Incremental Delivery

1. Complete Setup and Foundational.
2. Deliver User Story 1 and validate.
3. Add User Story 2 and validate navigation and panels.
4. Add User Story 3 and validate static sample data.
5. Run cross-cutting polish and quickstart validation.

### Parallel Team Strategy

- One developer: Setup → Foundational → US1 → US2 → US3 → Polish.
- Multiple developers: one developer US1, one US2, and one US3 after Foundational is complete;
  merge at phase checkpoints and run shared validation together.

## Notes

- `[P]` tasks touch different files or independent work units.
- `[US1]`, `[US2]`, and `[US3]` labels provide requirement traceability.
- All constrained fields in `data-model.md` are cited in implementing tasks.
- Commit or checkpoint after each independently testable story.

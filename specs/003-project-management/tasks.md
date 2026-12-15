# Tasks: Project Management

**Input**: Design documents from `/specs/003-project-management/`

**Prerequisites**: plan.md (required), spec.md (required for user stories),
research.md, data-model.md, contracts/

**Tests**: Test tasks are included because the constitution requires test-first delivery and
focused validation of completed features.

**Organization**: Tasks are grouped by user story to enable independent implementation and
testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Prepare Project Management integration without changing existing dashboard or
Team Members behavior.

- [X] T001 Reserve the Projects destination callback in `js/app.js` and
  `js/modules/navigation.js`
- [X] T002 [P] Add project form, list, filter, confirmation, and state styles in
  `css/components.css`
- [X] T003 [P] Add narrow-screen project list and form styles in `css/responsive.css`
- [X] T004 [P] Create project test directories in `tests/data/` and `tests/ui/`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared project rules, persistence keys, and reference validation required by all
user stories.

**CRITICAL**: No user story work can begin until this phase is complete.

- [X] T005 Add the project storage key and project array read/write helpers to
  `js/services/storage.js`
- [X] T006 [P] Implement project normalization and validation in
  `js/modules/project-domain.js` for `Project.id`, `Project.name`, `Project.description`,
  `Project.startDate`, `Project.deadline`, `Project.status`, `Project.projectManagerId`,
  `Project.memberIds`, and `Project.updatedAt` from `data-model.md`
- [X] T007 [P] Implement case-insensitive project-name uniqueness and deadline-after-start-date
  validation in `js/modules/project-domain.js`
- [X] T008 [P] Implement member ID reference validation and deduplicated assigned-member arrays
  in `js/modules/project-domain.js`
- [X] T009 [P] Implement search, status filtering, dashboard counts, and recent-project sorting
  in `js/modules/project-domain.js` for `Project Search State.searchText`,
  `Project Status Filter.status`, and `Dashboard Project Summary.recent`
- [X] T010 [P] Implement deleted-member reconciliation in `js/modules/project-domain.js`,
  clearing `Project.projectManagerId` and removing `Project.memberIds` references
- [X] T011 [P] Add project domain tests in `tests/data/project-domain.test.js` for required name,
  name uniqueness, dates, status enum, member references, search, filtering, counts, and sorting
- [X] T012 [P] Add project reconciliation and storage tests in `tests/data/project-storage.test.js`
  for malformed data, persistence failure, and stale member-reference cleanup
- [X] T013 Connect the Projects destination to `js/modules/projects.js` in `js/app.js` and
  `js/modules/navigation.js`

**Checkpoint**: Project domain and storage foundation is ready for user story implementation.

---

## Phase 3: User Story 1 - Create a project (Priority: P1) MVP

**Goal**: Allow valid projects to be created with member references and persisted locally.

**Independent Test**: Submit valid, invalid, duplicate, and date-conflicting projects, then reload
to confirm only valid projects persist.

### Tests for User Story 1

- [X] T014 [P] [US1] Add project add-flow tests in `tests/ui/project-add.test.js` for required name,
  duplicate name, date conflict, approved status, and valid member references
- [X] T015 [P] [US1] Add manual project creation steps to
  `specs/003-project-management/quickstart.md`

### Implementation for User Story 1

- [X] T016 [P] [US1] Render the project add/edit form in `js/modules/projects.js` using
  `Project.name`, `Project.description`, `Project.startDate`, `Project.deadline`,
  `Project.status`, `Project.projectManagerId`, and `Project.memberIds` from `data-model.md`
- [X] T017 [US1] Populate project manager and assigned-member controls from the saved Team Members
  array in `js/modules/projects.js`
- [X] T018 [US1] Implement project creation in `js/modules/projects.js`, assigning `Project.id`
  and `Project.updatedAt` only after successful validation and persistence
- [X] T019 [US1] Persist created projects through `js/services/storage.js` and show shared success
  or persistence-error feedback
- [X] T020 [US1] Render the project list base view and empty-list state in
  `js/modules/projects.js`
- [X] T021 [US1] Add project form, list, success, field-error, and empty-state presentation to
  `css/components.css`

**Checkpoint**: User Story 1 independently supports validated, persistent project creation.

---

## Phase 4: User Story 2 - Maintain project records (Priority: P1)

**Goal**: Support project editing and confirmed deletion while preserving form state on errors.

**Independent Test**: Edit valid and invalid projects, confirm/cancel deletion, and reload to
verify only confirmed changes persist.

### Tests for User Story 2

- [X] T022 [P] [US2] Add project edit tests in `tests/ui/project-edit.test.js` for ID preservation,
  duplicate-name rejection, date conflicts, and valid member references
- [X] T023 [P] [US2] Add project deletion tests in `tests/ui/project-delete.test.js` for confirm,
  cancel, and unchanged state on cancellation
- [X] T024 [P] [US2] Add manual edit/delete verification steps to
  `specs/003-project-management/quickstart.md`

### Implementation for User Story 2

- [X] T025 [P] [US2] Implement project edit selection and form prefill by `Project.id` in
  `js/modules/projects.js`
- [X] T026 [US2] Implement edit validation and persistence preserving `Project.id` and refreshing
  `Project.updatedAt` after successful save
- [X] T027 [P] [US2] Implement explicit project delete confirmation containing project ID and name
  in `js/modules/projects.js`
- [X] T028 [US2] Persist confirmed deletion and cancel deletion without modifying project data
- [X] T029 [US2] Preserve unsaved form values after validation or persistence failures and reset
  explicitly on cancel or successful save
- [X] T030 [US2] Add project edit, delete, confirmation, and feedback styles in
  `css/components.css`

**Checkpoint**: Project add/edit/delete maintenance works independently.

---

## Phase 5: User Story 3 - Find projects (Priority: P2)

**Goal**: Locate projects quickly using name/description search and status filtering.

**Independent Test**: Combine search and status filter against representative projects and verify
the displayed set and no-match state.

### Tests for User Story 3

- [X] T031 [P] [US3] Add search/status tests in `tests/data/project-domain.test.js` for
  `Project Search State.searchText` and `Project Status Filter.status`
- [X] T032 [P] [US3] Add manual search/filter verification steps to
  `specs/003-project-management/quickstart.md`

### Implementation for User Story 3

- [X] T033 [P] [US3] Add project search input and All/approved-status filter controls in
  `js/modules/projects.js`
- [X] T034 [US3] Connect search/filter state to project-domain filtering and rerender the list
- [X] T035 [US3] Render a no-matching-projects state when combined filters remove every record
- [X] T036 [US3] Add search/filter and no-match styles in `css/components.css`

**Checkpoint**: Project search and status filtering work independently.

---

## Phase 6: User Story 4 - Reflect project state on the dashboard (Priority: P1)

**Goal**: Replace sample project summaries with real project counts and recent projects.

**Independent Test**: Add/edit/delete projects and verify dashboard totals, status counts, and
five newest recent projects match saved data.

### Tests for User Story 4

- [X] T037 [P] [US4] Add dashboard project tests in `tests/data/project-domain.test.js` for
  `Dashboard Project Summary.total`, status totals, and `Dashboard Project Summary.recent`
- [X] T038 [P] [US4] Add manual dashboard verification steps to
  `specs/003-project-management/quickstart.md`

### Implementation for User Story 4

- [X] T039 [P] [US4] Replace sample project dashboard rendering with saved-project derived totals
  and status counts in `js/modules/dashboard.js`
- [X] T040 [US4] Render up to five recent projects ordered by `Project.updatedAt` in
  `js/modules/dashboard.js`
- [X] T041 [US4] Render real zero counts and recent-project empty state when no projects exist
- [X] T042 [US4] Recalculate dashboard project summaries after project create, edit, and delete

**Checkpoint**: Dashboard project information reflects saved project state.

---

## Phase 7: User Story 5 - Reconcile member assignments (Priority: P1)

**Goal**: Remove stale project references when Team Members are deleted.

**Independent Test**: Delete a member used as a project member and project manager, then verify
every project reference is reconciled and projects remain saved.

### Tests for User Story 5

- [X] T043 [P] [US5] Add reconciliation tests in `tests/data/project-domain.test.js` for
  `Project.projectManagerId` and `Project.memberIds` cleanup
- [X] T044 [P] [US5] Add manual member-deletion reconciliation steps to
  `specs/003-project-management/quickstart.md`

### Implementation for User Story 5

- [X] T045 [P] [US5] Invoke project reconciliation after confirmed Team Member deletion in
  `js/modules/team-members.js`
- [X] T046 [US5] Persist reconciled projects through `js/services/storage.js` and preserve
  unaffected project records
- [X] T047 [US5] Show a reconciliation success/warning message identifying cleaned project
  assignments
- [X] T048 [US5] Prevent stale member IDs from being selectable after deletion and render
  unassigned project-manager/member state

**Checkpoint**: Member deletion leaves no stale project references.

---

## Phase N: Polish & Cross-Cutting Concerns

**Purpose**: Responsive behavior, accessibility, and final Project Management validation.

- [X] T049 [P] Improve project form, list, search, filter, and confirmation keyboard accessibility
  in `js/modules/projects.js`, `index.html`, and `css/components.css`
- [X] T050 [P] Verify project cards/list and form stack correctly at narrow widths in
  `css/responsive.css`
- [X] T051 [P] Standardize project success, error, empty, no-match, and fallback messages
- [X] T052 Run complete Project Management manual validation from
  `specs/003-project-management/quickstart.md`
- [X] T053 Verify no authentication, backend, framework, or stale sample-project dependency was
  introduced

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies.
- **Foundational (Phase 2)**: Depends on Setup and blocks all user stories.
- **User Stories (Phase 3+)**: Depend on Foundational and proceed in priority order.
- **Polish (Final Phase)**: Depends on all desired user stories.

### User Story Dependencies

- **US1**: Independent after Foundation.
- **US2**: Reuses US1 project list/form patterns but remains independently testable.
- **US3**: Reuses project records and domain filtering; independent from CRUD mutations.
- **US4**: Depends on saved project records but not on search/filter UI.
- **US5**: Depends on Team Member deletion and project persistence foundations.

### Within Each User Story

- Tests precede implementation.
- Domain and storage foundation precede project UI.
- Project list precedes edit/delete integration.
- Dashboard updates follow saved-project rendering.
- Reconciliation follows Team Member deletion and project persistence.

---

## Parallel Opportunities

- T002 and T003 can run in parallel in separate CSS files.
- T006-T012 can run in parallel after T005 establishes project storage.
- T014-T017 can run in parallel across tests and UI setup.
- T039-T041 can run in parallel across dashboard rendering sections.
- T043-T045 can run in parallel across reconciliation tests and integration setup.

## Parallel Example: User Story 1

```text
T014: Project add-flow tests
T016: Project form rendering
T020: Project list and empty state
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Setup and Foundational.
2. Complete US1 project creation.
3. Stop and validate add, invalid, duplicate, date, and persistence behavior.

### Incremental Delivery

1. Foundation ready.
2. Add project creation.
3. Add edit/delete maintenance.
4. Add search/status filtering.
5. Add dashboard project summaries.
6. Add member deletion reconciliation.
7. Complete responsive/polish validation.

## Notes

- [P] tasks affect independent files or independent work units.
- [US*] labels apply only inside user story phases.
- Data-model fields are explicitly cited in implementing tasks.
- Commit or checkpoint after each independently testable story.

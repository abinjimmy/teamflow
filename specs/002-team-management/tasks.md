# Tasks: Team Management

**Input**: Design documents from `/specs/002-team-management/`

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

**Purpose**: Prepare Team Members integration without changing existing application behavior.

- [X] T001 Review and reserve the existing Team Members navigation callback in `js/app.js` and
  `js/modules/navigation.js`
- [X] T002 [P] Create Team Members component and form styles in `css/components.css`
- [X] T003 [P] Add narrow-screen member list and form layout rules in `css/responsive.css`
- [X] T004 [P] Add member test directories for domain, storage, and UI checks in `tests/data/`
  and `tests/ui/`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared persistence and member business rules required by every member story.

**CRITICAL**: No user story work can begin until this phase is complete.

- [X] T005 Create the shared namespaced LocalStorage service in `js/services/storage.js` with
  defensive JSON parsing and explicit read/write results
- [X] T006 [P] Implement Team Member domain normalization and validation in
  `js/modules/team-member-domain.js` for `Team Member.id`, `Team Member.name`,
  `Team Member.email`, and `Team Member.role` from `data-model.md`
- [X] T007 [P] Implement role and email uniqueness rules in `js/modules/team-member-domain.js`
  for `Team Member.email` and `Team Member.role` from `data-model.md`
- [X] T008 [P] Implement case-insensitive search and role filtering in
  `js/modules/team-member-domain.js` for `Member Search State.searchText` and
  `Member Role Filter.role` from `data-model.md`
- [X] T009 [P] Add pure domain tests in `tests/data/team-member-domain.test.js` for required name,
  email format, unique email, role enum, normalization, search, and filtering
- [X] T010 [P] Add storage tests in `tests/data/storage.test.js` for load, save, malformed JSON,
  malformed records, and unavailable write behavior
- [X] T011 Connect the Team Members navigation destination in `js/app.js` and
  `js/modules/navigation.js` to a dedicated view renderer

**Checkpoint**: Storage and domain foundation are ready for user story implementation.

---

## Phase 3: User Story 1 - Add a team member (Priority: P1) MVP

**Goal**: Allow a user to add a valid member, persist it, and receive clear feedback.

**Independent Test**: Submit valid, invalid, and duplicate-member forms and reload to confirm
that only valid members persist.

### Tests for User Story 1

- [X] T012 [P] [US1] Add add-flow tests in `tests/ui/team-members-add.test.js` for required
  fields, valid email, duplicate email, and successful create behavior
- [X] T013 [P] [US1] Add manual add-flow verification steps to
  `specs/002-team-management/quickstart.md`

### Implementation for User Story 1

- [X] T014 [P] [US1] Render the add-member form in `js/modules/team-members.js` with fields
  mapped to `Team Member.name`, `Team Member.email`, and `Team Member.role` from
  `data-model.md`
- [X] T015 [US1] Implement add submission using `Team Member.id` generation and domain validation
  in `js/modules/team-members.js`
- [X] T016 [US1] Persist valid add operations through `js/services/storage.js` and render success
  or persistence-error feedback in `js/modules/team-members.js`
- [X] T017 [US1] Render the member-list base view and empty-list state in
  `js/modules/team-members.js`
- [X] T018 [US1] Add success, field-error, and persistence-error presentation styles in
  `css/components.css`

**Checkpoint**: User Story 1 independently supports validated, persistent member creation.

---

## Phase 4: User Story 2 - Maintain team members (Priority: P1)

**Goal**: Support editing and confirmed deletion while preserving valid form state on errors.

**Independent Test**: Edit valid and duplicate-email records, confirm/cancel deletion, and reload
to verify only confirmed changes persist.

### Tests for User Story 2

- [X] T019 [P] [US2] Add edit-flow tests in `tests/ui/team-members-edit.test.js` for ID
  preservation, same-email allowance, duplicate-other-member rejection, and invalid role
- [X] T020 [P] [US2] Add delete-flow tests in `tests/ui/team-members-delete.test.js` for confirm,
  cancel, last-member removal, and unchanged state on cancellation
- [X] T021 [P] [US2] Add manual edit/delete verification steps to
  `specs/002-team-management/quickstart.md`

### Implementation for User Story 2

- [X] T022 [P] [US2] Implement edit selection and prefill by `Team Member.id` in
  `js/modules/team-members.js`
- [X] T023 [US2] Implement edit validation and persistence preserving `Team Member.id` while
  applying normalized `Team Member.name`, `Team Member.email`, and `Team Member.role`
- [X] T024 [P] [US2] Implement explicit delete confirmation containing target member ID and name
  in `js/modules/team-members.js`
- [X] T025 [US2] Persist confirmed deletion through `js/services/storage.js` and cancel deletion
  without modifying member data
- [X] T026 [US2] Preserve unsaved form values after validation or persistence failures and reset
  explicitly on cancel or successful save in `js/modules/team-members.js`
- [X] T027 [US2] Add edit, delete, confirmation, and feedback styles in `css/components.css`

**Checkpoint**: User Stories 1 and 2 support complete add/edit/delete operations.

---

## Phase 5: User Story 3 - Find team members (Priority: P2)

**Goal**: Quickly locate members using case-insensitive search and role filtering.

**Independent Test**: Combine search and role filter against representative records and verify
the displayed set and no-match state.

### Tests for User Story 3

- [X] T028 [P] [US3] Add search/filter tests in `tests/data/team-member-domain.test.js` for
  `Member Search State.searchText` and `Member Role Filter.role` from `data-model.md`
- [X] T029 [P] [US3] Add manual search/filter verification steps to
  `specs/002-team-management/quickstart.md`

### Implementation for User Story 3

- [X] T030 [P] [US3] Add search input and all-role/approved-role filter controls in
  `js/modules/team-members.js`
- [X] T031 [US3] Connect search/filter state to domain filtering and rerender the member list
- [X] T032 [US3] Render a no-matching-members state when combined filters remove every record
- [X] T033 [US3] Add search/filter and no-match styles in `css/components.css`

**Checkpoint**: Team member search and role filtering work independently.

---

## Phase 6: User Story 4 - Handle empty or unavailable directory (Priority: P3)

**Goal**: Provide clear empty, malformed-data, and persistence recovery states.

**Independent Test**: Remove all members and reload; then provide malformed or unavailable storage
and verify false records are not displayed.

### Tests for User Story 4

- [X] T034 [P] [US4] Add storage-state tests in `tests/data/storage.test.js` for empty arrays,
  malformed JSON, malformed records, and no false-record fallback
- [X] T035 [P] [US4] Add manual empty/recovery verification steps to
  `specs/002-team-management/quickstart.md`

### Implementation for User Story 4

- [X] T036 [P] [US4] Render the empty-list message with an available add-member path in
  `js/modules/team-members.js`
- [X] T037 [US4] Render malformed or unavailable storage recovery feedback without displaying
  invalid records
- [X] T038 [US4] Preserve an available add/edit form after a storage warning or write failure

**Checkpoint**: The Team Members view has complete normal, empty, and recovery states.

---

## Phase N: Polish & Cross-Cutting Concerns

**Purpose**: Responsive behavior, accessibility, and complete manual validation.

- [X] T039 [P] Improve member form, list, search, filter, and confirmation keyboard accessibility
  in `index.html`, `js/modules/team-members.js`, and `css/components.css`
- [X] T040 [P] Verify stacked-card behavior and no horizontal clipping on narrow screens in
  `css/responsive.css`
- [X] T041 [P] Standardize success, error, empty, no-match, and fallback messages in
  `js/modules/team-members.js`
- [X] T042 Run complete Team Management manual validation from
  `specs/002-team-management/quickstart.md`
- [X] T043 Verify no authentication or backend integration was added across `index.html`, `js/`,
  `css/`, and `tests/`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies.
- **Foundational (Phase 2)**: Depends on Setup and blocks all user stories.
- **User Stories (Phase 3+)**: Depend on Foundational; start in P1 → P2 → P3 order.
- **Polish (Final Phase)**: Depends on all desired user stories.

### User Story Dependencies

- **US1**: Independent after Foundational.
- **US2**: Reuses US1 member list and form patterns but remains independently testable.
- **US3**: Reuses the member list and domain foundation; independent from CRUD mutations.
- **US4**: Reuses storage and member rendering; independent in recovery-state testing.

### Within Each User Story

- Test tasks precede implementation tasks.
- Domain and storage foundation precede story UI.
- Member list base precedes edit/delete integration.
- Search/filter integration follows the base list.
- Story checkpoints are validated before moving forward.

---

## Parallel Opportunities

- T002 and T003 can run in parallel in separate CSS files.
- T006, T007, T008, T009, and T010 can run in parallel after T005 establishes the shared storage
  interface.
- Within US1, T012-T014 may run in parallel while T015-T018 integrate the tested behavior.
- Within US2, T019-T024 may run in parallel across test and UI files.
- US3 and US4 filtering/recovery tasks can proceed independently after the base list exists.

## Parallel Example: User Story 1

```text
T012: Add add-flow tests
T014: Render add-member form
T017: Render member list and empty state
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Setup and Foundational.
2. Complete US1 add-member flow.
3. Stop and validate add, invalid, duplicate, persistence, and empty-state behavior.

### Incremental Delivery

1. Foundation ready.
2. Add member creation.
3. Add edit and delete maintenance.
4. Add search and role filtering.
5. Add empty and recovery states.
6. Complete cross-cutting validation.

## Notes

- [P] tasks affect independent files or independent work units.
- [US*] labels apply only inside user story phases.
- Data-model fields are explicitly cited in implementing tasks.
- Commit or checkpoint after each independently testable story.

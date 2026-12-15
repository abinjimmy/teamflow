---
description: "Implementation tasks for TeamFlow User Authentication"
---

# Tasks: User Authentication

**Input**: Design documents in `specs/005-user-authentication/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`,
`contracts/auth-ui.md`, `quickstart.md`

**Tests**: Tests are included because the constitution requires verification before implementation
is complete and the plan calls for test-first validation.

**Organization**: Tasks are grouped by the three P1 user stories. Each story phase has an
independent test criterion.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Make coordinated LocalStorage writes reusable without breaking existing task
reconciliation.

- [X] T001 Add tests for unique multi-key array writes, rollback after a later write fails, and rollback failure reporting in `tests/data/storage.test.js`.
- [X] T002 Move the compensating `saveArrays` helper into `js/services/storage.js` and update `js/services/task-storage.js` to import it without changing existing task reconciliation behavior.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Establish validated account/session records and role values before user-facing flows.

- [X] T003 Add normalizer and fail-closed validation tests for account and session record shapes in `tests/data/auth-domain.test.js`.
- [X] T004 Implement validation for `Account.id`, `Account.name`, `Account.email`, `Account.role`, `Account.memberId`, `Account.credential`, `Account.credential.formatVersion`, `Account.credential.algorithm`, `Account.credential.digest`, `Account.credential.iterations`, `Account.credential.salt`, `Account.credential.verifier`, and `Account.createdAt`, plus `Authenticated Session.accountId` and `Authenticated Session.issuedAt`, according to [data-model.md](./data-model.md) in `js/modules/auth-domain.js`.

**Checkpoint**: Shared storage writes and account/session record validation are ready for all
user stories.

---

## Phase 3: User Story 1 - Register an account (Priority: P1) 🎯 MVP

**Goal**: Register the first Admin and later Team Members with valid credentials and exactly one
linked Team Members record.

**Independent Test**: With empty account/session arrays and prepared member data, register a
valid first user and a second user. Verify automatic roles, salted verifier records, successful
member reuse/creation, and no writes after invalid input or a simulated storage failure.

### Tests for User Story 1

- [X] T005 [P] [US1] Add tests for normalized email uniqueness, password length/confirmation, salted verifier generation and verification, and absence of raw passwords in `tests/data/auth-service.test.js`.
- [X] T006 [P] [US1] Add registration-flow tests for first-account Admin assignment, later Team Member assignment, existing-member reuse, ambiguous member matches, and atomic account/member/session rollback in `tests/ui/auth-flow.test.js`.

### Implementation for User Story 1

- [X] T007 [US1] Implement asynchronous PBKDF2-HMAC-SHA-256 derivation and verification for `Account.credential.algorithm`, `Account.credential.digest`, `Account.credential.iterations`, `Account.credential.salt`, `Account.credential.verifier`, and `Account.credential.formatVersion` according to [data-model.md](./data-model.md) in `js/services/auth-service.js`.
- [X] T008 [US1] Implement registration persistence for `Account.id`, `Account.name`, `Account.email`, `Account.role`, `Account.memberId`, and `Account.createdAt`, and synchronize `Team Members Record.id`, `Team Members Record.name`, `Team Members Record.email`, and `Team Members Record.role` according to [data-model.md](./data-model.md) in `js/services/auth-service.js` and `js/services/team-member-storage.js`; re-read arrays after hashing, assign Admin only when the latest account list is empty, reuse one matching member or create one, and atomically save account, member, and session arrays.
- [X] T009 [US1] Create the accessible registration form in `js/modules/auth-ui.js` with required name, email, password, and confirmation inputs, field-level errors, pending feedback, no role selector, and the learning-only notice.
- [X] T010 [P] [US1] Style `.auth-view`, `.auth-form`, `.auth-feedback`, and `.auth-notice` for desktop and narrow screens in `css/components.css` and `css/responsive.css`.

**Checkpoint**: The registration service and form create exactly one account/member link, assign the correct default role, and never persist raw password values.

---

## Phase 4: User Story 2 - Sign in and out (Priority: P1)

**Goal**: Authenticate registered users, persist and validate the browser session, and prevent
access to protected content while signed out.

**Independent Test**: Seed a valid account/member pair, verify valid and invalid sign-in, reload
while signed in, then log out and attempt navigation, direct access, reload, and browser-back
access. Confirm no protected content appears when signed out.

### Tests for User Story 2

- [X] T011 [P] [US2] Add tests for correct/incorrect credential verification, session restore after reload, logout, deleted accounts, and storage failures in `tests/data/auth-service.test.js`.
- [X] T012 [P] [US2] Add tests for signed-out startup, protected destination denial, and logout returning to the auth view in `tests/ui/auth-access.test.js`.

### Implementation for User Story 2

- [X] T013 [US2] Implement login, session restore, and logout using `Authenticated Session.accountId`, `Authenticated Session.issuedAt`, `Account.id`, and `Account.credential` as defined in [data-model.md](./data-model.md) in `js/services/auth-service.js`; revalidate the linked account/member and surface session-write failures.
- [X] T014 [P] [US2] Add the login form and generic non-sensitive credential error handling to `js/modules/auth-ui.js`; fail closed with an explicit message when Web Crypto is unavailable.
- [X] T015 [P] [US2] Withhold the protected shell on initial load, gate startup and every destination change before protected modules render, replace protected UI on logout/session invalidation, and connect register/login/logout callbacks in `js/app.js` and `js/modules/navigation.js`.
- [X] T016 [P] [US2] Render the current account name and role in the profile panel and add an accessible logout action in `js/modules/topbar.js`.

**Checkpoint**: Protected modules render only after a validated session; logout removes the
session and immediately replaces protected content with the auth view.

---

## Phase 5: User Story 3 - Use TeamFlow according to role (Priority: P1)

**Goal**: Apply the Admin, Project Manager, and Team Member visibility and action rules while
keeping linked account/member data consistent.

**Independent Test**: Seed one account per role and projects/tasks with distinct managers,
members, and assignees. Verify each role's visible data and allowed actions; verify denied
actions do not mutate saved records, member changes synchronize accounts, and the last Admin
cannot be removed or demoted.

### Tests for User Story 3

- [X] T017 [P] [US3] Add role and project-scope tests for destination access, visible projects/tasks, and permitted task status changes in `tests/data/auth-domain.test.js`.
- [X] T018 [P] [US3] Add member-edit/delete tests for linked account synchronization, project/task reconciliation, session invalidation, last-Admin protection, and rollback in `tests/data/team-member-storage.test.js`.

### Implementation for User Story 3

- [X] T019 [US3] Implement role/scope helpers for `Account.role`, `Account.memberId`, and `Team Members Record.id` using the permission matrix in [data-model.md](./data-model.md) in `js/modules/auth-domain.js`; cover destination access, project visibility, task visibility, and allowed mutations.
- [X] T020 [US3] Implement atomic member edit/delete reconciliation for `Team Members Record.id`, `Team Members Record.name`, `Team Members Record.email`, `Team Members Record.role`, `Account.memberId`, `Account.email`, `Account.role`, and `Authenticated Session.accountId` according to [data-model.md](./data-model.md) in `js/services/team-member-storage.js`; preserve stable IDs, update linked accounts, remove deleted members from project `memberIds`, clear their `projectManagerId` and task `assigneeId` references, invalidate their session, and retain existing task cleanup activity behavior.
- [X] T021 [P] [US3] Restrict `js/modules/team-members.js` to Admin member/account management and Project Manager read-only scoped member details; synchronize linked account name/email/role and deny deletion or demotion of the final Admin.
- [X] T022 [P] [US3] Filter and guard `js/modules/projects.js` so Admins manage all projects, Project Managers create/manage only projects they own, and Team Members view only projects they belong to.
- [X] T023 [P] [US3] Filter and guard `js/modules/tasks.js` so project scope is enforced for every role and Team Members can change status only on their assigned tasks, following To Do -> In Progress -> Review -> Done, with Review -> In Progress allowed and no transition out of Done.
- [X] T024 [P] [US3] Filter project summaries, task counts, and recent task activity by the current role in `js/modules/dashboard.js`.
- [X] T025 [P] [US3] Hide unauthorized destinations and guard Reports/Settings placeholders in `js/modules/navigation.js` and `js/app.js`; allow Admins both, allow Project Managers only project-scoped Reports, and deny Team Members Reports and all non-Admin Settings access.
- [X] T026 [P] [US3] Suppress unscoped sample notifications for Project Managers and Team Members while keeping the authenticated profile/logout view in `js/modules/topbar.js`.

**Checkpoint**: All three roles see only their permitted scope, denied mutations leave storage unchanged, and linked account/member changes preserve stable references.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Validate the complete feature against its acceptance criteria and manual scenarios.

- [X] T027 Run `npm test` and complete the registration, login/session, role, access-gate, failure, keyboard, and responsive scenarios in `specs/005-user-authentication/quickstart.md`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 precedes T002; the shared transaction helper is required before auth writes.
- **Foundational (Phase 2)**: T003 precedes T004; both setup and foundation block the user stories.
- **US1 (Phase 3)**: Depends on the shared storage and account/session normalizers.
- **US2 (Phase 4)**: Depends on US1 account and credential records; it can test login with seeded accounts but integrates with the registration flow.
- **US3 (Phase 5)**: Depends on validated sessions from US2 and accounts/members from US1.
- **Polish (Phase 6)**: T027 follows all three stories.

### User Story Dependencies

- **US1 (P1)**: The first user-visible value; establishes accounts and linked Team Members records.
- **US2 (P1)**: Depends on the account and credential format from US1; adds the app-wide signed-in gate.
- **US3 (P1)**: Depends on US2 session context and US1 account/member links; scopes every protected module and mutation.

### Task Dependencies

- **Setup**: T002 follows T001.
- **Foundational**: T004 follows T003 and T002.
- **US1**: T005 and T006 can run together after T004; T007 follows T005; T008 follows T006 and T007; T009 follows T008; T010 can run with T009 after the auth form selectors are agreed.
- **US2**: T011 and T012 can run together after US1; T013 and T014 follow their corresponding tests and can run together; T015 and T016 follow T013/T014 and can run together once the app/topbar callback contract is fixed.
- **US3**: T017 and T018 can run together; T019 follows T017; T020 follows T018; T021 follows T019 and T020; T022–T026 follow T019 (T026 also follows T016) and can run in parallel across distinct files.
- **Polish**: T027 follows T021–T026 and the earlier story checkpoints.

## Parallel Opportunities

- **US1 tests**: T005 (credential/domain cases) || T006 (registration flow and rollback).
- **US1 interface**: T009 (registration UI) || T010 (CSS) after form selectors are agreed.
- **US2 tests**: T011 (service/session cases) || T012 (signed-out route gate).
- **US2 implementation**: T013 (auth service) || T014 (login UI); then T015 (app/navigation) || T016 (topbar) using the agreed callback contract.
- **US3 tests**: T017 (role scope) || T018 (member/account reconciliation).
- **US3 integrations after T019/T020**: T021 (Team Members) || T022 (Projects) || T023 (Tasks) || T024 (Dashboard) || T025 (navigation/app role gate) || T026 (topbar notifications).

## Parallel Execution Examples

```text
US1 tests: T005 (credential rules) || T006 (registration persistence)
US2 tests: T011 (session service) || T012 (page gate)
US3 tests: T017 (role scope) || T018 (member/account reconciliation)
US3 module integration after shared helpers: T021 || T022 || T023 || T024 || T025 || T026
```

## Implementation Strategy

### MVP First (User Story 1)

1. Complete Setup and Foundational phases.
2. Complete US1 registration validation, PBKDF2 verifier creation, role assignment, and member
   linkage.
3. Validate US1 with service tests and the registration scenarios in `quickstart.md`.
4. Treat this as an internal learning increment only; do not expose the app until US2 page
   protection and US3 authorization are complete.

### Incremental Delivery

1. Deliver US1 account registration and member linkage.
2. Add US2 sign-in, session restoration, logout, and protected startup.
3. Add US3 role-scoped visibility, actions, and member/account reconciliation.
4. Run T027 and verify the learning-only warning remains visible.

## Format Validation

Every implementation task uses the required checkbox, sequential ID, optional `[P]`, required
user-story label for story phases, and an explicit file path. Setup, foundational, and polish
tasks omit story labels.

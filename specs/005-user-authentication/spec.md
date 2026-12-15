# Feature Specification: User Authentication

**Feature Branch**: `not created`

**Created**: 2026-12-14

**Status**: Draft

**Input**: User description: "Add Authentication. Create register, login and logout. Fields: name, email (valid, unique), password (minimum 8 characters) and confirm password. The first account is Admin and later accounts are Team Member. Link each account to a Team Members record by email, without duplicates. Block all pages until logged in. Show clear error messages. Define what Admin, Project Manager and Team Member can see and do. Save data in LocalStorage. No backend."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Register an account (Priority: P1)

As a person opening TeamFlow for the first time, I can register with my name, email, password, and password confirmation so that I can access the application with an appropriate role and a single linked team profile.

**Why this priority**: Registration establishes the first administrator and provisions later users, making authenticated access possible.

**Independent Test**: Start with no accounts, register a valid first user, then register a second user. Verify roles, validation, persistence, and one-to-one linkage with Team Members records.

**Acceptance Scenarios**:

1. **Given** no accounts exist, **When** a person submits a valid registration with matching passwords, **Then** an Admin account is created, linked to exactly one Team Members record, and the person is signed in.
2. **Given** one or more accounts exist, **When** a person registers with valid details, **Then** a Team Member account and one linked Team Members record are created and the person is signed in.
3. **Given** a Team Members record already has the registering person's email, **When** registration succeeds, **Then** the existing record is linked and reused rather than duplicated.
4. **Given** a registration has a missing name, invalid or already-used email, password shorter than eight characters, or mismatched confirmation, **When** it is submitted, **Then** a clear field-level error is shown and no account or member record is created.
5. **Given** valid registration details, **When** account data is saved, **Then** the raw password and confirmation are not exposed in account details or saved account data.

---

### User Story 2 - Sign in and out (Priority: P1)

As a registered user, I can sign in with my email and password, remain signed in while using TeamFlow, and sign out when finished so that protected application pages are available only during my authenticated session.

**Why this priority**: Sign-in and sign-out enforce the requested application-wide access gate.

**Independent Test**: Attempt protected navigation while signed out, sign in with valid and invalid credentials, reload while signed in, and sign out before attempting to return to a protected page.

**Acceptance Scenarios**:

1. **Given** a registered account and no active session, **When** the user submits the correct email and password, **Then** the session starts and the user is taken to the dashboard with their role applied.
2. **Given** incorrect credentials, **When** the user attempts to sign in, **Then** a clear non-sensitive error is shown, no session starts, and protected content remains unavailable.
3. **Given** an active session, **When** the user reloads TeamFlow, **Then** the session remains active until the user signs out or the linked account is removed.
4. **Given** an active session, **When** the user signs out, **Then** the session ends, the login screen appears, and direct navigation or browser-back navigation cannot reveal protected content.

---

### User Story 3 - Use TeamFlow according to role (Priority: P1)

As a signed-in user, I can see and perform only the actions allowed for my role so that project and team data remains within the intended access boundaries.

**Why this priority**: Authentication alone is insufficient unless the three supported roles receive distinct, enforced permissions.

**Independent Test**: Sign in separately as Admin, Project Manager, and Team Member; verify visible records, available actions, and that unauthorized actions do not change saved data.

**Acceptance Scenarios**:

1. **Given** an Admin session, **When** the user opens application modules, **Then** the user can view and manage all projects, tasks, team members, reports, and account roles.
2. **Given** a Project Manager session, **When** the user opens the application, **Then** the user can manage projects they manage and their tasks, view the names, emails, and roles of members associated with those projects, and view reports for those projects, but cannot manage accounts or change roles.
3. **Given** a Team Member session, **When** the user opens the application, **Then** the user can view projects they belong to and tasks in those projects, and can change the status of tasks assigned to them using permitted task transitions, but cannot manage projects, task details, team members, accounts, or reports.
4. **Given** a user attempts an action outside their role or project scope, **When** that action is requested, **Then** it is denied, an understandable message is shown, and no data changes.
5. **Given** an Admin changes a user's role or email in Team Members, **When** the change is saved, **Then** the linked account remains associated with the same member record and the updated role or email is applied to future access checks.
6. **Given** only one Admin account remains, **When** an attempt is made to delete or demote that account, **Then** the change is denied and the Admin account remains active.

---

### Edge Cases

- Email matching ignores surrounding whitespace and letter case. Normalized emails are unique among accounts and unique among Team Members records; one account and its single linked member record intentionally share an email.
- If an email matches one existing Team Members record, registration reuses that record's ID and synchronizes its name and role with the new account. If it matches multiple existing records, registration is blocked with a recovery message and no records are changed.
- A member name or email change must preserve the account-to-member link; an email change that would create a duplicate is rejected without changing either record.
- Deleting a Team Members record with a linked account also removes that account and invalidates its active session. An Admin cannot remove or demote the last remaining Admin account.
- If account or session data is missing, malformed, or unavailable, TeamFlow remains signed out, shows an actionable error, and does not report a successful registration or sign-in.
- If browser data is cleared, local accounts and sessions may no longer be available; users are told that account recovery is not available in this release.
- Passwords are case-sensitive, are compared exactly as entered, and are not trimmed; confirmation must match exactly.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: TeamFlow MUST provide public registration and login screens. The Dashboard, Projects, Tasks, Team Members, Reports, Settings, and other application content MUST remain inaccessible until a valid user session exists.
- **FR-002**: Registration MUST collect a required name, email, password, and confirm-password value.
- **FR-003**: Registration MUST reject an invalid email, an email already used by another account, an email matching multiple Team Members records, a password shorter than eight characters, and a confirmation that does not exactly match the password. A single matching Team Members record MUST be reused. Errors MUST identify the problem and how to correct it.
- **FR-004**: Email comparison MUST be case-insensitive and ignore leading and trailing whitespace. An email MUST be unique among accounts and unique among Team Members records, while the single linked account and member record MUST share that email.
- **FR-005**: The first successfully registered account MUST receive the Admin role. Every later self-registration MUST receive the Team Member role; registrants MUST NOT select their own role.
- **FR-006**: Each account MUST link to exactly one Team Members record by normalized email. Registration MUST reuse a single matching record while preserving its ID, or create one when no match exists, and MUST NOT create duplicates.
- **FR-007**: An account's name, email, and role MUST remain consistent with its linked Team Members record. Admin-authorized changes to a linked member's email or role MUST update the account association and access permissions without changing the member ID. Duplicate email changes MUST be rejected.
- **FR-008**: The application MUST NOT store or display a user's raw password. Password confirmation MUST be used only to validate registration and MUST NOT become account data.
- **FR-009**: A successful registration MUST sign the person in. A registered user MUST be able to sign in with their normalized email and exact password.
- **FR-010**: Failed sign-in MUST show a clear message without revealing whether the email is registered, MUST NOT start a session, and MUST leave protected content inaccessible.
- **FR-011**: A valid session MUST survive page reloads in the same browser until logout or removal of the linked account. Signing out MUST end the session and return the user to the login screen.
- **FR-012**: Every protected page and action MUST verify the active account and its current role and scope, including direct navigation, reload, browser-back navigation, and requests made after logout.
- **FR-013**: Admins MUST be able to view and manage all projects, tasks, team members, reports, and account roles. Only an Admin may change account roles or manage other users' accounts.
- **FR-014**: Project Managers MUST be able to create projects as their manager and view and manage projects for which their linked Team Members record is the project manager, including tasks and reports within those projects. They MAY view names, emails, and roles of members associated with those projects but MUST NOT manage accounts, change roles, edit global settings, or access unrelated projects.
- **FR-015**: Team Members MUST be able to view projects to which they belong and tasks within those projects. They MAY change the status of tasks assigned to them only through the permitted task workflow (To Do to In Progress, In Progress to Review, Review to In Progress or Done); Done tasks cannot transition further. They MUST NOT create, edit, or delete projects or task details, manage members or accounts, or access reports.
- **FR-016**: Dashboards, lists, and reports MUST show only information permitted by the signed-in user's role and project scope.
- **FR-017**: Deleting a Team Members record with a linked account MUST remove the linked account and invalidate its active session. The last remaining Admin MUST NOT be deleted or demoted.
- **FR-018**: Registration, sign-in, session restoration, logout, and role or scope denial MUST provide clear user feedback. Persistence failures MUST be reported without success-shaped messages or silent data loss.
- **FR-019**: Account and session data MUST remain local to the current browser and MUST NOT be synchronized to a remote service in this feature.

### Key Entities

- **Account**: A registered identity with a unique normalized email, display name, role, credential verifier, and link to one Team Members record.
- **Authenticated Session**: The current browser's signed-in state and associated account identity; it is invalidated on logout or linked-account deletion.
- **Team Members Record**: The existing TeamFlow person record linked to an account by normalized email and retaining its stable member ID for project and task relationships.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In all registration tests, valid details create exactly one account and exactly one linked Team Members record; invalid details create neither.
- **SC-002**: The first account is always Admin and later self-registered accounts are Team Members; normalized emails are unique within each entity type, except for each account's one linked member record.
- **SC-003**: In every signed-out test, zero protected application content is reachable through navigation, direct URLs, reload, or browser back.
- **SC-004**: For each of the three roles, every allowed action in the permission rules succeeds and every denied action leaves saved data unchanged.
- **SC-005**: Every invalid registration and failed sign-in produces visible, understandable feedback in the same interaction; failed sign-in never reveals whether an email is registered.
- **SC-006**: A first-time user can complete registration and reach the dashboard in two minutes or less using the standard registration flow.
- **SC-007**: A signed-in user remains signed in after reload and is returned to the login screen immediately after logout or linked-account removal.

## Assumptions

- Registration remains open after the first Admin account is created; later registrations default to Team Member without invitation or approval.
- Email addresses are normalized by trimming surrounding whitespace and treating letters case-insensitively. Names are trimmed and must not be blank.
- An existing single Team Members record with a matching email is reused, and its name and role are synchronized with the account. The stable member ID and existing project/task references are preserved.
- An Admin may later promote or demote accounts among Admin, Project Manager, and Team Member. At least one Admin must remain.
- Sessions persist across reloads in the same browser until logout or account removal. Account recovery and password reset are outside this feature.
- Authentication data is local to one browser and is not shared across devices. Email syntax is checked, but mailbox ownership is not verified; anyone with access to that browser can register, inspect, or modify local accounts and data. This feature is for learning only, is not real security, and MUST NOT be used to protect sensitive information.
- No remote account service, single sign-on, multi-factor authentication, invitation workflow, or self-service password recovery is included.

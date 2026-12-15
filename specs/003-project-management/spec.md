# Feature Specification: Project Management

**Feature Branch**: `003-project-management`

**Created**: 2026-12-14

**Status**: Draft

**Input**: User description: "Add Project Management. Replace the Projects placeholder with a project list and a form to add, edit and delete projects. Fields: name (required, unique), description, start date, deadline (not before start date), status (Planned, Active, On Hold, Completed), project manager and members chosen from Team Members. Include search, a status filter and delete confirmation. Show real project counts and recent projects on the dashboard. Define what happens when an assigned member is deleted. Save data in LocalStorage."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create a project (Priority: P1)

As a project manager or administrator, I can create a project with a unique name, dates, status,
manager, and assigned team members so that work can be organized and represented consistently.

**Why this priority**: Project creation establishes the records that drive project views and
dashboard metrics.

**Independent Test**: Open Projects, submit a valid project, and verify it appears in the list,
persists after reload, and updates project counts.

**Acceptance Scenarios**:

1. **Given** the project form is open, **When** valid required and optional values are submitted,
   **Then** the project is saved and appears in the project list with a success message.
2. **Given** the project name is missing or duplicates another project, **When** the form is
   submitted, **Then** the project is rejected and a field-specific error explains the issue.
3. **Given** a deadline is earlier than the start date, **When** the form is submitted,
   **Then** the project is rejected and the deadline field identifies the date conflict.

---

### User Story 2 - Maintain project records (Priority: P1)

As a project manager or administrator, I can edit or delete projects so that project information
and status remain accurate.

**Why this priority**: Maintenance keeps project data trustworthy and is required for a complete
project-management workflow.

**Independent Test**: Edit a project with valid and invalid values, confirm deletion and
cancellation behavior, and reload to verify persisted results.

**Acceptance Scenarios**:

1. **Given** an existing project is selected for editing, **When** valid changes are submitted,
   **Then** the project is updated and a success message is displayed.
2. **Given** an edit changes the name to another project's name or places the deadline before the
   start date, **When** the form is submitted, **Then** the edit is rejected with clear errors.
3. **Given** deletion is requested, **When** the user confirms, **Then** the project is removed,
   project counts update, and a success message appears.
4. **Given** deletion is requested, **When** the user cancels, **Then** the project remains
   unchanged.

---

### User Story 3 - Find projects (Priority: P2)

As a project manager or team member, I can search projects and filter by status so that I can
quickly locate relevant work.

**Why this priority**: Search and filtering keep the project list usable as the number of projects
grows.

**Independent Test**: Create projects in multiple statuses and verify combined search and status
filter results.

**Acceptance Scenarios**:

1. **Given** projects are available, **When** text is entered in search,
   **Then** projects with a matching name or description are displayed.
2. **Given** a status filter is selected, **When** the list updates,
   **Then** only projects with the selected status are displayed.
3. **Given** search and status filters are combined and no project matches,
   **Then** a clear no-matching-projects state is displayed.

---

### User Story 4 - Reflect project state on the dashboard (Priority: P1)

As a dashboard user, I can see real project counts and recently updated projects so that the
dashboard reflects current project activity.

**Why this priority**: Dashboard project information must stop representing sample data and track
the saved project directory.

**Independent Test**: Add, edit, delete, and reorder projects, then verify dashboard counts and
recent-project entries match the saved data.

**Acceptance Scenarios**:

1. **Given** saved projects exist, **When** the dashboard loads,
   **Then** the total project count and status counts reflect the saved projects.
2. **Given** projects have been created or updated, **When** the dashboard displays recent projects,
   **Then** up to five projects are shown ordered by most recently updated, with name and status.
3. **Given** no projects are saved, **When** the dashboard loads,
   **Then** real counts show zero and recent projects show a clear empty state.

---

### User Story 5 - Reconcile member assignments (Priority: P1)

As a project manager, I can understand and accept the result when a team member is deleted so
that projects no longer retain stale assignments.

**Why this priority**: Deleted Team Members must not leave broken project references or silently
incorrect project manager assignments.

**Independent Test**: Delete a team member who is an assigned project member and separately delete
a project manager, then verify each project is reconciled.

**Acceptance Scenarios**:

1. **Given** a member is deleted and that member is assigned to projects,
   **When** deletion is confirmed,
   **Then** the member is removed automatically from every affected project member list.
2. **Given** a member is deleted and that member is selected as a project's project manager,
   **When** deletion is confirmed,
   **Then** the project manager field becomes empty for every affected project.
3. **Given** Team Members deletion succeeds, **When** project assignments are reconciled,
   **Then** saved projects remain available and a warning identifies that assignments were cleaned
   up.

---

### Edge Cases

- What happens when a project name contains extra whitespace: boundary whitespace is ignored and
  a whitespace-only name is rejected.
- How does project name uniqueness handle capitalization: uniqueness is case-insensitive.
- What happens when description text is very long: the project form and list remain readable
  without breaking responsive layouts.
- What happens when start date or deadline is missing: start date and deadline may remain unset
  unless a future requirement makes them mandatory.
- How does the system handle a deadline with no start date: the deadline is allowed only as an
  independent date and is not compared to a missing start date.
- What happens when saved project data is malformed or unavailable: no false projects are
  displayed and a clear recovery or storage error is shown.
- What happens when a project manager is assigned a member who is later deleted: the project
  manager field is cleared for that project.
- What happens when every project is deleted: dashboard project counts show zero and recent
  projects show an empty state.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST replace the Projects placeholder with a project management view.
- **FR-002**: The system MUST provide a project list showing name, status, start date, deadline,
  project manager, and assigned members.
- **FR-003**: The system MUST provide a form for adding a project.
- **FR-004**: The system MUST provide an editing flow for an existing project.
- **FR-005**: The system MUST provide deletion for an existing project.
- **FR-006**: Project name MUST be required and unique among saved projects.
- **FR-007**: Project name uniqueness MUST be case-insensitive and ignore boundary whitespace.
- **FR-008**: Project description MUST be optional.
- **FR-009**: Start date and deadline MUST be represented as dates.
- **FR-010**: When both start date and deadline are provided, deadline MUST NOT be earlier than
  start date.
- **FR-011**: Project status MUST accept only Planned, Active, On Hold, or Completed.
- **FR-012**: Project manager MUST be selectable only from the saved Team Members list.
- **FR-013**: Assigned members MUST be selectable only from the saved Team Members list.
- **FR-014**: The system MUST allow a project to have no project manager or no assigned members.
- **FR-015**: The system MUST provide search across project name and description.
- **FR-016**: The system MUST provide a status filter covering all statuses and an all-statuses
  option.
- **FR-017**: The system MUST require an explicit confirmation before deleting a project.
- **FR-018**: The system MUST show success, validation, and persistence error messages.
- **FR-019**: The system MUST save, load, and update projects in browser local persistence.
- **FR-020**: When a saved member is deleted, the system MUST remove that member ID from every
  project's assigned-member list.
- **FR-021**: When a saved member who is a project manager is deleted, the system MUST clear that
  member ID from every affected project.
- **FR-022**: After assigned-member cleanup, the system MUST remain able to show project records
  and MUST inform the user that assignments were reconciled.
- **FR-023**: The dashboard MUST show real total and status project counts derived from saved
  projects.
- **FR-024**: The dashboard MUST show up to five recently updated projects ordered from newest to
  oldest, with project name and status.
- **FR-025**: The dashboard MUST show zero real counts and an empty recent-project state when no
  projects are saved.
- **FR-026**: The system MUST keep project management responsive on desktop and narrow mobile
  layouts.

### Key Entities *(include if feature involves data)*

- **Project**: A directory record containing a stable identifier, unique name, optional
  description, optional start date, optional deadline, one approved status, project manager ID,
  assigned member IDs, and last-updated timestamp.
- **Project Search State**: Temporary text used to match project names or descriptions.
- **Project Status Filter**: Temporary selection for all statuses or one approved status.
- **Member Reference**: A reference from a project to a saved Team Member ID.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100 percent of valid add, edit, and delete project operations persist and remain
  available after reopening the application.
- **SC-002**: 100 percent of duplicate project names, invalid required fields, and deadline-before-
  start-date submissions are rejected before a project is changed.
- **SC-003**: 100 percent of dashboard project counts and recent-project entries match saved
  project records at each dashboard load.
- **SC-004**: Search and status filtering return the correct project set in at least 95 percent of
  representative test cases.
- **SC-005**: 100 percent of member deletion reconciliations remove stale project member and
  project-manager references.
- **SC-006**: 100 percent of project deletion attempts require explicit confirmation before
  removal.
- **SC-007**: 100 percent of empty-list, no-search-match, success, validation-error, and storage-
  error states are visually distinct and understandable.

## Assumptions

- Project Manager and member selections use Team Member IDs from the existing Team Management
  module.
- Search is case-insensitive substring matching across project name and description.
- Recent projects are the five projects with the newest last-updated timestamps.
- Project counts include all saved projects and separate counts for each approved status.
- Start date and deadline are optional unless both are provided.
- Assigned-member deletion automatically cleans project references rather than deleting projects.
- Project Manager deletion clears the project manager field rather than choosing a replacement.

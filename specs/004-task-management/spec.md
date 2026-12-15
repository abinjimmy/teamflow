# Feature Specification: Task Management

**Feature Branch**: `004-task-management`

**Created**: 2026-12-14

**Status**: Draft

**Input**: User description: "Add Task Management. Replace the Tasks placeholder with a task list and a form to add, edit and delete tasks. Fields: title (required), description, project (required), assignee (only members of that project), priority (Low, Medium, High), deadline (not after the project deadline), status. Status moves To Do, In Progress, Review, Done, and Review can return to In Progress. Highlight overdue tasks. Include search and filters by project, assignee and status. Show real task counts and recent activity on the dashboard. Define what happens when a project or member is deleted. Save data in LocalStorage."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create and maintain tasks (Priority: P1)

As a project manager or assigned team member, I can add, edit, and delete tasks that belong to a
project so that work is planned and maintained clearly.

**Why this priority**: Creating and maintaining tasks is the primary value of Task Management and
enables status tracking and assignment.

**Independent Test**: Create valid and invalid tasks, edit and delete them, then reload the
application and verify only confirmed persisted changes remain.

**Acceptance Scenarios**:

1. **Given** the task form is open, **When** a title, project, valid assignee, priority, status,
   and deadline are submitted, **Then** the task is saved and appears in the task list.
2. **Given** a required title or project is missing, **When** the form is submitted,
   **Then** the task is rejected and field-specific errors explain what to correct.
3. **Given** a selected assignee is not assigned to the selected project,
   **When** the form is submitted, **Then** the assignee is rejected.
4. **Given** a task deadline is after the project deadline, **When** the form is submitted,
   **Then** the task is rejected and a clear deadline error is shown.
5. **Given** an existing task is selected for editing, **When** valid changes are submitted,
   **Then** the task is updated and a success message is displayed.
6. **Given** deletion is requested, **When** the user confirms, **Then** the task is removed and
   task counts update.
7. **Given** deletion is requested, **When** the user cancels, **Then** the task remains unchanged.

---

### User Story 2 - Move task status through the workflow (Priority: P1)

As a project manager or assigned team member, I can move tasks through the approved status
workflow so that progress is represented consistently.

**Why this priority**: Status control prevents invalid task transitions and makes progress
traceable.

**Independent Test**: Move one task through every allowed status and attempt disallowed transitions.

**Acceptance Scenarios**:

1. **Given** a task is To Do, **When** it moves forward, **Then** it may move only to In Progress.
2. **Given** a task is In Progress, **When** its status changes, **Then** it may move to Review.
3. **Given** a task is Review, **When** status changes, **Then** it may move only to Done or return
   to In Progress.
4. **Given** a task is Done, **When** status change is attempted, **Then** no direct backward or
   forward transition is allowed.
5. **Given** a status change is accepted, **When** it is saved, **Then** the task status and activity
   history are updated.

---

### User Story 3 - Find and prioritize tasks (Priority: P2)

As a project manager or team member, I can search tasks and filter by project, assignee, and status
so that I can locate relevant work.

**Why this priority**: Search and filters make the task list usable as task volume grows.

**Independent Test**: Create tasks across projects and statuses, then combine search and all three
filters.

**Acceptance Scenarios**:

1. **Given** tasks are available, **When** text is entered in search,
   **Then** tasks with a matching title or description are displayed.
2. **Given** a project filter is selected, **When** the list updates,
   **Then** only tasks belonging to that project are displayed.
3. **Given** an assignee filter is selected, **When** the list updates,
   **Then** only tasks assigned to that member are displayed.
4. **Given** a status filter is selected, **When** the list updates,
   **Then** only tasks in that status are displayed.
5. **Given** combined filters produce no matches, **When** the list updates,
   **Then** a clear no-matching-tasks state is displayed.

---

### User Story 4 - Highlight overdue work (Priority: P1)

As a project manager or assignee, I can identify overdue tasks so that deadlines receive attention.

**Why this priority**: Deadline visibility helps users prioritize incomplete work and avoid missed
deliverables.

**Independent Test**: Create past-due tasks in incomplete statuses and a past-due Done task, then
verify only incomplete overdue tasks are highlighted.

**Acceptance Scenarios**:

1. **Given** a task deadline is before the current date and its status is not Done,
   **When** the task list is displayed, **Then** the task is visually highlighted as overdue.
2. **Given** a task is Done, **When** its deadline is past,
   **Then** the task is not highlighted as overdue.
3. **Given** a task deadline is today or later, **When** the task list is displayed,
   **Then** the task is not highlighted as overdue.

---

### User Story 5 - Show real dashboard task information (Priority: P1)

As a dashboard user, I can see real task counts and recent activity so that the dashboard reflects
current work.

**Why this priority**: Dashboard task data must not remain sample information after tasks are added.

**Independent Test**: Create, update, and delete tasks, then verify dashboard task counts and
recent activity match saved task records.

**Acceptance Scenarios**:

1. **Given** saved tasks exist, **When** the dashboard loads,
   **Then** total and per-status task counts reflect saved tasks.
2. **Given** tasks or status moves change saved activity, **When** the dashboard displays recent
   activity, **Then** up to five recent task activities are shown newest first.
3. **Given** no tasks exist, **When** the dashboard loads,
   **Then** task counts show zero and recent activity shows a clear empty state.

---

### User Story 6 - Reconcile deleted projects and members (Priority: P1)

As a project manager, I can keep task data valid when projects or members are deleted.

**Why this priority**: Cross-module deletion must not leave tasks that reference removed projects
or members.

**Independent Test**: Delete a project with tasks and delete a member assigned to tasks, then
verify the reconciliation behavior.

**Acceptance Scenarios**:

1. **Given** a project is deleted, **When** deletion is confirmed,
   **Then** all tasks belonging to that project are deleted and one recent activity record
   explains that the project and its tasks were removed.
2. **Given** a member is deleted, **When** the deletion is confirmed,
   **Then** that member is cleared from every affected task assignee field.
3. **Given** project or member reconciliation is complete, **When** saved tasks are loaded,
   **Then** no task references a deleted project or member.

---

### Edge Cases

- What happens when a project deadline is removed or changed after a task deadline exists: task
  deadlines later than the new project deadline are invalid and must be corrected before saving.
- What happens when a project is deleted: the project and all of its tasks are removed together.
- What happens when a member is deleted: task assignees become empty rather than retaining stale
  member IDs.
- What happens when a member is no longer assigned to the selected project: that member cannot be
  selected as an assignee.
- What happens when a task deadline is missing: the task remains undated and is not overdue.
- What happens when saved task data is malformed: invalid tasks are not displayed and a recovery
  or storage error is shown.
- What happens when search and filters combine with no matches: a no-matching-tasks state appears.
- What happens when a task is moved to Done: no backward transitions are allowed by the workflow.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST replace the Tasks placeholder with a task management view.
- **FR-002**: The system MUST provide a task list with title, description, project, assignee,
  priority, deadline, and status.
- **FR-003**: The system MUST provide a form for adding a task.
- **FR-004**: The system MUST provide an editing flow for an existing task.
- **FR-005**: The system MUST provide deletion for an existing task.
- **FR-006**: The task title MUST be required.
- **FR-007**: The task project field MUST be required and reference an existing saved project.
- **FR-008**: The task assignee MUST be optional and MUST reference a member assigned to the task's
  project.
- **FR-009**: Task priority MUST accept only Low, Medium, or High.
- **FR-010**: Task status MUST accept only To Do, In Progress, Review, or Done.
- **FR-011**: A task deadline MUST be no later than the selected project's deadline when both are
  provided.
- **FR-012**: The system MUST permit no deadline when a project has no deadline or the task is
  intentionally undated.
- **FR-013**: Task transitions MUST follow To Do to In Progress, In Progress to Review, Review to
  Done or In Progress, and no transitions out of Done.
- **FR-014**: The system MUST save task status-change and mutation activity history.
- **FR-015**: The system MUST highlight tasks as overdue only when the deadline is before today
  and status is not Done.
- **FR-016**: The system MUST provide search across task title and description.
- **FR-017**: The system MUST provide project, assignee, and status filters.
- **FR-018**: The system MUST require explicit confirmation before deleting a task.
- **FR-019**: The system MUST save, load, and update tasks in browser local persistence.
- **FR-020**: When a project is deleted, the system MUST delete all tasks belonging to that project.
- **FR-021**: When a project is deleted, the system MUST create or preserve recent activity
  explaining that project-task cleanup occurred.
- **FR-022**: When a member is deleted, the system MUST clear that member ID from every task
  assignee field.
- **FR-023**: The system MUST prevent stale project or member references after reconciliation.
- **FR-024**: The dashboard MUST show real total and per-status task counts derived from saved tasks.
- **FR-025**: The dashboard MUST show up to five recent task activities ordered newest first.
- **FR-026**: The dashboard MUST show zero task counts and an empty activity state when no tasks
  or task activities exist.
- **FR-027**: The system MUST keep Task Management responsive on desktop and narrow mobile layouts.

### Key Entities *(include if feature involves data)*

- **Task**: A work record containing ID, title, optional description, project ID, optional assignee
  member ID, priority, optional deadline, status, created timestamp, updated timestamp.
- **Task Activity**: A history record containing ID, task ID, optional project ID, action type,
  description, and timestamp.
- **Task Search State**: Temporary text used to match task title or description.
- **Task Filters**: Temporary project, assignee, and status selections.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100 percent of valid add, edit, status change, and delete operations persist after
  reopening the application.
- **SC-002**: 100 percent of invalid project, assignee, deadline, priority, and status submissions
  are rejected before task records change.
- **SC-003**: 100 percent of overdue indicators are limited to incomplete tasks with deadlines
  before today.
- **SC-004**: 100 percent of dashboard task counts and recent activity match saved task data at
  each dashboard load.
- **SC-005**: Project deletion removes 100 percent of tasks in that project and adds project-task
  cleanup activity.
- **SC-006**: Member deletion clears 100 percent of affected task assignee references.
- **SC-007**: Combined search and project, assignee, and status filters return the correct task set
  in at least 95 percent of representative test cases.

## Assumptions

- Project and member selections use IDs from their existing saved modules.
- An assignee may be unassigned; when assigned, the member must belong to the selected project's
  assigned-member or project-manager membership set.
- A task deadline is optional; when provided it must not be later than the project deadline.
- Overdue means deadline date is before today's local date and status is not Done.
- Done tasks have no allowed backward or forward status transitions.
- Recent activity is derived from saved task activity records and is not inferred from unrelated
  project or member modules.

# Data Model: Task Management

## Task

Stored as an element of `teamflow.tasks`.

| Field | Type | Required | Rules |
|---|---|---:|---|
| `id` | string | Yes | Stable, non-empty ID; generated for a new task. |
| `title` | string | Yes | Trim whitespace; reject an empty result. |
| `description` | string | No | Trim whitespace; default to an empty string. |
| `projectId` | string | Yes | Must match an existing saved project ID. |
| `assigneeId` | string | No | Empty when unassigned; otherwise an existing member ID in the project's `memberIds` or equal to its `projectManagerId`. |
| `priority` | string | Yes | One of `Low`, `Medium`, `High`. |
| `deadline` | string | No | Empty or a valid `YYYY-MM-DD`; when both task and project deadlines exist, task deadline must be no later. |
| `status` | string | Yes | One of `To Do`, `In Progress`, `Review`, `Done`. New task default: `To Do`. |
| `createdAt` | string | Yes | ISO timestamp set when the record is created and retained on edit. |
| `updatedAt` | string | Yes | ISO timestamp set on each successful task update. |

### Relationships

- Each task belongs to exactly one existing project via `projectId`.
- A task may have no assignee. When assigned, `assigneeId` must refer to a current member
  assigned to that project or its project manager.
- Project and member IDs are the stable IDs already used by the existing modules; names are
  resolved at render time and are not copied into task records.
- Project deletion removes every task with that `projectId`.
- Member deletion clears the member from `assigneeId` on every affected task. Removing a member
  from a project's member/manager assignments does the same for tasks in that project.
- Shortening a project deadline below any task deadline is rejected until the offending task
  deadlines are corrected.

### Status transitions

| Current status | Allowed next status |
|---|---|
| `To Do` | `In Progress` |
| `In Progress` | `Review` |
| `Review` | `In Progress`, `Done` |
| `Done` | None |

An unchanged status is valid during an edit. Non-status fields remain editable for a Done task.
Creation validates the status enum; its initial status defaults to `To Do`.

### Overdue derivation

Overdue is derived, not stored: `deadline` is non-empty, the validated date is before the current
local `YYYY-MM-DD`, and status is not `Done`. Deadline today, future deadlines, undated tasks, and
Done tasks are not overdue.

## Task Activity

Stored as an element of `teamflow.task-activities`.

| Field | Type | Required | Rules |
|---|---|---:|---|
| `id` | string | Yes | Stable, non-empty activity ID. |
| `taskId` | string | No | Historical task ID; may remain after the task is deleted. Omitted for project-level cleanup activity. |
| `projectId` | string | No | Historical project ID; may remain after project deletion. |
| `action` | string | Yes | `task_created`, `task_updated`, `status_changed`, `task_deleted`, `assignee_cleared`, or `project_tasks_deleted`. |
| `description` | string | Yes | Non-empty human-readable description for dashboard history. |
| `timestamp` | string | Yes | Valid ISO timestamp; dashboard orders newest first. |

Create, edit, status change, deletion, and assignment clearing each record a successful
task-related activity. Deleting a project records one activity with the number of tasks removed,
including zero; individual cascaded tasks do not each create a separate deletion event. Keep
history records after deleting their referenced tasks/projects.

## Transient View State

Search text and project, assignee, and status filter selections are in-memory UI state only.
They are not persisted. A task matches when it satisfies the text query against title or
description and every selected filter. No matches show a distinct no-results message; no saved
tasks show the empty-list message.

## Dashboard Derivations

- Task summary is computed from valid saved tasks at each dashboard render: total and counts for
  `To Do`, `In Progress`, `Review`, and `Done`. Empty storage renders all five counts as zero.
- Recent task activity is normalized, sorted by timestamp descending, and limited to five. Empty
  activity storage renders a clear empty state.
- Dashboard count and activity content are derived from task storage, not sample task/activity
  data.

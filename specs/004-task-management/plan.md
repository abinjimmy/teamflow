# Implementation Plan: Task Management

**Branch**: `004-task-management` | **Date**: 2026-12-14 | **Spec**: [spec.md](./spec.md)

## Summary

Replace the Tasks placeholder with a responsive task-management view backed by the existing
LocalStorage helpers. Add a task domain module for validation, transitions, filtering, overdue
status, dashboard summaries, and project/member reconciliation; keep DOM rendering and user
feedback in the UI module. Use saved project and member IDs, persist task activity, and derive
dashboard counts and recent activity from those records.

## Technical Context

**Language/Version**: HTML5, CSS3, Vanilla JavaScript using browser ES modules
**Primary Dependencies**: None; use existing browser APIs and Node.js built-in test runner
**Storage**: Browser LocalStorage through `js/services/storage.js`
**Testing**: `npm test` (Node `node:test` data and UI tests); manual browser verification per
  [quickstart.md](./quickstart.md)
**Target Platform**: Modern desktop and mobile browsers
**Project Type**: Static web application
**Performance Goals**: Render and filter the locally saved task list interactively for the
  project's initial single-browser use; no numeric latency target is specified.
**Constraints**: No framework, backend, authentication, or new runtime dependency. Preserve
  existing navigation, UI conventions, and member/project storage formats.
**Scale/Scope**: One task view, task domain and persistence integration, dashboard summaries and
  activity, project/member deletion reconciliation, focused tests and manual scenarios.

## Constitution Check

| Principle / gate | Status | Design evidence |
|---|---|---|
| Separate HTML, CSS, and JavaScript | PASS | Reuse `index.html`; add behavior in JS modules and styling in existing CSS files. |
| Modular JS and business/UI separation | PASS | Put task rules in `task-domain.js`; keep DOM and feedback in `tasks.js`. |
| Centralized LocalStorage | PASS | Read and write through `storage.js`; add a task-focused service only for coordinated multi-key changes. |
| Validate data and enforce assignments/transitions | PASS | Validate IDs, enums, dates, and legal status transitions before persisting. |
| Requirement-first, testable delivery | PASS | Tests cover domain rules, persistence, view behavior, dashboard, and reconciliation. |
| Approved technology constraints | PASS | HTML, CSS, Vanilla JS, LocalStorage; no frameworks or new dependencies. |
| Responsive/accessibility and clear feedback | PASS | Reuse accessible forms, messages, and responsive list styles; verify keyboard/mobile behavior. |

No constitution violations or unresolved requirement questions remain. Per user decision, removing a
member from a project's membership or manager assignment will clear that member's assignee ID from
tasks in that project and record the affected task updates.

## Architecture and Integration

- Keep the existing single-page shell, sidebar navigation, and `#main-content` rendering model.
- Route the existing `tasks` destination in `js/app.js` to `renderTasks`; retain the existing
  placeholder behavior for Reports and Settings.
- Add `js/modules/task-domain.js` for task/activity normalization, validation, transition checks,
  search/filters, overdue calculation, summaries, and pure reconciliation results.
- Add `js/modules/tasks.js` for the task list, accessible add/edit form, explicit delete
  confirmation, inline validation, success/error messages, and storage load/save calls.
- Add `js/services/task-storage.js` for task-specific LocalStorage keys and coordinated
  project/member cleanup. Reuse `loadArray` and `saveArray` from `js/services/storage.js`; do not
  access LocalStorage directly from domain logic.
- Integrate task cleanup with existing project deletion and member deletion flows in
  `js/modules/projects.js` and `js/modules/team-members.js`. Project membership/manager edits must
  also clear assignments that are no longer eligible.
- Keep each related mutation in one task-storage service operation: project deletion coordinates
  the project, task, and activity arrays; member deletion coordinates member, project, task, and
  activity arrays; project membership/deadline edits coordinate the project and any affected task
  and activity arrays. The calling UI updates its in-memory state and reports success only after
  the service confirms every required write.
- Update `js/modules/dashboard.js` to load and normalize saved tasks and activities, render zero
  and per-status counts from stored tasks, and show up to five newest saved task activities.
  Remove the dashboard's sample task summaries and sample recent activities as sources for these
  task-specific regions; retain unrelated sample data used by other foundation UI.
- Add task-specific styles to `css/components.css` and narrow-screen behavior to
  `css/responsive.css`, following the existing member/project UI patterns.
- Keep the persisted task and activity arrays in separate keys:
  `teamflow.tasks` and `teamflow.task-activities`.
- Changes across multiple keys are prepared and validated before writes. Since LocalStorage has
  no multi-key transaction, the storage service will save the coordinated changes synchronously,
  restore already-written snapshots if a later write fails, and surface both the write and any
  rollback failure rather than reporting success. Task-level mutations update task and activity
  arrays together using the same compensating-write behavior.

### Task rules

- A task requires a non-empty trimmed title and an existing project ID. Description is optional.
- Assignee is optional. A non-empty assignee ID must refer to an existing member whose ID is in
  the project's `memberIds` or equals its `projectManagerId`.
- Priority accepts only `Low`, `Medium`, or `High`. Status accepts only `To Do`, `In Progress`,
  `Review`, or `Done`. New tasks default to `To Do`; the form may select any valid initial status.
- An optional task deadline uses the date input's `YYYY-MM-DD` value and cannot exceed a
  non-empty project deadline. If a project deadline is shortened, block saving that project
  until its affected tasks' deadlines have been corrected.
- Transitions on an existing task are limited to `To Do` → `In Progress`, `In Progress` →
  `Review`, `Review` → `In Progress` or `Done`; `Done` has no outgoing transition. Editing
  non-status fields on a Done task remains allowed.
- A task is overdue when its deadline string is before the current local `YYYY-MM-DD` and its
  status is not `Done`. An absent deadline is never overdue.
- Record one activity for each successful task create, edit, status change, delete, or
  assignment-clearing reconciliation. Project deletion creates one cleanup activity describing
  the number of tasks removed, including when that number is zero. Keep activity records after a
  task is deleted; the activity's task/project IDs are historical references, not live foreign
  keys.

## Testing Strategy

- Add pure domain tests for required fields, project/member ID validation, project-manager
  eligibility, priority/status enums, date boundaries, legal and illegal transitions, local-date
  overdue cases, filters, and status counts.
- Add persistence tests using a controlled Storage-compatible test double for loading malformed
  records, successful saves, failed writes, and rollback outcomes.
- Add focused UI tests for navigation to Tasks, create/edit/delete confirmation, search and
  combined filters, feedback and empty states, and overdue presentation.
- Add integration tests for project deletion, member deletion, project membership changes,
  project-deadline shortening, and live dashboard counts/activity.
- Run `npm test` after implementation; complete browser-level checks in
  [quickstart.md](./quickstart.md), including reload persistence and responsive/keyboard review.

## Project Structure

### Documentation (this feature)

```text
specs/004-task-management/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklists/
│   └── requirements.md
└── tasks.md                 # Created by /speckit-tasks
```

No `contracts/` directory is needed: the feature adds no external API or system boundary; its
user-facing behavior is specified and validated in the feature spec and quickstart.

### Source Code

```text
index.html
css/
├── components.css
└── responsive.css
js/
├── app.js
├── modules/
│   ├── dashboard.js
│   ├── project-domain.js
│   ├── projects.js
│   ├── task-domain.js
│   ├── tasks.js
│   ├── team-member-domain.js
│   └── team-members.js
└── services/
    ├── storage.js
    └── task-storage.js
tests/
├── data/
│   ├── task-domain.test.js
│   └── task-storage.test.js
└── ui/
    ├── dashboard-tasks.test.js
    └── tasks.test.js
```

Existing project and member test files will be extended for the relevant reconciliation
integrations.

**Structure Decision**: Extend the existing single-project static web application. Keep domain
rules in modules, shared persistence helpers in services, and test files under existing data/UI
directories. No new framework, page, or dependency is required.

## Complexity Tracking

No constitution violations. Coordinated LocalStorage writes are required only to keep task,
activity, project, and member references consistent; the implementation will reuse the existing
storage API and use compensation rather than introduce a database or framework.

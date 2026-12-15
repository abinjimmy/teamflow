# Quickstart: Task Management

## Prerequisites

- Existing TeamFlow static web app, with the Team Members and Projects modules available.
- Browser LocalStorage enabled.
- A static HTTP server or the project's existing browser preview workflow; JavaScript modules
  should be loaded from an HTTP origin.
- Node.js and npm for the existing automated test suite.

## Automated Tests

From the project root, run:

```powershell
npm test
```

Expected: all existing and Task Management tests pass.

## Seed Related Records

1. Open Team Members and create at least two members, including one project manager.
2. Open Projects and create two projects with different assigned members and project deadlines.
3. Ensure one project has a deadline and another has no deadline.

## Create, Edit, and Delete Tasks

1. Open Tasks and confirm the empty-list message when no task records exist.
2. Submit without a title and without a project; verify field-specific errors and no saved task.
3. Select a project and attempt an assignee not assigned to it; verify rejection.
4. Enter a task deadline later than the project's deadline; verify rejection.
5. Add valid tasks across projects, priorities, and statuses; confirm success feedback and list
   details.
6. Edit a task and confirm its content and `updatedAt` change while `createdAt` remains stable.
7. Request task deletion and cancel; confirm the task remains. Confirm another deletion and
   verify it is removed.
8. Reload the page and confirm saved task and activity records remain.

## Workflow, Search, and Overdue

1. Create a To Do task and move it through In Progress and Review to Done.
2. Verify Review can return to In Progress and can move to Done.
3. Attempt To Do → Review, In Progress → Done, and any transition out of Done; confirm each is
   rejected. Confirm other fields can still be edited on Done tasks.
4. Add tasks due before today, today, and in the future, including a past-due Done task.
5. Confirm only past-due non-Done tasks are highlighted.
6. Search by title and description. Combine project, assignee, and status filters; verify the
   result set and the no-matching-tasks state.

## Reconciliation

1. Assign a member to a task, then delete the member. Confirm all affected task assignees are
   cleared and the tasks remain.
2. Assign a member to a project and to one of its tasks, then remove that member from the
   project's member/manager assignments. Confirm the affected task becomes unassigned.
3. Set a project deadline earlier than an existing task deadline. Confirm the project edit is
   blocked until the task deadline is corrected; then save both changes.
4. Delete a project with several tasks. Confirm its tasks are removed, other projects' tasks
   remain, and one cleanup activity explains how many tasks were removed.
5. Inspect saved records or reload the UI; confirm no task references a deleted project/member.
6. Simulate a LocalStorage write failure in tests or browser developer tools. Confirm the user
   sees an error, success is not reported, and any failed rollback is surfaced explicitly.

## Dashboard

1. Return to Dashboard after creating tasks in each status; confirm total and per-status counts.
2. Change a task status and confirm counts update on the next dashboard render.
3. Create more than five task activities; confirm the five newest are shown first.
4. Delete all tasks or clear task storage; confirm zero counts and an empty recent-activity state.

## Responsive and Accessibility

1. Repeat the Tasks flows at desktop, tablet, and narrow mobile widths.
2. Confirm list fields, controls, form, confirmation, errors, and empty states fit without
   horizontal clipping.
3. Use keyboard-only navigation to open the form, submit, cancel, edit, filter, and confirm or
   cancel deletion. Verify visible focus and that feedback is announced through its status or
   alert region.

## References

- Requirements and acceptance scenarios: [spec.md](./spec.md)
- Entity and relationship rules: [data-model.md](./data-model.md)
- Architecture and test strategy: [plan.md](./plan.md)

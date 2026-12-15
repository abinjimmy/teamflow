# Quickstart: Project Management

## Prerequisites

- Existing TeamFlow application
- Existing Team Members data
- Browser LocalStorage enabled
- Existing static-server workflow

## Add a Project

1. Open Projects.
2. Submit an empty form and verify name and other required field errors.
3. Enter a duplicate existing project name and verify it is rejected.
4. Enter a deadline before the start date and verify the date error.
5. Choose a project manager and assigned members from Team Members.
6. Save a valid project and confirm success feedback.
7. Reload and confirm the project remains available.

## Edit and Delete

1. Edit an existing project and change name, status, dates, or member assignments.
2. Confirm valid edits persist and refresh `updatedAt`.
3. Attempt invalid duplicate-name or date values and confirm unsaved form values remain visible.
4. Request deletion and cancel it; verify the project remains.
5. Confirm deletion and verify project counts and recent projects update.

## Search and Filter

1. Search by project name.
2. Search by description text.
3. Select each status filter and confirm the correct set appears.
4. Combine search and status filters.
5. Verify no-match state appears when no project matches.

## Dashboard

1. Add projects in Planned, Active, On Hold, and Completed statuses.
2. Confirm total and status counts match saved projects.
3. Update several projects and confirm recent projects show the five newest updates.
4. Delete every project and confirm counts become zero and recent projects show empty state.

## Member Deletion Reconciliation

1. Assign a Team Member as a project member and as a project manager.
2. Delete that member from Team Members.
3. Confirm the member is removed from every project member list.
4. Confirm every affected project manager field becomes empty.
5. Confirm projects remain saved and a reconciliation warning is visible.

## Malformed and Storage States

1. Test malformed project data and confirm no false project records or counts appear.
2. Test unavailable or full LocalStorage and confirm unsaved form values remain visible.

## Responsive and Keyboard

1. Repeat the project view at desktop, tablet, and narrow mobile widths.
2. Verify project cards/list, form, search/filter, and confirmation controls remain accessible.
3. Verify no horizontal clipping or lost keyboard focus occurs.

## References

- Feature requirements: [spec.md](./spec.md)
- Project entities: [data-model.md](./data-model.md)
- Project UI and reconciliation: [contracts/project-contract.md](./contracts/project-contract.md)

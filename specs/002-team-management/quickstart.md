# Quickstart: Team Management

## Prerequisites

- Existing TeamFlow application
- Modern browser with LocalStorage enabled
- A local static server for JavaScript modules

## Start

Use the project's existing static-server workflow from the repository root, then open the
application URL and select **Team Members** from the sidebar.

## Manual Validation

### Add

1. Submit an empty form and confirm required field errors appear.
2. Enter an invalid email and confirm it is rejected.
3. Add a member with a unique valid email and approved role.
4. Confirm the member appears and a success message is shown.
5. Reload the page and confirm the member remains available.

### Edit

1. Select an existing member and change its name or role.
2. Save valid changes and confirm the list updates.
3. Change the email to a duplicate belonging to another member.
4. Confirm the duplicate edit is rejected and unsaved form content remains visible.
5. Restore or change to a unique email and save successfully.

### Delete

1. Request deletion for a member.
2. Cancel confirmation and confirm the member remains.
3. Request deletion again and confirm it.
4. Confirm the member disappears and a success message appears.

### Search and Filter

1. Enter text that matches a member name.
2. Enter text that matches an email.
3. Combine search with each role filter.
4. Confirm records outside the criteria are hidden.
5. Confirm no-match states are shown for a search that matches no member.

### Empty and Persistence States

1. Delete every member and confirm the empty-list message appears.
2. Add a member after the empty state and confirm normal state resumes.
3. Test malformed storage data and confirm no false records are displayed.
4. Test unavailable or full LocalStorage where possible and confirm unsaved form content remains
   visible with an error message.

### Responsive and Keyboard

1. Repeat the member view at desktop, tablet, and narrow mobile widths.
2. Confirm no horizontal clipping occurs.
3. Confirm form, search, filter, actions, and confirmation controls remain keyboard accessible.
4. Confirm focus returns after closing or completing the form and confirmation state.

## References

- Feature requirements: [spec.md](./spec.md)
- Member entities: [data-model.md](./data-model.md)
- UI behavior: [contracts/team-member-contract.md](./contracts/team-member-contract.md)

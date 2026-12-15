# Project Management UI Contract

## View Contract

The Projects view renders inside the existing `main-content` region and provides:

- Project heading
- Add Project control
- Search input
- Status filter
- Project list
- Add/edit form
- Delete-confirmation state
- Success/error message region
- Empty and no-match states

## Project Record Contract

```text
{
  id: string,
  name: string,
  description: string,
  startDate: string,
  deadline: string,
  status: "Planned" | "Active" | "On Hold" | "Completed",
  projectManagerId: string,
  memberIds: string[],
  updatedAt: string
}
```

## Add/Edit Contract

The form returns normalized project data or field-level errors. Edit preserves `id` and updates
`updatedAt` only after persistence succeeds. Project names are unique after trim and case folding.

## Delete Contract

Deletion requires an explicit confirmation containing the project name and ID. Cancel leaves project
data unchanged. Confirmation removes only that project.

## Member Reference Contract

The project manager and assigned-member controls contain only valid saved member IDs. The UI maps
IDs to names for display. An absent reference is rendered as "Unassigned".

## Member Deletion Reconciliation Contract

After a Team Member is deleted:

- Remove the member ID from every project `memberIds` array.
- Clear `projectManagerId` for every project where it equals the deleted ID.
- Persist reconciled projects.
- Report a reconciliation warning that stale assignments were cleaned up.

## Dashboard Contract

Dashboard project summaries load valid saved projects and derive:

- Total count
- Planned/Active/On Hold/Completed counts
- Up to five recent projects sorted by `updatedAt`

## Search and Filter Contract

Search matches project name or description case-insensitively. Status filtering accepts All or a
single approved status. Search/filter changes do not mutate project records.

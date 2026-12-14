# Team Member UI Contract

## View Contract

The Team Members view renders within the existing application `main-content` region. It provides:

- Page heading
- Add-member control
- Search input
- Role filter
- Member list
- Add/edit form
- Confirmation state
- Success/error message region
- Empty and no-match states

## Member Record Contract

```text
{
  id: string,
  name: string,
  email: string,
  role: "Admin" | "Project Manager" | "Team Member"
}
```

No authentication or credential fields are part of the record.

## Add Contract

Input name, email, and role must pass domain validation. The operation returns field errors or a
success result containing the normalized member.

## Edit Contract

Editing targets a member ID and must preserve that ID. Validation allows the target member to keep
its existing normalized email but rejects any normalized email used by a different member.

## Delete Contract

Deletion requires an explicit confirmation state containing the target member ID and name.
Cancel leaves member data unchanged. Confirmation removes only the selected member.

## Search and Filter Contract

Search matches name or email using case-insensitive substring comparison. The role filter accepts
`All` or one approved role. Search and filtering do not mutate saved member records.

## Persistence Contract

The shared storage service loads an array, saves the complete array, and returns success or
read/write failure. Malformed JSON or malformed records produce a clear UI recovery state.

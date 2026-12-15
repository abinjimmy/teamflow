# Data Model: User Authentication

## Storage Overview

Use the existing LocalStorage service and JSON-array conventions:

| Key | Stored value | Owner |
|---|---|---|
| `teamflow.accounts` | Array of registered account records | Authentication service |
| `teamflow.auth-session` | Empty or one-item array for the current browser session | Authentication service |
| `teamflow.team-members` | Existing array of Team Members records | Existing member module and coordinated member service |
| Existing project/task keys | Existing project, task, and activity arrays | Existing modules; member deletion continues to reconcile references |

All changes involving more than one key use the shared compensating multi-array write helper.
The helper snapshots previous serialized values, restores already-written keys after a later
failure, and reports rollback failures. Account/session arrays are never silently replaced when
their stored JSON is malformed.

## Account

One account represents a registered identity and is linked to exactly one existing or newly
created Team Members record.

| Field | Type | Constraints |
|---|---|---|
| `id` | string | Required, stable unique account ID |
| `name` | string | Required after trimming; synchronized with linked member |
| `email` | string | Required, valid, trimmed and lower-cased; unique among accounts; equals the linked member's normalized email |
| `role` | enum | `Admin`, `Project Manager`, or `Team Member`; synchronized with linked member |
| `memberId` | string | Required stable ID of exactly one Team Members record; unique among accounts |
| `credential` | object | Required verifier metadata; contains no raw password or confirmation |
| `credential.formatVersion` | integer | Required; `1` for the initial format |
| `credential.algorithm` | string | `PBKDF2` |
| `credential.digest` | string | `SHA-256` |
| `credential.iterations` | integer | `600000` for the initial format; reject unsupported or unreasonably large values before derivation |
| `credential.salt` | string | Base64-encoded 16-byte per-account random salt |
| `credential.verifier` | string | Base64-encoded 32-byte derived verifier |
| `createdAt` | string | Required ISO datetime; immutable after account creation |

### Account Validation and Lifecycle

- Registration requires a nonblank trimmed name, valid normalized email, password of at least
  eight Unicode code points, and an exact password-confirmation match. Password text is encoded
  as UTF-8 for derivation, is case-sensitive, and is not trimmed.
- The normalized email must not already belong to an account. Exactly one existing member with
  that email is reused; no match creates a new member; more than one matching member blocks
  registration without changing data.
- The account role is assigned after credential derivation using the latest account list:
  `Admin` if no account exists, otherwise `Team Member`. Registrants cannot choose a role.
- A new salt is generated for every account. The verifier is derived with asynchronous Web Crypto
  PBKDF2-HMAC-SHA-256 and 600,000 iterations. Persist the work factor and algorithm metadata with
  the verifier; never persist the raw password or confirmation.
- A successful registration writes the account, matching member, and authenticated session in
  one coordinated transaction. Failed writes must not show a success state.
- An Admin may change linked account roles through the member role editor. The account and
  member role must be updated together. The final Admin cannot be demoted or deleted.
- A linked member email edit updates both records while preserving `memberId`. Duplicate email
  edits fail without mutation.
- Deleting a linked member removes the account, invalidates a matching active session, removes
  that member from project assignments, clears task assignees, and preserves existing task
  cleanup activity behavior in one coordinated write.

## Authenticated Session

The browser stores zero or one session rows:

| Field | Type | Constraints |
|---|---|---|
| `accountId` | string | Required reference to an existing account |
| `issuedAt` | string | Required ISO datetime |

The session stores no password, verifier, or trusted role copy. On page load and before a
protected operation, resolve the current account and member from storage and confirm their IDs,
normalized emails, names, and roles agree. A missing, malformed, deleted, or inconsistent account
invalidates the session and leaves the application signed out.

The session persists across reloads until logout or linked-account deletion. Logout replaces the
session array with an empty array and immediately removes protected UI. A storage error must be
shown and must not be reported as a successful logout.

## Team Members Record (Existing Entity)

The existing member shape remains `{ id, name, email, role }`, normalized by
`js/modules/team-member-domain.js`.

- `id` remains stable for all existing project, task, manager, and assignee references.
- `email` uses the same normalization and uniqueness rules as accounts. One account and its linked
  member intentionally share one email; duplicates within either entity type are rejected.
- `name` and `role` stay synchronized with the linked account.
- Existing member records without accounts remain valid. They become linked when the matching
  email registers.
- Project and task references continue to use member IDs, not emails.

## Authorization Scope

| Role | Visible data | Allowed operations |
|---|---|---|
| Admin | All projects, tasks, team members, reports, and account roles | Full existing project/task/member operations; role and linked account management; global settings |
| Project Manager | Projects whose `projectManagerId` equals their linked `memberId`; their tasks/reports; names, emails, and roles of associated project members | Create projects as their manager; manage their own projects and tasks; read associated member information; no account/role or global settings changes |
| Team Member | Projects whose `memberIds` include their linked `memberId`; tasks within those projects; own profile and dashboard summary | View project/task information; change status only for tasks assigned to them, following To Do → In Progress → Review → Done, with Review → In Progress allowed; no project/task-detail/member/account/report management |

Navigation visibility and record filtering are UX controls, not security boundaries. Every route
and mutation must also evaluate the role/scope rule. Role is read from the current account, not
from session state.

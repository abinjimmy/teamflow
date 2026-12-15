# User Interface Contract: Authentication

This feature exposes browser UI only. It adds no network endpoint or external service contract.

## Startup and Navigation

- Before a valid session is restored, only the TeamFlow brand, registration/login view, and
  learning-only notice are visible. Dashboard, navigation destinations, notifications, profile,
  and protected data are not rendered.
- If no account exists, show the first-account registration flow and identify that its role will
  be Admin. Otherwise show login with a registration option; self-registration assigns
  Team Member.
- On a valid session, show the app shell with the authenticated name and role. A Logout action
  must be available from the profile panel.
- On logout, invalid session, or linked-account deletion, replace the protected view immediately.
  Browser back or a direct application URL must not restore protected content.
- Unauthorized destinations stay inaccessible and present a clear message. Navigation visibility
  is not the only permission check.

## Registration Form

| Field | Interaction | Validation feedback |
|---|---|---|
| Name | Required text input | Identify a blank name |
| Email | Required email input | Identify malformed, duplicate-account, or ambiguous duplicate-member email |
| Password | Required masked input | State the minimum of eight characters |
| Confirm password | Required masked input | State when values do not match |

Submit is disabled while credential derivation and persistence are in progress. A success message
confirms account creation and navigation to the dashboard. No role selector is shown.

If exactly one Team Members record matches the normalized email, reuse it. If multiple records
match, display a recovery error and change nothing. Never include a password, salt, or verifier in
visible account details or error text.

## Login Form

| Field | Interaction | Validation feedback |
|---|---|---|
| Email | Required email input | Normalize surrounding whitespace and case |
| Password | Required masked input | Compare the exact entered password |

Incorrect credentials use one non-sensitive message for unknown email and wrong password. No
session is created. If Web Crypto is unavailable, show an environment error and do not fall back
to another hash method.

## Role and Scope Contract

| Destination/action | Admin | Project Manager | Team Member |
|---|---|---|---|
| Dashboard | All project/task summaries | Managed-project summaries | Member-project and assigned-work summaries |
| Projects | View/create/edit/delete all | Create as manager; view/edit/delete managed projects | View member projects only |
| Tasks | Full task operations | Full task operations in managed projects | View tasks in member projects; update status on own assigned tasks only |
| Team Members | Full member management and role/account changes | Read-only names/emails/roles for managed-project participants | No roster page; own identity appears in profile |
| Reports | All reports | Managed-project reports | No access |
| Settings | Global settings | No access | No access |
| Notifications | Global notices | Only project-scoped notices; show none until available | Only own-work notices; show none until available |
| Profile/logout | Own profile and logout | Own profile and logout | Own profile and logout |

Denied actions must show an accessible error and leave stored data unchanged. Project and task
views, dashboard summaries, and reports must be filtered before rendering as well as guarded
before writes. Existing sample notifications have no project/member scope, so they must not be
shown to Project Managers or Team Members.

## Accessibility and Failure States

- Every input has a visible label; password fields are masked; forms support keyboard-only use.
- Field errors are associated with their inputs. Form-level errors use an alert region and
  success/state feedback uses a status region.
- While PBKDF2 is running, the submit action is disabled and the user receives progress feedback.
- Unavailable Web Crypto, invalid persisted account/session data, and LocalStorage write/rollback
  failures are explicit errors. No failure may appear as successful registration, sign-in, or
  logout.
- Display a persistent notice: **“Learning demo only—not real security. Accounts and data are
  stored in this browser. Do not use sensitive information.”**

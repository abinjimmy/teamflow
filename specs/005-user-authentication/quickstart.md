# Quickstart: User Authentication

## Important Limitation

This feature is for learning only and is not real security. Accounts, salted verifiers, sessions,
roles, and application data are stored in the browser and can be inspected or modified by someone
with access to that browser profile. Email ownership is not verified. Do not deploy this as
production authentication or use real passwords or sensitive information.

## Prerequisites

- A modern browser with Web Crypto SubtleCrypto available in a secure context.
- Serve the app from `http://localhost`/loopback or HTTPS; plain remote HTTP must fail closed.
- Node.js and npm for the existing test suite.
- Use a fresh browser profile or back up the existing `teamflow.*` values before testing account
  registration. Do not clear unrelated LocalStorage data.

From the project root, start a static server if one is not already available:

```powershell
python -m http.server 4173
```

Open `http://localhost:4173/`. Alternatively, use the existing VS Code static preview workflow.

## Automated Validation

Run the existing suite from the project root:

```powershell
npm test
```

Expected: domain, password verifier, account/session storage, rollback, and authorization tests
pass without adding packages.

## Registration and Member Linking

1. With no authentication accounts, open Register and create the first user using a test-only
   password of at least eight characters. Confirm the account receives Admin and the UI opens
   the Dashboard.
2. Sign out and register a second test user. Confirm its role is Team Member and it has one
   linked Team Members record.
3. Register with a single pre-existing Team Members email and verify the existing member ID is
   reused without a duplicate row. Verify an email matching multiple member rows is rejected
   without changes.
4. Try an empty name, invalid email, duplicate account email with different case, password
   shorter than eight characters, and mismatched confirmation. Confirm field-specific errors and
   no account/member/session changes.
5. Inspect only test data in browser storage. Confirm account records contain algorithm, work
   factor, per-account salt, and verifier fields, and do not contain the raw password or
   confirmation. Confirm two accounts have different salts.

## Login, Session, and Page Protection

1. Sign out and attempt direct access to every navigation destination and reload. Confirm only
   the auth view appears.
2. Sign in with valid credentials and confirm the role/name appear in the profile.
3. Try an unknown email and a known email with the wrong password. Confirm the same non-sensitive
   error, no active session, and no protected content.
4. Reload while signed in. Confirm the session is restored and the current account is revalidated.
5. Sign out, use browser back, and reload/directly open the app. Confirm protected content stays
   hidden.
6. In tests, simulate corrupt account/session JSON and LocalStorage write/rollback failure.
   Confirm fail-closed behavior and explicit errors.

## Role and Scope Checks

1. As Admin, verify access to all application modules and full member/project/task management.
2. As Admin, promote a test member to Project Manager. Verify the linked account and member roles
   change together without changing the member ID.
3. As Project Manager, create a project assigned to self. Verify only managed projects, their
   tasks and associated team information are available; unrelated projects, unscoped sample
   notifications, global settings, and account/role changes are denied. Reports remain their
   existing placeholder and must not reveal unrelated data.
4. As Team Member, verify only member projects and tasks within them are visible. Confirm only
   the member's assigned tasks can have status changed through permitted transitions; project
   edits, task-detail changes, roster/account management, and reports are denied.
5. Attempt a denied action and verify both an accessible error and unchanged saved data.
6. Try to delete or demote the last Admin. Confirm it is denied.
7. Edit a linked member's name/email/role and verify the account remains linked by the same
   member ID. Try a duplicate email and confirm neither record changes.
8. Delete a linked member as Admin. Confirm the account is removed, its active session is
   invalidated, project membership is reconciled, task assignees are cleared, and cleanup history
   is retained.

## Accessibility and Responsive Checks

1. At desktop and narrow mobile widths, verify login/register forms and errors fit without
   horizontal clipping.
2. Use only the keyboard to reach registration, submit, cancel, sign in/out, navigate allowed
   pages, and trigger role-denied feedback. Confirm visible focus and announced status/error
   regions.
3. Verify submit controls cannot be activated repeatedly while PBKDF2 derivation is pending.
4. Open the app in an unsupported or insecure context and confirm authentication fails with a
   clear message rather than using a hash fallback.

## Cleanup

Use the test browser profile's Application/Storage tools to remove only the test keys
`teamflow.accounts`, `teamflow.auth-session`, and any test member/project/task keys created for
these scenarios. Preserve any unrelated user data.

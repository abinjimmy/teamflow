# Implementation Plan: User Authentication

**Branch**: `005-user-authentication` | **Date**: 2026-12-14 | **Spec**: [spec.md](./spec.md)

## Summary

Add a registration and login gate to the existing single-page TeamFlow app, with logout,
persistent browser-local sessions, and role-based page/data/action checks. Account records link
to the existing Team Members records by normalized email and stable member ID. Passwords are
never stored in plain text: use asynchronous Web Crypto PBKDF2-HMAC-SHA-256 with a unique random
salt and a 600,000-iteration work factor.

The feature remains a learning-only browser application, not real security. All account, session,
role, and application data remain readable or modifiable by someone with access to the browser
profile. The UI and plan must state this limitation.

## Technical Context

**Language/Version**: HTML5, CSS3, Vanilla JavaScript ES modules; use the existing Node.js test
runner.

**Primary Dependencies**: Browser Web Crypto API (`crypto.getRandomValues`,
`crypto.subtle.importKey`, and `crypto.subtle.deriveBits`); existing storage and Team Members
domain modules. No new package dependencies.

**Storage**: LocalStorage arrays for accounts (`teamflow.accounts`) and the current browser
session (`teamflow.auth-session`); reuse `teamflow.team-members` and existing project/task keys.
Use one shared compensating multi-key write helper for account/member/session/reference changes.

**Testing**: Existing `npm test` command with Node's built-in test runner for domain, hashing,
storage, and authorization rules; manual browser flows over a secure localhost origin for UI,
navigation, accessibility, and responsive checks.

**Target Platform**: Modern browsers with Web Crypto SubtleCrypto in a secure context; HTTPS or
loopback localhost for development.

**Project Type**: Static, browser-based single-page web application.

**Performance Goals**: Keep password derivation asynchronous and the interface responsive.
Target one PBKDF2 derivation in under one second on representative development hardware; validate
the 600,000-iteration setting rather than reducing it silently.

**Constraints**: No backend, frameworks, external authentication services, or new crypto
packages. Fail closed if Web Crypto is unavailable; never fall back to plain text or fast,
unsalted SHA-256. Do not treat browser-local role checks or hashes as protection against a person
who can modify browser data. This is for learning only and not for real security or sensitive
information.

**Scale/Scope**: Small team dataset in one browser profile; no cross-device accounts, email
ownership verification, invitations, password recovery, or concurrent multi-device sessions.

**Unknowns**: None. The approved spec and this plan input define the roles, local-only behavior,
and password derivation requirements.

## Constitution Check

### Pre-Design Gate

- **I. Separation of Concerns and Modular JavaScript**: PASS — keep validation and access rules
  in domain modules, browser persistence in services, and forms/rendering in UI modules.
- **II. Accessible and Scalable Architecture**: PASS — reuse the app shell, existing form and
  feedback styles, labelled controls, keyboard focus, and responsive layout rules.
- **III. Test-First and Requirement-Driven Delivery**: PASS — define focused Node tests and manual
  scenarios before implementation tasks.
- **IV. Data Integrity and Centralized Persistence**: PASS — reuse shared array storage; make
  registration, member synchronization, role changes, and deletion multi-key writes with
  compensating rollback and explicit errors.
- **V. Simplicity and Explicit Technology Constraints**: PASS — HTML/CSS/Vanilla JavaScript,
  LocalStorage, and built-in Web Crypto only; no framework or backend.

**Gate result**: PASS. The local-only limitation is an explicit product constraint and is
documented as learning-only rather than represented as real security.

## Design Decisions

1. Use PBKDF2-HMAC-SHA-256 with 600,000 iterations, a fresh 16-byte random salt per account, and
   a 256-bit derived verifier. Persist the algorithm, digest, iteration count, salt, verifier,
   and format version; never persist the password or confirmation.
2. Derive and verify credentials asynchronously through Web Crypto. Re-read account and member
   arrays after derivation, then determine the first-account role and perform synchronous
   coordinated writes so the account count and member link are current at commit time.
3. Store the current session as an empty or single-item array containing only the account ID and
   creation time. Revalidate the account and linked member on page load and before protected
   operations; never trust a role copied into the session.
4. Generalize the existing `saveArrays` compensating-write helper into the shared storage
   service. Account creation, member edits/deletion, and session changes must update related
   arrays together and surface write or rollback failures.
5. Keep authorization rules in pure helpers. Filter visible records by role and project/member
   IDs, hide unavailable navigation, suppress unscoped sample notifications for non-admin roles,
   and re-check permissions at each route and mutation rather than relying on hidden buttons.
6. Preserve current project, task, and member IDs. Reuse exactly one Team Members record with a
   matching normalized email; reject ambiguous duplicate member records.
7. Keep this as an SPA with a pre-auth screen rendered before protected modules initialize. On
   logout or invalid session, replace protected content with the login screen and close/hide
   navigation and profile controls.

## Project Structure

### Documentation

```text
specs/005-user-authentication/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
└── contracts/
    └── auth-ui.md
```

### Source Code

```text
index.html
js/
├── app.js
├── modules/
│   ├── auth-domain.js             # credential input rules and role/scope decisions
│   ├── auth-ui.js                 # register/login views and accessible feedback
│   ├── dashboard.js               # render role-scoped dashboard data
│   ├── navigation.js              # hide and guard unauthorized destinations
│   ├── projects.js                # enforce project-manager/admin scope
│   ├── tasks.js                   # enforce task visibility and mutation scope
│   ├── team-member-domain.js      # existing member normalization/validation
│   ├── team-members.js            # role-aware member management
│   └── topbar.js                  # authenticated profile and logout
└── services/
    ├── auth-service.js            # Web Crypto, account/session lifecycle
    ├── storage.js                 # shared load/save and coordinated writes
    ├── task-storage.js            # use shared coordinated-write helper
    └── team-member-storage.js     # account/member/project/task reconciliation
css/
├── components.css                 # authentication forms and feedback
└── responsive.css                 # narrow-screen authentication layout
tests/
├── data/
│   ├── auth-domain.test.js
│   ├── auth-service.test.js
│   ├── team-member-storage.test.js
│   └── storage.test.js
└── ui/
    ├── auth-access.test.js
    └── auth-flow.test.js
```

**Structure Decision**: Extend the existing single-project ES-module application and existing
`tests/data` / `tests/ui` layout. Add one authentication domain module, one auth service, and one
cross-entity member persistence service. No new HTML page or routing library is needed. The
user-facing interaction is documented in `contracts/auth-ui.md`; there is no remote API contract.

## Implementation Sequence

1. Add unit tests for email/password validation, registration role assignment, session validation,
   PBKDF2 verifier generation/verification, and role/project scope rules.
2. Move the reusable multi-array compensating write helper from `task-storage.js` into
   `storage.js`; keep existing task reconciliation behavior passing before extending it.
3. Add account/session normalization and Web Crypto credential operations. Treat malformed
   credentials, unavailable Web Crypto, and storage failures as explicit errors; do not use a
   plaintext or weak-hash fallback.
4. Add account registration and login/logout forms. Registration atomically saves the account,
   linked Team Members record, and session. The role is assigned after the async hash completes
   using freshly loaded account data.
5. Gate app startup and every navigation/action on a validated session. Resolve role and linked
   member from persisted account data; render only role-permitted destinations and records.
6. Synchronize member name/email/role edits with linked accounts; delete linked accounts and
   invalidate sessions when members are deleted. Preserve existing project/task reconciliation
   and include every related key in the same coordinated write.
7. Update the profile panel for the signed-in user and logout action; add responsive auth styles
   and the learning-only warning. Reports and Settings remain their existing placeholder views;
   this feature adds role gates but does not implement report or settings functionality.
8. Run `npm test`, then complete the registration, login/logout, role, access-gate, failure,
   keyboard, and responsive scenarios in `quickstart.md`.

## Post-Design Constitution Check

- Separation, modularity, accessibility, test-first delivery, centralized storage, and data
  integrity remain PASS.
- The new generic multi-key persistence helper reduces duplication and supports the existing
  rollback requirement; it does not introduce a new storage system.
- Web Crypto is a native browser API requested by the user; no dependency or framework is added.
- The feature explicitly warns that local data and client-side roles are not real security.

**Post-design gate result**: PASS. No constitution violations or unresolved design decisions.

## Complexity Tracking

No constitution violations. The shared multi-key write helper is a focused extraction of existing
task-storage behavior required to preserve account/member/session consistency.

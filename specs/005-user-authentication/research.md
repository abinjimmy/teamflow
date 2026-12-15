# Phase 0 Research: User Authentication

## Decision: Use Web Crypto PBKDF2-HMAC-SHA-256

- **Decision**: Derive a 256-bit password verifier with PBKDF2-HMAC-SHA-256, 600,000
  iterations, and a fresh 16-byte cryptographically random salt for each account. Store the
  algorithm, digest, iteration count, salt, verifier, and credential format version; never store
  a raw password or confirmation.
- **Rationale**: The user specifically requires salted hashes using Web Crypto and no backend.
  Web Crypto supports PBKDF2 through `SubtleCrypto.deriveBits`; OWASP lists 600,000 iterations
  for PBKDF2-HMAC-SHA-256. `crypto.getRandomValues` supplies cryptographically strong random
  values. A per-account random salt ensures equal passwords do not yield equal stored verifiers.
- **Alternatives considered**:
  - Argon2id is OWASP's preferred general-purpose password hashing choice, but it is not a native
    Web Crypto derivation algorithm. Adding a third-party implementation conflicts with the
    requested Web Crypto-only approach and project simplicity constraints.
  - Plain SHA-256 is unsuitable for password storage because it is fast and unsalted.
  - Storing raw passwords or reversibly encrypted passwords is rejected.
- **Sources**:
  - [OWASP Password Storage Cheat Sheet — PBKDF2](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#pbkdf2)
  - [MDN: SubtleCrypto.deriveBits()](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveBits)
  - [MDN: Crypto.getRandomValues()](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/getRandomValues)

## Decision: Require Web Crypto in a Secure Context

- **Decision**: Feature-detect `crypto.subtle` and fail closed with a clear message if it is
  unavailable. Do not silently downgrade hashing. Run the app from HTTPS or a loopback localhost
  origin during development.
- **Rationale**: MDN documents `SubtleCrypto` as secure-context-only and identifies localhost as
  a potentially trustworthy origin. Web Crypto derivation is promise-based, allowing the UI to
  remain responsive while the fixed work factor is calculated.
- **Alternatives considered**: Direct `file:` or insecure remote HTTP access may be inconsistent
  with browser module loading and Web Crypto availability. A fast hash fallback weakens password
  storage and hides an environment error, so it is rejected.
- **Sources**:
  - [MDN: Secure contexts](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Secure_Contexts)
  - [MDN: SubtleCrypto.deriveBits()](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveBits)

## Decision: Keep Accounts and Sessions in the Existing LocalStorage Pattern

- **Decision**: Store accounts and the singleton current session as arrays and reuse
  `loadArray`/`saveArray` from `js/services/storage.js`. Extract the existing compensating
  multi-array write helper from `js/services/task-storage.js` into the shared storage module.
- **Rationale**: The application already centralizes LocalStorage and its task service already
  compensates for partial multi-key writes. Registration must update the account, member, and
  session arrays together; member changes/deletion must also keep projects and tasks consistent.
- **Alternatives considered**: Direct `localStorage` calls in authentication UI would bypass the
  repository's storage boundary. Duplicating rollback logic would create inconsistent failure
  handling. A backend or database is outside the approved scope.
- **Repository evidence**: `js/services/storage.js` provides generic array loading/saving;
  `js/services/task-storage.js` currently owns coordinated rollback; `team-member-domain.js`
  defines normalized email and the three supported roles.

## Decision: Reuse the Existing Single-Page App and Stable Member IDs

- **Decision**: Render login/register into the existing app shell before initializing protected
  modules. Link accounts to the existing member record by normalized email at registration and
  persist the stable member ID for subsequent authorization.
- **Rationale**: `js/app.js` already routes all destinations into `#main-content`; project and
  task relationships already use member IDs. Reusing the shell and IDs avoids duplicate people
  or changes to existing project/task references.
- **Alternatives considered**: Creating separate sign-in HTML pages or a router would duplicate
  the current shell. Linking projects and tasks to email would make ordinary email changes
  fragile.

## Decision: Resolve Permissions from Account Role and Related IDs

- **Decision**: Re-read the current account and member record from storage when restoring a
  session and before protected mutations. Derive visible projects/tasks from
  `projectManagerId`, `memberIds`, and `assigneeId`; never trust a copied role in the session.
- **Rationale**: The spec requires role and project scoping, and existing project/task entities
  already expose the necessary stable references. Hidden controls alone are insufficient, so
  route and action checks must also run before changes are saved.
- **Alternatives considered**: Treating the UI navigation as the sole permission boundary could
  leave direct action paths unchecked. This remains a learning-only client-side gate, not a
  defense against a user who can edit browser data.

## Decision: Test with Existing Node Tests and Manual Browser Scenarios

- **Decision**: Add focused Node built-in tests for domain rules, Web Crypto credentials,
  session/account persistence, cross-key rollback, and role scopes. Use the existing manual
  browser workflow for actual form, navigation, focus, and responsive behavior.
- **Rationale**: `package.json` already uses `node --test` with no test dependencies. The feature
  requires real browser Web Crypto and UI behavior, which will be covered in the quickstart guide
  without adding a browser automation package.
- **Alternatives considered**: Adding a framework, crypto package, or browser test dependency
  would expand the stack without being required by the existing project.

## Security and Learning Limitation

Salted password verifiers do not make browser-local authentication secure. Account records,
session state, role checks, and application data can be inspected or modified by someone with
access to the browser profile. Email syntax validation does not establish mailbox ownership.
The feature is strictly for learning and demonstration, not production authentication or
sensitive data.

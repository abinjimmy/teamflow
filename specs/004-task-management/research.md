# Research: Task Management

## Decision: Reuse the current single-page module structure

- **Rationale**: `js/app.js` already routes dashboard, members, and projects into modules that
  render within `#main-content`. The Tasks navigation item is already present, and
  `navigation.js` validates it against the shared destination list.
- **Alternatives considered**: Add a separate HTML page or a client-side routing library. Both
  would duplicate the current shell or introduce unnecessary architecture and dependencies.

## Decision: Store tasks and task activity in separate LocalStorage arrays

- **Rationale**: The repository provides `loadArray` and `saveArray` for array persistence, and
  the feature has two distinct entities with different lifecycles. Reusing the shared helper
  preserves the existing persistence convention.
- **Alternatives considered**: Add a database/backend, or place activities inside every task.
  The former violates constraints; the latter loses deletion history and complicates dashboard
  ordering.
- **Integration note**: LocalStorage writes are atomic per key, not across keys. Coordinated
  cleanup/mutations must validate all inputs first, compensate already-completed writes on a
  later failure, and report rollback failures explicitly.

## Decision: Keep validation and status rules in a pure task-domain module

- **Rationale**: `project-domain.js` and `team-member-domain.js` already own normalization,
  validation, filtering, and derived values outside their UI modules. The task rules benefit from
  the same testable pattern.
- **Alternatives considered**: Put rules in DOM handlers or duplicate checks across dashboard,
  projects, and members. Either would couple business logic to the UI or risk inconsistent
  assignment/workflow validation.

## Decision: Compare calendar date values as local ISO date strings

- **Rationale**: HTML date inputs and existing project records use `YYYY-MM-DD`. Lexical
  comparison of validated ISO date-only strings preserves calendar-day semantics and avoids
  timezone conversion shifting a deadline across local dates. The overdue helper accepts the
  current local date as an injectable value for deterministic tests.
- **Alternatives considered**: Parse date-only values as UTC timestamps or compare localized
  display strings. UTC conversion can shift a local day; display strings are not ordered.

## Decision: Clear task assignments when eligibility is removed

- **Rationale**: The user chose automatic unassignment when a project edit removes an assigned
  member from the project's member/manager set. This maintains the spec's assignee eligibility
  invariant and is consistent with the explicit member-deletion behavior.
- **Alternatives considered**: Block a project-membership edit until each affected task is
  reassigned. That introduces a cross-module editing loop and was not selected.

## Decision: Derive dashboard task content solely from saved task records

- **Rationale**: The feature specification requires real per-status counts and up to five latest
  task activities, and explicitly calls for an empty activity state when no task activities
  exist. Existing sample task summaries and activities must not mask persisted state.
- **Alternatives considered**: Keep sample records as fallbacks or mix task history with unrelated
  sample/project/member activity. Both can show stale/non-task data as if it were current task
  activity.

## Decision: Use built-in Node tests and manual browser checks

- **Rationale**: `package.json` already defines `npm test` using Node's built-in test runner, and
  existing tests are organized into `tests/data` and `tests/ui`. This covers pure logic and
  rendered interactions without additional tooling.
- **Alternatives considered**: Add a browser automation dependency or a framework-specific
  runner. The existing suite and explicit manual scenarios are adequate without modifying the
  dependency manifest.

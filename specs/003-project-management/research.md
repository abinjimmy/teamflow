# Phase 0 Research: Project Management

## Decision: Normalize projects and store member references by ID

**Decision**: Store project manager and assigned members as Team Member IDs.
**Rationale**: IDs avoid stale duplicated names and allow team-member deletion reconciliation.
**Alternatives considered**:
- Copy names into projects: rejected because renaming/deleting members would leave inconsistent data.
- Store full member objects: rejected because it duplicates entity data.

## Decision: Reconcile project references during member deletion

**Decision**: Remove deleted IDs from assigned-member arrays and clear deleted IDs from project
manager fields.
**Rationale**: This preserves affected projects and prevents stale references.
**Alternatives considered**:
- Delete affected projects: rejected because it destroys unrelated project data.
- Block member deletion while referenced: the specification requires deletion, and automatic cleanup
  is the clear, lowest-friction behavior.

## Decision: Use one shared storage module

**Decision**: Continue using `js/services/storage.js` for project and member arrays.
**Rationale**: It centralizes JSON parsing, write errors, and LocalStorage access.
**Alternatives considered**:
- Direct LocalStorage calls in project/member modules: rejected by the architecture constitution.
- A package or backend: rejected because the feature is explicitly browser-local.

## Decision: Dashboard derives live project state

**Decision**: Read saved projects when rendering Dashboard and calculate counts, status totals,
and recent projects.
**Rationale**: It makes dashboard metrics truthful and keeps project updates visible.
**Alternatives considered**:
- Cached dashboard counters: rejected because stale values could disagree with the project list.
- Static sample project summaries: rejected by the specification.

## Decision: Defensively validate project loading

**Decision**: Filter invalid project records and show a recoverable warning.
**Rationale**: It prevents false dashboard counts and malformed records from reaching the UI.
**Alternatives considered**:
- Clear all stored projects: rejected because it silently destroys potentially recoverable data.
- Show raw malformed values: rejected because it breaks validation and display consistency.

## Decision: Reuse existing UI styles and messages

**Decision**: Reuse existing form, card, responsive, success, error, empty, and fallback patterns.
**Rationale**: It gives Project Management consistent behavior with Team Management and the shell.
**Alternatives considered**:
- Separate visual system: rejected because it would duplicate CSS and UX patterns.

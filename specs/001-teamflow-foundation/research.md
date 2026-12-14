# Phase 0 Research: TeamFlow Initial Project Foundation

## Decision: Static data before persistence

**Decision**: The foundation MUST use in-memory JavaScript sample data.
**Rationale**: The specification excludes CRUD and backend work, and the constitution allows
LocalStorage but does not require it for static foundation behavior.
**Alternatives considered**:
- LocalStorage: deferred because it adds data lifecycle and migration behavior beyond the scope.
- Backend storage: rejected by the specification and constitution restrictions.

## Decision: Modular Vanilla JavaScript

**Decision**: Use ES modules with app, navigation, dashboard, topbar, data, and rendering
responsibilities separated by file.
**Rationale**: This supports independent module growth without frameworks or build tooling.
**Alternatives considered**:
- One monolithic script: rejected because it weakens reuse and future module isolation.
- Component framework: rejected by the technology constitution.

## Decision: Shell with view placeholders

**Decision**: Implement Dashboard as the initial view and render clearly labeled placeholder views
for the other five destinations.
**Rationale**: It demonstrates navigation behavior without implementing excluded CRUD modules.
**Alternatives considered**:
- Keep users on Dashboard: rejected by the clarification answer.
- Implement full module screens: rejected by scope restrictions.

## Decision: Lightweight top-bar panels

**Decision**: Notification and profile controls open static, dismissible panels.
**Rationale**: It provides testable interaction behavior while remaining display-only.
**Alternatives considered**:
- Icons with no interaction: rejected because the clarified requirement expects activation.
- Navigation to profile/auth pages: rejected because authentication and full profile modules are excluded.

## Decision: CSS Grid and Flexbox responsiveness

**Decision**: Use CSS Grid for the application shell and card groups, and Flexbox for component rows
and navigation controls.
**Rationale**: Both are native technologies that support the responsive and modular requirements.
**Alternatives considered**:
- Fixed-width layout: rejected due to horizontal clipping risk.
- CSS framework: rejected by the minimal-dependency constraint.

## Decision: Browser-focused validation

**Decision**: Use repeatable browser checks and lightweight tests for pure data/normalization logic.
**Rationale**: This meets test-every-feature coverage without adding a framework dependency.
**Alternatives considered**:
- No tests: rejected by the constitution.
- External test framework: unnecessary for a static foundation and outside the minimal stack.

<!--
Sync Impact Report:
- Version change: 0.0.0 -> 1.0.0
- Modified principles: none (initial concrete constitution)
- Added sections: Technology and Architecture Constraints, Development and Quality Standards
- Removed sections: none
- Follow-up TODOs: Establish the original ratification date for TeamFlow.
-->
# TeamFlow Constitution

## Core Principles

### I. Separation of Concerns and Modular JavaScript
TeamFlow MUST separate HTML, CSS, and JavaScript. JavaScript MUST be modular and MUST keep
business logic separate from UI logic. Reusable functions MUST be documented and used to avoid
duplicated behavior across modules.

### II. Accessible and Scalable Architecture
The project MUST maintain a scalable folder structure and consistent naming conventions.
Modules MUST expose clear responsibilities and dependencies. User-facing features MUST use
responsive layouts, consistent spacing and typography, reusable cards, forms, and tables, and
a professional dashboard design.

### III. Test-First and Requirement-Driven Delivery
Spec-Driven Development MUST be followed: requirements and acceptance criteria MUST be defined
before implementation; a technical plan MUST precede coding. Work MUST proceed one module at a
time in small, testable tasks. Tests MUST be written or updated before the implementation is
complete, and every completed feature MUST pass its tests.

### IV. Data Integrity and Centralized Persistence
All user input MUST be validated. Invalid task assignments and invalid task status transitions
MUST be prevented. Deadlines MUST be tracked, and activity history MUST be maintained.
LocalStorage access MUST be centralized in dedicated persistence and data-management modules.
Those modules MUST enforce data shape and migration behavior before values reach UI or business
logic.

### V. Simplicity and Explicit Technology Constraints
The implementation MUST use HTML5, CSS3, Vanilla JavaScript, LocalStorage, and Chart.js only when
it is required for a chart. React, Angular, Vue, backend frameworks, and server-side application
frameworks MUST NOT be introduced. Complexity MUST be justified, and the smallest complete
solution that satisfies the requirements MUST be preferred.

## Technology and Architecture Constraints

- The project MUST remain a web-based team and project management system.
- Supported roles are Admin, Project Manager, and Team Member; authorization-sensitive operations
  MUST enforce the applicable role and permission rules.
- HTML, CSS, and JavaScript MUST remain separated in their respective source files.
- JavaScript modules MUST separate domain or business rules from DOM and rendering concerns.
- Shared UI components and reusable functions MUST follow consistent behavior and naming.
- Persistence MUST use LocalStorage unless a later, ratified constitution amendment changes the
  storage architecture.
- Chart.js MUST be loaded or bundled only for features that require charting.

## Development and Quality Standards

- Every feature MUST have clear requirements, business rules, implementation tasks, and acceptance
  criteria before implementation begins.
- UI outcomes MUST include clear success and error messages. Error states MUST preserve the
  user's data when technically feasible and MUST explain a valid recovery action.
- Validation MUST cover required fields, types, ranges, referential validity, and role or
  workflow constraints as applicable.
- Task assignment MUST verify that the assignee and assignment context are valid.
- Task status changes MUST follow approved transitions and MUST record the resulting activity
  history.
- Deadline handling MUST identify overdue, due-soon, and completed states consistently.
- Each completed module MUST include focused automated or repeatable verification of its business
  rules and user-facing behavior.
- Pull requests and release reviews MUST verify requirements coverage, architectural compliance,
  persistence correctness, accessibility, responsiveness, and test evidence.

## Governance

This constitution supersedes informal project practices and governs TeamFlow requirements,
architecture, implementation, review, and delivery decisions. Amendments MUST be proposed,
reviewed, and documented before they take effect. Any amendment that changes storage, framework,
role, or workflow behavior MUST include migration guidance for existing data and workflows.

Version changes MUST follow semantic versioning: MAJOR for incompatible governance or principle
changes, MINOR for new principles or materially expanded guidance, and PATCH for clarifications
or non-semantic refinements. Every pull request and release MUST include a compliance check;
identified gaps MUST be assigned an owner and target completion date.

**Version**: 1.0.0 | **Ratified**: TODO(RATIFICATION_DATE): Establish the original adoption date | **Last Amended**: 2026-12-14

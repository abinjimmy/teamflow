# Implementation Plan: Project Management

**Branch**: `003-project-management` | **Date**: 2026-12-14 | **Spec**: [spec.md](./spec.md)

## Summary

Replace the Projects placeholder with a responsive project directory backed by the shared
LocalStorage service. Projects link to Team Members only by stable member IDs, while UI modules
resolve those IDs to names for display. Pure project-domain functions handle normalization,
validation, filtering, dashboard counts, recent-project ordering, and member-reference cleanup.
Dashboard project summaries and recent-project entries will be loaded from saved projects instead
of sample project data.

## Technical Context

**Language/Version**: HTML5, CSS3, modern Vanilla JavaScript

**Primary Dependencies**: None

**Storage**: Shared `js/services/storage.js` namespaced LocalStorage keys

**Testing**: Lightweight Node tests for project domain rules and manual browser testing for
CRUD, filtering, dashboard updates, and member-deletion reconciliation

**Target Platform**: Desktop, tablet, and mobile browsers

**Project Type**: Existing static single-project web application

**Performance Goals**: Search/filter updates render immediately; project mutations update the
directory and dashboard data within the same interaction

**Constraints**: Reuse the existing layout, navigation, shared storage, member data, form classes,
feedback classes, and responsive patterns. No framework, backend, or authentication.

**Scale/Scope**: One project directory, project/member references, dashboard project metrics,
and cross-module member-deletion reconciliation.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Result | Rationale |
|---|---|---|
| HTML/CSS/JavaScript separation | Pass | Markup behavior, styling, and project rules remain separate. |
| Modular JavaScript | Pass | Storage, project domain, project UI, and dashboard are independently defined. |
| Business/UI separation | Pass | Validation, reference cleanup, counts, filtering, and sorting stay outside DOM code. |
| Centralized persistence | Pass | All project and member persistence continues through `storage.js`. |
| Member-reference integrity | Pass | Projects store member IDs and reconcile references when members are deleted. |
| Test-first delivery | Pass | Project rules and reconciliation have focused test tasks. |
| Local-first scope | Pass | No authentication or backend is introduced. |
| Simplicity | Pass | No framework or external runtime dependency is required. |

## Project Structure

### Documentation (this feature)

```text
specs/003-project-management/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── project-contract.md
└── spec.md
```

### Source Code (repository root)

```text
index.html
css/
├── base.css
├── layout.css
├── components.css
└── responsive.css
js/
├── app.js
├── data/
│   └── sample-data.js
├── modules/
│   ├── navigation.js
│   ├── dashboard.js
│   ├── topbar.js
│   ├── team-members.js
│   ├── team-member-domain.js
│   ├── project-domain.js
│   └── projects.js
├── services/
│   └── storage.js
└── utils/
    └── render.js
tests/
├── data/
└── ui/
```

**Structure Decision**: Extend the existing static application and reuse shared storage, member
records, form classes, feedback classes, and responsive styles. `projects.js` owns Project view
DOM behavior. `project-domain.js` owns pure validation/filter/count/reconciliation logic.
`dashboard.js` loads saved projects and no longer uses sample project records for project metrics.
Team-member deletion updates project records through a shared reconciliation function.

## Architecture

- `js/app.js` routes `projects` to `projects.js`.
- `js/modules/projects.js` loads members and projects, renders form/list/filter/search states,
  and invokes project-domain operations.
- `js/modules/project-domain.js` normalizes projects, validates fields and references, filters
  projects, computes dashboard counts, sorts recent projects, and reconciles deleted member IDs.
- `js/services/storage.js` reads and writes project and member arrays with explicit outcomes.
- `js/modules/team-members.js` invokes project reconciliation after a member is deleted.
- `js/modules/dashboard.js` derives project summary cards and recent projects from saved projects.
- Existing CSS variables, member form classes, message classes, cards, and responsive rules are
  reused or extended for project presentation.

## Shared Storage

- Team Member key: existing TeamFlow team-member key.
- Project key: dedicated TeamFlow project key.
- Reads and writes remain isolated to `storage.js`.
- Malformed project arrays or project records show a recoverable warning and are not rendered.
- Persistence failures leave the unsaved form values visible and show an error message.

## Project Data Structure

- `id`: stable unique string
- `name`: trimmed, unique, case-insensitive project name
- `description`: optional trimmed string
- `startDate`: optional date string
- `deadline`: optional date string
- `status`: Planned, Active, On Hold, or Completed
- `projectManagerId`: optional Team Member ID
- `memberIds`: array of unique Team Member IDs
- `updatedAt`: ISO timestamp for recent-project sorting

## Member Reference Strategy

- Projects do not copy member names or email addresses.
- Project manager and assigned member selections store member IDs.
- UI display resolves each ID against the currently loaded member array.
- A deleted member ID is removed from `memberIds` in every project.
- A deleted member ID is cleared from `projectManagerId` in every project.
- The Team Members deletion flow saves reconciled projects and informs the user how many project
  assignments were cleaned up.
- Projects remain valid after the cleanup even if project manager or members become empty.

## Validation Rules

- Name is required after trimming and unique case-insensitively among other projects.
- Description is optional.
- Status must equal one approved status.
- Start date and deadline use valid date values when present.
- Deadline cannot be earlier than start date when both are present.
- Project manager ID must exist in saved Team Members or remain empty.
- Every assigned member ID must exist in saved Team Members or be rejected during editing.
- Project `updatedAt` changes only after a successfully persisted create, edit, or assignment
  reconciliation; delete confirmations do not create a recent-project entry.

## Dashboard Updates

- Total project count equals the number of valid saved projects.
- Status counts equal each project's approved status.
- Recent projects sort by `updatedAt` descending and show up to five name/status pairs.
- Dashboard project cards use real project counts; sample project project cards are removed.
- Project add/edit/delete operations trigger a reload of dashboard project data on next visit.
- No projects produces zero counts and a recent-project empty state.

## Search and Status Filter

- Search is case-insensitive substring matching across project name and description.
- Status filtering supports All or one approved status.
- Combined criteria do not modify saved project records.

## UI Structure

- Project view heading and Add Project control.
- Search input and status filter.
- Responsive project list with name, status, dates, project manager name, and member names.
- Add/edit form with text, date, status, project-manager selection, and member multi-selection.
- Delete-confirmation panel/card.
- Shared success, error, empty, no-match, and fallback message presentation.

## Testing Strategy

- Test project name normalization and uniqueness.
- Test date ordering, approved statuses, valid member references, and member-ID uniqueness.
- Test search/filter, status counts, recent-project sorting, and member-ID reconciliation.
- Test malformed project data and shared-storage success/failure outcomes.
- Manually verify add/edit/delete, confirmation/cancellation, dashboard refresh, member deletion,
  no-member and no-project states, and narrow layouts.

## Complexity Tracking

No constitution violations are expected. Introducing backend persistence, authentication, or
framework dependencies would require a plan amendment.

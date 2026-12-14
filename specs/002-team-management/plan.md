# Implementation Plan: Team Management

**Branch**: `002-team-management` | **Date**: 2026-12-14 | **Spec**: [spec.md](./spec.md)

## Summary

Replace the Team Members placeholder with a responsive member directory that supports add,
edit, delete, search, role filtering, validation, confirmation, success feedback, and error
feedback. The implementation will reuse the existing application shell, navigation, render helpers,
and CSS design system. A shared LocalStorage module will own persistence; a separate member
domain module will own normalization and validation; a Team Members UI module will own DOM behavior.

## Technical Context

**Language/Version**: HTML5, CSS3, modern Vanilla JavaScript

**Primary Dependencies**: None

**Storage**: Browser LocalStorage through one shared storage module

**Testing**: Lightweight Node tests for member validation/filtering and manual browser testing
for complete add/edit/delete flows

**Target Platform**: Desktop, tablet, and mobile browsers

**Project Type**: Existing static single-project web application

**Performance Goals**: Search and role-filter updates complete immediately within the visible
directory; add/edit/delete feedback appears in the same user interaction

**Constraints**: No authentication, backend, framework, or external package. Reuse the existing
shell and styles. Keep persistence, business rules, and UI rendering separate.

**Scale/Scope**: A single team-member directory with CRUD data, filtering, validation, and
responsive list/form presentation.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Result | Rationale |
|---|---|---|
| HTML/CSS/JavaScript separation | Pass | Member markup, styles, and behavior remain separate. |
| Modular JavaScript | Pass | Storage, member rules, and UI rendering use separate modules. |
| Business/UI separation | Pass | Validation and uniqueness logic do not manipulate the DOM. |
| Centralized persistence | Pass | One shared LocalStorage module will provide all reads and writes. |
| Test-first delivery | Pass | Member rules and UI contracts have focused test and manual validation tasks. |
| Local-first scope | Pass | No authentication or backend is introduced. |
| Simplicity | Pass | No framework or new runtime dependency is required. |

## Project Structure

### Documentation (this feature)

```text
specs/002-team-management/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── team-member-contract.md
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
│   ├── team-member-domain.js
│   └── team-members.js
├── services/
│   └── storage.js
└── utils/
    └── render.js
tests/
├── data/
└── ui/
```

**Structure Decision**: Extend the existing static application rather than creating a separate
application shell. The navigation callback routes `team-members` to `team-members.js`.
`storage.js` is the only module that calls `localStorage`. `team-member-domain.js` domain logic handles
normalization, validation, uniqueness, search, and filtering. The UI module creates and updates
the list, form, messages, and confirmation state.

## Architecture

- Reuse `index.html`, `app.js`, `navigation.js`, `render.js`, and shared CSS tokens.
- Add `js/modules/team-members.js` for team-member presentation and interactions.
- Add `js/services/storage.js` as the single shared persistence boundary.
- Add `js/modules/team-member-domain.js` or equivalent for pure member business rules.
- Keep the member module independent from dashboard and top-bar modules.
- Render the Team Members view in the existing `main-content` region.
- Add member-specific styles to existing component and responsive CSS files.

## Shared LocalStorage Module

- Provide one generic storage API for namespaced reads and writes.
- Use a dedicated TeamFlow team-members key.
- Parse malformed JSON defensively and return a user-readable load error.
- Return persistence success/failure to UI callers instead of silently discarding writes.
- Preserve the existing form state after a write failure.
- Filter malformed records out of valid loaded members and expose a recoverable storage warning.

## Member Data Structure

Use an array of records with:

- `id`: stable unique string
- `name`: trimmed non-empty string
- `email`: trimmed, lower-case normalized string
- `role`: `Admin`, `Project Manager`, or `Team Member`

No authentication or password fields are stored.

## Validation Rules

- Name: required after trimming; whitespace-only values are invalid.
- Email: required after trimming, valid email format, and unique case-insensitively.
- Role: required and must equal one of the three approved values.
- Add: reject duplicate email used by any existing member.
- Edit: reject duplicate email used by another member and allow the same member's existing email.
- Data load: discard records that fail required field, role, or ID checks.
- Search: case-insensitive substring match across name and email.
- Role filter: All, Admin, Project Manager, or Team Member.

## UI Structure

- Page heading and add-member action.
- Search input and role filter.
- Responsive member table or reusable card rows showing name, email, role, and actions.
- Add/edit form with name, email, role, save, and cancel controls.
- Explicit delete-confirmation dialog or confirmation panel.
- Success and error message region.
- Empty-list state and no-search-match state.

## Responsive Strategy

- Reuse existing CSS variables and cards.
- At wide widths, use a table or grid with aligned columns and action controls.
- At narrow widths, convert rows to stacked cards with explicit labels.
- Keep form controls full-width and easy to activate on touch screens.
- Preserve keyboard focus and visible focus indicators.

## Testing Strategy

- Test member normalization and validation for required fields, email format, role values,
  case-insensitive uniqueness, editing exclusions, search, and filtering.
- Test storage loads and writes, including malformed JSON and write failure behavior.
- Perform manual browser tests for add, edit, delete confirmation/cancellation, search,
  role filtering, persistence after reload, empty state, and narrow-screen layout.

## Complexity Tracking

No constitution violations are expected. A framework, backend, authentication, or additional
persistence technology would require a plan amendment.

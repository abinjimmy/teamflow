# Phase 1 Data Model: Team Management

## Team Member

| Field | Type | Required | Validation |
|---|---|---|---|
| id | string | Yes | Stable, non-empty unique identifier |
| name | string | Yes | Trimmed; at least one non-whitespace character |
| email | string | Yes | Trimmed, lower-case normalized, valid email format, unique |
| role | enum | Yes | `Admin`, `Project Manager`, or `Team Member` |

**Normalization**:

- Name boundary whitespace is removed.
- Email boundary whitespace is removed and the result is lower-cased.
- Role must exactly match an approved value.

**Uniqueness**:

- An add operation rejects an email already assigned to any saved member.
- An edit operation rejects an email assigned to another member.
- The edited member may retain its existing email.

**Entity Lifecycle**:

- `create`: validate input, assign stable ID, persist member.
- `update`: validate input, preserve ID, replace editable fields, persist member.
- `delete`: require explicit confirmation, remove matching ID, persist member array.

## Member Search State

| Field | Type | Required | Description |
|---|---|---|---|
| searchText | string | No | Case-insensitive substring applied to name and email |

## Member Role Filter

| Field | Type | Required | Description |
|---|---|---|---|
| role | string | Yes | `All`, `Admin`, `Project Manager`, or `Team Member` |

Temporary UI state is not persisted unless later product scope requires it.

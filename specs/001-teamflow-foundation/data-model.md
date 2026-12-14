# Phase 1 Data Model: TeamFlow Initial Project Foundation

## Project Summary

| Field | Type | Required | Description |
|---|---|---|---|
| id | string | Yes | Stable display identifier |
| name | string | Yes | Project label |
| status | string | Yes | Planned, active, at-risk, or complete |
| completionPercent | integer | No | Value from 0 through 100 |

**Validation**: Name and status must be non-empty. Completion percentages must remain within 0–100.

## Task Summary

| Field | Type | Required | Description |
|---|---|---|---|
| id | string | Yes | Stable display identifier |
| label | string | Yes | Task category or metric label |
| count | integer | Yes | Display count; must be non-negative |
| status | string | No | Optional status or deadline context |

**Validation**: Labels must be non-empty and counts must not be negative.

## Activity

| Field | Type | Required | Description |
|---|---|---|---|
| id | string | Yes | Stable display identifier |
| description | string | Yes | Human-readable event summary |
| timestamp | string | Yes | ISO 8601 timestamp for display sorting |

**Validation**: Description and timestamp must be non-empty. Lists must sort newest timestamp first.

## Notification

| Field | Type | Required | Description |
|---|---|---|---|
| id | string | Yes | Stable display identifier |
| message | string | Yes | Human-readable notification |
| read | boolean | Yes | Display-only read state |

## Profile

| Field | Type | Required | Description |
|---|---|---|---|
| name | string | Yes | Display name |
| roleLabel | string | Yes | Admin, Project Manager, or Team Member |

This model is display-only. Authentication, role authorization, relationships, and CRUD operations
are intentionally out of scope.

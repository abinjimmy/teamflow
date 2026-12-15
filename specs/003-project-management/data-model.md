# Phase 1 Data Model: Project Management

## Project

| Field | Type | Required | Validation |
|---|---|---|---|
| id | string | Yes | Stable, non-empty unique identifier |
| name | string | Yes | Trimmed; unique case-insensitively among projects |
| description | string | No | Optional trimmed text |
| startDate | string | No | Valid date string when present |
| deadline | string | No | Valid date string when present; not before startDate |
| status | enum | Yes | Planned, Active, On Hold, or Completed |
| projectManagerId | string | No | Empty or an existing Team Member ID |
| memberIds | string[] | No | Unique existing Team Member IDs |
| updatedAt | string | Yes | ISO timestamp used for recent-project ordering |

**Normalization**:

- Name and description boundary whitespace are trimmed.
- Name uniqueness is evaluated on the trimmed lower-case name.
- Date values remain optional and are not inferred.
- Member IDs are deduplicated and filtered against the current member array.

**Lifecycle**:

- `create`: assign ID and updatedAt, validate references, persist project.
- `update`: preserve ID, validate and replace editable fields, set updatedAt, persist project.
- `delete`: require confirmation, remove project ID, persist project array.
- `reconcile deleted member`: remove the ID from memberIds and clear projectManagerId where equal.

## Project Search State

| Field | Type | Required | Description |
|---|---|---|---|
| searchText | string | No | Case-insensitive substring over project name and description |

## Project Status Filter

| Field | Type | Required | Description |
|---|---|---|---|
| status | string | Yes | All or Planned, Active, On Hold, Completed |

## Dashboard Project Summary

| Field | Type | Required | Description |
|---|---|---|---|
| total | integer | Yes | Number of valid saved projects |
| planned | integer | Yes | Number with Planned status |
| active | integer | Yes | Number with Active status |
| onHold | integer | Yes | Number with On Hold status |
| completed | integer | Yes | Number with Completed status |
| recent | Project[] | Yes | Up to five projects sorted newest updatedAt first |

# UI Contract: TeamFlow Initial Project Foundation

## Navigation Contract

The navigation destination identifiers are:

- `dashboard`
- `projects`
- `tasks`
- `team-members`
- `reports`
- `settings`

Activating a destination updates the active destination identifier and main-view title. Dashboard
renders the dashboard components. Other identifiers render a placeholder containing the destination
name and a clear "Foundation view" label.

## Panel Contract

`notification` and `profile` are top-bar panel identifiers. Activating one panel opens it and closes
the other panel. Each panel contains static sample content and an accessible close control.

## Dashboard Contract

The dashboard renderer accepts arrays for project summaries, task summaries, recent projects, and
activities. Missing or invalid entries for a section produce only that section's fallback state.
It must not prevent other sections from rendering.

## Empty-State Contract

Each list or summary section renders a section-specific fallback message when no valid records are
available. The fallback must not resemble an unhandled error or offer unsupported CRUD controls.

## Responsive Contract

The main shell and navigation must remain usable without horizontal clipping at desktop, tablet,
and narrow mobile widths. A narrow viewport uses an open/close control for the sidebar.

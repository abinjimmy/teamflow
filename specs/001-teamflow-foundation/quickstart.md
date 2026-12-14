# Quickstart: TeamFlow Initial Project Foundation

## Prerequisites

- A modern desktop or mobile browser
- A local static-file server for ES modules

## Run

From the repository root:

```powershell
python -m http.server 8000
```

Open `http://localhost:8000/` in a browser.

## Validate

1. Confirm the dashboard, project summaries, task summaries, recent projects, recent activities,
   notification control, and profile control are visible.
2. Select every sidebar destination and confirm that the active item and placeholder title change.
3. Open the notification panel, then open the profile panel and confirm only one remains open.
4. Resize the viewport to desktop, tablet, and narrow mobile widths.
5. Confirm the sidebar, cards, lists, and top controls remain readable without horizontal clipping.
6. Use browser developer tools to confirm there are no failed resources or JavaScript errors.

## Test Empty and Fallback States

Temporarily provide empty or malformed sample records and reload:

- An empty project or activity list must show the section-specific empty state.
- One malformed section must not prevent other sections from rendering.
- A narrow viewport must keep navigation accessible through the sidebar menu control.

## References

- Feature requirements: [spec.md](./spec.md)
- Display entities: [data-model.md](./data-model.md)
- Navigation and panel behavior: [contracts/ui-contract.md](./contracts/ui-contract.md)

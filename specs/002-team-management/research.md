# Phase 0 Research: Team Management

## Decision: One shared LocalStorage module

**Decision**: Create `js/services/storage.js` as the only module that calls browser local
persistence APIs.
**Rationale**: It gives the application a consistent read/write/error boundary and satisfies the
constitution's centralized storage requirement.
**Alternatives considered**:
- Direct storage calls in the Team Members UI: rejected due to duplicated storage logic.
- External persistence package: rejected because no dependency is needed.

## Decision: Separate member domain rules

**Decision**: Keep normalization, validation, uniqueness, search, and filtering in a pure domain
module.
**Rationale**: Pure functions are testable and keep UI code focused on rendering and events.
**Alternatives considered**:
- Validation inside form event handlers: rejected because rules would become difficult to reuse.
- UI-only filtering: rejected because business behavior would remain coupled to DOM rendering.

## Decision: Browser-native confirmation

**Decision**: Use an explicit confirmation control that clearly names the member and requires
confirmation before deletion.
**Rationale**: It satisfies the delete-confirmation requirement without introducing a library.
**Alternatives considered**:
- Delete without confirmation: rejected by the specification.
- Browser `confirm()`: viable, but a styled confirmation panel provides clearer and more
  consistent user feedback within the existing layout.

## Decision: Case-insensitive normalized email

**Decision**: Trim boundary whitespace, lowercase email values, and enforce uniqueness on the
normalized value.
**Rationale**: It prevents duplicate identities differing only by case or surrounding whitespace.
**Alternatives considered**:
- Exact-case uniqueness: rejected because it permits obvious duplicate identities.

## Decision: Reuse existing layout and CSS

**Decision**: Render the feature in `main-content` and extend existing component and responsive
styles.
**Rationale**: It preserves consistent navigation and visual language while minimizing duplication.
**Alternatives considered**:
- Separate page or application shell: rejected because the specification replaces an existing
  placeholder in the current layout.

## Decision: Defensive malformed-data handling

**Decision**: Invalid loaded records will not be displayed, and the member view will show a
recoverable storage warning.
**Rationale**: It avoids presenting fabricated or corrupt data while keeping the application usable.
**Alternatives considered**:
- Clear all storage automatically: rejected because destructive recovery should be explicit.

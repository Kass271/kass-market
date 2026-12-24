# Catalog site design

The one design for the [catalog site](../Specs/2026-12-22-catalog-site.md), as a working prototype.
Open `index.html` in a browser; there is nothing to build or install. All entries are samples.

If they disagree, the spec decides behaviour and this prototype decides appearance.

## Files

| File | Use in the site |
|---|---|
| `tokens.css` | Take over as it is: colours for both themes, type, spacing, fonts |
| `styles.css` | Take over, split by component; leave out the "Prototype only" block |
| `search.js` | Reference for the ranking rules (FR-005 to FR-012). The site uses MiniSearch; both must pass the same acceptance criteria |
| `app.js` | Reference for markup, copy and behaviour |
| `data.js` | Discard. The build generates the catalog |
| `fonts/` | Take over, with the licence files. The site may not load fonts from another host (NFR-004) |

## Components

| Component | In `app.js` | Requirements |
|---|---|---|
| Card, with type, "Runs code" and "New"/"Updated" marks | `card`, `typeTag`, `runsBadge`, `freshTag` | FR-003, FR-013, FR-017, FR-018, FR-026, FR-044 |
| Search and filters | `catalogPage`, `filterGroup`, `updateResults` | FR-002 to FR-016, FR-049 |
| Command block | `command`, `copy` | FR-017 to FR-020 |
| Set button and header count | `setButton`, `updateSet` | FR-035 to FR-037 |
| Plugin and component pages | `detailPage`, `quality`, `related` | FR-022 to FR-028, FR-041, FR-042, FR-045 to FR-048, FR-050 |
| Plugin set, own and shared | `setPage` | FR-038 to FR-040 |
| What's new, Get started, Not found | `newsPage`, `startPage`, `missingPage` | FR-021, FR-043 |
| Theme button | `themeButton` | FR-053 |

## Rules

- **Theme:** dark is the default. `data-scheme="light"` on `<html>` selects light. Set it before first paint.
- **Accent** marks links, the primary action, focus and "New"/"Updated". **Caution** marks only "Runs code" and warnings.
- **Layout changes** at 900 px (one column, filters behind a button) and 640 px (navigation on its own row).
- **The awning** is tall on the catalog page and a thin edge on all others. It is decorative.

## What the prototype does differently

- Addresses are `#names`. The site uses real paths and keeps the query and filters in the URL (IF-3, IF-4, IF-9).
- The strip below the footer previews rare states. Do not build it.

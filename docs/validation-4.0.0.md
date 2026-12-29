# Current verification — TERRASCII 4.0

This report covers the current work-branch implementation and the documentation
refresh, including changes after the original local 4.0.0 packaging checkpoint.
Application version remains 4.0.0; ordinary projects use v3 and semantic projects use v4.

## QA3 status

**Pending Skydive retest in Windows Edge.** Follow the
[priority checks](skydive-qa.md#qa3-priority-retest) for generator dismissal,
Grid keyboard focus, actual edits and repeatable routes. The project owner
confirmed 3.0 migration separately. Release sign-off remains open.

QA3 passed 91 model and codec tests plus six focused Chromium suites covering
recovery, terrain generation, routes, compact sizing, progression and semantic
tools. The progression test passed on retry and again after using the visible
Save POI button. The packaged editor produced a byte-identical reference game
export. The complete browser baseline below belongs to QA1.

## QA1 complete check run

QA 1 passed **91 model/codec tests and 24 browser suites** across the main batch,
recovery suite and targeted reruns. The recovery suite loads legacy fixtures and
all three bundled projects. It downloads actual project files, reopens them, checks
autosave, rejects malformed imports and verifies palette undo and selected-layer
identity. The QA archive check extracts the ZIP and compares the example game
export against the running editor with only the entry page allowed over localhost.
The [Skydive checklist](skydive-qa.md) covers direct file opening and local QA.

Coverage includes the shared compact-generation
checks and previous cell-metadata, selection and feedback coverage. Environment: Node 24, Python 3.12,
headless system Chromium on Linux. Browser suites reported no JavaScript page errors.

Coverage includes source/portable builds, desktop/mobile controls, JSON migration,
save/load, undo/redo, footprint editing, annotations, per-symbol/local fonts, ANSI,
terrain/routes, custom packs, Unicode category browsing, manual scalar/grapheme
entry, Palette Builder pickers, compact brush defaults, edit-palette links, and
refreshed terrain defaults/reset with preservation of saved custom palettes,
universal field/template/weighted editing, metadata/height regions, additional
visual layers, v4 authoring, resolved game export, POI constraints, staged terrain
and connected roads with atomic preview/apply, reusable keys, locked POIs,
prerequisite visits, physical shortcut detection, stale-proof handling and
selected-map progression dependency checks, exact rectangle/line/freehand
selections, disconnected add/remove/toggle, and metadata assignment preserving holes
and individual cells inside larger tiles.
The worked semantic POI project was generated, validated, reopened and visually
reviewed, including a blocked cliff band, woodland composition, ownership/elevation
and entrance/shop/boss roads. Exported generation status remained validated after
reopening.
The source and portable cell hover names and retained Brush-panel mix selection
were also verified through targeted browser checks during the session.

## Browser suite inventory

- `tests/ansi_tools_smoke.py`
- `tests/browser_smoke.py`
- `tests/cell_metadata_smoke.py`
- `tests/compact_tiles_smoke.py`
- `tests/default_palette_smoke.py`
- `tests/font_tools_smoke.py`
- `tests/generated_compact_smoke.py`
- `tests/manual_unicode_smoke.py`
- `tests/metadata_feedback_smoke.py`
- `tests/pack_imports_smoke.py`
- `tests/palette_library_smoke.py`
- `tests/performance_smoke.py`
- `tests/progression_tools_smoke.py`
- `tests/qa_recovery_smoke.py`
- `tests/resolution_feedback_smoke.py`
- `tests/rich_editor_smoke.py`
- `tests/route_tools_smoke.py`
- `tests/scene_tools_smoke.py`
- `tests/selection_tools_smoke.py`
- `tests/semantic_tools_smoke.py`
- `tests/symbol_fonts_smoke.py`
- `tests/symbol_library_smoke.py`
- `tests/terrain_generation_smoke.py`
- `tests/unicode_library_smoke.py`

## Measured workload

The performance suite uses 4,096 rich placements, 1,000 added palette entries,
and 32 labels, with the complete expanded library loaded. Current observations:

| Build | Palette | Render | Save + validate | Load + render | JSON bytes |
|---|---:|---:|---:|---:|---:|
| `/` | 39 ms | 601 ms | 138 ms | 1339 ms | 1,050,410 |
| `/dist/TERRASCII.html` | 43 ms | 662 ms | 122 ms | 1351 ms | 1,050,410 |

These are baseline editing workload observations on this machine, not timings
for the bounded semantic solver. Semantic workflows are covered by the dedicated
model/browser cases and worked example. Full-project undo, embedded assets
and DOM rendering cost more memory/time on larger projects; no maximum-size claim
is made. Save JSON regularly because browser storage has a finite quota.

## Documentation and data audit

Root README, feature inventory and architecture plus every guide in `docs/` were
reviewed against the current implementation. Outdated milestone statements were
replaced with current workflows. Relative Markdown links/section anchors and
Unicode/default-palette counts were checked. The project license was retained.
Generated Unicode data previously reproduced with identical SHA-256 hashes using
Python's Unicode 15.0 database; newer Unicode databases can change coverage counts.

## Original package checkpoint and artifact scope

The initial local package, verified December 9, 2026, passed 49 model tests and 12
browser suites. Its ZIP integrity, per-entry SHA-256 manifest and reproducible
packaging were checked twice. Those results describe that checkpoint, rather than
asserting that an old archive includes newer work-branch changes.

The completion pass rebuilt the portable editor and the local release ZIP from the
finished checkout, including both semantic worked projects and the updated guides.
Archive integrity, per-entry hashes and reproducibility were verified. No GitHub
release was published. Run `python3 scripts/release.py` to reproduce the package;
generated `dist/` outputs are ignored by Git. Chat artifact downloads depend on
client support; source checkout plus local packaging is an alternative.

## Designer feedback regressions

Before correction, a reset to 8 × 8 retained the previous hover at (11,3).
Undo removed the generated roads layer while the Applied message remained.
The [manual plan](designer-validation.md) records the original observations and
outstanding acceptance checks separately.

The resolution feedback suite checks visible inputs against inspection JSON and
resolved export after reordering, hiding overlays and disabling the metadata type.
It also exercises conflicting owners, numeric bounds, selection and hover reset,
save refusal, Undo and Redo, project reload and stale generation. A single-sector
route case moves POIs, verifies a lower-cost detour and blocks all crossings.
Failed preview leaves the serialized project and undo depth unchanged.
The progression suite verifies that correcting a self-lock and applying a fresh
preview restores a current proof after reload. Resetting the grid clears dangling
POI dependencies and allows the reset project to reopen.

## Remaining manual coverage

Direct `file://` browser automation is blocked by this environment's policy. Both
builds were tested over localhost, including the portable editor with external
requests blocked. Check direct file opening/storage/download behavior in the target
browser. Glyph availability, emoji rendering and system-font portability depend on
fonts/browser; successful model validation does not guarantee every glyph is drawn.

See [release and migration notes](release-4.0.0.md) and the
[documentation index](README.md) for supported workflows and limits.

## Text label visibility follow-up

Targeted browser checks verified the show/hide annotation control beside the label
editor on desktop and mobile, in source and portable builds. The browser preference
survives reload and grid rebuilding, while project data, undo history and exported
labels remain unchanged. The existing scene browser suite was rerun for annotations,
fonts, placement transforms, clipboard and exports. This small view-only update did
not require another complete regression run.

## Metadata feedback and overlay discovery follow-up

All 79 model/build checks passed. The new metadata-feedback browser suite and the
existing semantic, exact-selection and progression browser suites passed in source
and portable desktop/mobile configurations. The new cases reproduce missing-layer
and invalid-shorthand errors, keep feedback visible after scrolling, save pending
shorthand with typed overrides, preserve irregular gaps, and identify saved data
through the legend, cell hover and explicit overlay state. Both failed-save cases
verify unchanged data/history. Saved irregular overlays were visually reviewed
after closing the form and clearing selection. At that checkpoint there were 20 browser suites in
the inventory; this follow-up reran the four affected suites rather than every suite.

## Template-derived region fields and selection inspector placement

All 79 model/build checks passed. The enhanced metadata-feedback suite and existing
semantic/selection browser suites passed on source/portable desktop/mobile builds.
Coverage verifies template-derived numeric, boolean and weighted initial values,
manual override retention while switching templates, immediate inheritance reset
when unchecking an override, field defaults after clearing templates, and saved
regions retaining template references rather than freezing inherited values. The
Inspect selected cell data control is verified inside the selection controls above
Clear selection on desktop and mobile.

## Cross-sector selection and metadata assignment

Pure cases cover world-coordinate conversion, horizontal/vertical sector boundaries,
identical local coordinates in different sectors and diagonal interpolation. Browser
cases cover four-sector rectangle selection, exact local metadata assignment and
untouched gaps, readonly sector-index lists, undo/redo and project reload, additive
clicks across sectors, selection preservation during sector activation/mobile pan,
inspector sector lists, single-rectangle fallback and safe clipboard/POI refusal.
Multi-sector metadata retains the existing project schema and applies in one undo
action; transient selections clear on project load.

## Per-cell metadata ownership and replacement confirmation

New model cases verify rectangle subtraction, complete type/value replacement,
neighbor preservation, independent tilemap owners, disabled-type replacement,
cross-sector edits, erasing, moving assignments, unique split IDs, owner-reference
validation, overlap rejection and confirmation counts. Browser cases cover the
selected-layer picker, direct cell/region editing, selected/combined inspection,
confirmation/cancellation with unchanged data/history, pending-confirmation
invalidation, undo/reload and v3 game exports. Selected-map exports retain only
the selected tilemap layer's assignments. Both worked semantic examples were
updated with explicit owners, regenerated, reopened and validated. The confirmation
and inspector were visually reviewed. Inspector navigation was then refined and
the three affected suites passed again across source/portable desktop/mobile.

## Shared compact generation sizing

The dedicated generated-compact suite verifies weighted/Perlin terrain, road and
water routes, staged terrain and semantic connections with the shared 1×1 option
both enabled and disabled. Cases preserve saved palette dimensions, route settings,
presets, backgrounds and existing placements outside generated maps. They verify
synchronized controls, preview invalidation when changing the checkbox, original
connection settings remaining intact after apply, and the applied sizing mode in
generation reports. Existing wide-generation cases explicitly disable the shared
override. Source/portable desktop/mobile configurations are covered.

## Visual stack arrow follow-up

The semantic browser suite passed on source/portable desktop/mobile builds after
changing the stack editor to list topmost layers first. The new regression checks
that down moves a row downward and lowers its actual compositing priority, up brings
it forward, undo/redo and save/reload retain the order, and arrows are disabled at
the correct stack boundaries. Syntax and the portable build were checked. This UI
correction used the affected suite rather than repeating the complete baseline.

## QA2 follow-up

Skydive tested QA1 offline in Edge on Windows 11. Opening, save/reopen,
autosave recovery, malformed-file rejection, cross-sector assignments and
selected-sector export passed the exercised checks. Route undo/redo, a cost
detour, stale proof, revalidation, self-lock and bypass rejection also worked.

QA2 addresses all three reported defects. Reset now refreshes both history
buttons and clears the coordinate display. The example game JSON comes directly
from the browser download with provenance enabled. QA1's Python-generated
reference introduced nulls for absent order fields and a trailing newline.

The 91 model tests and focused Chromium recovery checks passed. Source and
portable runs compared complete seed-42 preview results twice on the semantic
world example and verified unchanged authoring data. The extracted ZIP produced
a byte-identical reference download over localhost. The full QA1 browser suite
was not repeated for QA2. Skydive subsequently confirmed all three fixes in Edge.
The project owner manually verified 3.0 project migration. Broader keyboard traversal remains open.

## QA3 follow-up

Skydive confirmed the three QA1 corrections in QA2 on Windows Edge. The next
two issues were reproduced in Chromium. Opening Generate populated unset
weights, bands, sectors and categories in the saved project, making the proof
stale. Grid left focus on the toolbar. QA3 keeps untouched generator defaults
out of snapshots and restores Grid focus on dismissal.

The source and portable recovery checks exercise both Tab directions, Escape,
Cancel, and three ways to dismiss Generate. On the bundled semantic world,
two full seed-42 previews matched. Applying, undoing and reapplying produced
equivalent saved project JSON after excluding only the 44 generated road IDs
and the derived signature. This comparison used local reproductions, without
access to the two original Windows downloads.

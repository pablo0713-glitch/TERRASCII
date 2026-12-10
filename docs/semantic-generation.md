# Universal metadata and constraint-based POI generation

Open **Metadata & POIs…** from the desktop Brush panel or mobile Tools sheet.
**Manage layers & data…** in the desktop layer panel opens the same workbench.

The system separates appearance, semantic data, physical elevation and generation
rules. A `boss` tag describes a location; a connection rule enforces reachability
or draws a road. No glyph is automatically assumed to be a wall, water or floor.

## Quick demonstration

1. Select a map and open **Metadata & POIs… → Inspect & generate**.
2. Choose **Load entrance → shop → boss example**. This replaces region/POI/connection rules
   as an undoable edit, retaining field definitions/templates needed by existing
   symbols. It does not replace the painted map.
3. Choose **Preview generation**. The entrance remains fixed. Required shop and boss
   positions are selected, and an ordered road connects the three POIs.
4. Inspect the report, or use **View preview on map**. Reopen the workbench to apply.
5. Choose **Apply preview**. POIs and roads commit as one undo action.

For a richer map, open
[semantic-poi-world.project.json](../examples/semantic-poi-world.project.json) using
Open. It includes a cliff obstacle, costly woodland with oak/pine composition,
ownership and elevation layers, a fixed entrance, required shop/boss, and generated
roads. The example was generated and reopened successfully; it is a full project,
not a rules-only JSON file.

## User-defined fields and templates

**Fields & templates** defines namespaced field keys, display names and types:
text, number, boolean, choice, list, JSON object and weighted distribution. Numeric
fields can have bounds and units. Weighted fields use either percentages totaling
100 or relative likelihoods with a positive total; empty distributions are allowed.

Built-in fields are examples/bindings rather than a restriction on user meaning:

| Field | Meaning |
|---|---|
| `navigation.blocked` | Whether the cell is impassable |
| `movement.cost` | Positive traversal cost, at least 1 |
| `generation.protected` | Keep generation away from this area |
| `terrain.elevation` | Physical elevation, initially measured in metres |
| `poi.kind` | Arbitrary POI role text |
| `ecology.trees` | Percentage composition, including legacy forests |
| `encounter.table` | Relative encounter weights |

Create your own fields for ownership, quests, population, loot, building materials,
or other game data. The generation panel lets you bind custom boolean/number fields
to blocked, cost, protection and elevation roles. The legacy weighted-syntax field
is also configurable; changing it reinterprets legacy weighted expressions.

Templates group field values and can be applied to regions and POIs. The inspector
provides typed inputs and weighted-item rows. In Cell / region data, selecting a
template immediately fills inherited fields with its values, including protection,
traversal cost and weighted distributions. Unspecified fields show their field
defaults. Multiple templates follow the same ordered merge rules as saved metadata.

Editing a value enables its explicit override; existing overrides remain when
switching templates. Unchecking an override immediately restores the inherited
value. Inherited values remain template references in saved data, so they are not
silently converted to fixed per-region overrides. Save validates the entire rule set, so
removing or changing a field/template still referenced elsewhere is rejected.

## Universal shorthand and forest compatibility

Typed fields and shorthand use the same canonical values:

```text
Northern woodland | ecology.trees={"oak":70,"pine":30}; movement.cost=3
Borderland | ownership.faction="North Kingdom"; terrain.elevation=240
Ambush area | encounter.table={"wolves":6,"bandits":3,"merchant":1}
```

Define the field first. Assignments use `field=JSON`, separated by semicolons;
quoted strings and nested JSON can contain separators. No expressions or scripts
are executed. The optional label precedes `|`. Region/POI **Preview shorthand in
fields** fills the structured editor. Region save also reads pending shorthand
directly: a shorthand label supplies the region name, template values are inherited,
shorthand values override templates, and checked typed values override shorthand.
Invalid shorthand prevents saving and leaves the existing data untouched. POI
shorthand still uses the preview step to populate its editor.

The same typed syntax can be used in a palette symbol name. Its metadata becomes
symbol defaults, and structured values survive cleaned-name project/palette JSON
exports. Existing `Forest | oak:70, pine` (and `=` weights) remains supported, with
unweighted species splitting the remaining percentage. Legacy forest names continue
to work in ordinary projects. Semantic generation additionally validates the chosen
weighted field's distribution rules.

## Layers and metadata on cells

**Layers** manages the three starter visual layers plus additional visual layers.
Add a layer, optionally copy the active palette, rename it, change its stacking
order, or delete an added layer. Starter layers remain present for compatibility.
Visual order affects composition; it does not imply physical elevation.

Metadata/height layers have independent names, priorities, enabled state, overlay
visibility and colors. **Enabled** affects effective values/generation; **Show
overlay** affects inspection only. Height layers store numeric elevation through
fields and show region outlines; they do not create 3D surfaces or automatic stairs.

In **Cell / region data**, choose a data layer, templates and overrides. In Select
mode, choose **Rectangle**, **Line**, or **Freehand / cells** in the Brush panel
(desktop) or Tools sheet (mobile). Click individual cells or drag a shape. Use the
**Add**, **Remove**, or **Toggle** action to combine disconnected strokes. Keyboard
modifiers override the action for one gesture: **Shift** adds, **Ctrl/Cmd** toggles,
and **Alt** removes. Drag shapes across sector boundaries, or use additive gestures
on cells in other sectors. Activating another sector or navigating with mobile Pan
mode preserves the selection while Select mode is active. Selection counts list every
included sector. Gestures use
the logical world grid; visual gaps between sectors do not add cells. Escape or
**Clear selection** clears the selection.

Choose **Use current selection / tile** in the metadata form. The cell count
confirms the exact selection has been captured. Saving applies the selected templates
and explicit values to those cells only, including individual cells inside larger
visual tiles. Unselected gaps are preserved. The selection becomes compact rectangular
regions in the selected data layer, split at sector boundaries and saved together as
one undoable edit. Each region retains its own sector index and local coordinates.
For multi-sector selections, **Map index** shows a read-only list such as
`0, 1, 3, 4`; shared coordinate fields are disabled because each sector has different
local bounds. **Use a single rectangle instead** switches back to editable numeric
coordinates. Existing
regions remain in place; the new regions participate in ordinary priority/merge rules.
They can be inspected/edited individually afterward. The existing 10,000-region limit
still applies, and an oversized batch fails without changing data.

Changing coordinate fields switches the form back to one rectangle. Editing an
existing region also uses its rectangle; capturing a selection creates new regions.
With no selection, **Use current selection / tile** retains whole-tile targeting.
POIs require one rectangular footprint within a single sector, so irregular or
multi-sector selections are rejected there.
Selections are transient and are not saved as project data; assigned metadata is.
Loading another project clears the transient selection.
The cell inspector reports the total selection count and sector list, and inspects
its first selected cell,
so a gap at the bounding corner is never mistaken for a selected cell.

Visual copy/cut/paste retains complete-tile and label behavior for rectangles.
Irregular or multi-sector copy/cut is refused with an explanation instead of
including unselected cells. Use a rectangle within one sector for visual clipboard
operations. Metadata selection never expands to visual tile boundaries.

Resolution order is:

1. Field defaults.
2. Visible visual layers in display order: symbol defaults, then placement values.
3. Enabled data layers in increasing priority; regions in their stored order,
   template values before explicit region overrides.
4. Fixed or applied POI values, template values before explicit overrides.

Each field chooses override, numeric addition, list union, or conflicting-value
error. Weighted distributions use explicit override/error policies, never automatic
addition or normalization. **Inspect current selection / cell** shows effective
values and their contributing sources. **Hide / Show map data overlays** is available beside Metadata & POIs on desktop
and mobile, and inside the workbench. Its label and pressed state identify the
current view. The map-side legend lists saved-region counts, layer colors, template
names, and hidden/disabled layer status. Saved regions have tinted fills and outlines;
hover a cell for its saved region/template identities, or choose **Inspect selected
cell data…** above **Clear selection** in the desktop/mobile selection controls for
effective values and provenance. Turning overlays off changes the
view only. A layer's **Show overlay** and **Include data** remain independent.

Save results and validation errors appear beside the region save button and in a
persistent report above the scrolling form. A successful save selects the first
saved region for inspection. With an irregular selection, all compressed regions
are saved together; the confirmation reports the exact selected-cell and region
counts. Missing metadata layers, malformed shorthand and invalid values produce
visible errors without partially saving. Hidden overlays or disabled layers are
explicitly called out after saving.

## Fixed, required and optional POIs

POIs have stable identities, names, marker glyphs, map-local rectangular footprints,
templates/values and placement rules:

- **Fixed** retains the specified position.
- **Required** searches its map/allowed rectangle for an unblocked, unprotected,
  non-overlapping position.
- **Optional** can be omitted when no position fits. A required connection referencing
  it still fails if it is absent; advanced rules JSON can mark a connection optional.

Pick a location directly on the map or use a selection/tile. Boundary constraints
refer to the selected map; choose an outside map for an outer-world boundary.
An optional boundary-cell entrance/port restricts where a multi-cell POI connects.
Otherwise the planner chooses a clear boundary access point. Fixed overlaps and
invalid boundary constraints are reported.

Markers are semantic overlays and exported entities, not automatically carved
rooms/buildings. Fixed/applied footprints protect terrain generation. If protection
touches an existing larger tile, its entire footprint is protected. Manual editing
remains possible; regenerate/revalidate afterward.

## Roads, paths and networks

**Connections** supports a pair, ordered itinerary, or connected network. Append
POIs by name and reorder the itinerary. Networks use a geometric-proximity spanning
tree, with optional extra links; this is not a globally optimal network solver.

Enable **Draw visible route tiles** for roads/paths, or disable it to validate
reachability without painting. Roads use cardinal steps; paths allow diagonals but
cannot cut blocked corners. Metadata controls blocked cells and traversal costs.
Visible routing avoids other POI footprints and protected cells. No bridge carving
or glyph-based obstacle guessing is performed.

Minimum/maximum distance refers to the shortest traversable cell-graph step count,
not an artificially lengthened road. Traversal costs steer the drawn path separately.
An ordered itinerary alone does not enforce progression. Configure
[keys, locks and physical prerequisites](progression.md) to require key acquisition,
prior visits and absence of physical shortcuts.

Visible pieces have configurable 1–8-cell width/height, foreground/background and
road/path style. Dimensions must divide each map; POI boundaries need clear access
to that lattice. Align a larger POI/port or use 1×1 pieces if no access fits. Shared
pieces merge junction directions; different overlapping lattices are rejected.

The default output is a dedicated POI roads visual layer. Existing output layers
can be selected; replacing manual tiles requires explicit permission. Regeneration
replaces semantic-generated roads, retaining unrelated manual data. Manual route
edits do not automatically reroute neighboring pieces.

## Transactional terrain and connection generation

Optionally stage the current weighted/Perlin settings on a chosen terrain layer
before POI placement/routing. Configure those settings through Generate first, or
use the initialized defaults. Fixed/protected footprints are preserved.

Preview validates metadata, stages terrain on detached layers, places POIs, plans
connections, checks distances/ports/output collisions and displays the result.
Failure leaves map data and undo history unchanged. Applying a valid preview commits
terrain, POIs and roads together. Editing the project invalidates an old preview;
apply also checks a project fingerprint rather than trusting stale results.

Seeded placement uses bounded retries. Search exhaustion means no solution was found
within the configured budget, not a proof that no possible map exists. Fixed
contradictions, unreachable goals, invalid data and output collisions have explicit
reports. Limits are 100 placement attempts (default 20), 100,000 candidate positions,
2,000,000 search-node expansions, and 100,000 world cells for generation/resolved
export. Overlay compilation allows 2,000,000 covered-cell associations.

## Persistence, migration and exports

Ordinary projects without these features continue saving schema v3. Activating
semantic data or additional visual layers saves **v4**, with a root `semantic`
configuration. Its configuration version is 1 for basic semantic rules and 2
when keys/progression are used. The advanced **Project rules
JSON** tab edits that semantic object, not an entire project.

v1/v2/v3 projects still load. v4 preserves fields, templates, data layers/regions,
POIs, connection requirements, settings and generation reports, along with existing
palettes, fonts, labels, forest metadata and visual placements. Added visual layers
are not populated with starter defaults on reload. Selected-map JSON filters/rebases
regions and POIs and keeps only connections whose POIs remain in that map. Older
editors cannot read v4; legacy export rejects semantic projects rather than losing data.

**Export resolved game JSON** outputs `terrascii-game-map` version 1 for basic
semantic data, or version 2 for progression: field definitions,
effective per-cell values, placed/unresolved POI status and positions, connections,
and generation summaries. `visualLayers` carries expanded placement glyphs, styles,
original symbol metadata and route topology, so an engine can reconstruct the map
geometry and roads without resolving the authoring symbol dictionary. Use the
authoring project for complete palette/font assets and inherited rendering defaults. Optional provenance explains where values came from.
Generation status is validated, stale, or not-generated; project edits can require
regeneration. Unresolved required POIs are explicitly marked rather than appearing
as entities at their authoring placeholder coordinates.

Project JSON is the authoring export. HTML/TXT/ANSI export visual content with their
existing limits; they do not preserve these semantic rules or metadata/POI overlays.
Local JSON files remain important when browser storage is full.

Current caps are 64 visual layers, 64 data layers, 256 fields/templates/POIs/connections,
10,000 metadata regions, and 5 MiB for semantic configuration. These are practical
bounds rather than the former fixed three-layer design. Units are explicit field
metadata; routing currently uses blocked/cost values, not automatic elevation slopes.

## Verification

```sh
node scripts/check.mjs
# With a local server on port 3000 and Playwright/Chromium installed:
python3 tests/semantic_tools_smoke.py
```

Pure tests cover typed values, shorthand/legacy parsing, merge provenance/conflicts,
metadata references, placement constraints, cost-aware paths, networks, rectangular
pieces, reachability-only links and v4 validation. Browser coverage includes the
weighted template editor, extra layers, stage/preview/apply, failed-plan atomicity,
protection, history, cleaned exports and source/portable desktop/mobile behavior.
See [current validation](validation-4.0.0.md) for the complete regression run.

## Completed goal and acceptance checklist

The universal metadata and semantic-generation implementation is complete for the
scope below. These features work together in the source editor and portable build.

| Requested outcome | Delivered workflow |
|---|---|
| User-defined meaning beyond forests | Typed fields, weighted distributions, templates and safe shorthand |
| Layer data on one or many cells | Independent metadata/height layers, overlapping rectangles and cell provenance |
| Expand beyond three layers | Additional visual layers with explicit order, separate from data priority |
| Place entrances, shops, bosses or other roles | Fixed, required and optional POIs with footprints, ports and constraints |
| Connect two or more locations | Pair, ordered and network connections; visible roads or reachability checks |
| Enforce semantic progression | Reusable keys, prerequisite visits and optional physical shortcut checks |
| Preview and recover safely | Detached generation, stale-preview rejection and one-step undo/redo |
| Integrate with a game | Versioned authoring JSON and resolved game JSON with rules and proof status |
| Preserve existing projects | Legacy loads and forest syntax; ordinary projects retain schema v3 |

Start with either worked project linked above and in the [progression guide](progression.md).
The [validation report](validation-4.0.0.md) records the regression evidence.
Automatic bridge/stair construction, consumable inventory and arbitrary gameplay
simulation are separate future extensions. Physical elevation is currently metadata;
it does not automatically add transitions or change navigation.

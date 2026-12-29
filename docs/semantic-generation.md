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
roads. World/forest assignments belong to Terrain, ownership to Structures, and
elevation to Underground. Select those tilemap layers to inspect their data.
The example was generated and reopened successfully; it is a full project,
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
defaults. Cell assignments use one template preset; POIs can still compose templates.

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

**Layers** manages the three starter tilemap layers plus additional tilemap layers.
Add a layer, optionally copy the active palette, rename it, change its stacking
order, or delete an added layer. The visual stack list shows the topmost layer
first: down moves a row downward and lowers its render priority; up brings it
forward. Saved numeric order remains bottom-to-top for rendering. Each cell on each tilemap layer has **at most one
metadata assignment**. Different cells on the same tilemap layer can use different
metadata types. The same coordinates on another tilemap layer have an independent
assignment. A whole tilemap layer is not restricted to a single metadata type.

Metadata/height **types** provide names, colors and enabled/overlay controls. They
are reusable across cells and tilemap layers. Height values remain ordinary numeric
metadata; they do not create 3D surfaces or automatic stairs. A cell assignment has
one type, an optional single template preset, and explicit values. Regions are a
compact way to store cells sharing that assignment, not independently overlapping
layers of data within a tilemap layer.

Choose **Tilemap layer to inspect and edit** at the top of the workbench, or select
a layer in the normal layer panel. **Cell / region data** shows this target layer
and lists its regions only. Choose a metadata type and template preset, then edit
values. Template values appear as inherited defaults; editing enables an override,
and unchecking an override restores inheritance.

In Select mode, choose **Rectangle**, **Line**, or **Freehand / cells** in the Brush
panel or mobile Tools sheet. **Add**, **Remove**, and **Toggle** combine disconnected
strokes; Shift adds, Ctrl/Cmd toggles, and Alt removes. Shapes and additive strokes
can cross sector boundaries. Activating another sector or using mobile Pan preserves
the selection while Select mode is active. Gestures use the logical world grid;
visual gaps between sectors do not add cells. Escape or **Clear selection** clears
it. Loading a project clears transient selections.

Choose **Use current selection / tile** to capture the exact cells. Multi-sector
selections display a read-only sector-index list; shared coordinate fields are
disabled because local bounds differ. **Use a single rectangle instead** restores
editable numeric coordinates. With no selection, the capture button can target a
whole visual tile. POIs and visual copy/cut still require a single-sector rectangle.

### Replace, confirm, erase and edit

Saving replaces the complete previous assignment on the targeted cells of the
selected tilemap layer. It does not accumulate regions or retain fields from the
previous metadata type. Neighboring cells, gaps and other tilemap layers remain
unchanged. Old regions are split around the replacement as needed, with all changes
saved in one undo action. The 10,000-region and existing configuration limits apply;
invalid or oversized changes fail without partially saving.

When another metadata type already occupies targeted cells, an inline confirmation
names the old/new types, target tilemap layer and affected-cell count. Choose
**Replace metadata** or **Cancel replacement**. Nothing changes before confirmation;
cancellation leaves data/history intact. Editing the form invalidates its pending
confirmation. First assignments and ordinary edits within the same type save directly.

The assignment card identifies the metadata type, template and explicit overrides
at the first selected cell. **Edit this cell** edits only that location, even when
it belongs to a larger region. **Edit entire region** deliberately edits all cells
in that stored rectangle. **Erase metadata on target cells** removes assignments
only from the targeted cells on the selected tilemap layer. **Delete entire region**
removes the selected stored region. Undo/redo applies to each completed operation.

Resetting the grid clears the current selection, captured metadata target and last
hovered cell. A reset removes the POIs and their progression rules together.
Save a copy first. Rectangle and exact-cell targets must fit the current sectors.

### Inspection and resolution

**Inspect selected cell data…**, above **Clear selection**, defaults to the selected
tilemap layer. It shows that cell's assignment card, readable values and sources,
and JSON with the owner layer identity and assignment. Values use field defaults,
that layer's symbol/placement values, then its enabled assignment's template and
explicit values. A disabled type remains listed but does not contribute values.

**Resolved all tilemap layers** is a separate combined view. In tilemap stacking
order, it includes visible symbol/placement values and enabled cell assignments;
fixed/applied POI values follow. Enabled cell metadata contributes even if the visual
layer is hidden; type **Include data** controls that contribution. Field policies
can override, add numbers, union lists or report conflicts across tilemap layers.
Such resolution never creates multiple cell assignments within one tilemap layer.

Read each field from its resolved value down through its ordered inputs. The
first input is the default when defined. Each contributing template and explicit
value appears separately. Override uses the last input, so moving a layer above
another can change the exported result. Add numbers includes the default. Combine
lists retains the first occurrence of each item. Report conflicting values requires
explicit inputs to agree and names both sources if they differ. Weighted fields
use a whole distribution at a time, with percentages totaling 100 for a populated
set or relative weights compared within that set. Inspect the JSON for the same
ordered provenance. See the [worked overlap check](designer-validation.md#worked-overlap-check).

Undo, Redo and load clear previous action messages. The generation report derives
its proof status from the same project check used by game export. After an edit,
treat stale results as unverified until a new preview is successfully applied.
For variable placements, exhausting the attempt limit only describes that search.
Review the last constraint, move a POI or increase the attempt limit.

**Hide / Show map data overlays** changes the view only. Overlays, hover identities
and the legend follow the selected tilemap layer, so editing another layer reveals
its own assignments at the same coordinates. Type overlay visibility and data
inclusion remain independent. Save confirmations/errors remain above the scrolling
form and beside its save button; hidden overlays and disabled types are called out.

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
road/path style. The shared **Paint all symbols at 1 × 1** setting defaults on and
makes generated connection pieces 1×1, including staged terrain. Disable it to use
the configured piece dimensions. Saved connection settings are preserved in either
mode; the generation report records the applied sizing mode. Changing it invalidates
a pending preview. POI reservation footprints retain their authored extents.
With compact sizing off, dimensions must divide each map; POI boundaries need clear access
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
configuration. Cell assignments use configuration version **3**, with a
`tilemapLayerId` on every stored region. Basic rules without cell assignments can
still use version 1, and progression-only rules version 2. The advanced **Project rules
JSON** tab edits that semantic object, not an entire project.

v1/v2/v3 projects still load. v4 preserves fields, templates, data layers/regions,
POIs, connection requirements, settings and generation reports, along with existing
palettes, fonts, labels, forest metadata and visual placements. Added visual layers
are not populated with starter defaults on reload. Selected-map JSON filters/rebases
regions to the active tilemap layer and selected sector, rebases POIs, and keeps
only connections whose POIs remain in that sector. Imported metadata must satisfy
the one-assignment rule; conflicting overlaps and unknown owner layers are rejected. Older
editors cannot read v4; legacy export rejects semantic projects rather than losing data.

**Export resolved game JSON** outputs `terrascii-game-map` version **3** for cell
assignments, including `metadataTypes` and each region’s tilemap owner; versions 1
and 2 remain for basic/progression-only data without cell assignments. It includes: field definitions,
effective per-cell values, placed/unresolved POI status and positions, connections,
and generation summaries. `visualLayers` carries expanded placement glyphs, styles,
original symbol metadata and route topology, so an engine can reconstruct the map
geometry and roads without resolving the authoring symbol dictionary. Use the
authoring project for complete palette/font assets and inherited rendering defaults. Optional provenance explains where values came from.
The optional visual layer `order` is numeric when explicitly set. When omitted,
use Underground 0, Terrain 1, Structures 2 and the zero-based array index for
other layers. Composite in ascending order, keeping array order for ties.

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
| Layer data on one or many cells | One assignment per cell per tilemap layer, reusable types, exact replacement and provenance |
| Expand beyond three layers | Additional tilemap layers with independently editable cell metadata |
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

# Connected roads and water routes

In Generate, configure **Road / water route pieces**. **Paint all symbols at 1 × 1**
defaults on and generates one-cell pieces. Turn it off to use the configured width
and height, which can be 1–8 cells and must divide each map's width and height. For example, an 18×18 map accepts
2×3 pieces; a width of 4 is rejected. Endpoints snap down to piece origins. A piece
stays in one map; adjacent pieces connect across map boundaries.

Roads and rivers use cardinal connections. Paths and streams can connect diagonally,
without passing through blocked corners. A seeded A* planner joins each source and
destination. The meander control adds deterministic variation to its traversal cost.
This replaces the earlier random walker and guarantees complete routes or an error.
The same seed and inputs reproduce the same route; geometry differs from old builds.

All route pairs in one generation run share a connection graph. Crossings merge
connections and use the configured junction glyph. If different route types share
a piece, the later pair controls its style. Route glyph fields accept one printable
Unicode grapheme, including combining sequences. Set foreground via the route style
and optional background via the common piece controls for broader colored areas.

**Skip** treats any occupied symbol footprint or explicitly colored cell as blocked.
An occupied endpoint or unreachable destination rejects the entire operation.
**Overwrite** replaces complete touched tiles. All route pieces are planned and
validated before committing. Routes can cross all world maps; the map selection
limits lakes and terrain generation. Labels do not block routes.

Lake rings remain single-cell regions. Water generation stages lakes on a detached
layer and plans routes against that staged result. Any failure leaves the original
map and undo history unchanged. Skip also protects arbitrary existing symbols from
lake writes. A successful run creates one undo action for lakes and routes together.

Project JSON and presets persist piece settings. Placements store
`semantic.route = {kind, connections}`; each connection is a signed lattice step,
e.g. `"1,0"`. This is the generation topology, not a live routing constraint: manual
painting, erasing, or moving route pieces does not automatically reroute neighbors.
Regenerate to rebuild the network after manual structural edits.

The shared 1 × 1 setting preserves configured route dimensions and presets; turning
it off restores them for the next generation. The refreshed terrain palette keeps
recognizable river channel marks; existing saved palettes and route styles remain project-owned.

For a reusable settings example, import
[connected-routes.preset.json](../examples/connected-routes.preset.json).
Run `node tests/route-planner.test.cjs` and, with the app served on port 3000,
`python3 tests/route_tools_smoke.py`. See [validation](validation-4.0.0.md) for the
complete source/portable and desktop/mobile checks.

## Semantic POI connections

**Metadata & POIs…** adds named-POI pairs, ordered itineraries and connected networks,
with metadata-defined blocked/cost/protection fields and shortest-path constraints.
That workflow can stage terrain and apply POIs/roads together after a valid preview.
The existing Generate road/water controls retain their coordinate-based route pairs;
they now respect semantic protection, while cost-aware POI constraints use the new
workbench. See [the semantic generation guide](semantic-generation.md).

For routes that must obey gameplay order, configure [progression rules](progression.md):
keys/locks and prerequisite visits can make the intended sequence mandatory. Physical
prerequisite checks reject routes around a gate; a drawn itinerary alone does not.

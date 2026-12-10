# Keys, locks and physical progression

Open **Metadata & POIs… → Inspect & generate** and choose **Load key → gate → boss
example**. Preview, review the progression report, then apply. This replaces region/
POI/connection rules as an undoable edit, retaining declared fields/templates and
painted map data. Its partition spans the world so neighboring maps do not provide
an accidental route around the gate.

A saved worked project is available in
[examples/key-gate-boss.project.json](../examples/key-gate-boss.project.json).
Open it through the project JSON loader to inspect the rules and generated map.

## Author the rules

In the **POIs** tab, each marker can specify:

- **Keys granted here:** user-defined key IDs, one per line.
- **Keys required to enter:** every listed key must be available.
- **POIs that must be visited first:** explicit prerequisite marker identities.
- **Terrain must force those visits:** reject physical shortcuts around prerequisites.

The entire footprint of a locked POI is blocked until its requirements are met.
A configured boundary entrance/port determines where visiting/pickup occurs.
Names and glyphs remain presentation; IDs connect rules and are exported.

In **Inspect & generate**, enable progression, choose the start and required goals,
and optionally supply starting keys. Choose the movement model used by the game:
cardinal or diagonal without blocked-corner cutting. Save rules, or preview/apply
them together with other pending generation settings.

Example: a key POI grants `silver-key`; a gate requires `silver-key`; the boss
requires a visit to the gate. Enable the boss's physical-prerequisite check to ensure
the terrain forces passage through that gate, rather than merely drawing a road
through it. More elaborate key names and prerequisite chains use the same controls.

## What is proved

The validator starts with the configured inventory, computes reachable terrain,
collects keys/visits, and repeats until no new events can occur. All selected goals
must become reachable. The report lists acquisition waves, granted keys, visited
and unreachable POIs. Waves express dependency rounds, not elapsed turns.

The model assumes reusable, non-consumable keys, persistent visits and undirected
movement. Collecting an accessible key never removes another capability. This
monotonic model supports complete reachability checks without enumerating every
possible inventory combination. It does not model consumable keys, switches that
close earlier routes, mutually exclusive quests, one-way passages or inventory limits.

For a physical prerequisite, the validator removes that prerequisite's footprint
and tests whether the target is still reachable with locks otherwise open. If it
is, there is a bypass and generation rejects. The target must itself be reachable;
a blocked target is not accepted as a vacuous proof. These checks use the whole
traversable world, not only drawn roads or the current map.

Ordered roads alone still describe an itinerary. Logical visit requirements impose
an access condition; physical prerequisite checks additionally require terrain to
force the visit. Select the explicit physical option when shortcuts must be rejected.
Road distance constraints still measure static shortest terrain paths, not total
travel including every key-collection detour. With progression enabled, distance
checks use the configured game movement even when the drawn road style differs.

## Planning, failures and editing

Progression runs inside the existing transactional planner. Seeded required POI
placements can be retried when they violate progression. Fixed contradictions,
missing starts/goals, self-locked keys, prerequisite cycles, unreachable goals and
physical bypasses produce reports. Failure does not change terrain, POIs, output
roads or undo history. A valid terrain/POI/road/progression result applies as one
undo action.

Progression shares the 2,000,000 search-node budget. Existing world, candidate and
attempt limits remain; budget exhaustion is not proof of impossibility. Up to 64
distinct key IDs and 64 selected goals/prerequisites per list are supported.

Changing terrain or rules makes an earlier proof stale. Re-preview and apply to
validate the current map. Automatic bridge carving, height transitions and automatic
construction of a suitable dungeon remain future work; blocked/cost data and POI
placement define the terrain the current validator uses.

## Persistence and game integration

Authoring project format stays v4. Cell assignments use **semantic configuration
v3**, including their tilemap owner; the worked progression example and its resolved
game export use version 3. Basic/progression-only configurations without cell
assignments can still use versions 1/2. Imports enforce the one-assignment-per-cell
rule and reject overlapping assignments within a tilemap layer. Older builds reject
configuration v3 rather than ignore ownership or gameplay conditions.

Game exports include starting inventory/movement, grants/requirements/visit rules,
physical-check flags, POI footprints/ports, and the progression report. Static
per-cell navigation values describe terrain; your game must also enforce exported
conditional POI access, grant keys and record visits. The editor validates the
level model; it is not a running gameplay engine.

Use `generation.status === "validated"` and the current progression proof before
relying on a result. A stale export retains diagnostic history but marks the
progression proof non-current/non-validated. Selected-map export refuses explicit
cross-map start/goal/prerequisite or missing-key-source dependencies; use a full
project export to preserve them. Subset exports do not retain the original proof.

## Checks and example

```sh
node tests/progression-model.test.cjs
node scripts/check.mjs
# With source served on port 3000 and Playwright/Chromium:
python3 tests/progression_tools_smoke.py
```

Coverage includes key-before-lock waves, prerequisite cycles, self-locked keys,
starting inventory, port-specific pickup, physical bypasses, config-v3 persistence,
undo/redo, safe failure, game export and desktop/mobile source/portable interaction.
See [semantic generation](semantic-generation.md) and [validation](validation-4.0.0.md).

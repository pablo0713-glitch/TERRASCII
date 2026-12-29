# TERRASCII documentation

These guides describe the current `work` branch, including all changes made during
the character-system revamp. Application version remains 4.0.0; ordinary projects use v3 and semantic features use v4.
The release notes distinguish the initial packaged checkpoint from later updates.

## Start and browse

- [Project README](../README.md): run, build, examples, checks and packaging.
- [Complete feature inventory](../FEATURES.md): interfaces, editing, symbols and formats.
- [Symbol Library](symbol-library.md): search, manual Unicode input, builder pickers,
  defaults and painting.
- [Unicode category coverage](unicode-collections.md): counts, ranges, spacing and widths.
- [Default terrain palette](default-terrain-palette.md): the 48-symbol map legend plus
  Clear, library provenance, and adopting defaults in an existing project.
- [Custom/language symbol packs](symbol-pack-imports.md): UTF-8/JSON format and limits.

## Edit and generate

- [Keys, locks and physical progression](progression.md): inventory/visit requirements,
  reachability proofs and shortcut detection.

- [Universal metadata and semantic generation](semantic-generation.md): typed fields,
  per-cell tilemap ownership, confirmed replacement, layer-scoped editing, POIs,
  staged terrain, roads and constraints.

- [Variable footprints](variable-footprints.md): default compact painting, larger
  tiles, selection, clipboard, hover names and palette access.
- [Labels, fonts and placed tiles](scene-editing.md): shaped text and direct transforms.
- [Font tools](font-tools.md): system/local preferences, fitting and embedding.
- [Terrain generation](terrain-generation.md): weighted/Perlin packing and presets.
- [Connected route pieces](connected-routes.md): roads, water, topology and transactions.
- [ANSI interchange](ansi-interchange.md): color shading, import and export restrictions.

## Data, compatibility and verification

- [Unicode data model](unicode-foundation.md): graphemes, anchors, occupancy and migration.
- [Architecture](../ARCHITECTURE.md): module responsibilities, state and generation.
- [4.0 notes and migration](release-4.0.0.md): initial release and subsequent session updates.
- [Skydive QA checklist](skydive-qa.md) covers the portable test build.
- [Nine-step designer validation](designer-validation.md) tracks manual findings and remaining checks.
- [Current validation](validation-4.0.0.md): verified checks and remaining manual coverage.

Documentation links describe source files and generated outputs. Build/release files
in `dist/` are ignored by Git and must be regenerated from the checkout; an earlier
ZIP does not automatically gain later source or documentation changes.

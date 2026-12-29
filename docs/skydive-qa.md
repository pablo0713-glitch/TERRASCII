# TERRASCII 4.0.0 QA 3

Test this archive only. The deployed site can contain an earlier revision. Extract the ZIP to a new folder and open index.html in a fresh Edge profile. Keep the build fingerprint from SHA256.txt with the results. Use the bundled examples and disposable project copies. Leave personal files, existing profiles and browser storage untouched. Keep all evidence local. Do not publish, push, or submit issues.

## QA3 priority retest

1. Open the untouched key-gate-boss project. Confirm the current proof in Inspect & generate. Close the workbench. Open Generate Terrain and dismiss with X without editing. Verify validated and current are true. Repeat with Cancel and a backdrop click. Reload after autosave and check again. With provenance enabled, compare the downloaded game JSON byte for byte with the bundled reference.
2. Tab to Grid and press Enter. Focus should start at Grid columns. Tab and Shift+Tab through all controls twice. The toolbar must stay out of the sequence. Press Escape from an input. Expect focus back on Grid. Press Enter again, click Cancel and verify Enter reopens Grid. Check X and a completed reset on disposable copies.
3. Verify a real edit still invalidates the proof. Paint on an empty cell, check stale status, undo and confirm current validation returns.
4. The seed-42 semantic world check compares full planner results, then compares two saved project exports after Apply, Undo and Apply. Expect 44 generated road tiles. Their placement IDs and the derived project signature can differ. Report differences in coordinates, routes, costs, POIs, symbols, progression or any other field.

QA2 passed reset history, coordinate clearing and reference export comparison in Edge. The project owner verified 3.0 migration separately. Focus on the checks above and remaining keyboard coverage.

## First pass · stop on project loss or corruption

1. Open the editor offline. Check the palette, symbol library and grid. Choose Open, cancel, and verify the project is still present. Choose Open again and select examples/unicode-scene.project.json. Save a new copy with a distinct name. Compare its reopened labels, glyph sizes, fonts, colors, palettes and layer order with a screenshot of the original.
2. Make a recognizable edit, wait for the autosave indicator, and reload. Record whether it survives. File URL storage depends on browser settings. Keep downloaded JSON copies. Try opening a disposable text file containing only `{"version":2}` saved as broken.json. Expect an error and an unchanged project. Verify Undo still works.
3. On a disposable copy, change Grid Configuration to one 8 × 8 sector. First clear a dimension and attempt reset. Expect refusal. Cancel and verify nothing changed. Reopen and reset with valid values. Expect an empty grid with no stale coordinates, selections or previous undo history.
4. Follow the worked overlap check in designer-validation.md. Inspect the same cell on each layer and in the combined view. Compare sources with the game export after changing stack order. Confirm an invalid negative cost explains the minimum. Verify the same-layer replacement warning, Cancel, replacement, Undo and Redo.
5. Reopen the two-sector Unicode example. Select disconnected cells on both sides of the boundary. Save a template to those cells. Check neighbors, erase one cell, undo and reopen a saved copy. Export a single sector on Structures. Open the export and save again. Expect one copy of each layer ID and no assignments from other sectors.

## Second pass · generation and interchange

6. Open examples/semantic-poi-world.project.json. Preview twice with identical settings and seed. Compare POI locations and routes. Apply, undo and redo. Check the banner and roads together. Move a POI and create a high-cost strip with a cheap detour. Then block every crossing across the entire world. Failed preview must disable Apply and preserve saved project data.
7. Open examples/key-gate-boss.project.json. Enable value provenance and compare the resolved game export with examples/key-gate-boss.game.json. Inspect the key grant, gate requirement, boss visit rule and proof status. Paint a different symbol on an empty cell and export again. Expect stale status. Preview and apply valid rules, reopen a saved copy and confirm current validation. Test a self-lock and a gap in the partition separately on copies. Expect both previews to fail.
8. On desktop and a narrow viewport check long field names, Unicode input, modal scrolling, buttons and keyboard focus. Test 1 × 1 enabled and disabled with a 2 × 3 symbol. Confirm the setting affects future strokes and generation without resizing existing tiles. Test palette import, Undo and Redo on a visible non-terrain layer.
9. If time permits, repeat editing and undo on a 64 × 64 sector and record any delays. Avoid testing maximum grids on the user's machine.

## Report

For every case record pass, fail, blocked or untested. Include build fingerprint, OS, browser version, viewport, launch method, seed, sector and coordinates, active layer, exact steps, expected and observed result. Attach minimal disposable projects and screenshots for failures. Flag data loss, wrong export values, invalid progression accepted as valid, or failed recovery as release blockers. Preserve originals and stop the affected scenario if one occurs.

Integration with a game engine and independent user sessions are outside the 4.0 release criteria.

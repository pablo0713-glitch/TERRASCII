# TERRASCII 4.0 designer validation

For the current QA3 handoff, follow the [focused retest](skydive-qa.md).
The table below preserves the earlier exploratory plan and observations.
The repository records subsequent results in docs/validation-4.0.0.md.

The 29 December 2026 exploratory pass used the deployed GitHub Pages build with an existing Edge profile. The branch and fresh-profile baseline were unverified. The table incorporates follow-up tests. It records one operator's observations and leaves release sign-off open.

For the next pass, record the work-branch commit, browser, device and seed. Start with a fresh profile and copies of backed-up projects. Use the [Skydive checklist](skydive-qa.md) for local QA. Engine integration and independent sessions are outside the 4.0 release criteria.

| Step | Observed | Next pass and acceptance criteria |
| --- | --- | --- |
| 1. Baseline | Backup made. The project owner manually verified 3.0 migration. | Migration complete. Use the bundled Unicode example for routine save and reopen checks. |
| 2. Tiny map | On an 8 × 8 sector, a single cell and a 3 × 3 region inherited North, cost 2 and oak weight 3. Outside cells were unassigned. Duplicate keys and negative cost were refused. | Reset after hovering at (11,3). Verify a valid target. Enter −1 in a minimum-zero field. Verify the message explains the bound and the saved project stays unchanged. |
| 3. Overlap | Terrain and Structures resolved South or North according to stacking. Sum gave 5, union removed duplicates, and conflicting owners were refused. | Repeat the worked check below. Compare every displayed contribution with Inspection JSON and export with provenance enabled. |
| 4. Visual layers | With compact sizing off, the 2 × 3 tree at (4,4) retained elevation 7 at (5,5) and default 0 at the anchor. Undo and Redo worked for elevation. | Confirm the arrows change visual order and override precedence together. Verify the assigned elevation stays on its own cell and layer. |
| 5. Recovery | Reopening retained the tree, order, cell elevation and sampled metadata. | Test disconnected cross-sector edits, Undo and Redo, full save and selected-map export. Missing external progression dependencies must produce a clear refusal. |
| 6. Roads | Entrance, shop and boss produced 15 pieces. Undo removed roads and Redo restored them. A blocked column with a fixed boss exhausted 20 attempts and disabled Apply. | Move a POI. Compare an open route with a high-cost strip and a cheaper detour. Block all crossings. Compare saved project data and history before and after failure. Check messages after Undo, Redo and reload. |
| 7. Progression | Silver key preceded gate and boss. A self-lock and physical bypass were rejected. Painting water made the proof stale. | Restore a valid layout. Preview and apply again. Reopen and export. Confirm a current validated proof with the expected order. |
| 8. Game export | One original cell and the example's POI grants, key requirements and physical visit rules were checked. The edited example's proof was stale. | Compare known cells, grants, requirements and proof status with the editor and saved project. |
| 9. Independent use | Optional after release. | Ask testers to mark an owned forest, add costly terrain and connect an entrance to a locked boss. They should finish unaided and explain the resolved data. |

## Worked overlap check

1. Set up an owner field with Override, a cost field with Add numbers and default 0, and a list with Combine lists and default `[]`. Use a separate custom cost field for this check. The built-in traversal cost has a minimum of 1.
2. At (2,2), assign North, 2 and `["river","shared"]` on Terrain. On Structures assign South, 3 and `["forest","shared"]`. Use the same enabled metadata type for both.
3. With Structures above Terrain, choose **Resolved all tilemap layers**. Expect South, 5 and `["river","shared","forest"]`. Move Structures below Terrain. Expect North, 5 and `["forest","shared","river"]`.
4. Hide the overlay. Expect unchanged results. Disable the shared metadata type. Both assignments stop contributing. Re-enable it and choose **Report conflicting values** for owner. Check that both layers and values appear in the error.
5. Restore Override. On one layer only, try replacing the assignment with a different metadata type. Cancel first, then confirm. Verify the other layer is intact and one Undo restores the original assignment.

Record the project copy, steps, expected and actual results for each issue. Hold broader release for data loss, incorrect resolution, false validation or save/reload failures. The repository tracks automated checks separately in docs/validation-4.0.0.md.

---
name: sculta-assets
description: Design, refine and inspect 3D game props, buildings, modular scenery and low-poly static assets using Sculta. Use for .sculta sources and game-ready GLB exports.
---

# Sculta 3D game modeling assets

Use the OhMyGame plugin entries below. The accompanying upstream.md is the Sculta 0.6.0 reference for geometry and recipes. Use plugin entries in place of its command-line and standalone MCP examples. No separate installation, model subscription or shell commands are needed.

1. Match the game's scale, viewpoint, art style, directory and triangle budget. Read `ohmygame_plugin_sculta_list` and the current panel selection. For edits read the exact selected `model.sculta` or the imported `.sculta` first. Keep the same lowercase name and edit the source. Preserve named groups used by the game.
2. Use `ohmygame_plugin_sculta_status` for diagnostics, `ohmygame_plugin_sculta_spec` for syntax and topic `patterns` for multipart props. Model Z-up in meters with the footprint centered at zero and the base grounded. The exported GLB is Y-up. Break down the silhouette, add bevels selectively, use named PBR materials, group moving pieces and assign pivots. Use named `inst` copies for repeated parts. Prefix helpers with `_`. Avoid file imports. Prefer few segments for mobile.
   Part and instance names share the exported node namespace. Give each `inst(..., name=...)` a distinct name and check any numbered copies against existing part and instance names. For example, use `inst(Shelf, name="DisplayShelf", at=[(0,0,0.235)])` to copy the `Shelf` part. If Sculta reports a collision, rename the new instance and rerun the build.
3. Call `ohmygame_plugin_sculta_generate` with `name`, complete `code` and optional `budget`, or `ohmygame_plugin_sculta_export` with a project file. These create candidates only. Inspect the returned `preview.png` and `ohmygame_plugin_sculta_inspect` by `name` and `revision`. For complex props do 2–3 focused visual passes. Check proportions, contact warnings, clipping, triangles including instances, scale and grounding. Keep decorative overlaps intentional. Use `ohmygame_plugin_sculta_render` on the source for another angle.
4. Give the user the preview and measurements. Wait for their choice before importing. Use `ohmygame_plugin_sculta_import` with `name` and `revision` for first import. Only set `update` after explicit approval to update the linked path. Existing exports stay intact until approved. If a path changed outside the workbench, re-export the project source for review. Never edit GLB bytes. Attach the GLB to the requested game object only when requested, and verify in play.
5. In `ohmygame-plugin-sculta/three`, use `models/` as destination. Keep `BootL`, `BootR` and `Lid` nodes for procedural motion.

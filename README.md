# Sculta (`ohmygame-plugin-sculta`)

An OhMyGame 3D game modeling plugin for generating, inspecting, versioning, and importing editable low-poly GLB assets powered by [Sculta](https://github.com/wrong-nebula/sculta) (v0.6.0).

## Features

- **Chat-Driven 3D Game Modeling**: Generate static props, modular buildings, and low-poly game scenery from natural language using Sculta-Pipe source scripts and built-in game-asset guidelines (`sculta-assets` Skill).
- **Native-First + Offline WASM Runtime**: Automatically detects and uses native Rust `sculta` and `sculta-mcp` (0.6.x) when installed, and seamlessly falls back to the bundled offline `sculta-3d` WASM CLI and MCP server via `@node` — zero extra installs or API keys required.
- **Interactive 3D Workbench (`Sculta`)**:
  - Real-time Three.js orbit viewer with Shaded, Wireframe, and Four-View (`Quad`) modes, toggleable ground grid, and reset view.
  - Actual instanced triangle count, part/mesh/material breakdown, meter dimensions, grounding check, and separated watertight vs. decorative overlap inspection notes.
  - Revision history selector, one-click send/drag to chat for iterative edits, and protected in-place import/restore that keeps paired `.sculta` + `.glb` files synced without breaking game references.
  - Ships with 7 ready-to-inspect starter samples (`chest`, `robot`, `lamp`, `barrel`, `arch`, `crystal`, `wall`).
- **Playable Three.js Starter (`ohmygame-plugin-sculta/three`)**: *Tide Ruins / 遗迹寻宝*, a low-poly 3D exploration mini-game featuring all 7 models with editable `.sculta` sources in `models/` and procedural `BootL` / `BootR` / `Lid` animations.

## Agent Tools

| Tool | Purpose |
| --- | --- |
| `ohmygame_plugin_sculta_status` | Check active runtime (`native` / `wasm`), version, and MCP server |
| `ohmygame_plugin_sculta_spec` | Query Sculta-Pipe syntax or advanced modeling topics (`patterns`, `deform`, `curves`, `uv`, `remesh`, `scene`, `stdlib`, `limits`) |
| `ohmygame_plugin_sculta_generate` | Build an editable candidate revision (GLB + quad PNG + stats) from Sculta-Pipe code or a bundled sample |
| `ohmygame_plugin_sculta_export` | Rebuild a project `.sculta` source file as a new reviewable candidate |
| `ohmygame_plugin_sculta_render` | Render a project `.sculta` source in `quad`, `iso`, `front`, `back`, `left`, `right`, or `top` view |
| `ohmygame_plugin_sculta_inspect` | Inspect a project `.glb` or generated revision for instanced triangle count, dimensions, materials, and lint notes |
| `ohmygame_plugin_sculta_list` | List generated candidates, revisions, and linked project import paths |
| `ohmygame_plugin_sculta_import` | Import or update an approved revision as a paired `.sculta` + `.glb` into the game project |

## Development

- `omg plugin check plugin` — Validate manifest, files, schemas, size, and read examples.
- `omg plugin dev plugin --yes` — Link this folder into OhMyGame with hot reload.
- `omg plugin shot ohmygame-plugin-sculta` — Render light & dark screenshots of the workbench panel.
- `omg plugin publish plugin` — Publish to `<your-github-login>/ohmygame-plugin-sculta`.

## Upstream & Licenses

- **Sculta Engine, CLI, MCP, WASM & Skill (`vendor/sculta/`, `skills/sculta-assets/upstream.md`)**: [wrong-nebula/sculta](https://github.com/wrong-nebula/sculta) v0.6.0 (`sculta-3d`), MIT License (see `vendor/sculta/LICENSE`).
- **Three.js (`templates/three/vendor/three.js`)**: MIT License (see `templates/three/vendor/LICENSE` and `vendor/THREE-LICENSE`).

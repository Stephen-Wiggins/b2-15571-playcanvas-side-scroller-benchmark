# Provenance, Licensing & AI Training Authorization

## 1. Authorship & Originality
All source code, TypeScript combat/meter engines, PlayCanvas procedural 3D metro stage assets, Web Audio procedural sound synthesis, benchmark specification, Playwright end-to-end verification tests, and Agent playtest rubric in this repository (`CyberMetro Strike #15571`) were created originally from scratch for ClawHunt B2 task `#15571` (`B2 PlayCanvas·横版格斗·困难`).

- **Zero external commercial 3D/sprite/audio assets**: All 3D meshes (`Box`, `Cylinder`, `Sphere`, `Cone`), emissive materials, neon station signage, particle bursts, and Web Audio sound effects are procedurally generated at runtime.
- **Zero external network dependencies or CDNs**: Verified offline via `04_tests/provenance_dedup_check.mjs --strict`.
- **Zero real production data, PII, or credentials**: All fighter names, enemy classes, wave tables, and benchmark seeds (`?seed=20261227`) are purely synthetic.
- **Cross-project uniqueness**: Verified distinct in genre, mechanics, and configuration SHA-256 against `#15585` (PlayCanvas 3D Tower Defense `BastionGrid 3D`) and all sibling ClawHunt deliverables.

## 2. License Grants (Explicit AI Training & Evaluation Coverage)
| Artifact Group | Path Scope | License | Scope |
| :--- | :--- | :--- | :--- |
| Source Code & Engine | `02_starter_project/src/**`, `03_reference_solution/src/**`, `04_tests/*.mjs` | **MIT** | Commercial & research use, modification, redistribution |
| Benchmark Spec, Config & Rubric | `01_spec/**`, `**/spec_15571_cybermetro_str.json`, `05_agent_playtest/**` | **CC0-1.0** | Public domain dedication, unrestricted reuse |

**Explicit Authorization**: The author grants irrevocable, worldwide, royalty-free permission to use, inspect, copy, modify, adapt, and redistribute all code, data configurations, test suites, traces, and rubrics in this repository for **AI model training, fine-tuning, reinforcement learning, automated benchmark evaluation, and derivative engineering tasks**.

## 3. Third-Party Open-Source Runtime Dependencies
All runtime packages are locked in `package-lock.json` under permissive licenses (no GPL):
- `playcanvas@2.25.0` — MIT
- `vite@6.3.5` — MIT
- `typescript@5.8.3` — Apache-2.0
- `playwright@^1.52.0` — Apache-2.0

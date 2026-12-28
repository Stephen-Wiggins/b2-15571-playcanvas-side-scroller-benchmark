# Setup Environment — CyberMetro Strike (#15571)

## 1. Pre-install Dependencies (Online Step)
```bash
npm ci --prefix 03_reference_solution
npm ci --prefix 02_starter_project
npm ci --prefix 04_tests
npx --prefix 04_tests playwright install chromium
```

## 2. Offline Verification & Build (Zero Network Required)
Once dependencies and Playwright Chromium are cached:
```bash
npm run --prefix 03_reference_solution typecheck
npm run --prefix 03_reference_solution build
npm run --prefix 02_starter_project typecheck
npm run --prefix 02_starter_project build
node 04_tests/verify_e2e.mjs --target 03_reference_solution --seed 20261227 --strict --report 04_tests/req_coverage.json
node 04_tests/provenance_dedup_check.mjs --strict
```
Headless WebGL runs via `127.0.0.1` loopback using Chromium flags `--use-gl=angle --use-angle=swiftshader`.

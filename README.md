# CyberMetro Strike (`#15571`) — PlayCanvas 2.25 Side-Scrolling Fighter Benchmark (B2)

面向 **PlayCanvas `2.25.0`** 引擎的 2.5D 横版清版格斗完整游戏开发 benchmark（`B2 PlayCanvas·横版格斗·困难`）：玩家在赛博霓虹地铁站台展开 3 波递进清版战斗，组合轻量连招（Light Combo）、重击破防（Heavy）、滑铲闪避（Slide Dodge 无敌帧）与蓄能过载必杀技（Overdrive Super 全程霸体/无敌保护），跨越 Wave 1 → Wave 2 解锁推进直至击败 **Wave 3 终极列车 Boss（Terminal Metro Express Sentinel）**。

## 五目录结构
- `01_spec/`：`original_prompt.md`（`REQ-01..REQ-05`）、`design_revisions.md`（三轮设计改版记录）、`ai_dev_trace.md`（开发轨迹与问题收敛）
- `02_starter_project/`：可编译、可进场的 PlayCanvas `2.25.0` 起始骨架（保留 `Wave 1→2` 刷怪锁定与 `Super` 缺乏无敌保护被小怪打断两处真实工程缺口）
- `03_reference_solution/`：完整可玩参考成品（`MoverHitbox.ts` + `SuperMeterSys.ts` + `MetroStage.ts` + Web Audio 合成音效），全程序化 3D 美术与视听，零外部 CDN
- `04_tests/`：`verify_e2e.mjs`（正反 Playwright SwiftShader 自动化校验，导出 `req_coverage.json`）与 `provenance_dedup_check.mjs`（许可/无外链/防重核验）
- `05_agent_playtest/`：`AGENT_PLAYTEST_GUIDE.md`、`agent_rubric.json` 与 `playtest_feedback.md`

## 快速运行与复现验收
```bash
npm ci --prefix 03_reference_solution && npm run --prefix 03_reference_solution typecheck && npm run --prefix 03_reference_solution build
npm ci --prefix 02_starter_project && npm run --prefix 02_starter_project typecheck && npm run --prefix 02_starter_project build
! node 04_tests/verify_e2e.mjs --target 02_starter_project --seed 20261227
node 04_tests/verify_e2e.mjs --target 03_reference_solution --seed 20261227 --strict --report 04_tests/req_coverage.json
node 04_tests/provenance_dedup_check.mjs --strict
```

# CyberMetro Strike (`#15571`) — AI 开发轨迹（AI Dev Trace）

1. **规格与种子基线建立**：
   - 将 B2 横版格斗难度拆解为「2.5D 深度格斗（`MoverHitbox.ts`）+ 蓄能霸体必杀（`SuperMeterSys.ts`）+ PlayCanvas 程序化地铁站台（`MetroStage.ts`）」。
   - 确立 `?seed=20261227` 确定性随机入口与 `window.__GAME_DEBUG__.getState()` 只读探针契约，避免 E2E 与 Agent 测试依赖易脆的像素硬编码。
2. **反例起始仓构建（`02_starter_project/`）**：
   - 实现完整可编译运行的 PlayCanvas `2.25.0` 骨架，但刻意保留「Wave 1 清空后不触发 Wave 2」与「必杀释放期无无敌锁」两处逻辑缺口，验证 `verify_e2e.mjs --target 02_starter_project` 能稳定捕获真实失败原因并退出非零。
3. **参考成品实现与双轨校验（`03_reference_solution/` + `04_tests/` + `05_agent_playtest/`）**：
   - 完成 3 波递进流程（街区混混 → 重装防暴队 → 终极列车 Boss），核验能量积累/扣除、全屏冲击波清怪、对 Boss 破甲、胜利/失败双终局及 Restart 一键清零。
   - 跑通 Playwright `--use-gl=angle --use-angle=swiftshader` 无头全量验证、`provenance_dedup_check.mjs --strict` 许可查重，并沉淀可玩反馈文档。

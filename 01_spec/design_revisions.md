# CyberMetro Strike (`#15571`) — 设计改版记录（Design Revisions）

## Revision 1 (V1 -> V2): 确定性 2.5D 站台格斗与连击/闪避机制分离
- **背景**：初版仅做纯 2D 轴位移导致敌军重叠堆砌、纵深命中边界模糊，且缺乏可复现的固定步长控制。
- **改动**：
  1. 在 `spec_15571_cybermetro_str.json` 明确划分站台纵深带 `z ∈ [-1.8, 1.8]` 与攻防判定纵深容差 `zHitThreshold = 0.95`，同时将全部物理推进与冷却收敛到 `FIXED_DT = 1/60s`。
  2. 为玩家新增 `Slide` 滑铲动作（`360ms` 高速穿插 + 残影闪避），为能量系统新增命中蓄能曲线（轻击 `+15`、重击 `+25`、闪避擦弹 `+10`）。
- **验证影响**：消除了小怪站位重合导致的单帧穿透，使滑铲穿身后背刺与必杀积攒节奏稳定可预测。

## Revision 2 (V2 -> V3): 修复必杀技被打断缺陷与 Wave 1→2 刷怪解锁链
- **发现问题**：早期原型（保留在 `02_starter_project/` 中供测试对照）存在两处高发格斗类缺陷：
  1. `SuperMeterSys` 激活必杀时未锁定角色无敌帧保护（`isInvincible` 未锁），导致在贴脸敌群中开大招会被小怪反击打断并损失血量；
  2. 清空 Wave 1 敌人后未正确派发 `Wave 2` 唤醒状态机，导致关卡死锁停留在第 1 波、终极列车 Boss 永远无法登场。
- **修复方案**：
  1. 引入强制必杀无敌锁 `superInvincibleMs = 720`，期间屏蔽全部外部伤害并记录 `superInterruptedCount = 0`；
  2. 在 `GameController` 推进循环中加入波次清空延迟计步器与明确波次门控，保证 Wave 1 → Wave 2 → Wave 3（Terminal Train Boss）严格串联并伴随 PlayCanvas 站台警示灯闪烁。

## Revision 3 (V3 Final): 实体防泄漏销毁与双终局 / Restart 全盘归零
- **改动**：梳理 `MetroStage.ts` 中全部动态创建的敌人 Mesh、攻击剑光弧、电火花粒子与 Boss 列车警示节点，确保命中销毁、切波退场与 `Restart` 时彻底调用 PlayCanvas `entity.destroy()`；在无头 Chromium SwiftShader 环境下验证全过程 `console.error === 0 && pageerror === 0`。

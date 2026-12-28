# CyberMetro Strike (`#15571`) — 试玩反馈记录（Playtest Feedback）

## 试玩环境
- 引擎与运行：`PlayCanvas 2.25.0` + `Vite 6.3.5` + `TypeScript 5.8.3`
- 无头渲染：Chromium Headless (`--use-gl=angle --use-angle=swiftshader`)
- 确定性种子：`?seed=20261227`

## 观察记录与手感调校
1. **滑铲穿身与 2.5D 判定**：`zHitThreshold = 0.95` 配 `360ms` 滑铲无敌帧使玩家能够穿越前排暴徒包围，避免“困难”难度下贴脸被合围无解卡死；同时擦身额外 `+10` 能量鼓励主动进攻与走位。
2. **必杀技霸体无敌锁**：与 `02_starter_project` 对比，在 `SuperMeterSys.isInvincibleLocked()` 加锁后，贴身开大招不再出现掉血或打断，配合 `spawnSuperShockwave` 视觉爆发反馈清晰。
3. **双终局与清盘稳定性**：通关 `Wave 3` 终极列车 Boss 后 `Restart` 彻底销毁 PlayCanvas 动态 Mesh 与材质引用，多局反复游玩无内存累积或控制台告警。

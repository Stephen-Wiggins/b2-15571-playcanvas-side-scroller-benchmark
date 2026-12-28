# CyberMetro Strike (`#15571`) — Agent 试玩指南（Agent Playtest Guide）

## 1. 目标与核心玩法
在 PlayCanvas `2.25.0` 霓虹地铁站台展开 3 波横版清版战斗，最终击败 **Wave 3 终极列车 Boss（`Terminal Metro Express Sentinel`）**：
- **移动走位**：`WASD` 或 `方向键` 在 `X ∈ [-9.0, 9.0]`、`Z ∈ [-1.8, 1.8]` 平台与敌群对齐；
- **基础与重击**：`J`（轻击连招 `18` 伤，积攒 `+15` 能量）、`U`（重踢破防 `32` 伤，积攒 `+25` 能量）；
- **滑铲闪避**：`K` / `Shift` 向前高速穿插并开启 `360ms` 闪避无敌帧（擦身敌人再加 `+10` 能量）；
- **过载必杀技（Overdrive Super）**：蓄满 `100` 能量后按 `L`（或点击 `SUPER [L]`）释放全屏震荡波，清场小怪或重创 Boss（`110` 伤），释放期间锁定全额无敌防止被打断。

## 2. 推荐试玩评估路径
1. 启动 `npm run --prefix 03_reference_solution preview` 并访问 `http://127.0.0.1:4186/?seed=20261227`；
2. 先测试 `WASD` 走位与 `K` 滑铲无敌状态（确认 `playerState === 'slide' && isInvincible === true`）；
3. 清理 Wave 1 后确认画面提示与 `WAVE 2 / 3` 正常推进（反例 `02_starter_project` 此处会卡在 Wave 1）；
4. 蓄满 `100` 能量贴脸小怪触发 `L` 必杀技，确认 `energy === 0` 且 `superInterruptedCount === 0`；
5. 击败 Wave 3 终极列车 Boss 触发 `VICTORY`，随后点击 `Restart [R]` 核验全状态归零。

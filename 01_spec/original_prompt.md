# CyberMetro Strike (`#15571`) — 原始开发需求说明书（B2 PlayCanvas·横版格斗·困难）

## 0. 项目定位与目标
在单一公开仓库交付面向 **PlayCanvas `2.25.0`** 引擎的 2.5D 霓虹地铁站台横版清版格斗完整游戏 benchmark **CyberMetro Strike**：玩家操纵赛博格斗家在地下铁轨站台（横轴 `X ∈ [-9.0, 9.0]`、纵深走位带 `Z ∈ [-1.8, 1.8]`）沿三波递进清版，结合轻量连击、破防重击、滑铲闪避与必杀能量槽（Overdrive Super）迎战 **终极列车 Boss（Terminal Metro Express Sentinel）**。全部 3D 模型几何、霓虹材质、战斗特效与 Web Audio 音效均由代码实时生成，零外链商用资源。

---

## 1. 核心工程需求与验收边界（`REQ-01` .. `REQ-05`）

### `REQ-01` 2.5D 站台移动、滑铲闪避与实时受击判定
- 玩家可通过 `WASD / 方向键`（及画面交互控制）在站台有效区间 `[-9.0, 9.0] × [-1.8, 1.8]` 平滑移动，人物朝向自动随水平输入切换。
- **滑铲闪避（`Shift` / `K` / `Slide` 按钮）**：赋予短时高速水平位移及 **`360ms` 闪避无敌帧（`isInvincible === true`）**，期间免疫小怪与 Boss 常规近战碰撞扣血。
- **连招与重击判定**：`J`（轻击快速三段连招，`18` 伤害）与 `U`（高硬直重踢，`32` 伤害）基于固定 `1/60s` 物理步长下的 2.5D AABB 重叠判定（`dx` 含攻击方向距离、`dz <= 0.95`），命中后实时扣减敌人生命值并触发击退与受击闪烁。

### `REQ-02` 必杀能量槽（Overdrive Super）与 Wave 1 → 2 → Boss 串联推进
- **必杀能量积累与扣减**：每次攻击命中稳定积累能量（轻击 `+15`、重击 `+25`、滑铲擦弹 `+10`），上限 `maxEnergy = 100`。
- **Wave 串联与 Boss 触发**：
  - Wave 1（`3` 名地铁暴徒与护盾机兵）全部清零后，系统**必须正确解锁并自动触发 Wave 2 刷怪点**（`3` 名重装警卫与快速突袭者）；
  - Wave 2 全清后，**终极列车 Boss（`Terminal Metro Express Sentinel`，`bossMaxHp = 260`）** 伴随警示音效进场展开第 3 波决战（`totalWaves = 3`）。
- **满槽清场扣减**：当 `energy >= 100` 时激活必杀技（`L` / `Overdrive` 按钮），精确扣减 `100` 能量（`energy -> 0`）、释放全屏冲击波清理普通小怪或对 Boss 造成高额破甲伤害（`110` 伤害）。

### `REQ-03` 必杀技期间强制无敌锁防打断（困难级核心边界防线）
- 在必杀技释放持续窗口（`superDurationMs = 720ms`）内，系统**必须强制锁定 `isInvincible === true`（`superLocked = true`）**，确保小怪同步挥砍/冲撞**绝对不会打断必杀技结算或扣减玩家生命值**（`superInterruptedCount === 0`）。
- 所有战斗时序、无敌帧倒计时、冷却计时与位移积分均基于固定 `1/60s` 仿真步长演化，杜绝帧率波动导致的穿透或漏判。

### `REQ-04` `VICTORY` / `DEFEAT` 双终局精确判定
- 玩家初始生命 `maxPlayerHp = 120`；当 `playerHp <= 0` 时立即终止推进并切入 **`DEFEAT`** 终局面板。
- 当 Wave 3 终极列车 Boss 生命归零（`bossHp <= 0`）且 `enemies.length === 0 && playerHp > 0` 时立即切入 **`VICTORY`** 终局面板。
- 结算面板展示的波次（`wave`）、击杀（`kills`）、得分（`score`）及必杀使用次数（`superUsedCount`）与实时游戏状态 100% 一致。

### `REQ-05` 无头 SwiftShader 零报错运行与全量 Restart 清零
- 纯前端 `PlayCanvas 2.25.0` + `TypeScript 5.8` + `Vite 6` 离线构建，支持 `?seed=20261227` 确定性随机种子，无外网请求。
- 全程在无头 Chromium SwiftShader（`--use-gl=angle --use-angle=swiftshader`）运行期间必须保持 **`console.error === 0 && pageerror === 0`**。
- 点击 **Restart**（或按 `R`）后，完整销毁上一局残留实体与计时器，全状态清零复原至初始基线：`phase === 'playing' && wave === 1 && playerHp === 120 && energy === 0 && kills === 0 && score === 0 && superUsedCount === 0 && superInterruptedCount === 0`。

---

## 2. 只读调试探针规范（`window.__GAME_DEBUG__`）
参考成品与起始工程均暴露只读对象 `window.__GAME_DEBUG__`：
- `getState()` 返回：`{ seed, phase, wave, totalWaves, score, kills, energy, maxEnergy, playerHp, maxPlayerHp, playerX, playerZ, playerState, isInvincible, superUsedCount, superInterruptedCount, waveClearLockBug, bossHp, bossMaxHp, enemies, activeEntityCount, lastNotice, frameCount, glBackend }`
- `getWorldScreenPos(x, y, z)` 利用 PlayCanvas `CameraComponent.worldToScreen()` 将 3D 站台坐标转为画布二维坐标。

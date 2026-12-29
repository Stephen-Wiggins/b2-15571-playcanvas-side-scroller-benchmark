# 潮斩　TIDEFALL　／　浪人传 · 第九版
**#06559 · B2 PlayCanvas 横版格斗 · 困难**

黄昏时分，浪人从渡口出发，穿过长堤，到鬼门关挑战鬼将。用轻击抢先手，重击压住重甲，等鬼将抬刀再闪避或开潮涌。

![潮斩的渡口](docs/01-start.png)

## 直接玩

将压缩包解压，在支持 WebGL 2 的桌面 Chrome 中打开根目录的 **Tidefall-06559.html**。无需联网、安装或登录。点「出战」或按 Enter 开始。推荐横屏、1280 × 720 或更高。若本地预览器禁止脚本，请使用 Chrome 打开文件。

按 **H** 或点击「按键说明」查看键位和血条图例。战斗中打开说明会暂停，关闭后恢复。如果原本已暂停，返回时仍会暂停。

敌人头顶的细红条表示该敌人的剩余生命比例，鬼将额外保留 ♥ 数字。红色「! 斩击」等招式名表示敌人即将出手，鬼将脚下的红区表示招式在地面能打到的范围。斩击会扫到身后一点，冲锋的红区覆盖整段路线，震地向两侧扩散。让脚圈中心移出红区，也可以按 K 穿身。右上红条合计本波所有敌人的生命。左上橙条是你的生命，青条是必杀能量。

![按键与血条说明](docs/guide-desktop.png)

| 操作 | 输入 |
|---|---|
| 左右走位、上下错开攻击线 | WASD 或方向键 |
| 追斩、重击破甲 | J、U，长按可连续攻击 |
| 穿身闪避 | K 或 Shift |
| 跳跃、追击浮空目标 | 空格 |
| 正面格挡，接招前 10 个模拟步内可完美格挡 | F |
| 满 100 释放潮涌 | I 或 L |
| 打开、关闭按键说明 | H，或点击画面上的说明和返回按钮 |
| 暂停或继续、音效、重开 | P 或 Esc、M、R |

**最简单的打法**　松开方向键，按住 J 会主动接近敌人、对准纵深并连续出刀。敌人头顶出现红色预警时，按 K 穿身。遇到重甲卫改按 U。看到「必杀就绪」后按 I。只按住一种攻击无法稳过鬼将。

**试试这套连招**　按住 J 打出第三斩，看到「挑空」就按空格。松开方向键时会向浮空目标靠近，继续 J 追击或按 U 重斩。贴地震波可以起跳越过。长按 F 可减少正面伤害，挡在命中前一瞬能免伤并获得 20 点能量。

![空中追击](docs/07-air.png)

键盘可在轻击或重击中反向、起跳、格挡、闪避。前进中点按 J 或斜向连斩都会在敌人身前收步。想穿身时按 K，或停止出招，等当前攻击收完后继续前进。K 默认向面朝方向移动，也可按住方向键斜向闪避。连按两次 K 可以连续闪避。快速连闪的第二次位移在最后 5 步可受到伤害。连续攻击最多预存两次，防御操作会清掉尚未打出的攻击。失焦自动暂停。

**触屏**　竖屏时按键在战场下方。横屏可放大战场，左手拖动摇杆，右手长按「追斩」。需要变向时手指沿摇杆滑动即可。手机文件预览如不支持 WebGL，请在浏览器里打开本地服务。

![横屏双指操作](docs/08-touch.png)

[竖屏按键](docs/keys-portrait.png) · [贴墙镜头](docs/edge-d.png) · [蓄满必杀](docs/charged.png) · [震地预警](docs/warn-slam.png)

敌人头顶红色招式是预警。重甲兵会扛住轻击，鬼将半血后缩短蓄力。每次转场最多回血 18 点。

## 复现

实测 Node 22.23.0、npm 10.9.8、PlayCanvas 2.25.0、Vite 6.4.1、Playwright 1.66.1。首次安装需能访问 npm 或有本地缓存。以下命令均在解压后的工程根目录运行。

```sh
npm ci --prefix 03_reference_solution
npm run build --prefix 03_reference_solution
npm run dev --prefix 03_reference_solution
```

在终端显示的本地 URL 试玩。结束开发服务器后，运行以下验收命令。macOS 自动寻找系统 Google Chrome。其他平台可设置 CHROME_PATH 指向可执行文件，或者先在 03_reference_solution 内执行 npx playwright install chromium。

```sh
node 04_tests/logic.mjs
node 04_tests/run.mjs --native
node 04_tests/run.mjs Tidefall-06559.html
node 04_tests/touch.mjs
node 04_tests/guide.mjs
node 04_tests/edges.mjs
node 04_tests/feedback.mjs
```

浏览器测试自动启动本机预览服务或读取离线文件，发送键鼠和触控事件。run.mjs 将结果写入 04_tests，其余脚本在终端输出检查结果。reference 会刷新 docs 截图。默认种子 6559。默认验收使用 SwiftShader，添加 --native 交由浏览器选择渲染设备。可在实现目录运行 node offline.mjs 重新生成根目录单文件。

## 题包与验收

| 客户标准 | 材料 | 核对方法 |
|---|---|---|
| AC1 题目、起点、环境、成品 | 01_spec、02_starter_project、03_reference_solution、本说明 | 两个工程分别 npm ci 并构建 |
| AC2 成品可运行 | 根目录离线版或参考工程 | 可战斗、通关、失败和重开 |
| AC3 双轨验收 | 04_tests、05_agent_playtest | 测试退出码与人工评分分别记录 |
| AC4 指标对应 | 01_spec/original_prompt.md、05_agent_playtest/agent_rubric.json | 按 R1–R5 查报告和画面 |
| AC5 来源授权 | PROVENANCE_AND_LICENSE.md、licenses、依赖锁 | 对照清单核实来源及用途 |

## 起始工程对照

```sh
npm ci --prefix 02_starter_project
npm run build --prefix 02_starter_project
node 04_tests/run.mjs --starter
```

**原始起点预期返回 1**。首波击倒三人后卡关。首关初始总生命 177，第二关 324，第三关 430。按题面完成两个 TODO 后应通过相同检查。请用参考工程或根目录 HTML 评估最终成品。测试报告保留无头图形驱动警告和应用错误的独立清单。

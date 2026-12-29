# 来源与客户使用授权

《潮斩》为 #06559 新建工程。本题的原创源代码、关卡规则、界面、程序生成的角色与场景美术、音效生成代码、测试和文档由作者使用 AI 编程助手完成。起点和答案由同一套新工程派生，起点保留两处教学缺口。docs 图片为成品浏览器运行截图。

就权利人拥有并有权许可的上述原创部分，项目交付客户可复制、运行、修改、改写、加工、制作衍生版本，并可将这些材料和成品用于 AI 模型训练、测试与评测。本授权不改变第三方组件的许可，不授予第三方商标权。

| 材料 | 来源与方法 |
|---|---|
| 角色、装备、打击弧线、码头 | src/ink.js 的原创建模贴图与头像、actor.js 的分层关节、geometry.js 与 stage.js 的顶点和几何体。角色各部位启动时一次生成纹理图集，由 PlayCanvas 网格独立变换 |
| 山海、船、楼阁、天空 | src/harbor.js 以固定种子生成 SVG 远景，按关卡切换天色与日蚀 |
| 水面与灯光倒影 | src/water.js 根据码头立柱位置和关卡色调绘制光影，逐行采样模拟波面折射，无外部图片 |
| 音效 | src/main.js 运行时 Web Audio 振荡器，无录音、无配乐 |
| 文字 | 系统字体回退，未分发字体文件 |
| 游戏逻辑与验收 | src/duel.js、src/bounds.js、04_tests、05_agent_playtest |

## 依赖

- [PlayCanvas Engine 2.25.0](https://github.com/playcanvas/engine/tree/v2.25.0) 是运行依赖。MIT 通知见 licenses/PlayCanvas-MIT.txt，已内嵌离线文件。
- [Vite 6.4.1](https://www.npmjs.com/package/vite/v/6.4.1) 和 [esbuild 0.25.12](https://www.npmjs.com/package/esbuild/v/0.25.12) 用于构建。许可见 licenses/Vite.md、licenses/esbuild-MIT.md。
- [Playwright 1.66.1](https://www.npmjs.com/package/playwright/v/1.66.1) 用于自动化，许可见 licenses/Playwright-Apache-2.0.txt。浏览器由测试者本地提供。
- 两个 package-lock.json 保留精确版本、来源及完整性信息。未打包 node_modules、浏览器或第三方模型。第三方组件各自按原许可使用。

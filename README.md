# 汪汪酒馆 · PuppyBluff

## 项目结构

| 目录或文件 | 用途 |
| --- | --- |
| [src/](src/) | 游戏源码。`page.html` 和 `style.css` 定义手机界面，`ui.js` 处理选角、牌桌和操作，`draw.js` 控制摇签筒和落签动画。 |
| [src/engine.js](src/engine.js) | 客户端练习和联机服务共用的规则，负责发牌、出牌、质疑、抽签和胜负判定。 |
| [src/net.js](src/net.js) · [qr.js](src/qr.js) · [lan.cjs](src/lan.cjs) | 分别负责联网与重连、生成邀请二维码、启动备用局域网服务。 |
| [assets/](assets/) | 首页插画和 Mochi、Cookie、Wallaby、Devil 的头像。 |
| [worker/](worker/) | `index.ts` 将请求分发到最新版网页和房间接口，`rooms.ts` 处理入座、同步和座位验证。`current.html` 与 `game.mjs` 由构建脚本生成。 |
| [db/](db/) · [drizzle/](drizzle/) | 定义房间数据表，保存数据库迁移脚本。 |
| [app/](app/) · [lib/](lib/) | 网站框架的页面入口、布局和运行环境适配。 |
| [build.mjs](build.mjs) · [scripts/](scripts/) | 打包游戏网页和启动器，生成服务端规则，提供依赖安装、预览和构建工具。 |
| [package.json](package.json) · [vite.config.ts](vite.config.ts) · [.openai/](.openai/) | 项目依赖、运行命令、构建配置和托管服务绑定。 |
| [test.mjs](test.mjs) · [test-online.mjs](test-online.mjs) | 验证游戏规则和界面流程，用四个客户端测试联机牌局。 |
| [release/](release/) · [VERSION](VERSION) · [versions.json](versions.json) · [CHANGELOG.md](CHANGELOG.md) | 存放各版构建归档，记录当前版本、文件校验值和开发历程。 |
| [LICENSE](LICENSE) · [ASSETS.md](ASSETS.md) | 游戏代码采用 MIT 许可，角色插画与标志保留权利。 |

## 手机联机入口

**[打开汪汪酒馆](https://puppy-bluff-52.feaglewu.chatgpt.site/)** · 2–4 人，每人一部手机。无需登录、安装或电脑，使用流量或 Wi-Fi 都能玩。收藏这个链接即可进入最新版。

1. 房主选好角色和昵称，点「创建房间」。
2. 朋友可以直接扫房主屏幕上的二维码，或打开房主通过「分享房间」发来的链接，确认昵称后点「加入房间」。也可以从首页点「加入房间」，输入 6 位房间号。
3. 2–4 人都入座后，房主点「开始游戏」。中途掉线时，用原来的浏览器刷新页面，或回首页点「继续」恢复座位。

<p align="center">
  <img src="./assets/puppies.webp" width="180" alt="Mochi 和 Cookie 在牌桌上对局">
</p>

<h1 align="center">汪汪酒馆 · PuppyBluff</h1>

<p align="center">
  <a href="https://puppy-bluff-52.feaglewu.chatgpt.site/"><img src="./assets/readme/play-zh.svg" alt="在线开局" height="34"></a>
  &nbsp;
  <a href="./README.md"><img src="./assets/readme/en.svg" alt="English" height="34"></a>
</p>

汪汪酒馆是一款在手机浏览器里就能玩的 **2–4 人吹牛纸牌游戏**。朋友们扫码坐到同一桌，每个人只在自己的手机上看到自己的手牌。朋友扣下三张牌，信誓旦旦地说全是 K。你会继续跟牌，还是当场拆穿他？

## 项目结构

| 目录或文件 | 用途 |
| --- | --- |
| [src/engine.js](src/engine.js) | 单人练习和联机对局共用同一套规则，负责发牌、处理质疑，并为每位玩家生成各自可见的牌桌信息。 |
| [worker/](worker/) | 用 TypeScript 编写的 Cloudflare Worker 负责提供游戏页面和处理回合操作。[rooms.ts](worker/rooms.ts) 写入 D1 前会核对房间版本号，避免多人同时入座时互相覆盖。 |
| [db/](db/) · [drizzle/](drizzle/) | 定义房间数据表和数据库迁移脚本。每桌牌局占一行，记录牌局状态、版本号和过期时间。 |
| [src/](src/) | 使用 HTML、CSS 和原生 JavaScript 构建手机界面。[ui.js](src/ui.js) 处理选角和牌桌操作，[draw.js](src/draw.js) 控制质疑后的摇签筒和落签动画。 |
| [src/net.js](src/net.js) · [qr.js](src/qr.js) · [lan.cjs](src/lan.cjs) | 分别负责联网与重连、生成邀请二维码、启动备用局域网服务。 |
| [assets/](assets/) | 首页插画、README 按钮和 Mochi、Cookie、Wallaby、Devil 的头像。 |
| [app/](app/) · [lib/](lib/) | 提供网站页面入口、布局和托管环境适配。 |
| [build.mjs](build.mjs) · [scripts/](scripts/) | 打包游戏网页和本地启动器，生成服务端规则，提供构建和预览工具。 |
| [package.json](package.json) · [vite.config.ts](vite.config.ts) · [.openai/](.openai/) | 配置项目依赖、运行命令、Vite 和托管服务绑定。 |
| [test.mjs](test.mjs) · [test-online.mjs](test-online.mjs) | 模拟 600 局游戏，并用四个客户端验证同时入座、手牌保密和质疑结果同步。 |
| [release/](release/) · [VERSION](VERSION) · [versions.json](versions.json) · [CHANGELOG.md](CHANGELOG.md) | 存放各版构建归档，记录当前版本、文件校验值和开发历程。 |
| [LICENSE](LICENSE) · [ASSETS.md](ASSETS.md) | 游戏代码采用 MIT 许可，角色插画与标志保留权利。 |

## 手机联机入口

用手机[打开汪汪酒馆](https://puppy-bluff-52.feaglewu.chatgpt.site/)，无需登录、安装或连接同一个 Wi-Fi。想先自己试一局，可以点「单人练习」和电脑对战。

1. **创建房间。** 房主选好角色和昵称，点「创建房间」。
2. **邀请朋友。** 朋友可以扫房主屏幕上的二维码，或打开房主通过「分享房间」发来的链接。也可以从首页点「加入房间」，输入 6 位房间号。
3. **开始游戏。** 2–4 人入座后，房主点「开始游戏」。中途掉线时，用原来的浏览器刷新页面，或回首页点「继续」恢复座位。

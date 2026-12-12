<p align="center">
  <img src="../src/client/assets/puppies.webp" width="180" alt="Mochi 和 Cookie 在牌桌上对局">
</p>

<h1 align="center">汪汪酒馆 · PuppyBluff</h1>

<p align="center">
  <a href="https://puppy-bluff-52.feaglewu.chatgpt.site/v1.5/"><img src="./buttons/play-zh.svg" alt="在线开局" height="34"></a>
  &nbsp;
  <a href="../README.md"><img src="./buttons/en.svg" alt="English" height="34"></a>
</p>

汪汪酒馆是一款在手机浏览器里就能玩的 **2–4 人吹牛纸牌游戏**。朋友们扫码坐到同一桌，每个人只在自己的手机上看到自己的手牌。朋友扣下三张牌，信誓旦旦地说全是 K。你会继续跟牌，还是当场拆穿他？

## 项目结构

| 目录或文件 | 用途 |
| --- | --- |
| [src/client/](../src/client/) | 手机界面、[中英文文案](../src/client/i18n.js)、角色插画和抽签动画。[net.js](../src/client/net.js) 处理联机与重连，[poll.js](../src/client/poll.js) 调度状态同步，[qr.js](../src/client/qr.js) 生成房间邀请二维码。 |
| [src/engine.js](../src/engine.js) | 单人练习和联机对局共用的游戏规则，负责发牌、处理质疑，并为每位玩家生成各自可见的牌桌信息。 |
| [src/server/](../src/server/) | Cloudflare Worker [按 IP 限流](../src/server/limits.ts)。[rooms.ts](../src/server/rooms.ts) 写入 D1 前核对房间版本号，避免多人同时入座时互相覆盖。[db/](../src/server/db/) 存放表结构和迁移脚本。 |
| [src/app/](../src/app/) · [src/lib/](../src/lib/) | 页面布局、路由和托管环境适配。 |
| [scripts/](../scripts/) | [build-game.mjs](../scripts/build-game.mjs) 打包游戏网页和局域网启动器。[config/](../scripts/config/) 存放框架和数据库配置。 |
| [tests/](../tests/) | [游戏测试](../tests/game.test.mjs)模拟 600 局对战，[房间测试](../tests/rooms.test.mjs)覆盖限流、容量与过期回收，[联机测试](../tests/online.mjs)用四个客户端验证并发入座、手牌保密和质疑结果同步。 |
| [release/](../release/) | 历史构建归档、[当前版本](../release/VERSION)和[文件校验值](../release/versions.json)。 |
| [docs/](../docs/) | [英文说明](../README.md)的中文版本、[技术更新记录](CHANGELOG.md)和[素材授权说明](ASSETS.md)。游戏代码采用 [MIT 许可](../LICENSE)，角色插画与标志保留权利。 |

## 手机联机入口

用手机[打开汪汪酒馆](https://puppy-bluff-52.feaglewu.chatgpt.site/v1.5/)，无需登录、安装或连接同一个 Wi-Fi。默认显示中文，点右上角「EN」切换英文，点「中文」切回。浏览器会记住你的选择，同桌好友可以各自选择语言。想先自己试一局，可以点「单人练习」和电脑对战。

1. **创建房间。** 房主选好角色和昵称，点「创建房间」。
2. **邀请朋友。** 朋友可以扫房主屏幕上的二维码，或打开房主通过「分享房间」发来的链接。也可以从首页点「加入房间」，输入 6 位房间号。
3. **开始游戏。** 2–4 人入座后，房主点「开始游戏」。中途掉线时，用原来的浏览器刷新页面，或回首页点「继续」恢复座位。

公网房间连续 15 分钟无人操作会自动关闭。全站 50 间房已满时，仍可加入已有房间或进行单人练习。

# 汪汪酒馆

- 界面默认中文，支持中英文切换。新增界面文案和牌局提示须覆盖两种语言，角色名使用英文。沿用小狗、小袋鼠和袋獾的简笔画风格。
- 手机界面和插画在 `src/client/`，共用规则在 `src/engine.js`，联机服务在 `src/server/`。使用 `npm run build:game` 从源文件生成 `src/server/generated/` 和本地游戏文件。
- 更新游戏前先递增 `release/VERSION`，保持 `package.json` 与 `package-lock.json` 的项目版本同步。每次更新都在 `docs/CHANGELOG.md` 按版本简记问题、技术实现和验证结果。指标要注明测试条件，仓库维护单独标注。英文首页为 `README.md`，中文说明为 `docs/README.zh-CN.md`。
- 运行 `npm test` 和 `npm run typecheck`。联机功能还需运行 `npm run build`，用 `npm start` 启动已配置本地 D1 的服务，再用 `npm run test:online` 验证。测试通过后用 `npm run build:game -- --record` 登记版本、入口和校验值，创建同名 Git 标签。
- 线上只提供最新版。根地址和历史游戏地址跳转到新版本入口。房间按版本隔离。保留历史提交、标签、`release/versions.json` 记录和 `release/` 归档。
- GitHub 公开副本只包含项目文件。发布前移除站点项目标识、密钥、环境变量、本机路径和牌局数据。遵循 `LICENSE` 和 `docs/ASSETS.md` 的授权范围。

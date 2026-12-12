# 汪汪酒馆

- 界面默认中文，支持中英文切换。新增界面文案和牌局提示须覆盖两种语言，角色名使用英文。沿用小狗、小袋鼠和袋獾的简笔画风格。
- 手机界面和插画在 `src/client/`，共用规则在 `src/engine.js`，联机服务在 `src/server/`。使用 `npm run build:game` 从源文件生成 `src/server/generated/` 和本地游戏文件。

## 日常开发

- 默认累积改动。每次改动单独测试、提交并同步到 GitHub，在 `docs/CHANGELOG.md` 的「未发布」下简记问题、技术实现和验证结果。指标注明测试条件，仓库维护单独标注。英文首页为 `README.md`，中文说明为 `docs/README.zh-CN.md`。
- 日常提交不递增版本号，不写正式归档、不打版本标签、不发布到线上、不改游戏入口。改动次数和时间都不触发自动发版。
- 源码与已发布归档不同时，用临时副本测试。复制 Git 跟踪的文件（含构建配置）与本次新增的源码和测试，复用本地依赖。`release/` 只复制 `VERSION`，在副本中用 `{}` 初始化 `release/versions.json`。仅在副本里生成测试产物，勿修改原仓库的版本登记或归档校验。运行 `npm test` 和 `npm run typecheck`。涉及联机功能时还需运行 `npm run build`、`npm start` 和 `npm run test:online`，使用本地 D1。

## 正式发版

- 仅在项目所有者明确要求迭代或发布新版本时，把积累的改动合并为一次发版。统一递增一次 `release/VERSION`，同步 `package.json` 与 `package-lock.json` 的项目版本，将「未发布」里的游戏更新归入新版本并更新中英文入口。
- 使用完整的历史归档重新运行上述测试，核对旧入口跳转。通过后用 `npm run build:game -- --record` 登记新版本、入口和校验值，创建同名 Git 标签。发布后验证线上入口。
- 线上只提供最新版。根地址和历史游戏地址跳转到新版本入口。房间按版本隔离。保留历史提交、标签、`release/versions.json` 记录和 `release/` 归档。
- GitHub 公开副本只包含项目文件。发布前移除站点项目标识、密钥、环境变量、本机路径和牌局数据。遵循 `LICENSE` 和 `docs/ASSETS.md` 的授权范围。

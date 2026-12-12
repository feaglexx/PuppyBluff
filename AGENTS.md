# 汪汪酒馆

- 界面使用中文，角色名使用英文。沿用小狗、小袋鼠和袋獾的简笔画风格。
- 游戏源文件在 src/ 和 assets/。修改游戏前先递增 VERSION，保持 package.json 与 package-lock.json 的项目版本同步。更新 CHANGELOG.md 和相关文档。
- 运行 npm test 和类型检查。联机功能还需构建并用 node test-online.mjs 验证。测试通过后用 node build.mjs --record 登记版本、入口和校验值，创建同名 Git 标签。
- 线上只提供最新版。根地址和历史游戏地址跳转到新版本入口。房间按版本隔离。保留历史提交、标签、versions.json 记录和 release/ 归档。
- GitHub 公开副本只包含项目文件。发布前移除站点项目标识、密钥、环境变量、本机路径和牌局数据。遵循 LICENSE 和 ASSETS.md 的授权范围。

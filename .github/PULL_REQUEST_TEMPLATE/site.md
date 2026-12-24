## 本 PR 改了什么

<!-- 受影响页面与对应 issue：Closes #123。可见改动请附改动前后截图。 -->

## 我运行的检查

- [ ] `node site/build.js && node site/build.js --check`，再跑 `node --test site/test_*.js`
- [ ] `build-agents.js`、`build-manuals.js`、`build-search.js` 会重写测试读取的页面，我已在测试之后运行它们
- [ ] 按 `.github/workflows/build.yml` 的方式运行了所改页面对应的测试
- [ ] 已在本地以桌面和手机宽度打开改动过的页面验证（含 `/lessons/<phase>/<lesson>/` 预渲染入口，如适用）

## 检查清单

- [ ] 改了被跟踪页面的生成器（如 `site/build-skills.js`、`scripts/*-machine/build.mjs`）时，已重跑并提交其输出
- [ ] `site/data.js` 是中文仓跟踪产物：站点数据变动后已重建并一并提交；其他构建重写的文件已还原（`git checkout -- <文件>`）
- [ ] 改了共享样式或 `vercel.json` 时，已按 `CONTRIBUTING.md` 的「共享样式与部署配置」升级版本号并运行对应检查
- [ ] 新增静态页面已在 `lib/og-cards.js` 的 `PAGES` 中登记
- [ ] 未用上游英文域名、GitHub 链接或营销数据覆盖中文保护层（保留 `aieng-zh.cn` 与中文仓链接）
- [ ] 提交标题为中文、带约定式前缀，如 `fix(site): 修复 <问题>`，不超过 72 字符

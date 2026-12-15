# Help someone pick the right file

A useful bug report includes a public release URL, the exact filename, the intended OS and processor and the result WhichBuild showed. Please include an official download page if the architecture is implicit. Avoid private data and uploaded binaries.

## Adding a rule

1. Reproduce the issue with a short filename test in `tests/core.test.js`.
2. Update `web/core.js`. Scope unusual names to a repository and add a negative test for another repository. Document evidence in [docs/rules.md](docs/rules.md).
3. Run `npm run sync:skill`, `npm test` and `npm run build` using Node.js 22.15 or later. Include the [standalone skill](docs/compatibility.md#maintain-the-skill) updates with their sources. The build also copies the matching code into the extension. Keep `build/` out of Git.
4. For interface changes, check Chinese, English and Japanese, keyboard navigation, narrow screens and dark mode. For extension changes, load the unpacked build, open a public GitHub release in a new tab and expand Assets. Check that selecting another chip updates labels without changing download links.

Translations live in `web/i18n.js`, `web/core.js`, `web/table.js` and `extension/content.js`. The project uses plain browser JavaScript and Node built-ins.

## 中文

报错时请附公开发布页链接、完整文件名、系统、芯片、实际结果和期望结果。如果文件名没写架构，请附作者说明。特殊规则要限制到对应仓库，增加误判和正确匹配两类测试。改动后请运行上面的同步、测试和构建命令，将 `skills/whichbuild` 的更新和源码一起提交。

To add local AI tool evidence, follow the [compatibility contribution guide](docs/compatibility.md#contribute-a-run).

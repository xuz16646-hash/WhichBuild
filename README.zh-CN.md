<p align="center"><img src="web/delivery.svg" width="168" alt="WhichBuild 像素包裹"></p>
<h1 align="center">WhichBuild · GitHub 上，该下哪个？</h1>
<p align="center"><a href="README.md">English</a> · <a href="skills/whichbuild/SKILL.md">Agent Skill</a> · <a href="docs/compatibility.md#connect-an-agent">MCP 配置</a> · <a href="docs/action.md">发布工具</a> · <a href="docs/publish.zh-CN.md">首次发布指南</a></p>

把公开 GitHub 项目链接粘进来，选好系统和芯片，WhichBuild 就会把适合的安装包排在前面。看不出芯片型号、出现多个同样匹配的版本，页面会提示你核对。

## 让 AI 调用 WhichBuild

在支持 Agent Skills 的客户端里安装 [whichbuild](skills/whichbuild)，也可以直接[配置 MCP](docs/compatibility.md#connect-an-agent)。Skill 自带运行文件，需要 Node.js 22.15 或更新版本。

```sh
npx skills add xuz16646-hash/WhichBuild --skill whichbuild
```

| 你想问什么 | MCP 工具名 | CLI 子命令 |
| --- | --- | --- |
| 这个 GitHub Release 里的文件，Windows ARM64 该下哪个？ | `whichbuild_match_release_assets` | `match` |
| 只有 8 GB 独显，哪些离线字幕工具能直接导出 SRT？ | `whichbuild_search` | `search` |

也可以直接在仓库根目录试用。第一条接收同一发布版本的文件名，第二条查询本地兼容性记录。两条命令都能离线运行。

```sh
node agent/cli.js match '{"system":"windows","arch":"arm64","files":["App-win-x64.exe","App-win-arm64.zip"]}'
node agent/cli.js search '{"task":"subtitles","output":"srt","vramGB":8,"measuredOnly":true}'
```

## 在自己的电脑上检查

解压后，在项目目录运行以下命令。需要 Node.js 22.15 或更新版本，无需安装 npm 依赖。

```sh
node agent/cli.js check
```

默认检查字幕任务。追加 `--json` 可获取结构化报告。命令只输出到终端，不自动上传。检查范围是运行命令的机器，远程 Agent 看到的是它自己的运行环境。Windows 和 Linux 上通过已有的 nvidia-smi 读取 NVIDIA 每张卡的显存，读不到就标为未知。未验证 CUDA 环境，不推断 AMD、Intel 或苹果统一内存的显存容量。

安装了 Tesseract 和英文语言包后，可运行 `node agent/cli.js check ocr --ocr-test` 实测随包英文样图。常规检查只比较已有记录，不运行模型。本项目未发布 npm 命令，请使用上面的本地入口。

## 本地 AI 工具兼容性

打开 `web/index.html#ai`，或从首页点「查兼容性」。首版收录字幕、识字、抠图、放大和本地对话 5 类共 8 个项目。每条实测附测试条件，官方估算单独列出。选显存预算只查独显，使用 CPU 时请清除显存条件。

运行 `node agent/cli.js tools` 查看工具名、参数类型和可选值。详见[安装方式、MCP 调用示例和实测范围](docs/compatibility.md)。

## 先试一下

解压后用浏览器打开 `web/index.html`。也可以使用 Node.js 22.15 或更新版本，在项目根目录运行 `npm start`，访问 [本地页面](http://127.0.0.1:8080)。无需安装依赖。

1. 点首页的 LocalSend，或粘贴 `https://github.com/localsend/localsend`。直接输入 `localsend/localsend` 也可以。
2. 在手机上替电脑找包时，点「当前设备」旁边的按钮，手动选择 Windows 或 macOS 和对应芯片。点击「重新检测」恢复自动模式。
3. 确认推荐文件，展开「安装提示」或「发布文件」。下载前核对仓库、发布者和系统要求。

没网也能点「使用指南 → 体验 LocalSend 示例」。手上有文件清单时，点页尾的「粘贴文件名」，每行填一个文件名。示例和手动匹配都不会生成直接下载链接。

## 你可以用它做什么

- **网页** 支持简体中文、英语、日语和深浅色。首页有 6 个常用项目，目录提供 12 个分类、120 个快捷入口。也能查询目录以外的公开仓库。每个项目可用的安装包以作者发布的文件为准。
- **浏览器扩展** 运行 `npm run build`。Chrome 或 Edge 打开扩展程序管理页，启用开发者模式，选择「加载已解压的扩展程序」，选中 `build/extension`。如果单独下载了扩展压缩包，解压后直接选择含有 manifest.json 的文件夹。在 GitHub 发布页展开 Assets，文件旁边会出现提示。从仓库首页跳转后没有标记时请刷新发布页。
- **自动生成下载表格** 运行 `node action/table.js localsend/localsend zh`，或参考 [GitHub Action 用法](docs/action.md)。默认只读取发布信息并输出表格，方便维护者决定是否加入发布说明。

## 0.2.1 修复

修正 4 个迁移地址，保留旧收藏和分享链接。排除常见卸载器和辅助程序，补充部分产品规则和作者官方下载说明。空发布页、无权限和限流会分别显示。详见 [检查范围](docs/review.md)。

## 0.2.0 新功能

- **软件目录与收藏** 在目录搜索名称、作者或分类，点星标收藏。可以在查询结果中收藏目录外的仓库。收藏仅保存在当前浏览器，清除站点数据后会丢失。
- **版本对比** 实时查询成功后，选择最近 20 条公开发布记录中的另一条。查看两版识别到的平台、安装包数量、当前设备的推荐文件，点击「查看此版本」即可切换。只有两版都存在推荐文件，且系统、芯片、格式与类型一致时才显示大小差值。对比不涉及代码变更。
- **生成下载表** 打开实时结果中的「生成下载表」，可独立切换中文、英文、日文。复制 Markdown 或下载 .md 文件后可用于发布说明。网页与 GitHub Action 共用生成逻辑。
- **文件筛选** 超过 5 个文件的列表可按名称、匹配状态和类型过滤。浏览器扩展可以只看匹配与候选，再点「显示全部」恢复原列表。

## 开发与验证

```sh
npm test
npm run build
node action/table.js localsend/localsend zh tests/fixtures/release.json
```

| 路径 | 用途 |
| --- | --- |
| web/core.js | 设备检测、文件识别与排序，三个入口共用 |
| web/github.js | 公开发布信息查询与下载链接核对 |
| web/catalog.js | 快捷项目与 iOS 商店入口 |
| web/features.js | 分类、收藏、版本对比与下载表工具 |
| web/table.js | 网页、命令行和 Action 共用的 Markdown 生成器 |
| web/samples.js | 离线历史示例 |
| extension/ | Chrome、Edge 扩展源文件 |
| action.yml 和 action/ | GitHub Action 与命令行工具 |
| tests/ | 自动化测试、历史文件清单与扩展测试页 |
| build/ | 构建生成的网页、独立 HTML、扩展目录及 ZIP |

## 目前的边界

浏览器可能隐藏真实处理器，文件名也可能没有写明架构。Linux 的 deb、rpm 等文件还需要确认发行版。iOS 优先展示已核对的 App Store 入口，商店版可能与 GitHub 版本不同。项目无法验证发布者身份、文件内容、最低系统版本或运行依赖。

在线查询由浏览器直连 GitHub，可能受到限流和网络条件影响。手动粘贴的文件名在本机处理。页面在本地保存语言、外观、手选设备和收藏的仓库名。扩展只处理发布页已有的文件链接。

适用 [MIT 许可](LICENSE)。各软件名称和标识归对应权利人所有。欢迎按 [贡献指南](CONTRIBUTING.md) 提交误判案例。

## 给自己项目的 README 放一个下载入口

把网页部署到读者可以访问的地址。在线查询成功后点击「生成项目链接」，可以复制跟随最新正式版的 Markdown，或者固定某个版本。比如在你部署的网页地址后加上 `#repo=localsend/localsend`。每位读者会按自己的设备重新匹配，打开链接不会触发自动下载。

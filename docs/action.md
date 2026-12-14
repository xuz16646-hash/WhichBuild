# WhichBuild for maintainers

Generate a download table for a public GitHub release. The same classifier powers the website, the browser extension and this Action.

## CLI

Run these from the project root with Node.js 22.15 or later.

```sh
# Test offline against a real historical filename list
node action/table.js localsend/localsend en tests/fixtures/release.json

# Query a live repository
node action/table.js localsend/localsend zh > downloads.md

# Pin a release
node action/table.js https://github.com/localsend/localsend/releases/tag/v1.18.2 ja
```

[Chinese example table](sample-table.md) · [Release file fixture](../tests/fixtures/release.json)

## GitHub Action

The included [CI workflow](../.github/workflows/ci.yml) checks out this repository and uses the Action via `uses: ./`. In a separate project, replace `YOUR-ACCOUNT` and `COMMIT-SHA` below after publishing your WhichBuild repository. Use a full commit ID from the version you have reviewed. Trigger after the release assets are available. For an existing release pipeline, put the table step after the upload step and provide the tag.

```yaml
name: Prepare download table
on:
  release:
    types: [published]
  workflow_dispatch:
    inputs:
      tag:
        description: Existing public release tag
        required: true
permissions:
  contents: read
jobs:
  table:
    runs-on: ubuntu-latest
    steps:
      - name: Generate Markdown
        id: downloads
        uses: YOUR-ACCOUNT/WhichBuild@COMMIT-SHA
        with:
          language: zh
          tag: ${{ github.event.release.tag_name || inputs.tag }}
```

| Input | Default | Notes |
| --- | --- | --- |
| repository | Current repository | Public owner/repo |
| tag | Triggering release tag, otherwise latest stable | Specify this to include a pre-release |
| language | en | en, zh or ja |
| file | Empty | Optional workspace-relative GitHub release JSON with tag_name and assets. For a fixture, set repository to the original source and check out the file first. |

The step writes an Actions job summary and provides `steps.downloads.outputs.markdown` and `steps.downloads.outputs.count`. Review this output before including it in release notes. The Action does not publish, edit or overwrite releases. Empty releases yield a message and a count of zero. No private repository access is used. Public API limits apply.

## 中文用法

在项目根目录执行上面的离线命令可先看结果。把语言代码改成 `zh` 可输出中文。直接使用本仓库的工作流会在任务摘要里显示示例表格。接入其他 GitHub 项目时，把占位符换成实际的 WhichBuild 仓库所有者与提交编号。

请在发布文件上传完成后生成表格。默认仅输出 Markdown 和文件数量，保留原有发布说明。若已有发布流程，可把 markdown 输出交给下一个步骤合并。此工具不会修改仓库或发布页面。

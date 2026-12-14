# 第一次把 WhichBuild 发布到 GitHub

## 本机体验

解压后先双击 `web/index.html`。点「使用指南」里的 LocalSend 示例即可查看离线结果。在线查询需要浏览器能访问 GitHub。命令行、构建、测试需要 Node.js 22.15 或更新版本。

如果已经安装 Node.js，在解压出来、包含 package.json 的 WhichBuild 目录中运行以下命令。

```sh
npm test
npm run build
npm start
```

打开 [http://127.0.0.1:8080](http://127.0.0.1:8080)，停止服务时按 Ctrl+C。单文件网页位于 `build/index.html`，扩展压缩包位于 `build/web/WhichBuild-Extension.zip`。

## 发布源码

项目采用 MIT 许可，署名为 WhichBuild contributors。公开前确认你接受该许可，检查 README、源码和图标。

1. 在 [GitHub 新建仓库](https://github.com/new)，建议命名为 WhichBuild。选择你想要的可见性。创建空仓库即可，当前项目已经附上 README、.gitignore 和 LICENSE。
2. 安装 Git 并使用自己的 GitHub 账号完成正常登录。将下方的 YOUR-ACCOUNT 替换为你的 GitHub 用户名。如果使用了其他仓库名，也一起修改。
3. 在解压出来的项目目录里依次执行命令。提交前看一眼 git status 列出的文件，确认包含 .github/workflows/ci.yml。

```sh
git init -b main
git add .
git status
git commit -m "Release WhichBuild v0.3.1"
git remote add origin https://github.com/YOUR-ACCOUNT/WhichBuild.git
git push -u origin main
```

如果偏好图形界面，可在 GitHub Desktop 中从本地文件夹创建仓库并发布。两种方式任选其一即可。首次推送后可在 Actions 中查看测试、构建和下载表格演示的运行结果。

## 发布 v0.3.1 和网页

在仓库的 Releases 页面创建 v0.3.1 标签，选择 main 分支。将构建出的 WhichBuild-Extension.zip 和单文件 index.html 附在发布页，说明扩展目前需手动加载。发布前先试用一个包含多个架构的真实项目。

若想让公众直接使用网页版，可以将 `build/web/` 的内容放在静态网站托管服务上。使用 GitHub Pages 时，可在单独的 gh-pages 分支根目录放置这些文件，在仓库 Settings → Pages 里选择该分支的根目录。待网页上线后，在仓库 About 和 README 里填入你自己的网址。不要把仅自己可见的预览地址当成公开网址。

## 建议的首轮验证

找几位平时很少用 GitHub 的人，让他们在电脑上各选一次 LocalSend 或 ShareX 的安装包。记录三件事。

- 能否不经提示找到匹配的文件
- 遇到未知架构时能否自己完成选择
- 推荐有没有漏掉更合适的文件

收集具体发布页和文件名，优先修正误判。项目已附带问题反馈模板和规则测试。

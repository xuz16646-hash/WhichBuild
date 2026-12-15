<p align="center"><img src="web/delivery.svg" width="180" alt="WhichBuild package"></p>
<h1 align="center">WhichBuild</h1>
<p align="center">Choose a GitHub release asset for your device or find local AI tools that fit your constraints.</p>
<p align="center"><a href="README.zh-CN.md">简体中文</a> · <a href="skills/whichbuild/SKILL.md">Agent Skill</a> · <a href="docs/compatibility.md#connect-an-agent">MCP setup</a> · <a href="docs/action.md">GitHub Action</a> · <a href="CONTRIBUTING.md">Contribute a rule</a></p>

A single release can include installers, archives, command-line programs, signatures and source code. WhichBuild sorts these files by operating system, processor and package type. It explains ambiguous cases and leaves the final choice to you.

## Agent Skill and MCP

Install the [whichbuild skill](skills/whichbuild) in a client that supports Agent Skills, or [connect the MCP server](docs/compatibility.md#connect-an-agent). The skill includes the runtime. Local commands require Node.js 22.15+.

```sh
npx skills add xuz16646-hash/WhichBuild --skill whichbuild
```

| Ask the agent | MCP tool | CLI command |
| --- | --- | --- |
| Which file from this GitHub Release is for Windows ARM64? | `whichbuild_match_release_assets` | `match` |
| Which offline subtitle tools export SRT with an 8 GB VRAM budget? | `whichbuild_search` | `search` |

Try either lookup from the repository root without installing a skill. Supply the filenames from one release. Both commands run offline.

```sh
node agent/cli.js match '{"system":"windows","arch":"arm64","files":["App-win-x64.exe","App-win-arm64.zip"]}'
node agent/cli.js search '{"task":"subtitles","output":"srt","vramGB":8,"measuredOnly":true}'
```

## Check your own machine

Run `node agent/cli.js check subtitles --json` on the intended computer for a local report. A remote agent measures its own runner. The CLI reads OS, architecture, RAM and optional NVIDIA memory readings. Only `check ocr --ocr-test` runs sample recognition with an existing Tesseract installation. See [scope and limitations](docs/compatibility.md#check-the-host-locally).

## Local AI compatibility

Open the compatibility link on the home page or visit `web/index.html#ai`. Eight projects cover subtitles, OCR, background removal, upscaling and chat. Query the same evidence via CLI or MCP. See [agent setup, measurements and contribution rules](docs/compatibility.md).

## Try it

Open [web/index.html](web/index.html) from a local copy in a browser. For a local server, run the following with Node.js 22.15 or newer, then open [localhost:8080](http://127.0.0.1:8080).

```sh
npm start
```

No npm install, API key or database required. The default interface is Simplified Chinese. Use the globe menu for English or Japanese.

1. Enter `localsend/localsend`, a public GitHub repository URL or a release tag URL.
2. Confirm the OS and processor. Change the target if you are looking up a file for a different computer.
3. Compare the result against the release notes. Click a file to open the original GitHub download.

For a network-free demo, open **Guide → Try LocalSend example** or **Paste filenames**. Demo snapshots never show a direct download button. Each of the 120 directory entries is a shortcut. Availability and match quality depend on what each maintainer publishes.

## Explore and compare

- Browse twelve categories or search by repository, project name or category. Star a project to save it on this browser. Results from outside the catalog can also be saved.
- After a live lookup, choose **Compare releases** to compare the current version with another entry from the most recent 20 public releases. The tool shows detected platforms, recognized package counts, and the recommendation for your device. The size delta appears only for two recommended files with matching OS, chip, package kind and format. Choose **Open this release** to switch the download links.
- Choose **Download table** to copy Markdown or save a .md file in Chinese, English or Japanese. The browser and Action use the same renderer. Check release information before publishing.
- For releases with over five assets, search or filter the list. In the browser extension, select **Matches & candidates** to temporarily hide unrelated assets. **Show all** restores the original list.

## Example

An excerpt from the [LocalSend v1.18.2](https://github.com/localsend/localsend/releases/tag/v1.18.2) fixture.

| Device | Suggested file |
| --- | --- |
| Windows, x64 | LocalSend-1.18.2-windows-x86-64.exe |
| Windows, ARM64 | LocalSend-1.18.2-windows-arm-64.zip |
| Linux, x64 | LocalSend-1.18.2-linux-x86-64.AppImage |
| Android, ARM64 | LocalSend-1.18.2-android-arm64v8.apk |
| macOS | Review the DMG. Its filename omits the processor. |

## Three ways to use the same rules

| Tool | Use it |
| --- | --- |
| Web | Host the contents of `web/` on a static server, or use the generated `build/web/` to include the extension download. |
| Chrome and Edge | Run `npm run build`. Load `build/extension/` as an unpacked extension. Open a GitHub Releases URL directly and expand Assets. Reload if you arrived through in-page navigation. |
| GitHub Action and CLI | Generate Markdown in English, Chinese or Japanese. [Usage and example output](docs/action.md). |

```sh
npm test
npm run build
node action/table.js localsend/localsend en tests/fixtures/release.json
```

The build also creates an offline-friendly single HTML file at `build/index.html`. Live queries still require internet access. The build uses Node's built-in modules. GitHub Actions runs the tests and an offline Action example, then packages the build.

## Limits and privacy

- The browser contacts GitHub's public API directly for live release metadata. Normal API rate limits and network restrictions apply. Device matching and pasted filenames stay in the browser. Language, theme, saved repositories and manual device selection are stored locally.
- The extension reads existing list links on GitHub release pages and observes new assets. It does not fetch releases, modify download URLs or request access to other hosts.
- Filename matching cannot verify a program, publisher, minimum OS version or dependencies. Unknown CPUs and Linux distribution packages may need manual review. The UI only links to a few curated iOS store listings. Check official instructions before installing.
- [Rule design and sources](docs/rules.md) · [Contributing](CONTRIBUTING.md) · [MIT license](LICENSE). Project names and visual identifiers belong to their respective owners. This project is independent of GitHub and listed software publishers.

## Link from your README

Host the web build at a URL your users can access. After a successful lookup, open **Project links** to copy a Markdown link for the latest release or a URL pinned to the selected version. For example, append `#repo=localsend/localsend` to your deployment URL. The browser queries GitHub and matches the visitor’s own device. A link never starts a download automatically.

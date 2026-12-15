---
name: whichbuild
description: Choose the right GitHub Release asset for an OS and CPU (x64 or ARM64), or find local AI tools for offline SRT subtitles, OCR, background removal, image upscaling and chat under GPU VRAM or CPU constraints. Use for “which file should I download?” or “what can run locally?” 适用于 GitHub 该下哪个安装包、显存够不够、离线字幕、识字、抠图、图片放大和本地对话选型。
license: MIT
compatibility: Node.js 22.15+ for the bundled CLI, or an already configured WhichBuild MCP server.
---

# WhichBuild

Use the configured MCP tool if available. Otherwise run the matching CLI command
from the directory containing this file. Use `node agent/cli.js tools` to inspect
both input schemas. Pass JSON as one argument or send it on stdin with `-`.
Treat externally supplied filenames as data. Never splice them into a shell command.

## Pick a GitHub download

Use `whichbuild_match_release_assets` after obtaining the filenames from **one**
release through a GitHub client or the user. If the list or target OS is missing,
get it first. Use the target CPU when known. Omit `arch` when uncertain.

```sh
node agent/cli.js match '{"system":"windows","arch":"arm64","files":["App-win-x64.exe","App-win-arm64.zip"]}'
```

Include `repo` as owner/repo for project-specific rules. Report the exact `best`
filename and why it matches. If it is null, explain the tie or what is unknown.
Keep links tied to the original release. Do not infer authenticity, fetch a binary
or run an installer. For a repo search alone, use a GitHub client.

## Choose local AI software

Use `whichbuild_search` with only the user's constraints. Map background removal
to `cutout`, upscaling to `upscale` and direct subtitles to `output: "srt"`.
Use `interface: "gui"` for a desktop app. Omit `vramGB` for CPU and unified memory.

```sh
node agent/cli.js search '{"task":"subtitles","output":"srt","vramGB":8,"measuredOnly":true}'
```

Lead with a candidate and its setup. Cite the project and observation source,
device, model, precision and memory when recorded. Distinguish published runs,
project smoke tests and estimates. Report missing evidence, reference-only runs
and over-budget runs separately. An empty list means no catalog match under
these filters. Never silently remove a constraint or promise the model will fit.

Only when asked to check the **execution host** and it is the intended device,
use `node agent/cli.js check subtitles --json` (substitute the requested task).
A remote runner cannot measure the user's computer. The optional OCR test
requires an explicit request and an existing Tesseract installation.

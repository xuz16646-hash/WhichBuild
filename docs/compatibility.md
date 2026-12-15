# WhichBuild for agents

Use Node.js 22.15+ in the repository root or a complete installed skill directory.
The CLI and MCP server need no npm dependencies. Both lookups work offline.

| User intent | MCP tool | CLI | Input |
| --- | --- | --- | --- |
| Choose a download for a device | `whichbuild_match_release_assets` | `match` | Filenames from one release and target OS |
| Find local AI software | `whichbuild_search` | `search` | Optional task, hardware, interface and evidence filters |
| Inspect the machine running the command | CLI only | `check` | Task and optional flags |

## Install the Agent Skill

With a GitHub CLI that supports [gh skill](https://cli.github.com/manual/gh_skill_install),
preview the [skill instructions](../skills/whichbuild/SKILL.md) and install from the target project.

```sh
gh skill preview xuz16646-hash/WhichBuild whichbuild
gh skill install xuz16646-hash/WhichBuild whichbuild
```

Alternatively, use `npx skills add xuz16646-hash/WhichBuild --skill whichbuild`
or copy the **entire** [skills/whichbuild](../skills/whichbuild) folder into
a supported skill location such as `.agents/skills/whichbuild`. Choose one method.
Reload the client if needed and try “Use whichbuild to choose between App-win-x64.exe
and App-win-arm64.zip for Windows ARM64.” Expect `App-win-arm64.zip`.
Installation makes the skill available to that client. Tool selection depends on
the client and the request. MCP setup is optional and separate.

## Match release assets

```sh
node agent/cli.js match --help
node agent/cli.js match '{"system":"windows","arch":"arm64","files":["App-win-x64.exe","App-win-arm64.zip"]}'
```

Pass 1–500 distinct filenames in `files`, a target `system` (windows, macos, linux,
android or ios) and optionally `arch` and `repo` (owner/repo). Use `x64` for AMD64
and `arm64` for AArch64. Omit an unknown CPU. Use a GitHub client to obtain the
asset list first. For example, this pipeline contacts GitHub through `gh` and
passes JSON to WhichBuild over stdin.

```sh
gh api repos/localsend/localsend/releases/latest --jq '{repo:"localsend/localsend",system:"windows",arch:"arm64",files:[.assets[].name]}' | node agent/cli.js match -
```

The result contains `best` (exact filename or null), `tied` and ranked `files`.
If there is no unique match, review `state`, OS, CPU and package kind before
choosing. Filename matching uses the [web rules](../web/core.js). It cannot
verify the publisher or dependencies. It never downloads or runs a file.

## Search local AI compatibility

```sh
node agent/cli.js tools
node agent/cli.js search --help
node agent/cli.js search '{"task":"subtitles","output":"srt","vramGB":8,"measuredOnly":true}'
node agent/cli.js search '{"task":"subtitles","interface":"gui","system":"windows"}'
node agent/cli.js search '{"task":"ocr","backend":"cpu"}'
```

`tools` lists the CLI commands, MCP names and input schemas. Both lookups accept
one JSON object as an argument or `-` for stdin. The original bare JSON command
and `node agent/cli.js --help` still select the AI search. Invalid input exits with
status 2 and a JSON error on stderr.

| Search field | Accepted values |
| --- | --- |
| `task` | subtitles, ocr, cutout, upscale, chat |
| `system` | windows, macos, linux |
| `backend` | cpu, cuda, metal, vulkan |
| `interface` | gui, cli, library |
| `output` | srt, segments, text, png, image |
| `repo` | Exact catalog ID from the search schema |
| `vramGB` | Number greater than 0 and at most 1024. Omit for CPU and Metal. |
| `measuredOnly` | Boolean. Require a recorded observation under the given constraints. |

The 8 GB query returns whisper.cpp and Whisper on recorded NVIDIA configurations.
Without `measuredOnly`, Buzz also appears with unknown memory usage. Adding
`system: "windows"` to the strict query returns no matches because these records
omit the OS. An empty `matches` array means the catalog lacks qualifying evidence.
Explain any proposed filter change before presenting less certain candidates.

## Connect an Agent

For Codex CLI, run this once in the repository root or installed skill directory
from a POSIX shell. This registers the server in the current Codex profile.

```sh
codex mcp add whichbuild -- node "$PWD/agent/mcp.js"
```

For a client that reads `mcpServers`, replace the example path with the absolute
path to [agent/mcp.js](../agent/mcp.js) in the checkout or installed skill.
Use the path to Node itself if the client has a different PATH. Launch Node
directly so npm startup banners stay out of the JSON stream.

```json
{
  "mcpServers": {
    "whichbuild": {
      "command": "node",
      "args": ["/absolute/path/to/WhichBuild/agent/mcp.js"]
    }
  }
}
```

The server speaks newline-delimited JSON-RPC over stdio (MCP 2025-06-18).
For an offline smoke test in a POSIX shell, run the following from either root.

```sh
node agent/mcp.js <<'JSONL'
{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"example","version":"1"}}}
{"jsonrpc":"2.0","method":"notifications/initialized"}
{"jsonrpc":"2.0","id":2,"method":"tools/list"}
{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"whichbuild_search","arguments":{"task":"subtitles","output":"srt","vramGB":8,"measuredOnly":true}}}
{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"whichbuild_match_release_assets","arguments":{"system":"windows","arch":"arm64","files":["App-win-x64.exe","App-win-arm64.zip"]}}}
JSONL
```

Expect four responses. The notification produces no output. ID 2 lists both tools
and their schemas. ID 3 returns two matches and ID 4 selects `App-win-arm64.zip`.
Read `result.structuredContent` or parse `result.content[0].text` on older clients.
Check for a JSON-RPC `error` first, then `result.isError` for invalid arguments.
If the tool is unknown, refresh `tools/list` and use the exact advertised name.

## Check the host locally

Run these commands in the repository root or the installed skill directory. The npm project is private. Use the local files.

```sh
node agent/cli.js check
node agent/cli.js check subtitles --json
node agent/cli.js check ocr --ocr-test
```

The default task is subtitles. Other choices are ocr, cutout, upscale and chat. In the repository root, the equivalent npm shortcut is `npm run check -- subtitles`. For machine-readable output use Node directly with --json.

The check reports the OS, Node architecture and total RAM bounded by the known process limit. It asks an installed nvidia-smi for total and free memory on each NVIDIA card on Windows and Linux. One card must independently have enough free bytes to match the recorded usage. Memory comparisons convert MiB to bytes using 1,048,576 and MB using 1,000,000. Available memory changes. The check does not validate CUDA, other drivers, model availability or model quality. It does not identify AMD or Intel GPU capacity, or measure unified memory as dedicated VRAM. No reading means unknown. Apple silicon candidates are provisional. Use manual queries for other targets.

Only --ocr-test requests execution of Tesseract on the included English sample. It requires a local Tesseract installation with eng data. The test reports passed, mismatch, unavailable or error. Exit status 1 means the requested test did not pass. Status 2 means invalid input. The check prints to stdout, does not upload results, and does not read personal media. Check the machine you intend to use. A remote agent measures its own runner. Review any report before sharing it.

## Maintain the skill

Edit [SKILL.md](../skills/whichbuild/SKILL.md) for instructions. Edit runtime
sources under `agent/`, `web/` or `data/` in the repository root. Run
`npm run sync:skill` after runtime, license or version changes and commit the
updated skill alongside its sources. `npm test` checks the files against a fresh
package and runs the documented MCP exchange in isolation.
`npm run package:agent` produces a separate copy at `build/whichbuild` for
distribution. Neither packaging command changes client settings.

## Evidence rules

- Data lives in [web/aidata.js](../web/aidata.js). Build exports compatibility.json. The web app, CLI and MCP share [web/compat.js](../web/compat.js). The browser exports the filtered query and results.
- Each entry describes a local inference option after prerequisites are present. Cloud keys are unnecessary on that path. Hardware, models and their licenses are separate. OS and backend lists indicate candidates, not validated OS × backend × interface combinations.
- A dedicated GPU budget is compared to reported MB using 1 GB = 1000 MB. Only recorded paths within budget appear in observations. Higher measurements are retained separately in overBudgetRuns. The filter measuredOnly excludes unknown and over-budget records. Selecting an OS requires an explicit OS match for measuredOnly. Records without an OS remain in referenceRuns when strict filtering is off. These references do not count as within budget. A project test describes the recorded environment only.
- The [upstream transcription comparison](https://github.com/SYSTRAN/faster-whisper#benchmark) measures inference on 13 minutes of audio. It does not benchmark exporting a subtitle file. Review [Whisper estimates](https://github.com/openai/whisper#available-models-and-languages) independently. Do not substitute a different model family, batch size or precision.
- Reproduce our single English-line smoke test from the project root with Tesseract 5.5.0 and English data installed. Run `tesseract data/ocr.png stdout -l eng --psm 7`. Expect `WhichBuild 2026`. This says nothing about recognition quality on other documents or the required memory.

## Contribute a run

Open a pull request with the relevant repository URL, application version, OS, device, backend and runtime, model, precision, command, input description, measured RAM or VRAM in MB and a public reproducible source. Include failed results as notes with the error and configuration. Never add failures to successful observations. Remove private data. Use an existing observation as a template, preserve the source URL and distinguish external measurements from tests reproduced here. Keep unknown values absent. Update the review date only after source review. Run `npm run sync:skill`, `npm test` and `npm run build`.

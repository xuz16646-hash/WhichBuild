# WhichBuild AI compatibility

Use Node 22.15+ from the project root. No npm install, model downloads, accounts or remote requests are needed for the lookup. Queries read a bundled index. Running a model requires the separate opt-in OCR test.

```sh
node agent/cli.js --help
node agent/cli.js '{"task":"subtitles","output":"srt","vramGB":8,"measuredOnly":true}'
node agent/cli.js '{"task":"subtitles","interface":"gui","system":"windows"}'
node agent/cli.js '{"task":"ocr","backend":"cpu"}'
```

The first search returns whisper.cpp and Whisper on recorded NVIDIA configurations. Removing measuredOnly also returns Buzz with unknown memory usage. A model or a new application release can change the answer.

## Check the host locally

Run these commands inside the unpacked repository. The distribution is a private npm project with no published WhichBuild executable. Use the local files.

```sh
node agent/cli.js check
node agent/cli.js check subtitles --json
node agent/cli.js check ocr --ocr-test
```

The default task is subtitles. Other choices are ocr, cutout, upscale and chat. The equivalent npm shortcut is `npm run check -- subtitles`. For machine-readable output use Node directly with --json.

The check reports the OS, Node architecture and total RAM bounded by the known process limit. It asks an installed nvidia-smi for total and free memory on each NVIDIA card on Windows and Linux. One card must independently have enough free bytes to match the recorded usage. Memory comparisons convert MiB to bytes using 1,048,576 and MB using 1,000,000. Available memory changes. The check does not validate CUDA, other drivers, model availability or model quality. It does not identify AMD or Intel GPU capacity, or measure unified memory as dedicated VRAM. No reading means unknown. Apple silicon candidates are provisional. Use manual queries for other targets.

Only --ocr-test requests execution of Tesseract on the included English sample. It requires a local Tesseract installation with eng data. The test reports passed, mismatch, unavailable or error. Exit status 1 means the requested test did not pass. Status 2 means invalid input. The check prints to stdout, does not upload results, and does not read personal media. Check the machine you intend to use. A remote agent measures its own runner. Review any report before sharing it.

## Connect an Agent

For clients that support MCP stdio, use an absolute path on your own machine. This server implements tools/list and tools/call over newline-delimited JSON-RPC, protocol 2025-06-18. It reads local data only. The tool name is whichbuild_search and its arguments are the CLI query object.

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

For GitHub distribution run `npm run package:agent`. Copy the generated directory `build/whichbuild` to `skills/whichbuild` in the repository you distribute or point a compatible client at the generated directory. Include all files. Regenerate after data edits. No client configuration is modified by the packaging command.

## Evidence rules

- Data lives in [web/aidata.js](../web/aidata.js). Build exports compatibility.json. The web app, CLI and MCP share [web/compat.js](../web/compat.js). The browser exports the filtered query and results.
- Each entry describes a local inference option after prerequisites are present. Cloud keys are unnecessary on that path. Hardware, models and their licenses are separate. OS and backend lists indicate candidates, not validated OS × backend × interface combinations.
- A dedicated GPU budget is compared to reported MB using 1 GB = 1000 MB. Only recorded paths within budget appear in observations. Higher measurements are retained separately in overBudgetRuns. The filter measuredOnly excludes unknown and over-budget records. Selecting an OS requires an explicit OS match for measuredOnly. Records without an OS remain in referenceRuns when strict filtering is off. These references do not count as within budget. A project test describes the recorded environment only.
- The [upstream transcription comparison](https://github.com/SYSTRAN/faster-whisper#benchmark) measures inference on 13 minutes of audio. It does not benchmark exporting a subtitle file. Review [Whisper estimates](https://github.com/openai/whisper#available-models-and-languages) independently. Do not substitute a different model family, batch size or precision.
- Reproduce our single English-line smoke test from the project root with Tesseract 5.5.0 and English data installed. Run `tesseract data/ocr.png stdout -l eng --psm 7`. Expect `WhichBuild 2026`. This says nothing about recognition quality on other documents or the required memory.

## Contribute a run

Open a pull request with the relevant repository URL, application version, OS, device, backend and runtime, model, precision, command, input description, measured RAM or VRAM in MB and a public reproducible source. Include failed results as notes with the error and configuration. Never add failures to successful observations. Remove private data. Use an existing observation as a template, preserve the source URL and distinguish external measurements from tests reproduced here. Keep unknown values absent. Update the review date only after source review. Run `npm test` and `npm run build`.

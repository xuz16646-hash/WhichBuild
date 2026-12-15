# Changelog

## Unreleased

- Install the standalone `whichbuild` Agent Skill directly from GitHub. The package includes the CLI and MCP stdio server.
- Rank supplied GitHub Release filenames with `whichbuild_match_release_assets` or `node agent/cli.js match`.
- Inspect both tools with `node agent/cli.js tools`. Existing `whichbuild_search` and bare JSON queries remain supported. MCP returns structured results alongside JSON text.

## 0.3.1

- Restrict measured-only results to explicit OS matches when filtering by OS. Keep sources with unknown OS as references.
- Keep over-budget configurations separate even if a smaller variant fits.
- Add a local check command with optional Tesseract fixture verification and simulated multi-GPU tests.

## 0.3.0

- Add a local AI compatibility index, multilingual filters, JSON export and offline access.
- Share one query engine between the website, CLI and MCP stdio adapter.
- Include a reproducible OCR sample and an Agent packaging command.

## 0.2.1

- Correct four moved repositories and keep old links and saved projects working.
- Exclude support programs, uninstallers and known library packages from recommendations.
- Improve matching for OBS Studio, Godot and Lite XL.
- Explain empty releases, archived Peek and Zotero extensions. Link to six publishers' instructions.
- Distinguish access denials from confirmed API rate limits. See the [review](docs/review.md).

## 0.2.0

- Grow the catalog from 50 to 120 shortcuts across 12 categories. Save repositories locally.
- Compare a selected release with another recent public release and switch versions without leaving the page.
- Export a Markdown table in three languages from a live web result, sharing the Action renderer.
- Filter files in both the web list and the extension. Recognize more compact OS and CPU labels.
- Add regression coverage for history, local bookmarks, classification, size comparison and Markdown parity.

## 0.1.0

- Match public GitHub releases or pasted filenames to a selected device.
- Include Chinese, English and Japanese, 50 project shortcuts and offline examples.
- Highlight matching files in Chromium release pages with an unpacked extension.
- Generate Markdown download tables through the CLI or a read-only GitHub Action.

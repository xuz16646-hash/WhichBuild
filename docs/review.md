# 0.2.1 review

The 2026-12-14 review of 0.2.0 used six device settings (Windows x64 and ARM64, macOS ARM64 and x64, Linux x64 and Android ARM64). These checks inspected published metadata only. No application binaries were installed.

The first 56 entries were queried via the release client. 41 had a recommendation for at least one target, 7 had candidates only, one had a tie, 5 had no uploaded assets, one published a Zotero extension and one had no GitHub release. At entry 57 the old client reported RATE, which also covered arbitrary HTTP 403 responses. The remaining 64 entries were checked against GitHub release pages only. Their compatibility has not been established.

Regression tests cover scoped exceptions for [Godot](https://github.com/godotengine/godot/releases), [OBS Studio](https://github.com/obsproject/obs-studio/releases) and [Lite XL](https://github.com/lite-xl/lite-xl/releases). Installer ranking now excludes uninstallers, common helper programs and known library bundles. Review more examples in tests/review.test.js.

Repository migrations are handled by an explicit alias map in web/github.js. Publisher links in web/catalog.js lead to download instructions. They never replace an original GitHub file URL in a generated table.

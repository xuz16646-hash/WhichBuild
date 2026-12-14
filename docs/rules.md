# Matching rules

All consumers import the same `web/core.js`. The extension takes a copy when built.

1. Read a device hint, or let the user select the target. macOS user agent strings may say Intel even on Apple Silicon. With no useful hints, leave the processor unknown.
2. Exclude signatures, manifests, source packages, debug symbols and update bundles from recommendations. Separate CLI and special builds from the default desktop experience.
3. Match filename tokens for operating system and processor independently. `win32` alone is a platform label. `x86_64` is one chip label. Unknown and conflicting names should never outrank a positive match.
4. Prefer an installer or disk image to a generic archive. A Linux distribution package needs review. Equal top scores require a user decision. All original assets remain available in the web list.
5. Table output lists eligible packages for every platform, including unspecified CPUs. The table does not make a per-device recommendation.

## Scoped rules and fixtures

| Repository | Evidence | Rule |
| --- | --- | --- |
| [Git for Windows](https://github.com/git-for-windows/git/releases/tag/v2.48.1.windows.1) | [Installer naming](https://gitforwindows.org/) | Treat the versioned Git 64-bit installer as x64 within this project only. |
| [LocalSend](https://github.com/localsend/localsend#download) | [v1.18.2](https://github.com/localsend/localsend/releases/tag/v1.18.2) | Mark the named Windows x86-64 EXE as installer and Windows ZIP as portable. |
| [ShareX](https://getsharex.com/downloads.html) | [Windows packaging](https://getsharex.com/artifacts/) | Recognize versioned portable x64 and ARM64 ZIPs in ShareX/ShareX. |
| [Obsidian](https://obsidian.md/download) | [v1.15.1](https://github.com/obsidianmd/obsidian-releases/releases/tag/v1.15.1) | Treat the Windows EXE and macOS DMG of this version as universal. Do not infer the CPU of other versions. |

Offline examples use selected historical filenames from LocalSend, ShareX and Obsidian above, plus [PowerToys](https://github.com/microsoft/PowerToys/releases/tag/v0.100.0), [Joplin](https://github.com/laurent22/joplin/releases/tag/v3.7.24) and [HandBrake](https://github.com/HandBrake/HandBrake/releases/tag/1.9.2). These are test inputs. The UI labels all snapshots and never promotes one as a current release.

iOS links are maintained independently for [LocalSend](https://apps.apple.com/app/id1661733229), [Obsidian](https://apps.apple.com/app/id1557175442) and [Joplin](https://apps.apple.com/app/id1315599797).

References include [GitHub Releases](https://docs.github.com/en/rest/releases/releases), [release assets](https://docs.github.com/en/rest/releases/assets) and [browser user-agent client hints](https://developer.mozilla.org/en-US/docs/Web/API/User-Agent_Client_Hints_API).

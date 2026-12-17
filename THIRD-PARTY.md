# Third-party components

Kaiwu application code is distributed under GPL-3.0-or-later. Third-party components retain their own licenses. Dependency binaries are redistributed without modification; implementation sources and build provenance are listed below.

| Component | License / notices | Source |
| --- | --- | --- |
| libmpv / FFmpeg build | GPL family and enabled dependency licenses; see upstream Copyright and build configuration | https://github.com/mpv-player/mpv/tree/3138fc8eea and https://github.com/shinchiro/mpv-winbuild-cmake/tree/bda10a2 |
| FFmpeg | Upstream license and dependency notices | https://ffmpeg.org/legal.html |
| LibreOffice / ZetaOffice WASM | MPL-2.0 / LGPL and bundled notices in documents/licenses | https://git.libreoffice.org/core and https://zetaoffice.net/ |
| ZetaJS | MIT | https://github.com/allotropia/zetajs |
| PDF.js 5.6.205 | Apache-2.0 plus bundled font/codec notices in documents/app/pdf | https://github.com/mozilla/pdf.js |
| pdf-lib 1.17.1 | MIT | https://github.com/Hopding/pdf-lib |
| pdf-lib fontkit | MIT | https://github.com/Hopding/fontkit |
| WebView2 SDK 1.0.4314.35 | Redistributable notices in documents/vendor/LICENSE-WebView2.txt | https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.4314.35 |
| Lux 0.24.1 | MIT, documents/licenses/Lux-MIT.txt | https://github.com/iawia002/lux/tree/v0.24.1 |
| whisper.cpp 1.9.2 | MIT, documents/licenses/LICENSE-whisper.cpp.txt | https://github.com/ggml-org/whisper.cpp/tree/v1.9.2 |
| Optional multilingual Whisper small q5_1 model | MIT, documents/licenses/LICENSE-Whisper-model.txt | https://huggingface.co/ggerganov/whisper.cpp and https://github.com/openai/whisper |
| ContextMenuManager 3.3.3.1 (bundled helper, launched on demand) | GPL-3.0; full source and LICENSE in source/third-party/ContextMenuManager, license text at source/third-party/ContextMenuManager/LICENSE | https://github.com/BluePointLilac/ContextMenuManager/tree/3.3.3.1 |
| Mole CLI `mo` (macOS system cleanup, external tool, NOT bundled) | GPL-3.0-or-later. Invoked as an independent external process via `spawn`; the `mo` binary is **not** packaged in the app — the user installs it (`brew install mole`). No derived work, so no source-bundling obligation. Note: the separate "Mole for Mac" native app is proprietary and is neither used nor distributed here. | https://github.com/tw93/Mole |
| MyDouyin 0.2.97 (`resources/helpers/mydouyin/MyDouyin.app`, macOS arm64 build, unmodified) | **Apache License 2.0**; redistributed as published, no code changes; full text at `resources/helpers/mydouyin/LICENSE-MyDouyin.txt`; copyright and license notices retained per Apache-2.0 §4 | https://github.com/margbug01/MyDouyin |
| Xiaomu 0.11.4 (`resources/helpers/xiaomu/Xiaomu.app`, macOS arm64 build, unmodified) | **MIT License**; redistributed as published, no code changes; full text at `resources/helpers/xiaomu/LICENSE-Xiaomu.txt`; its bundled dependencies keep their own licenses (see `THIRD_PARTY_NOTICES-Xiaomu.txt`), copyright and permission notices retained per MIT | https://github.com/arixbit/xiaomu-desktop |
| Offline toolkit site (`resources/offline-tools/`, static) | First-party static pages; bundled third-party front-end libraries under `assets/vendor/` are unmodified and keep their own licenses — pdf.js (Apache-2.0), pdf-lib (MIT), jsQR (Apache-2.0), marked (MIT), js-yaml (MIT), lame/lamejs (LGPL-3.0), qrcode (MIT), heic-to (MIT) | see each library's upstream project |

**Windows branch only.** The following optional utilities are distributed as **unmodified, separate binaries** under `helpers/`, launched on demand as independent processes ("mere aggregation"). They are **closed-source proprietary programs**, are NOT derived works of this application, and are NOT covered by this application's GPL-3.0-or-later license. Each remains under its own author's license; no source code is included because none is published by the authors. Redistribution/bundling permissions for these titles are not explicitly stated by their authors — see the notice in NOTICE.md §7 before redistributing that package publicly. **The macOS build bundles none of these;** its media client is the Apache-2.0 MyDouyin listed above.

| Bundled third-party utility | License status | Source / homepage |
| --- | --- | --- |
| Geek Uninstaller 1.6.0.200 (`helpers/geek/geek.exe`) | Freeware, closed source; redistribution rights not explicitly published | https://www.geekuninstaller.com/ |
| Dism++ 10.1.1002.1 x64 (`helpers/dism/Dism++x64.exe`) | Freeware, closed source (only its resource files are MIT); redistribution rights not explicitly published | https://github.com/Chuyu-Team/Dism-Multi-language |
| 红果短剧播放器 / Short-drama Player 1.2.29 (`helpers/hongguo/`, including bundled ffmpeg.exe, WebView2 setup and HEVC appx) | Closed-source third-party client by 洋滨 (yangbin1322); redistribution rights not explicitly published | https://github.com/yangbin1322/hongguo-player |

Exact upstream media and download release records: tools/engine-source.json and tools/download-engine.json. Speech engine and model hashes: tools/speech-engine.json. The document-engine response dates, URLs and SHA256 values are in documents/app/engine/manifest.json. The complete downloadable dependency bundle is pinned by tools/dependencies.json.

System Windows fonts are read locally at runtime and are not copied into this repository or release. WebView2 uses the separately installed Microsoft runtime; the browser runtime is not bundled. OCR uses Windows APIs and installed recognition languages. No Inno Setup installer is included.

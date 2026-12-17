# ☆Star工具箱☆ · 跨平台版（macOS 优先）

开物 Kaiwu v0.4.4（dls0412/kaiwu，GPL-3.0-or-later）的非官方衍生版。这是从 Windows 版
（C# / WinForms / WebView2 / .NET Framework 4.8）迁移而来的 **Electron 跨平台版**，
macOS 优先，Windows / Linux 兼容。

## 许可证

GPL-3.0-or-later。衍生改动同许可证。完整 GPL 声明见 `NOTICE.md`，源码要约见 `SOURCE-OFFER.txt`
（`guowentian@163.com`），第三方许可见 `THIRD-PARTY.md` 与 `licenses/`。

## 架构

```
渲染层  src/renderer/*   界面与交互（复用 web/index.html 视觉 + star-modules 模块思路）
安全桥  src/preload.js   contextBridge 白名单，渲染层拿不到 fs / child_process
宿主层  src/main.js      窗口、菜单、外链白名单、本地媒体 Range 服务、IPC handlers
工具层  src/lib/*         Excel OOXML / PDF / 转码 / 下载 / 系统工具探测 / 离线站点服务 / 内置程序启动
资源层  resources/*       离线工具箱静态站点、MyDouyin.app（打包时经 extraResources 放进 .app 内）
引擎层  系统 mpv          外部独立程序 + JSON IPC，不打包 mpv 二进制
```

**不打包 mpv / ffmpeg / yt-dlp**：这些是外部 GPL/其他许可程序，作为系统依赖调用，
规避 GPL 传染，也绕开龙芯 / 申威的交叉编译。分发只声明依赖，用户自行安装。

## 功能

- 首页：最近打开（逐条删除 / 清空）、快捷入口
- 媒体播放：`<video>` 播常见格式；系统 mpv 独立窗口兜底 mkv / flac / 外挂字幕 / 流媒体 / 硬解；
  大码率 HEVC/AV1 视频可选后台转 720p H.264 缓存（系统 ffmpeg）
- 文档编辑：轻量文本 / Markdown 编辑，本地保存
- 下载：yt-dlp 外部程序，进度实时显示
- 文件工具：
  - **Excel 按 Sheet 拆分到文件夹 / 合并**（纯 JS 原生 OOXML，字体/颜色/填充/数字格式/列宽/
    合并单元格保真，全离线，仅 xlsx/xlsm）
  - PDF 按页拆分 / 合并（pdf-lib）
  - 图片格式批量转换（系统 sips / ImageMagick）
  - 文本去重 / 去空行 / 大小写 / 倒序 / 统计
- **系统清理**（仅 macOS）：调用本机已安装的开源 Mole CLI（`mo`）做系统状态、缓存清理预览、
  应用卸载列表、磁盘分析；删除类操作一律先 `--dry-run` 预览，再在系统终端逐项确认
- **离线工具箱**：内置 118 页静态网页工具集（75 个工具，图片 / PDF / 文本 / 开发 / 媒体），
  全部资源本地化，**断网可用**。主进程起一个只监听 `127.0.0.1` 的静态服务，独立窗口加载
- **影视短剧**：内置 **MyDouyin 0.2.97**（Apache-2.0 开源，红果短剧 / 抖音 / TikTok / B站 /
  YouTube / 人人视频 / TVBox / 番茄小说 八合一），独立进程启动，需联网
- **小幕聚合播放器**：内置 **小幕 0.11.4**（MIT 开源），独立页面 + 独立进程启动。本地视频、
  私人媒体库（Emby / Jellyfin）、跨站搜索、播放中换源、IPTV 直播、弹幕追剧一站聚合；
  不内置片源，配置由使用者自备，数据只存本机
- **检查更新**：从 GitHub Releases 拉取 `update-mac.json`，对比版本后下载增量包（只含 `app.asar`，
  约 22 MB，而非 141 MB 完整 dmg），SHA256 校验通过后重启生效；工具资源变更时清单标 `full=true`，
  转为提示手动下载完整包。入口在页脚「检查更新」或「帮助 → 检查更新」
- 在线工具入口 ffee.me，应用内一键用系统浏览器打开

**已移除**（Windows 专属，无法在 mac 使用）：右键菜单管理（注册表）、Geek 卸载、Dism++。
影视客户端不再使用闭源的红果短剧播放器，改为内置 Apache-2.0 的 MyDouyin（见 `NOTICE.md` 第 9 节）。

## 系统依赖（按需安装）

```bash
# macOS
brew install mpv ffmpeg yt-dlp
brew install mole            # 系统清理栏目所需的 Mole CLI（mo），仅 macOS

# Linux (Debian/银河麒麟)
sudo apt install mpv ffmpeg yt-dlp
```

未安装某项不影响其他功能，设置（右上角 ⚙）里可查看检测状态。
工具箱**不内置 `mo` 二进制**（Mole 为 GPL-3.0 的外部独立程序）：没装时「系统清理」栏目会显示
`brew install mole` 与脚本安装两条命令，可一键复制，装完重启工具箱即可。

## 本地开发（Windows / macOS 通用）

```bash
npm install
npm start
```

内置影视短剧的 `MyDouyin.app`（约 37 MB）不入仓库，本地开发前需自行补齐，否则只有「离线工具箱」可用、
点「影视短剧」会提示找不到程序：

```bash
VERSION=0.2.97
curl -fL -o /tmp/mydouyin.tar.gz \
  "https://github.com/margbug01/MyDouyin/releases/download/v${VERSION}/mydouyin-${VERSION}-darwin-arm64.tar.gz"
mkdir -p resources/helpers/mydouyin
tar -xzf /tmp/mydouyin.tar.gz -C resources/helpers/mydouyin
chmod +x resources/helpers/mydouyin/MyDouyin.app/Contents/MacOS/MyDouyin
cp licenses/MyDouyin-Apache-2.0.txt resources/helpers/mydouyin/LICENSE-MyDouyin.txt

# 小幕聚合播放器（MIT，arm64）
VERSION=0.11.4
SHA=be7238d1f20bc03650787fd41305314d209e389eb8c77fd6bf76b6265d7d192c
curl -fL -o /tmp/xiaomu.zip \
  "https://github.com/arixbit/xiaomu-desktop/releases/download/v${VERSION}/xiaomu-${VERSION}-macos-arm64.zip"
echo "${SHA}  /tmp/xiaomu.zip" | shasum -a 256 -c -
mkdir -p resources/helpers/xiaomu
unzip -q -o /tmp/xiaomu.zip -d /tmp/xiaomu-out -x '__MACOSX/*' '*/._*'
cp -R /tmp/xiaomu-out/Xiaomu.app resources/helpers/xiaomu/
chmod +x resources/helpers/xiaomu/Xiaomu.app/Contents/MacOS/Xiaomu
cp licenses/Xiaomu-MIT.txt resources/helpers/xiaomu/LICENSE-Xiaomu.txt
```

`resources/offline-tools/` 随仓库一起提供，无需额外准备。

## macOS 云打包（GitHub Actions）

本仓库含 `.github/workflows/build-mac.yml`，在 macOS runner 上：
1. 用系统 `sips` + `iconutil` 从 `build/icon.png` 生成 `build/icon.icns`；
2. `npm install` 后 `npm run dist:mac` 产出 arm64 `.dmg`；
3. 上传为 Actions artifact；打 `v*` tag 时自动附到 Release。

## macOS 首次打开（未签名）

dmg 未签名、未公证。把 `StarToolbox.app` 拖进「应用程序」后，右键图标 → 打开 → 再点「打开」。
若系统提示「已损坏，无法打开」，在终端执行：

```bash
sudo xattr -dr com.apple.quarantine /Applications/StarToolbox.app
```

当前产物未签名、未公证（无需 Apple 开发者账号），首次打开需右键 → 打开。
如需正式签名 + 公证，在 workflow 中加入 Apple Developer 证书与 `xcrun notarytool`
（需配置 `APPLE_ID` / `APPLE_TEAM_ID` / `APPLE_APP_PASSWORD` secrets）。

```bash
# 手动本地打包（仅 macOS 机器）
npm run dist:mac          # arm64（默认，Apple Silicon）
npm run dist:mac:arm64
npm run dist:mac:x64
```

## 目录

```
├── src/
│   ├── main.js           主进程
│   ├── preload.js        安全桥
│   ├── mpv-bridge.js     mpv JSON IPC
│   ├── lib/
│   │   ├── ooxml.js      Excel 原生 OOXML 拆分/合并
│   │   ├── tools.js      Excel/PDF/图片/文本 IPC
│   │   ├── media-server.js  本地媒体 Range 服务
│   │   ├── system-tools.js  工具探测/媒体信息/转码
│   │   ├── download.js   yt-dlp 下载
│   │   └── recent.js     最近打开
│   └── renderer/         UI
├── build/icon.png        图标母版（2048 GX 玻璃）
├── .github/workflows/    macOS 云打包
└── LICENSE.txt / NOTICE.md / THIRD-PARTY.md / SOURCE-OFFER.txt / licenses/
```

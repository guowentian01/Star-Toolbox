/*!
 * ☆Star工具箱☆ · 影视短剧（内置 MyDouyin.app 启动器）
 * GPL-3.0-or-later · star
 *
 * MyDouyin 是 Apache-2.0 开源的八合一影视客户端（红果短剧 / 抖音 / TikTok /
 * B 站 / YouTube / 人人视频 / TVBox / 番茄小说），原样分发、未改其代码。
 * macOS 版以完整 .app 形式随包放在 resources/helpers/mydouyin/。
 *
 * 不要用 `open -a`：嵌套在另一个 .app 的 Resources 里，LaunchServices 未必认得；
 * 直接 spawn Contents/MacOS/MyDouyin 最可靠，Go 二进制自带 ad-hoc 签名。
 */
'use strict';

const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { resourcesRoot } = require('./resources');

const APP_DIR = 'MyDouyin.app';
const APP_EXE = 'MyDouyin';
let lastLaunchAt = 0;

function helperDir() {
  return path.join(resourcesRoot(), 'helpers', 'mydouyin');
}

function binPath() {
  return path.join(helperDir(), APP_DIR, 'Contents', 'MacOS', APP_EXE);
}

function probe() {
  const bin = binPath();
  const available = fs.existsSync(bin);
  let size = 0;
  try { size = available ? fs.statSync(bin).size : 0; } catch (_) {}
  return {
    available,
    path: bin,
    size,
    platform: process.platform,
    supported: process.platform === 'darwin'
  };
}

function launch() {
  const bin = binPath();

  if (!fs.existsSync(bin)) {
    return Promise.resolve({
      ok: false,
      error: '未找到内置影视短剧程序。若使用安装包，请重新安装完整版本。'
    });
  }
  if (process.platform !== 'darwin') {
    return Promise.resolve({
      ok: false,
      error: '内置影视短剧目前仅提供 macOS（Apple Silicon）版本。'
    });
  }

  // 连点保护：5 秒内重复点击视为同一次
  const now = Date.now();
  if (now - lastLaunchAt < 5000) {
    return Promise.resolve({ ok: true, throttled: true });
  }
  lastLaunchAt = now;

  // 权限与隔离属性：解压 / 拷贝后可能丢失
  try { fs.chmodSync(bin, 0o755); } catch (_) {}
  try {
    const x = spawn('xattr', ['-d', 'com.apple.quarantine', bin], { stdio: 'ignore' });
    x.on('error', () => {});
    x.unref();
  } catch (_) {}

  return new Promise((resolve) => {
    let settled = false;
    const done = (payload) => {
      if (settled) return;
      settled = true;
      resolve(payload);
    };

    let child;
    try {
      child = spawn(bin, [], {
        cwd: path.dirname(bin),
        detached: true,
        stdio: 'ignore'
      });
    } catch (err) {
      done({ ok: false, error: '启动失败：' + String((err && err.message) || err) });
      return;
    }

    child.on('error', (err) => {
      done({ ok: false, error: '启动失败：' + String((err && err.message) || err) });
    });
    child.on('spawn', () => {
      try { child.unref(); } catch (_) {}
      done({ ok: true, pid: child.pid });
    });
    // 兜底：某些环境 spawn 事件回调延迟
    setTimeout(() => {
      try { child.unref(); } catch (_) {}
      done({ ok: true, pid: child.pid });
    }, 2000);
  });
}

module.exports = { launch, probe };

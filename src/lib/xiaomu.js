/*!
 * ☆Star工具箱☆ · 小幕聚合播放器（内置 Xiaomu.app 启动器）
 * GPL-3.0-or-later · star
 *
 * 小幕（arixbit/xiaomu-desktop）是 MIT 开源桌面播放器，v0.11.4 arm64 版
 * 以完整 .app 形式随包放在 resources/helpers/xiaomu/，原样分发、未改其代码。
 *
 * 与影视短剧一样：不要用 `open -a`（嵌套 .app 的 Resources 里 LaunchServices
 * 未必认得），直接 spawn Contents/MacOS/Xiaomu 最可靠。
 */
'use strict';

const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { resourcesRoot } = require('./resources');

const APP_DIR = 'Xiaomu.app';
const APP_EXE = 'Xiaomu';
let lastLaunchAt = 0;

function helperDir() {
  return path.join(resourcesRoot(), 'helpers', 'xiaomu');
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
      error: '未找到内置小幕播放器。若使用安装包，请重新安装完整版本。'
    });
  }
  if (process.platform !== 'darwin') {
    return Promise.resolve({
      ok: false,
      error: '内置小幕播放器目前仅提供 macOS（Apple Silicon）版本。'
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
      done({ ok: true });
    });
  });
}

module.exports = { probe, launch, binPath };

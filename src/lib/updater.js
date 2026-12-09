/*!
 * ☆Star工具箱☆ · 增量更新（macOS / Windows 共用协议）
 * GPL-3.0-or-later · star
 *
 * ── 更新协议 ────────────────────────────────────────────
 * 清单固定地址：
 *   https://github.com/guowentian01/Star-Toolbox/releases/latest/download/update-mac.json
 *
 * 清单格式：
 *   {
 *     "version": "0.6.6",          // 目标版本
 *     "date": "2026-12-10",
 *     "notes": "本次改动说明",
 *     "full": false,               // true = 工具资源有变，必须下全量包
 *     "patch":  { "name": "...", "size": 123, "sha256": "..." },
 *     "fullPackage": { "name": "...", "size": ..., "sha256": "..." }
 *   }
 *
 * 流程：check() → download() → install() → 重启 → applyPending()
 * 增量包解压到 resourcesPath 覆盖 app.asar；下次启动生效。
 * full=true 时不自动安装，只给出全量包下载地址（dmg 需手动挂载）。
 * ────────────────────────────────────────────────────────
 */
'use strict';

const { app } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const https = require('node:https');
const crypto = require('node:crypto');
const { execFile } = require('node:child_process');

const REPO = 'guowentian01/Star-Toolbox';
const API_BASE = `https://api.github.com/repos/${REPO}/releases`;
const BASE = `https://github.com/${REPO}/releases/latest/download`;
const MANIFEST = process.platform === 'win32' ? 'update-win.json' : 'update-mac.json';
const TIMEOUT = 20000;

function dirs() {
  const root = path.join(app.getPath('userData'), 'updates');
  return {
    root,
    pending: path.join(root, 'pending.zip'),
    ready: path.join(root, 'ready.zip'),
    flag: path.join(root, 'ready.flag')
  };
}

function compareVersion(a, b) {
  const pa = String(a || '0').split(/[.\-]/).map(n => parseInt(n, 10) || 0);
  const pb = String(b || '0').split(/[.\-]/).map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] || 0, y = pb[i] || 0;
    if (x !== y) return x > y ? 1 : -1;
  }
  return 0;
}

/** 跟随 302；octet-stream 头让 api asset 端点返回文件内容而非 JSON 元数据 */
function get(url, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 5) return reject(new Error('重定向次数过多'));
    const req = https.get(url, {
      headers: { 'User-Agent': 'StarToolbox-Updater', 'Accept': 'application/octet-stream' }
    }, res => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
        res.resume();
        return resolve(get(res.headers.location, redirects + 1));
      }
      if (res.statusCode !== 200 && res.statusCode !== 206) {
        res.resume();
        return reject(new Error(`HTTP ${res.statusCode}`));
      }
      resolve(res);
    });
    req.setTimeout(TIMEOUT, () => req.destroy(new Error('请求超时')));
    req.on('error', reject);
  });
}

/** 从 api.github.com 拉 Release 元数据，按文件名解析 asset 下载 URL（api 通道稳定，github.com 直链常超时） */
async function resolveAssetUrl(fileName) {
  try {
    const res = await new Promise((resolve, reject) => {
      const req = https.get(`${API_BASE}/latest`, {
        headers: { 'User-Agent': 'StarToolbox-Updater', 'Accept': 'application/vnd.github+json' }
      }, r => {
        if (r.statusCode !== 200) { r.resume(); return reject(new Error(`HTTP ${r.statusCode}`)); }
        resolve(r);
      });
      req.setTimeout(TIMEOUT, () => req.destroy(new Error('请求超时')));
      req.on('error', reject);
    });
    const chunks = [];
    for await (const c of res) chunks.push(c);
    const meta = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    const asset = (meta.assets || []).find(a => a.name.toLowerCase() === fileName.toLowerCase());
    if (asset) return `${API_BASE}/assets/${asset.id}`;
  } catch (_) { /* 元数据拉取失败则回退到 github.com 直链 */ }
  return `${BASE}/${encodeURIComponent(fileName)}`;
}

async function check() {
  try {
    const res = await get(await resolveAssetUrl(MANIFEST));
    const chunks = [];
    for await (const c of res) chunks.push(c);
    const info = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    const current = app.getVersion();
    return {
      ok: true,
      current,
      latest: info.version,
      available: compareVersion(info.version, current) > 0,
      full: info.full === true,
      date: info.date || '',
      notes: info.notes || '',
      size: info.patch ? (info.patch.size || 0) : 0,
      fullSize: info.fullPackage ? (info.fullPackage.size || 0) : 0,
      patchName: info.patch ? info.patch.name : '',
      fullName: info.fullPackage ? info.fullPackage.name : '',
      manifest: info
    };
  } catch (err) {
    return { ok: false, error: String((err && err.message) || err) };
  }
}

/** 下载更新包并校验 SHA256。onProgress 收到 0~100 的整数。 */
async function download(info, onProgress) {
  if (!info || !info.ok || !info.available) {
    return { ok: false, error: '没有可用更新' };
  }
  const d = dirs();
  const asset = info.full ? info.manifest.fullPackage : info.manifest.patch;
  if (!asset || !asset.name) return { ok: false, error: '清单缺少更新包信息' };

  try {
    fs.mkdirSync(d.root, { recursive: true });
    const res = await get(await resolveAssetUrl(asset.name));
    const total = Number(asset.size) || Number(res.headers['content-length']) || 0;
    const tmp = `${d.pending}.part`;
    const out = fs.createWriteStream(tmp);
    const hash = crypto.createHash('sha256');
    let received = 0, last = -1;

    for await (const chunk of res) {
      out.write(chunk);
      hash.update(chunk);
      received += chunk.length;
      if (total) {
        const pct = Math.min(100, Math.floor(received * 100 / total));
        if (pct !== last) { last = pct; if (typeof onProgress === 'function') onProgress(pct); }
      }
    }
    await new Promise((resolve, reject) => out.end(err => err ? reject(err) : resolve()));

    const sha = hash.digest('hex');
    if (asset.sha256 && sha !== asset.sha256.toLowerCase()) {
      fs.unlinkSync(tmp);
      return { ok: false, error: '校验失败：文件与官方 SHA256 不符' };
    }
    fs.renameSync(tmp, d.pending);
    return { ok: true, path: d.pending, sha256: sha, size: received, full: info.full };
  } catch (err) {
    return { ok: false, error: String((err && err.message) || err) };
  }
}

/** 标记待安装；真正覆盖在下次启动时做，避免替换正在使用的 app.asar。 */
function install() {
  const d = dirs();
  try {
    if (!fs.existsSync(d.pending)) return { ok: false, error: '更新包不存在' };
    fs.renameSync(d.pending, d.ready);
    fs.writeFileSync(d.flag, String(Date.now()), 'utf8');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String((err && err.message) || err) };
  }
}

/** 启动时调用：把 ready.zip 解压到 resourcesPath。返回 null 表示无需处理。 */
function applyPending() {
  const d = dirs();
  if (!fs.existsSync(d.flag)) return Promise.resolve(null);
  return new Promise(resolve => {
    const result = { applied: false, error: '' };
    if (!fs.existsSync(d.ready)) {
      result.error = '待更新包丢失';
      return resolve(result);
    }
    const target = app.isPackaged ? process.resourcesPath : path.join(__dirname, '..', '..', 'resources');
    execFile('/usr/bin/unzip', ['-o', '-q', d.ready, '-d', target], { timeout: 120000 }, (err) => {
      if (err) {
        result.error = String((err && err.message) || err);
      } else {
        try { fs.unlinkSync(d.ready); fs.unlinkSync(d.flag); } catch (_) {}
        result.applied = true;
      }
      resolve(result);
    });
  });
}

function status() {
  const d = dirs();
  return {
    pending: fs.existsSync(d.pending),
    ready: fs.existsSync(d.flag),
    dir: d.root
  };
}

function openRelease() {
  require('electron').shell.openExternal(`https://github.com/${REPO}/releases/latest`).catch(() => {});
  return { ok: true };
}

function register(ipcMain, win) {
  ipcMain.handle('update:check', async () => check());
  ipcMain.handle('update:download', async (_e, info) => {
    const send = p => { if (win && win.webContents) win.webContents.send('update:progress', p); };
    return download(info, send);
  });
  ipcMain.handle('update:install', async () => install());
  ipcMain.handle('update:status', async () => status());
  ipcMain.handle('update:release', async () => openRelease());
}

module.exports = { check, download, install, applyPending, status, register, compareVersion };

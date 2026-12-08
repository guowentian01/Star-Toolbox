/*!
 * ☆Star工具箱☆ · 离线工具箱（本地静态服务 + 独立窗口）
 * GPL-3.0-or-later · star
 *
 * 站点在 resources/offline-tools，118 个页面、纯静态、零外网依赖。
 * 不直接用 file:// 加载：站点内部有 fetch/XHR 读取本地数据，
 * file:// 会被同源策略拦掉，因此起一个只监听 127.0.0.1 的小服务。
 * 支持 Range，供站点内的视频 / PDF 预览拖动进度。
 */
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { BrowserWindow, shell } = require('electron');
const { resourcesRoot } = require('./resources');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.bmp': 'image/bmp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.wasm': 'application/wasm',
  '.pdf': 'application/pdf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.bz2': 'application/x-bzip2'
};

let server = null;
let port = 0;
let rootDir = '';
let pending = null;

/** 归一化请求路径，挡住 ../ 穿越 */
function resolveSafe(urlPath) {
  let raw = String(urlPath || '/');
  const cut = raw.search(/[?#]/);
  if (cut >= 0) raw = raw.slice(0, cut);
  try { raw = decodeURIComponent(raw); } catch (_) { raw = '/'; }
  const rel = path.normalize(raw).replace(/^([/\\])+/, '');
  const full = path.join(rootDir, rel);
  const check = path.relative(rootDir, full);
  if (check.startsWith('..') || path.isAbsolute(check)) return null;
  return full;
}

function send404(res, urlPath) {
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('404 Not Found: ' + urlPath);
}

function handler(req, res) {
  const urlPath = req.url || '/';
  let full = resolveSafe(urlPath);
  if (!full) { res.writeHead(403).end('forbidden'); return; }

  let stat = null;
  try { stat = fs.statSync(full); } catch (_) { stat = null; }

  // 目录 -> index.html（子目录页面同样适用）
  if (stat && stat.isDirectory()) {
    full = path.join(full, 'index.html');
    try { stat = fs.statSync(full); } catch (_) { stat = null; }
  }
  if (!stat || !stat.isFile()) { send404(res, urlPath); return; }

  const type = MIME[path.extname(full).toLowerCase()] || 'application/octet-stream';
  const range = req.headers.range;

  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(String(range).trim());
    if (m) {
      let start = m[1] ? parseInt(m[1], 10) : 0;
      let end = m[2] ? parseInt(m[2], 10) : stat.size - 1;
      if (!Number.isFinite(start) || start < 0) start = 0;
      if (start >= stat.size) start = 0;
      if (!Number.isFinite(end) || end >= stat.size) end = stat.size - 1;
      if (end < start) end = stat.size - 1;
      res.writeHead(206, {
        'Content-Type': type,
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'Cache-Control': 'no-cache'
      });
      fs.createReadStream(full, { start, end }).on('error', () => res.end()).pipe(res);
      return;
    }
  }

  res.writeHead(200, {
    'Content-Type': type,
    'Content-Length': stat.size,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-cache'
  });
  fs.createReadStream(full).on('error', () => res.end()).pipe(res);
}

function start() {
  if (server) return Promise.resolve(port);
  if (pending) return pending;

  rootDir = path.join(resourcesRoot(), 'offline-tools');
  if (!fs.existsSync(path.join(rootDir, 'index.html'))) {
    return Promise.reject(new Error('离线工具箱资源缺失：' + rootDir));
  }

  pending = new Promise((resolve, reject) => {
    const s = http.createServer(handler);
    s.on('error', (err) => { pending = null; reject(err); });
    s.listen(0, '127.0.0.1', () => {
      server = s;
      port = s.address().port;
      pending = null;
      resolve(port);
    });
  });
  return pending;
}

async function openWindow(parent) {
  const p = await start();
  const origin = `http://127.0.0.1:${p}`;
  const win = new BrowserWindow({
    width: 1260,
    height: 840,
    minWidth: 920,
    minHeight: 600,
    title: 'Star工具箱 · 离线工具',
    backgroundColor: '#eef7f4',
    parent: parent || undefined,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true
    }
  });
  if (process.platform !== 'darwin') win.setMenuBarVisibility(false);

  // 站点内的站外链接交给系统浏览器，不在窗口内导航
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url).catch(() => {});
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(origin)) {
      event.preventDefault();
      if (/^https?:/i.test(url)) shell.openExternal(url).catch(() => {});
    }
  });

  await win.loadURL(origin + '/index.html');
  return { ok: true, port: p, origin };
}

function stop() {
  if (server) { try { server.close(); } catch (_) {} }
  server = null;
  port = 0;
  pending = null;
}

function probe() {
  const dir = path.join(resourcesRoot(), 'offline-tools');
  const ok = fs.existsSync(path.join(dir, 'index.html'));
  let pages = 0;
  try {
    const walk = (d) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const pth = path.join(d, e.name);
        if (e.isDirectory()) walk(pth);
        else if (e.name.toLowerCase().endsWith('.html')) pages++;
      }
    };
    if (ok) walk(dir);
  } catch (_) {}
  return { available: ok, path: dir, pages, running: !!server, port };
}

module.exports = { start, openWindow, stop, probe };

/*!
 * ☆Star工具箱☆ · Mole 系统清理（外部 CLI 调用层）
 * GPL-3.0-or-later · star · 2026-11-27
 *
 * 调用系统已安装的开源工具 mo（tw93/Mole, GPL-3.0），绝不随包携带二进制。
 * 与 system-tools.js（mpv/ffmpeg）同一策略：规避 GPL 传染、绕开交叉编译。
 *
 * 事实依据（README 原文核实 2026-11-27）：
 *  - JSON 输出仅：status --json / analyze --json <path> / history --json / uninstall --list
 *  - clean/uninstall/optimize/purge/installer/slim 无 JSON，但均支持 --dry-run
 *  - 这些删除命令是交互式 TUI，无 TTY 的 spawn 跑不动 → 真实执行交给系统终端交互确认
 *  - 个人数据默认保留；--with-data / --permanent 属高危，v1 刻意不提供
 *
 * 安全设计：命令白名单 + dry-run 预览 + 终端内用户交互 + 路径来自对话框 + 超时保护。
 */
'use strict';

const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { which } = require('./system-tools');

/** 允许真实执行的删除类命令白名单（防渲染层拼接任意命令） */
const SAFE_COMMANDS = ['clean', 'uninstall', 'optimize', 'purge', 'installer', 'slim'];
/** 允许的只读 JSON 命令 */
const READONLY_COMMANDS = ['status', 'analyze', 'history', 'uninstall'];

function moBin() {
  return which('mo');
}

function installHint() {
  const mac = process.platform === 'darwin';
  return {
    brew: 'brew install mole',
    script: 'curl -fsSL https://raw.githubusercontent.com/tw93/mole/main/install.sh | bash',
    text: mac
      ? '未检测到系统 mo。请执行 brew install mole（或脚本安装），安装后重启本工具箱。'
      : 'Mole 是 macOS 专用工具（需 macOS 12+），当前平台无法运行。'
  };
}

/** 探测 mo 是否存在 + 版本号 */
function probe() {
  const bin = moBin();
  if (!bin) return { available: false, path: null, version: null, hint: installHint() };
  let version = null;
  try {
    const r = spawnSync(bin, ['--version'], { encoding: 'utf8', timeout: 5000 });
    const out = String(r.stdout || '') + String(r.stderr || '');
    version = (out.split(/\r?\n/).find(Boolean) || '').trim().slice(0, 80) || null;
  } catch (_) {}
  return { available: true, path: bin, version, hint: installHint() };
}

/**
 * 通用执行：spawn 收集 stdout/stderr，超时保护，可选 JSON 解析。
 * 返回 { ok, data?, raw, stderr, error?, code, timedOut? }
 */
function run(args, opts = {}) {
  return new Promise((resolve) => {
    const bin = moBin();
    if (!bin) return resolve({ ok: false, error: installHint().text, raw: '', stderr: '' });
    const timeout = opts.timeout || 30000;
    let proc;
    try {
      proc = spawn(bin, args, {
        windowsHide: true,
        env: { ...process.env, NO_COLOR: '1', TERM: 'dumb' }
      });
    } catch (e) {
      return resolve({ ok: false, error: String(e.message || e), raw: '', stderr: '' });
    }
    let out = '', err = '', done = false;
    const finish = (o) => { if (!done) { done = true; clearTimeout(timer); resolve(o); } };
    const timer = setTimeout(() => {
      try { proc.kill('SIGTERM'); } catch (_) {}
      finish({ ok: false, error: `命令超时（${Math.round(timeout / 1000)} 秒）`, raw: out.slice(-4000), stderr: err.slice(-1000), timedOut: true });
    }, timeout);
    proc.stdout && proc.stdout.on('data', c => { out += c.toString(); });
    proc.stderr && proc.stderr.on('data', c => { err += c.toString(); });
    proc.on('error', e => finish({ ok: false, error: String(e.message || e), raw: out.slice(-4000), stderr: err.slice(-1000) }));
    proc.on('close', (code) => {
      const base = { code, raw: out.slice(-8000), stderr: err.slice(-2000) };
      if (opts.json) {
        let data = null, jsonErr = false;
        try { data = JSON.parse(out); } catch (_) { jsonErr = true; }
        if (jsonErr) return finish({ ...base, ok: false, error: '输出不是合法 JSON（命令可能需要交互或版本不支持）' });
        return finish({ ...base, ok: code === 0, data });
      }
      if (code !== 0 && !base.error) base.error = err.trim().slice(-400) || `命令退出码 ${code}`;
      return finish({ ...base, ok: code === 0 });
    });
  });
}

/** 系统状态快照（只读 JSON）。单个采集器失败仍可能返回部分数据。 */
function status() {
  return run(['status', '--json'], { json: true, timeout: 30000 });
}

/**
 * 磁盘分析（只读 JSON）。target 必须是存在的绝对路径（由 main 层校验、来自用户选目录）。
 * 返回数据含 scan_status: complete / partial / unavailable，UI 需据此标注。
 */
function analyze(target) {
  if (typeof target !== 'string' || !path.isAbsolute(target) || !fs.existsSync(target)) {
    return Promise.resolve({ ok: false, error: '目录无效，请通过「选择目录」按钮选择' });
  }
  return run(['analyze', '--json', target], { json: true, timeout: 60000 });
}

/** 已安装应用列表（只读 JSON：name / bundle_id / source / uninstall_name / path / size） */
function uninstallList() {
  return run(['uninstall', '--list'], { json: true, timeout: 30000 });
}

/** 清理历史（只读 JSON） */
function history() {
  return run(['history', '--json'], { json: true, timeout: 30000 });
}

/**
 * dry-run 预览：所有删除类命令的第一步，只预览不删除。
 * cmd 必须在白名单内，杜绝参数注入。
 */
/** v1 刻意禁止的高危参数：永久删除 / 连带个人数据，绝不透传 */
const FORBIDDEN_FLAGS = ['--permanent', '--with-data', '--yes', '-y', '--force', '-f'];
function dryRun(cmd, extraArgs = []) {
  if (!SAFE_COMMANDS.includes(cmd)) {
    return Promise.resolve({ ok: false, error: `命令不在白名单：${String(cmd)}` });
  }
  const safeExtra = extraArgs.filter(x =>
    typeof x === 'string' &&
    /^--[a-z-]+$/.test(x) &&
    !FORBIDDEN_FLAGS.includes(x.toLowerCase())
  );
  return run([cmd, '--dry-run', ...safeExtra], { timeout: 120000 });
}

/**
 * 真实执行：交给 macOS 系统终端（Terminal.app）交互运行。
 * 原因：mo 删除命令是交互式 TUI，无 TTY 的 spawn 无法完成；终端里用户可见、可逐项确认，
 * 也符合 Mole README「leave app uninstalls and administrator steps to you」的建议。
 * 前置条件：main 层已校验 confirmed === true（前端必须先 dry-run 展示预览）。
 */
function executeInTerminal(cmd) {
  if (!SAFE_COMMANDS.includes(cmd)) {
    return Promise.resolve({ ok: false, error: `命令不在白名单：${String(cmd)}` });
  }
  const bin = moBin();
  if (!bin) return Promise.resolve({ ok: false, error: installHint().text });
  if (process.platform !== 'darwin') {
    return Promise.resolve({ ok: false, error: '自动执行仅支持 macOS；当前平台请使用只读功能。' });
  }
  // 构造 AppleScript：打开 Terminal 并运行 `mo <cmd>`（路径加单引号防空格）
  const q = (s) => "'" + String(s).replace(/'/g, "'\\''") + "'";
  const cmdLine = `${q(bin)} ${cmd}`;
  const osa = `tell application "Terminal"\nactivate\ndo script "${cmdLine}"\nend tell`;
  try {
    const r = spawnSync('osascript', ['-e', osa], { encoding: 'utf8', timeout: 8000 });
    if (r.status === 0) return Promise.resolve({ ok: true, mode: 'terminal', command: `${bin} ${cmd}` });
    return Promise.resolve({ ok: false, error: (r.stderr || '').trim().slice(-300) || '无法打开系统终端' });
  } catch (e) {
    return Promise.resolve({ ok: false, error: String(e.message || e) });
  }
}

module.exports = {
  moBin, installHint, probe, run,
  status, analyze, uninstallList, history,
  dryRun, executeInTerminal,
  SAFE_COMMANDS, READONLY_COMMANDS
};

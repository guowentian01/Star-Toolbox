/* ☆Star工具箱☆ · 渲染层逻辑 · GPL-3.0-or-later · star */
'use strict';
(function () {
  const H = window.starHost;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  let currentMedia = null;   // 当前媒体文件路径
  let envInfo = null;

  /* ---------- 通用 ---------- */
  let toastTimer;
  function toast(text) {
    const t = $('#toast');
    t.textContent = text;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
  }
  function status(sel, text, isError) {
    const el = $(sel);
    if (!el) return;
    el.textContent = text || '';
    el.classList.toggle('error', !!isError);
  }
  function fmtSize(n) {
    if (!n && n !== 0) return '';
    const u = ['B', 'KB', 'MB', 'GB']; let i = 0, v = n;
    while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
    return `${v.toFixed(i ? 1 : 0)} ${u[i]}`;
  }
  function iconFor(name) {
    const ext = (name.split('.').pop() || '').toLowerCase();
    if (['mp4','mkv','avi','mov','webm','flv','m4v'].includes(ext)) return '▶';
    if (['mp3','flac','wav','aac','m4a','ogg'].includes(ext)) return '♫';
    if (['xlsx','xlsm','xls','csv'].includes(ext)) return '▦';
    if (ext === 'pdf') return '▤';
    if (['png','jpg','jpeg','webp','gif','bmp'].includes(ext)) return '▧';
    return '▢';
  }

  /* ---------- 导航 ---------- */
  function goto(view) {
    $$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === view));
    $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
  }
  $('#nav').addEventListener('click', (e) => {
    const b = e.target.closest('.nav-item');
    if (b) goto(b.dataset.view);
  });
  $$('[data-goto]').forEach(t => t.addEventListener('click', () => goto(t.dataset.goto)));
  $('#tile-online').addEventListener('click', () => H.openExternal('https://ffee.me/zh/'));

  /* ---------- 内置工具：离线工具箱 / 影视短剧 ---------- */
  function setBuiltinStatus(text, isError) {
    const el = $('#builtin-status');
    if (!el) return;
    el.textContent = text || '';
    el.classList.toggle('error', !!isError);
  }

  async function openOfflineTools() {
    toast('正在打开离线工具箱…');
    try {
      const r = await H.offline.open();
      if (r && r.ok) {
        setBuiltinStatus('离线工具箱已在新窗口打开 · 全部本地资源，断网可用');
      } else {
        const msg = (r && r.error) || '打开失败';
        setBuiltinStatus(msg, true);
        toast(msg);
      }
    } catch (err) {
      const msg = '打开失败：' + String((err && err.message) || err);
      setBuiltinStatus(msg, true);
      toast(msg);
    }
  }

  async function openDouyin() {
    try {
      const r = await H.douyin.open();
      if (r && r.ok) {
        toast('影视短剧已启动');
        setBuiltinStatus('影视短剧已在独立窗口启动。首次运行若提示「无法验证开发者」，请到「系统设置 → 隐私与安全性」点「仍要打开」。');
      } else {
        const msg = (r && r.error) || '启动失败';
        setBuiltinStatus(msg, true);
        toast(msg);
      }
    } catch (err) {
      const msg = '启动失败：' + String((err && err.message) || err);
      setBuiltinStatus(msg, true);
      toast(msg);
    }
  }

  async function openXiaomu() {
    const st = $('#xiaomu-status');
    try {
      const r = await H.xiaomu.open();
      if (r && r.ok) {
        const msg = '播放器已在独立窗口启动。首次运行若提示「无法验证开发者」，请到「系统设置 → 隐私与安全性」点「仍要打开」。';
        if (st) { st.textContent = msg; st.classList.remove('error'); }
        toast('Star聚合播放器已启动');
      } else {
        const msg = (r && r.error) || '启动失败';
        if (st) { st.textContent = msg; st.classList.add('error'); }
        toast(msg);
      }
    } catch (err) {
      const msg = '启动失败：' + String((err && err.message) || err);
      if (st) { st.textContent = msg; st.classList.add('error'); }
      toast(msg);
    }
  }

  const btnXiaomuLaunch = $('#xiaomu-launch');
  if (btnXiaomuLaunch) btnXiaomuLaunch.addEventListener('click', openXiaomu);

  const tileOffline = $('#tile-offline');
  const tileDouyin = $('#tile-douyin');
  const btnOffline = $('#open-offline');
  const btnDouyin = $('#open-douyin');
  if (tileOffline) tileOffline.addEventListener('click', openOfflineTools);
  if (tileDouyin) tileDouyin.addEventListener('click', openDouyin);
  if (btnOffline) btnOffline.addEventListener('click', openOfflineTools);
  if (btnDouyin) btnDouyin.addEventListener('click', openDouyin);

  /* ---------- 环境检测 ---------- */
  async function loadEnv() {
    try {
      envInfo = await H.probe();
      const info = await H.info();
      const p = envInfo;
      $('#dl-tool-state').textContent = p.downloader.available ? '已就绪' : '未安装';
      $('#env-info').textContent = `${info.platform} · ${info.arch} · Electron ${info.electron}`;
      return p;
    } catch (e) { return null; }
  }
  $('#btn-env').addEventListener('click', async () => {
    const p = envInfo || await loadEnv();
    if (!p) { toast('环境检测失败'); return; }
    const rows = [
      ['mpv 播放器', p.mpv.available, p.mpv.version || '未安装'],
      ['ffmpeg 转码', p.ffmpeg.available, p.ffmpeg.version || '未安装'],
      ['ffprobe 探测', p.ffprobe.available, p.ffprobe.version || '未安装'],
      ['yt-dlp 下载', p.downloader.available, p.downloader.version || '未安装'],
      ['whisper 文案', p.whisper.available, p.whisper.available ? '已就绪' : '未安装']
    ];
    let modal = $('#env-modal');
    if (!modal) { modal = document.createElement('div'); modal.id = 'env-modal'; modal.className = 'env-modal'; $('.app').appendChild(modal); }
    modal.innerHTML = '<h3 style="margin-bottom:10px">运行环境检测</h3>' +
      rows.map(r => `<div class="env-row"><span>${r[0]}</span><span class="${r[1] ? 'env-ok' : 'env-no'}">${r[2]}</span></div>`).join('') +
      '<p class="muted" style="margin:12px 0 0">未安装的工具不影响其他功能。macOS 安装：<code>brew install mpv ffmpeg yt-dlp</code></p>';
    modal.style.top = '66px';
    modal.style.right = '22px';
    const close = (e) => { if (!modal.contains(e.target) && e.target.id !== 'btn-env') { modal.remove(); document.removeEventListener('click', close); } };
    setTimeout(() => document.addEventListener('click', close), 0);
  });

  /* ---------- 首页：最近打开 ---------- */
  async function renderRecent() {
    const list = await H.recent.list();
    const box = $('#recent-list');
    box.innerHTML = '';
    $('#recent-empty').style.display = list.length ? 'none' : 'block';
    for (const item of list) {
      const row = document.createElement('div');
      row.className = 'recent-item';
      row.innerHTML =
        `<div class="recent-ic">${iconFor(item.name)}</div>` +
        `<div class="recent-meta"><div class="recent-name">${escapeHtml(item.name)}</div>` +
        `<div class="recent-path">${escapeHtml(item.path)}${item.size ? ' · ' + fmtSize(item.size) : ''}</div></div>` +
        `<button class="recent-del" title="移除">×</button>`;
      row.addEventListener('click', () => openMedia(item.path));
      row.querySelector('.recent-del').addEventListener('click', async (e) => {
        e.stopPropagation();
        await H.recent.remove(item.path);
        renderRecent();
      });
      box.appendChild(row);
    }
  }
  $('#recent-clear').addEventListener('click', async () => { await H.recent.clear(); renderRecent(); });
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  }

  /* ---------- 媒体播放 ---------- */
  const video = $('#player');
  async function openMedia(file) {
    if (!file) return;
    currentMedia = file;
    await H.recent.add(file);
    renderRecent();
    goto('media');
    status('#media-status', '正在载入媒体信息…');
    const meta = await H.media.probe(file);
    const info = meta.ok
      ? `编码 ${meta.codec || '?'} · ${meta.width || '?'}×${meta.height || '?'} · ${meta.duration ? Math.round(meta.duration) + 's' : ''}` + (meta.needTranscode ? ' · 建议转码流畅播放' : '')
      : '';
    status('#media-status', info);

    // 常见格式用 <video>；其余提示用 mpv
    if (/\.(mp4|webm|mov|m4v|mp3|m4a|aac|wav|ogg)$/i.test(file) && !meta.needTranscode) {
      const reg = await H.media.register(file);
      if (reg.ok) {
        video.src = reg.url;
        video.style.display = 'block';
        video.classList.add('ready');
        $('.stage-empty').style.display = 'none';
        video.play().catch(() => {});
        toast('窗口内播放（常见格式）');
      } else {
        status('#media-status', reg.error, true);
      }
    } else {
      video.classList.remove('ready');
      $('.stage-empty').style.display = 'block';
      $('.stage-empty').textContent = '该格式/编码建议用系统 mpv 播放，点击「用 mpv 播放」';
      toast('该格式走系统 mpv 独立窗口');
    }
  }

  $('#media-open').addEventListener('click', async () => {
    const f = await H.openMediaDialog();
    if (f) await openMedia(f);
  });
  $('#media-mpv').addEventListener('click', async () => {
    if (!currentMedia) { toast('请先打开媒体'); return; }
    status('#media-status', '正在启动系统 mpv…');
    const r = await H.mpv.play(currentMedia);
    status('#media-status', r.ok ? '已用系统 mpv 独立窗口播放' : (r.error || '启动失败'), !r.ok);
  });
  $('#media-transcode').addEventListener('click', async () => {
    if (!currentMedia) { toast('请先打开媒体'); return; }
    status('#media-status', '检查是否需要转码…');
    const off = H.transcode.onProgress(p => status('#media-status', `后台转码中… ${p.percent}%`));
    const r = await H.transcode.run(currentMedia);
    off();
    if (r.ok) {
      status('#media-status', r.cached ? '命中缓存，直接播放' : '转码完成，播放流畅版');
      const reg = await H.media.register(r.file);
      if (reg.ok) {
        video.src = reg.url; video.classList.add('ready');
        $('.stage-empty').style.display = 'none'; video.play().catch(() => {});
      }
    } else status('#media-status', r.error || '转码失败', true);
  });
  $('#media-clear-cache').addEventListener('click', async () => {
    await H.transcode.clear(); toast('转码缓存已清空');
  });
  H.mpv.onEvent(() => {});

  /* ---------- 文档编辑 ---------- */
  const editor = $('#doc-editor'), docPath = $('#doc-path');
  $('#doc-new').addEventListener('click', () => { editor.value = ''; docPath.value = ''; status('#doc-status', '新建文档'); });
  $('#doc-open').addEventListener('click', async () => {
    const files = await H.openFiles({ multi: false, filters: [{ name: '文本文件', extensions: ['txt','md','json','csv','log','xml','html','js','css'] }, { name: '所有文件', extensions: ['*'] }] });
    if (!files.length) return;
    const r = await H.text.readFile(files[0]);
    if (r.ok) { editor.value = r.text; docPath.value = files[0]; status('#doc-status', '已打开：' + files[0]); }
    else status('#doc-status', r.error, true);
  });
  $('#doc-save').addEventListener('click', async () => {
    let p = docPath.value.trim();
    if (!p) p = await H.saveFile({ defaultPath: '未命名.txt', filters: [{ name: '文本文件', extensions: ['txt','md'] }] });
    if (!p) return;
    const r = await H.text.saveFile({ file: p, text: editor.value });
    if (r.ok) { docPath.value = p; status('#doc-status', '已保存：' + p); toast('已保存'); }
    else status('#doc-status', r.error, true);
  });
  $('#doc-sysopen').addEventListener('click', async () => {
    const p = docPath.value.trim();
    if (!p) { toast('请先打开一个文件'); return; }
    const r = await H.openPath(p);
    if (!r) toast('系统打开失败');
  });

  /* ---------- 下载 ---------- */
  function setBar(pct) { $('#dl-bar').style.width = Math.max(0, Math.min(100, pct || 0)) + '%'; }
  H.download.onProgress(p => {
    if (p.phase === 'start') { setBar(0); status('#dl-status', '开始下载…'); }
    else if (p.phase === 'progress') { setBar(p.percent); status('#dl-status', `下载中 ${p.percent}%`); }
    else if (p.phase === 'done') { setBar(100); status('#dl-status', '下载完成'); toast('下载完成'); refreshDownloads(); }
    else if (p.phase === 'error') { status('#dl-status', p.error || '下载失败', true); }
  });
  async function startDownload(audioOnly) {
    const url = $('#dl-url').value.trim();
    if (!url) { toast('请输入地址'); return; }
    const r = await H.download.start({ url, audioOnly });
    if (!r.ok) status('#dl-status', r.error || '启动失败', true);
  }
  $('#dl-start').addEventListener('click', () => startDownload(false));
  $('#dl-audio').addEventListener('click', () => startDownload(true));
  $('#dl-cancel').addEventListener('click', async () => { await H.download.cancel(); status('#dl-status', '已取消'); setBar(0); });
  async function refreshDownloads() {
    const list = await H.download.list();
    const box = $('#dl-list'); box.innerHTML = '';
    for (const f of list) {
      const el = document.createElement('div');
      el.className = 'file-item';
      el.innerHTML = `<span>${iconFor(f.name)}</span><span style="flex:1">${escapeHtml(f.name)}</span>`;
      el.addEventListener('click', () => openMedia(f.path));
      box.appendChild(el);
    }
  }

  /* ---------- 文件工具：Excel ---------- */
  $('#excel-split').addEventListener('click', async () => {
    const files = await H.openFiles({ filters: [{ name: 'Excel 工作簿', extensions: ['xlsx','xlsm'] }] });
    if (!files.length) return;
    status('#excel-status', `正在拆分 ${files.length} 个工作簿…`);
    const r = await H.excel.split(files);
    if (r.ok) { status('#excel-status', `已拆分 ${r.count} 个文件到：${r.folder}`); toast(`拆分完成：${r.count} 个文件`); }
    else if (r.canceled) status('#excel-status', '已取消');
    else status('#excel-status', r.error, true);
  });
  $('#excel-merge').addEventListener('click', async () => {
    const files = await H.openFiles({ filters: [{ name: 'Excel 工作簿', extensions: ['xlsx','xlsm'] }] });
    if (files.length < 2) { toast('请至少选择两个工作簿'); return; }
    status('#excel-status', `正在合并 ${files.length} 个工作簿…`);
    const r = await H.excel.merge({ files, addPrefix: $('#excel-prefix').checked });
    if (r.ok) { status('#excel-status', '已合并保存到：' + r.file); toast('合并完成'); }
    else if (r.canceled) status('#excel-status', '已取消');
    else status('#excel-status', r.error, true);
  });

  /* ---------- PDF ---------- */
  $('#pdf-split').addEventListener('click', async () => {
    const files = await H.openFiles({ multi: false, filters: [{ name: 'PDF', extensions: ['pdf'] }] });
    if (!files.length) return;
    status('#pdf-status', '正在拆分 PDF…');
    const r = await H.pdf.split(files[0]);
    if (r.ok) { status('#pdf-status', `已拆分为 ${r.count} 页，保存到：${r.folder}`); toast('PDF 拆分完成'); }
    else status('#pdf-status', r.error || '已取消', !r.canceled);
  });
  $('#pdf-merge').addEventListener('click', async () => {
    const files = await H.openFiles({ filters: [{ name: 'PDF', extensions: ['pdf'] }] });
    if (files.length < 2) { toast('请至少选择两个 PDF'); return; }
    status('#pdf-status', '正在合并 PDF…');
    const r = await H.pdf.merge(files);
    if (r.ok) { status('#pdf-status', '已合并保存到：' + r.file); toast('PDF 合并完成'); }
    else status('#pdf-status', r.error || '已取消', !r.canceled);
  });

  /* ---------- 图片 ---------- */
  $('#img-convert').addEventListener('click', async () => {
    const files = await H.openFiles({ filters: [{ name: '图片', extensions: ['png','jpg','jpeg','webp','gif','bmp','tiff'] }] });
    if (!files.length) return;
    status('#img-status', '正在转换…');
    const r = await H.image.convert({ files, format: $('#img-format').value });
    if (r.ok) { status('#img-status', `已转换 ${r.files.length} 张图片`); toast('转换完成'); }
    else status('#img-status', r.error, true);
  });

  /* ---------- 文本工具 ---------- */
  $$('[data-text]').forEach(b => b.addEventListener('click', async () => {
    const mode = b.dataset.text;
    const r = await H.text.process({ mode, text: $('#text-input').value });
    if (r.ok) {
      if (mode === 'count') { status('#text-status', r.result); }
      else { $('#text-input').value = r.result; status('#text-status', '已处理：' + mode); }
    } else status('#text-status', r.error, true);
  }));

  /* ---------- 系统清理（Mole CLI，仅 macOS） ---------- */
  let moleState = null;
  let cleanPreviewed = false;

  async function initMole() {
    if (!H.mole) return;
    try { moleState = await H.mole.probe(); } catch (_) { moleState = null; }
    const ok = !!(moleState && moleState.available);
    const box = $('#clean-install-box');
    const body = $('#clean-body');
    if (box) box.style.display = ok ? 'none' : 'block';
    if (body) body.style.display = ok ? 'block' : 'none';
    if (ok) {
      status('#clean-env', `已检测到 mo ${moleState.version || ''}（${moleState.path}）`);
    }
  }
  // 进入该栏目时才探测，避免拖慢启动
  $('#nav').addEventListener('click', (e) => {
    const b = e.target.closest('.nav-item');
    if (b && b.dataset.view === 'clean' && !moleState) initMole();
  });

  async function moleGuard() {
    if (!moleState) moleState = await H.mole.probe();
    if (!moleState.available) { toast('未检测到 mo，请先安装（见页面顶部说明）'); return false; }
    return true;
  }

  // 系统状态
  $('#mole-status-refresh').addEventListener('click', async () => {
    if (!await moleGuard()) return;
    status('#clean-env', '正在读取系统状态…');
    const r = await H.mole.status();
    if (!r.ok) { status('#clean-env', r.error || '读取失败', true); return; }
    const d = r.data || {};
    const cell = (label, val) => `<div class="mole-cell"><span class="mole-label">${label}</span><span class="mole-value">${val}</span></div>`;
    const mem = d.memory || {};
    $('#mole-status-box').innerHTML =
      cell('健康评分', d.health_score != null ? d.health_score : '—') +
      cell('CPU 占用', d.cpu && d.cpu.usage != null ? d.cpu.usage + '%' : '—') +
      cell('内存占用', mem.used_percent != null ? mem.used_percent + '%' : '—') +
      cell('运行时长', d.uptime || '—') +
      cell('僵尸进程', d.zombie_count != null ? d.zombie_count : '—');
    status('#clean-env', '系统状态已更新' + (d.process_stale ? '（进程数据为最近一次采样）' : ''));
  });

  // 缓存清理：先 dry-run 预览，确认后终端执行
  $('#mole-clean-preview').addEventListener('click', async () => {
    if (!await moleGuard()) return;
    cleanPreviewed = false;
    $('#mole-clean-exec').disabled = true;
    status('#mole-clean-status', '正在生成预览（不删除任何文件）…');
    const r = await H.mole.dryRun('clean');
    const box = $('#mole-clean-preview-box');
    if (r.ok) {
      box.textContent = (r.raw || '').trim().slice(-12000) || '（命令未返回预览文本，请在终端中查看）';
      cleanPreviewed = true;
      $('#mole-clean-exec').disabled = false;
      status('#mole-clean-status', '预览已生成。请核对后再点「确认并在终端执行」，在终端里逐项勾选。');
    } else {
      box.textContent = (r.raw || r.error || '预览失败').slice(-4000);
      status('#mole-clean-status', r.error || '预览失败', true);
    }
  });
  $('#mole-clean-exec').addEventListener('click', async () => {
    if (!cleanPreviewed) { toast('请先预览'); return; }
    if (!confirm('即将打开系统终端执行 mo clean。\n请在终端中逐项核对要清理的内容后再确认。\n\n确定继续吗？')) return;
    status('#mole-clean-status', '正在打开系统终端…');
    const r = await H.mole.execute('clean');
    status('#mole-clean-status', r.ok ? '已在终端打开 mo clean，请在终端内完成确认' : (r.error || '执行失败'), !r.ok);
    if (r.ok) toast('已在终端打开');
  });

  // 应用列表
  $('#mole-apps-refresh').addEventListener('click', async () => {
    if (!await moleGuard()) return;
    status('#mole-apps-status', '正在读取应用列表…');
    const r = await H.mole.uninstallList();
    const box = $('#mole-apps-list'); box.innerHTML = '';
    if (!r.ok) { status('#mole-apps-status', r.error || '读取失败', true); return; }
    const apps = Array.isArray(r.data) ? r.data : (r.data && r.data.apps) || [];
    if (!apps.length) { box.innerHTML = '<span class="muted">未读取到应用</span>'; return; }
    for (const a of apps.slice(0, 200)) {
      const el = document.createElement('div');
      el.className = 'file-item';
      const name = a.name || a.uninstall_name || a.bundle_id || '未命名';
      const size = a.size ? ' · ' + fmtSize(a.size) : '';
      el.innerHTML = `<span>▣</span><span style="flex:1">${escapeHtml(name)}${size}</span><button class="btn">终端卸载</button>`;
      el.querySelector('button').addEventListener('click', async (ev) => {
        ev.stopPropagation();
        if (!confirm(`即将打开系统终端卸载「${name}」。\n默认保留个人数据，请在终端中核对后确认。\n\n确定继续吗？`)) return;
        const rr = await H.mole.execute('uninstall');
        toast(rr.ok ? '已在终端打开 mo uninstall' : (rr.error || '执行失败'));
      });
      box.appendChild(el);
    }
    status('#mole-apps-status', `共 ${apps.length} 个应用。点「终端卸载」后在终端里按提示选择目标应用。`);
  });

  // 磁盘分析
  $('#mole-analyze-pick').addEventListener('click', async () => {
    if (!await moleGuard()) return;
    const dir = await H.openFolder();
    if (!dir) return;
    status('#mole-analyze-status', '正在分析 ' + dir + ' …');
    const r = await H.mole.analyze(dir);
    const box = $('#mole-analyze-list'); box.innerHTML = '';
    if (!r.ok) { status('#mole-analyze-status', r.error || '分析失败', true); return; }
    const d = r.data || {};
    const partial = d.scan_status && d.scan_status !== 'complete';
    const items = (d.large_files && d.large_files.length) ? d.large_files : (d.entries || []);
    if (!items.length) box.innerHTML = '<span class="muted">该目录未发现大文件</span>';
    for (const it of items.slice(0, 30)) {
      const el = document.createElement('div');
      el.className = 'file-item';
      el.innerHTML = `<span>▢</span><span style="flex:1">${escapeHtml(it.name || it.path || '')}</span><span>${fmtSize(it.size)}</span>`;
      el.addEventListener('click', () => { if (it.path) H.openPath(it.path); });
      box.appendChild(el);
    }
    status('#mole-analyze-status',
      `目录 ${dir} · 总大小 ${fmtSize(d.total_size)} · ${d.total_files || 0} 个文件` +
      (partial ? ` · ⚠ 部分扫描（scan_status: ${d.scan_status}，部分目录无权限）` : ''));
  });

  // 清理历史
  $('#mole-history-refresh').addEventListener('click', async () => {
    if (!await moleGuard()) return;
    const r = await H.mole.history();
    const box = $('#mole-history-list'); box.innerHTML = '';
    if (!r.ok) { toast(r.error || '读取失败'); return; }
    const hd = r.data || {};
    const sessions = Array.isArray(hd) ? hd : (hd.sessions || hd.events || []);
    if (!sessions.length) { box.innerHTML = '<span class="muted">暂无清理记录</span>'; return; }
    for (const s of sessions.slice(0, 50)) {
      const el = document.createElement('div');
      el.className = 'file-item';
      el.innerHTML = `<span>◷</span><span style="flex:1">${escapeHtml(s.at || s.started_at || s.run_id || '')}</span><span>${escapeHtml(String(s.summary || s.count || ''))}</span>`;
      box.appendChild(el);
    }
  });

  // 安装命令复制 + 项目主页
  $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); toast('命令已复制'); }
    catch (_) { toast('复制失败，请手动选择'); }
  }));
  $('#mole-link').addEventListener('click', (e) => { e.preventDefault(); H.openExternal('https://github.com/tw93/Mole'); });

  /* ---------- 关于 / 版本历史 ---------- */
  const VERSION_HISTORY = [
    ['0.7.10','2026-12-17','顶栏新增「关于」，完整列出每个版本的升级内容；聚合播放器从「文件工具」提到顶栏，与媒体、文档、工具并列；两端统一更名为「Star聚合播放器」并换成 Star工具箱 图标。'],
    ['0.6.9','2026-12-17','内置「Star聚合播放器」（MIT 开源内核 v0.11.4）：独立入口页与启动按钮，本地视频、跨站搜索、IPTV 直播、弹幕追剧一站聚合。'],
    ['0.6.8','2026-12-09','修复「检查更新失败」（.NET 默认 TLS 1.0/1.1 与 GitHub 要求 TLS 1.2+ 冲突）；exe 嵌入真实版本号，更新后正确显示「已是最新版本」。'],
    ['0.6.7','2026-12-09','检查更新流程验证版，Windows 与 Mac 两端实测。'],
    ['0.6.6','2026-12-09','两端新增「检查更新」：从 GitHub Releases 拉取清单，增量包只含程序代码（约 2–22MB），SHA256 校验后重启生效。'],
    ['0.6.4','2026-12-08','修正影视短剧 HEVC 扩展说明为「先试播再判断」；MyDouyin 升至 0.2.97。'],
    ['0.6.3','2026-12-08','用 MyDouyin 0.2.96（八合一影视客户端，Apache-2.0）替换原红果短剧播放器。'],
    ['0.6.2','2026-12-07','清除离线工具箱页脚的原站备案号，118 个页面全部处理。'],
    ['0.6.1','2026-12-07','离线工具箱首页与主程序品牌图标统一为 GX 玻璃图标，版本号统一。'],
    ['0.6.0','2026-12-04','支持 macOS arm64 打包；修复 ADPCM 音轨无声（自动转 AAC）。'],
    ['0.4.4','2026-11-19','首个公开版本：呈现 ☆Star工具箱☆ 品牌与 GX 图标。']
  ];
  function renderAbout() {
    const box = $('#ver-timeline'); if (!box || box.dataset.done) return;
    box.dataset.done = '1';
    box.innerHTML = VERSION_HISTORY.map(([v, d, desc]) =>
      `<div class="ver-item"><div><span class="ver-v">${v}</span><span class="ver-d">${d}</span></div><div class="ver-desc">${desc}</div></div>`
    ).join('');
  }
  $$('.nav-item').forEach(b => { if (b.dataset.view === 'about') b.addEventListener('click', renderAbout); });
  $$('[data-goto="about"]').forEach(b => b.addEventListener('click', renderAbout));

  /* ---------- 菜单事件 ---------- */
  H.onMenu(async (payload) => {
    if (payload === 'menu:openMedia') {
      const f = await H.openMediaDialog(); if (f) await openMedia(f);
    } else if (payload === 'menu:openFolder') {
      const d = await H.openFolder();
      if (d) { const files = await H.openFiles({ filters: [{ name: '媒体', extensions: ['mp4','mkv','mp3','flac','webm'] }] }); }
    } else if (payload === 'menu:mpvStop') { await H.mpv.stop(); toast('已停止'); }
    else if (payload === 'menu:mpvQuit') { await H.mpv.quit(); toast('mpv 已退出'); }
    else if (payload === 'app:about') {
      goto('about'); renderAbout();
    }
    else if (payload === 'menu:update') { await doUpdate(); }
  });

  /* ---------- 检查更新 ---------- */
  let updating = false;
  function setUpdateStatus(text) {
    const el = $('#update-status'); if (el) el.textContent = text || '';
  }
  async function doUpdate() {
    if (updating) return;
    updating = true;
    try {
      setUpdateStatus('正在检查…');
      const r = await H.update.check();
      if (!r.ok) { setUpdateStatus('检查失败'); toast('检查更新失败：' + r.error); return; }
      if (!r.available) { setUpdateStatus('已是最新'); toast(`当前 v${r.current} 已是最新版本`); return; }

      const mb = n => n ? (n / 1024 / 1024).toFixed(1) + ' MB' : '';
      setUpdateStatus(`发现 v${r.latest}`);
      toast(`发现新版本 v${r.latest}${r.notes ? '：' + r.notes : ''}`);

      if (r.full) {
        setUpdateStatus('需下载完整包');
        const ok = confirm('本次更新涉及内置工具资源，需要下载完整安装包（约 ' + mb(r.fullSize) + '）。\n\n点「确定」打开下载页面，手动替换应用。');
        if (ok) await H.update.release();
        return;
      }

      const ok = confirm(`下载增量更新 v${r.latest}（约 ${mb(r.size)}）？\n\n下载完成后需重启应用生效。`);
      if (!ok) return;

      const stop = H.update.onProgress(p => setUpdateStatus(`下载 ${p}%`));
      const dl = await H.update.download(r);
      stop();
      if (!dl.ok) { setUpdateStatus('下载失败'); toast('更新下载失败：' + dl.error); return; }

      const inst = await H.update.install();
      if (!inst.ok) { setUpdateStatus('安装失败'); toast(inst.error); return; }
      setUpdateStatus('已就绪，重启生效');
      if (confirm('更新已下载完成。现在重启应用以完成更新？')) {
        await H.update.install();
        // 主进程在下次启动时应用；此处仅提示用户手动退出重开（不强制杀进程）。
        toast('请退出应用后重新打开，更新即可生效');
      }
    } catch (e) {
      setUpdateStatus('出错');
      toast('检查更新出错：' + (e && e.message || e));
    } finally { updating = false; }
  }
  const btnUpdate = $('#btn-update');
  if (btnUpdate) btnUpdate.addEventListener('click', doUpdate);
  const tileUpdate = $('#tile-update');
  if (tileUpdate) tileUpdate.addEventListener('click', doUpdate);

  /* ---------- 启动 ---------- */
  loadEnv();
  renderRecent();
  refreshDownloads();
  H.update.status().then(s => { if (s.ready) setUpdateStatus('更新已就绪，重启生效'); }).catch(() => {});
})();

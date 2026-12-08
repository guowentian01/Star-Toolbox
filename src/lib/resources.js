/*!
 * ☆Star工具箱☆ · 资源路径解析
 * GPL-3.0-or-later · star
 * 打包后资源在 Contents/Resources，开发时在工程根的 resources/。
 */
'use strict';

const { app } = require('electron');
const path = require('node:path');

function resourcesRoot() {
  if (app.isPackaged) return process.resourcesPath;
  return path.join(__dirname, '..', '..', 'resources');
}

module.exports = { resourcesRoot };

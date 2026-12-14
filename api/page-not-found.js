const fs = require('node:fs');
const path = require('node:path');
const { pageError } = require('../lib/agent-http');

// 不存在的页面：浏览器拿到 404.html，agent 按 Accept 拿到 Markdown 或 problem details。
module.exports = (req, res) => pageError(req, res, {
  status: 404,
  code: 'resource_not_found',
  title: '页面不存在',
  detail: 'AI Engineering from Scratch 中文版没有这个路径。',
  html: fs.readFileSync(path.join(__dirname, '../site/404.html'), 'utf8'),
});

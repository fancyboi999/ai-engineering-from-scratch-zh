const { problem, apiHeaders, createLimiter } = require('../lib/agent-http');

// 只处理 /api/ 下不存在的端点：一律返回带限流头的 problem details。页面 404 由 page-not-found.js 处理。
const limit = createLimiter();

module.exports = (req, res) => {
  apiHeaders(res);
  if (!limit(req, res)) return;
  problem(req, res, 404, 'resource_not_found', 'This endpoint does not exist.', 'Start at /docs, /openapi.json, or /api/v1.');
};

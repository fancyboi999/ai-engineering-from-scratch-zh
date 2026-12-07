const { quality, send, problem, apiHeaders, cacheable, createLimiter } = require('../../lib/agent-http');

// GET /api/v1：列出公开 REST 端点，方便 agent 从一个入口发现全部只读接口。
const ORIGIN = 'https://aieng-zh.cn';
const INDEX = {
  name: 'AI Engineering from Scratch 中文版公开 API',
  version: '1',
  description: '只读的公开课程检索与源文读取接口，无需认证。',
  openapi: `${ORIGIN}/openapi.json`,
  docs: `${ORIGIN}/docs`,
  mcp: `${ORIGIN}/mcp`,
  llms: `${ORIGIN}/llms.txt`,
  endpoints: [
    { operationId: 'getCurriculumCatalogV1', method: 'GET', url: `${ORIGIN}/api/v1/catalog`, description: '按标题、简介和路径检索中文课程与项目。' },
    { operationId: 'getCurriculumResourceV1', method: 'GET', url: `${ORIGIN}/api/v1/resource`, description: '按路径读取一节课或一个项目的中文 Markdown 原文。' },
    { operationId: 'searchSiteV1', method: 'GET', url: `${ORIGIN}/.well-known/search`, description: '用关键词或问题检索课程段落。' },
    { operationId: 'getPublicRepresentationV1', method: 'GET', url: `${ORIGIN}/api/v1/markdown`, description: '以 HTML 或 Markdown 读取导航页面。' },
  ],
};
const BODY = JSON.stringify(INDEX) + '\n';

function createHandler({ limit = createLimiter() } = {}) {
  return (req, res) => {
    apiHeaders(res);
    if (!limit(req, res)) return;
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.setHeader('Allow', 'GET, HEAD');
      return problem(req, res, 405, 'method_not_allowed', 'Use GET or HEAD.');
    }
    if (!quality(req.headers.accept, 'application/json')) return problem(req, res, 406, 'representation_not_supported', 'Request application/json.');
    cacheable(res);
    send(req, res, 200, 'application/json', BODY);
  };
}

module.exports = createHandler();
module.exports.createHandler = createHandler;
module.exports.INDEX = INDEX;

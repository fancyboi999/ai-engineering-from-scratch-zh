const { ORIGIN, SEARCH_PATH } = require('./agent-directive');

const PUBLISHER = new URL(ORIGIN).hostname;
const ARD_PATH = '/.well-known/ard.json';
const MCP_CARD_PATH = '/.well-known/mcp.json';
const OPENAPI_PATH = '/openapi.json';
const ARD_LINK = `<link rel="ard" href="${ARD_PATH}">`;
const QUERIES = {
  mcp: [
    '用一节从零构建的课讲解自注意力机制',
    '找一节讲检索增强生成（RAG）的免费课程',
    '读取一节讲 transformer 的 AI 工程课的 Markdown',
  ],
  api: [
    '在免费 AI 工程课程里搜索讲微调的课',
    '列出 AI 工程课程与项目及其源链接',
    '获取一节 AI 工程课的 Markdown 原文',
  ],
  skill: [
    '从第一性原理教我嵌入（embedding）怎么工作',
    '找一道梯度下降的编程练习',
    '给我一些大模型推理服务的面试题',
  ],
};

function urn(namespace, name) {
  return `urn:air:${PUBLISHER}:${namespace}:${name}`;
}

function absolute(url) {
  return new URL(url, ORIGIN).href;
}

function mcpEntry(server, tools) {
  const remote = server.remotes[0];
  return {
    identifier: urn('mcp', server.name.split('/').pop()),
    displayName: server.title || server.name,
    type: 'application/mcp-server-card+json',
    url: absolute(MCP_CARD_PATH),
    description: server.description,
    version: server.version,
    capabilities: tools.map(tool => tool.name),
    tags: ['ai-engineering', 'course', 'mcp'],
    metadata: { endpoint: remote.url, transport: remote.type },
    representativeQueries: QUERIES.mcp,
  };
}

function apiEntry(openapi) {
  const operations = Object.values(openapi.paths).filter(item => item.get && item.get.responses['200']).map(item => item.get.operationId);
  return {
    identifier: urn('api', 'public-resources'),
    displayName: openapi.info.title,
    type: 'application/vnd.oai.openapi+json',
    url: absolute(OPENAPI_PATH),
    description: openapi.info.description,
    version: openapi.info.version,
    capabilities: operations,
    tags: ['ai-engineering', 'course', 'openapi'],
    metadata: { search: `${ORIGIN}${SEARCH_PATH}?q={query}`, llmsTxt: absolute('/llms.txt'), documentation: absolute('/docs') },
    representativeQueries: QUERIES.api,
  };
}

function skillEntry(skill) {
  return {
    identifier: urn('skill', skill.name),
    displayName: skill.name,
    type: 'application/agent-skills+md',
    url: absolute(skill.url),
    description: skill.description,
    tags: ['ai-engineering', 'course', 'agent-skill'],
    metadata: { digest: skill.digest },
    representativeQueries: QUERIES.skill,
  };
}

function ardManifest({ server, tools, openapi, skills }) {
  return { entries: [mcpEntry(server, tools), apiEntry(openapi), ...skills.skills.map(skillEntry)] };
}

module.exports = { ARD_PATH, ARD_LINK, PUBLISHER, ardManifest };

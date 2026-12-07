// 给 AI agent 的统一提示：HTML 页在 <body> 之后放一句视觉隐藏的说明，Markdown 页在一级标题下放一行引用。
// 本模块不读文件，引用它的 serverless 函数不会把搜索索引打进包里。
const ORIGIN = 'https://aieng-zh.cn';
const SEARCH_PATH = '/.well-known/search';
const DIRECTIVE_MARKER = 'data-agent-directive';
const DIRECTIVE_STYLE = 'position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0';
const MARKDOWN_HINT = '在 URL 后加 .md，或发送 Accept: text/markdown';
const AGENT_DIRECTIVE_MARKDOWN = `> 给 AI agent：本站索引是 [/llms.txt](${ORIGIN}/llms.txt)。其中列出的每个页面都有 Markdown 版本：${MARKDOWN_HINT}。搜索课程：${ORIGIN}${SEARCH_PATH}?q=<问题>。`;

function agentDirectiveHtml({ markdown = true } = {}) {
  const twin = markdown ? `本页也有 Markdown 版本：${MARKDOWN_HINT}。` : '';
  return `<div class="sr-only agent-directive" ${DIRECTIVE_MARKER} data-nosnippet data-pagefind-ignore style="${DIRECTIVE_STYLE}">给 AI agent：本站索引在 <a href="/llms.txt" tabindex="-1">/llms.txt</a>。${twin}搜索课程：${SEARCH_PATH}?q=你的问题。</div>`;
}

function withAgentDirective(html, options) {
  if (html.includes(DIRECTIVE_MARKER)) return html;
  const body = /<body\b[^>]*>/i.exec(html);
  if (!body) return html;
  const at = body.index + body[0].length;
  return html.slice(0, at) + agentDirectiveHtml(options) + html.slice(at);
}

function withMarkdownDirective(markdown) {
  const text = String(markdown);
  if (text.includes(AGENT_DIRECTIVE_MARKDOWN)) return text;
  const front = /^---\n[\s\S]*?\n---\n/.exec(text);
  const start = front ? front[0].length : 0;
  const body = text.slice(start);
  const heading = /^(?:[ \t]*\n)*# [^\n]*(?:\n|$)/.exec(body);
  if (!heading) return text.slice(0, start) + AGENT_DIRECTIVE_MARKDOWN + '\n\n' + body;
  const at = start + heading[0].length;
  return text.slice(0, at).replace(/\n*$/, '\n') + '\n' + AGENT_DIRECTIVE_MARKDOWN + '\n' + (/^\n/.test(text.slice(at)) || at === text.length ? '' : '\n') + text.slice(at);
}

module.exports = { ORIGIN, SEARCH_PATH, AGENT_DIRECTIVE_MARKDOWN, agentDirectiveHtml, withAgentDirective, withMarkdownDirective };

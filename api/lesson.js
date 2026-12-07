const fs = require('fs');
const path = require('path');
const { parseMd, readLessonMarkdown, prerenderedCode } = require('../site/lesson-markdown');
const { representation, prefersJson, quality, problem, pageError } = require('../lib/agent-http');
const { lessonCleanPath, lessonStaticPath } = require('../lib/hub-routes');
const { AGENT_DIRECTIVE_MARKDOWN, withMarkdownDirective } = require('../lib/agent-directive');

const ORIGIN = 'https://aieng-zh.cn';
const SOURCE_BLOB = 'https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/';
const SOURCE_RAW = 'https://raw.githubusercontent.com/fancyboi999/ai-engineering-from-scratch-zh/main/';
const SEO_START = '<!-- AIFS:LESSON-SEO:START -->';
const SEO_END = '<!-- AIFS:LESSON-SEO:END -->';
const FALLBACK_START = '<!-- AIFS:LESSON-FALLBACK:START -->';
const FALLBACK_END = '<!-- AIFS:LESSON-FALLBACK:END -->';
const HUBS_START = '<!-- AIFS:LESSON-HUBS:START -->';
const HUBS_END = '<!-- AIFS:LESSON-HUBS:END -->';
const LESSON_QUERY_NAMES = new Set(['path', 'track', 'fromTrack', 'learningPath', 'lang', 'playground', 'ttsTest', 'legacy']);
const CLEAN_SEGMENT = /^[a-z0-9][a-z0-9-]*$/;
const learnLessonIndexes = new WeakMap();
const LEARNING_PATH_ALIASES = Object.freeze(Object.assign(Object.create(null), {
  'mcp-engineering': 'model-context-protocol',
}));

let productionAssets;

function loadProductionAssets() {
  if (!productionAssets) {
    const languageRegistryPath = path.join(__dirname, '..', 'languages.json');
    const languageRegistry = fs.existsSync(languageRegistryPath)
      ? JSON.parse(fs.readFileSync(languageRegistryPath, 'utf8'))
      : { languages: [{ code: 'zh', source: true }] };
    const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'site', 'lesson-seo.json'), 'utf8'));
    productionAssets = {
      template: fs.readFileSync(path.join(__dirname, '..', 'site', 'lesson.html'), 'utf8'),
      manifest,
      readMarkdown: function (lessonPath) {
        return readLessonMarkdown(path.join(__dirname, '..'), lessonPath, manifest);
      },
      readCode: function (lessonPath) {
        return JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'site', 'lesson-code', `${lessonPath}.json`), 'utf8')).blocks;
      },
      ogCards: fs.existsSync(path.join(__dirname, '..', 'lib', 'og-cards.js')) ? require('../lib/og-cards') : null,
      hubRoutes: fs.existsSync(path.join(__dirname, '..', 'lib', 'hub-routes.js')) ? require('../lib/hub-routes') : null,
      ...lessonLinkMaps(path.join(__dirname, '..', 'site', 'lesson-terms.json')),
      cheatsheets: fs.existsSync(path.join(__dirname, '..', 'site', 'cheatsheet-map.json'))
        ? JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'site', 'cheatsheet-map.json'), 'utf8')).lessons : {},
      practice: fs.existsSync(path.join(__dirname, '..', 'site', 'practice-map.json'))
        ? JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'site', 'practice-map.json'), 'utf8')).lessons : {},
      languageCodes: Array.isArray(languageRegistry.languages)
        ? languageRegistry.languages
          .filter(function (language) { return language.source || language.ci; })
          .map(function (language) { return String(language.code || ''); }).filter(Boolean)
        : [],
    };
  }
  return productionAssets;
}

// lesson-terms.json 同时携带本课术语、面试题与对比文章三张映射。
function lessonLinkMaps(file) {
  try {
    const links = JSON.parse(fs.readFileSync(file, 'utf8'));
    return { lessonTerms: links.lessons || {}, interviews: links.interviews || {}, comparisons: links.comparisons || {} };
  } catch (_) {
    return { lessonTerms: {}, interviews: {}, comparisons: {} };
  }
}

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function jsonForHtml(value) {
  return JSON.stringify(value)
    .replace(/&/g, '\\u0026')
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e');
}

function queryValue(req, name) {
  const direct = req.query && req.query[name];
  if (Array.isArray(direct)) return '';
  if (typeof direct === 'string') return direct;
  try {
    return new URL(req.url || '/', 'http://localhost').searchParams.get(name) || '';
  } catch (_) {
    return '';
  }
}

function queryNames(req) {
  const names = new Set();
  if (req.query && typeof req.query === 'object') {
    Object.keys(req.query).forEach(function (name) { names.add(name); });
  }
  try {
    new URL(req.url || '/', 'http://localhost').searchParams.forEach(function (_, name) {
      names.add(name);
    });
  } catch (_) {}
  return names;
}

function rawUrlQuery(req) {
  const requestUrl = typeof req.url === 'string' ? req.url : '';
  const queryIndex = requestUrl.indexOf('?');
  if (queryIndex < 0) return null;
  const fragmentIndex = requestUrl.indexOf('#', queryIndex);
  return requestUrl.slice(queryIndex + 1, fragmentIndex < 0 ? undefined : fragmentIndex);
}

function isLocalRequest(req) {
  const headers = req && req.headers && typeof req.headers === 'object' ? req.headers : {};
  const forwardedHost = String(headers['x-forwarded-host'] || '').split(',')[0].trim();
  const host = forwardedHost || String(headers.host || '').trim();
  try {
    const hostname = new URL(`http://${host || 'invalid'}`).hostname;
    return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
  } catch (_) {
    return false;
  }
}

function hasQuery(req, name) {
  return queryNames(req).has(name);
}

function requestPathname(req) {
  try {
    return new URL(req.url || '/', 'http://localhost').pathname;
  } catch (_) {
    return '';
  }
}

function isLearnRequest(req) {
  const pathname = requestPathname(req);
  if (pathname === '/lesson' || pathname === '/lesson.html' || pathname.startsWith('/lessons/')) return false;
  if (pathname === '/learn' || pathname.startsWith('/learn/')) return true;
  return hasQuery(req, 'cleanPhase') || hasQuery(req, 'cleanLesson');
}

function learnRequestPath(req) {
  const pathname = requestPathname(req);
  if (pathname === '/lesson' || pathname === '/lesson.html' || pathname.startsWith('/lessons/')) return '';
  if (pathname === '/learn' || pathname.startsWith('/learn/')) {
    const direct = /^\/learn\/([a-z0-9][a-z0-9-]*)\/([a-z0-9][a-z0-9-]*)\/?$/.exec(pathname);
    return direct ? `/learn/${direct[1]}/${direct[2]}` : '';
  }
  const phase = queryValue(req, 'cleanPhase');
  const lesson = queryValue(req, 'cleanLesson');
  return CLEAN_SEGMENT.test(phase) && CLEAN_SEGMENT.test(lesson) ? `/learn/${phase}/${lesson}` : '';
}

function lessonPathForLearnPath(manifest, learnPath) {
  let index = learnLessonIndexes.get(manifest);
  if (!index) {
    index = new Map();
    for (const lessonPath of Object.keys(manifest.lessons)) {
      const clean = lessonCleanPath(lessonPath);
      if (clean && !index.has(clean)) index.set(clean, lessonPath);
      const numberedMatch = /^phases\/([a-z0-9][a-z0-9-]*)\/([a-z0-9][a-z0-9-]*)$/.exec(lessonPath);
      if (numberedMatch) {
        const numbered = `/learn/${numberedMatch[1]}/${numberedMatch[2]}`;
        if (!index.has(numbered)) index.set(numbered, lessonPath);
      }
    }
    learnLessonIndexes.set(manifest, index);
  }
  return index.get(learnPath) || '';
}

function validLessonPath(value) {
  if (!value || value.includes('..') || value.includes('\\') || value.includes('\0')) return false;
  return /^(?:phases\/[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*|certifications\/[a-z0-9][a-z0-9-]*\/lessons\/[a-z0-9][a-z0-9-]*)$/.test(value);
}

function validTrackId(value) {
  return /^[a-z0-9][a-z0-9-]*$/.test(value || '');
}

function validLanguageCode(value) {
  return /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(value || '');
}

function listedValue(values, value) {
  return Array.isArray(values) && values.includes(value);
}

function canonicalForLesson(lessonPath) {
  const staticPath = lessonStaticPath(lessonPath);
  if (staticPath) {
    return `${ORIGIN}${staticPath}`;
  }
  return `${ORIGIN}/lesson?path=${encodeURIComponent(lessonPath)}`;
}

function replaceMarkedRegion(template, start, end, content) {
  const startIndex = template.indexOf(start);
  const endIndex = template.indexOf(end);
  if (
    startIndex < 0 ||
    endIndex < startIndex ||
    template.indexOf(start, startIndex + start.length) >= 0 ||
    template.indexOf(end, endIndex + end.length) >= 0
  ) {
    throw new Error('template-markers');
  }
  const bodyStart = startIndex + start.length;
  return `${template.slice(0, bodyStart)}\n${content}\n  ${template.slice(endIndex)}`;
}

function contextLabel(context) {
  if (!context || typeof context !== 'object') return 'AI Engineering from Scratch';
  if (context.kind === 'course' && context.phaseName) {
    const phase = context.phaseId == null ? '' : `阶段 ${String(context.phaseId).padStart(2, '0')}：`;
    return `${phase}${context.phaseName}`;
  }
  if (context.kind === 'certification') return context.programName || '独立社区认证备考';
  return 'AI Engineering from Scratch';
}

function lessonHeading(entry, manifest) {
  const lessons = manifest && manifest.lessons && typeof manifest.lessons === 'object'
    ? Object.values(manifest.lessons)
    : [];
  const matchingTitles = lessons.filter(function (candidate) {
    return candidate && candidate.title === entry.title;
  });
  if (matchingTitles.length < 2) return entry.title;

  const label = contextLabel(entry.context).replace(/^(?:Phase \d+: |阶段 \d+：)/, '');
  const sameLabelCount = matchingTitles.filter(function (candidate) {
    return contextLabel(candidate.context).replace(/^(?:Phase \d+: |阶段 \d+：)/, '') === label;
  }).length;
  if (sameLabelCount === 1) return `${entry.title} - ${label}`;

  const seoHeading = String(entry.seoTitle || '').replace(/ - AI Engineering from Scratch$/, '');
  if (seoHeading && seoHeading !== entry.title) return seoHeading;
  return `${entry.title} - ${entry.path}`;
}

function lessonReference(ref) {
  if (!ref || typeof ref !== 'object' || !validLessonPath(ref.path)) return null;
  return {
    path: ref.path,
    title: String(ref.title || ref.path.split('/').pop().replace(/^\d+-/, '').replace(/-/g, ' ')),
  };
}

// 课程 JSON-LD 的事实字段：来自课程文件（类型、时长、学习目标）和中文仓自己的 git 历史（修改日期）。
// 预渲染页（site/build.js）与这里共用，缺失的字段整项省略，不写空值。
function lessonResourceFacts(entry) {
  const facts = {};
  if (entry.learningResourceType) facts.learningResourceType = entry.learningResourceType;
  if (entry.timeRequired) facts.timeRequired = entry.timeRequired;
  if (/^\d{4}-\d{2}-\d{2}$/.test(entry.dateModified || '')) facts.dateModified = entry.dateModified;
  if (Array.isArray(entry.teaches) && entry.teaches.length) facts.teaches = entry.teaches;
  return facts;
}

function lessonHead(entry, lessonPath, heading, assets) {
  const canonical = canonicalForLesson(lessonPath);
  const title = entry.seoTitle || `${entry.title} - AI Engineering from Scratch`;
  const description = entry.description || entry.excerpt || 'AI Engineering from Scratch 简体中文版课程。';
  const courseName = contextLabel(entry.context);
  const hub = declaredLessonHub(entry, assets);
  const breadcrumbParent = entry.context && entry.context.kind === 'certification'
    ? { name: '认证备考', url: `${ORIGIN}/certifications.html` }
    : hub ? { name: courseName, url: ORIGIN + hub } : { name: '课程目录', url: `${ORIGIN}/catalog.html` };
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'LearningResource',
        name: heading,
        headline: heading,
        description,
        url: canonical,
        mainEntityOfPage: canonical,
        inLanguage: 'zh-CN',
        isAccessibleForFree: true,
        ...lessonResourceFacts(entry),
        isPartOf: {
          '@type': 'Course',
          name: courseName,
          url: entry.context && entry.context.kind === 'certification'
            ? `${ORIGIN}/certifications.html`
            : ORIGIN,
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '首页', item: ORIGIN },
          { '@type': 'ListItem', position: 2, name: breadcrumbParent.name, item: breadcrumbParent.url },
          { '@type': 'ListItem', position: 3, name: heading, item: canonical },
        ],
      },
    ],
  };

  const card = assets.ogCards && assets.ogCards.lessonCard(entry);
  const imageTags = card
    ? assets.ogCards.cardTags(assets.ogCards.cardUrl('lesson', entry.path, card), card)
    : [`<meta property="og:image" content="${ORIGIN}/og-image.png?v=3">`, '<meta name="twitter:card" content="summary_large_image">', `<meta name="twitter:image" content="${ORIGIN}/og-image.png?v=3">`];
  return [
    `  <title>${escapeHtml(title)}</title>`,
    `  <meta name="description" content="${escapeHtml(description)}">`,
    `  <link rel="canonical" href="${escapeHtml(canonical)}">`,
    `  <meta property="og:title" content="${escapeHtml(title)}">`,
    `  <meta property="og:description" content="${escapeHtml(description)}">`,
    ...imageTags.map(tag => `  ${tag}`),
    `  <meta property="og:url" content="${escapeHtml(canonical)}">`,
    '  <meta property="og:type" content="article">',
    `  <meta name="twitter:title" content="${escapeHtml(title)}">`,
    `  <meta name="twitter:description" content="${escapeHtml(description)}">`,
    `  <script type="application/ld+json" id="lessonJsonLd">${jsonForHtml(jsonLd)}</script>`,
  ].join('\n');
}

function lessonHref(ref, contextParams) {
  const params = new URLSearchParams();
  params.set('path', ref.path);
  for (const name of ['track', 'fromTrack', 'learningPath', 'lang']) {
    if (contextParams && contextParams[name]) params.set(name, contextParams[name]);
  }
  return `/lesson?${params.toString().replace(/&/g, '&amp;')}`;
}

function readLessonCode(assets, lessonPath) {
  if (!assets || typeof assets.readCode !== 'function') return null;
  try {
    const blocks = assets.readCode(lessonPath);
    return blocks && typeof blocks === 'object' ? blocks : null;
  } catch (_) {
    return null;
  }
}

function lessonFallback(entry, lessonPath, contextParams, heading, markdown, assets) {
  const trackId = contextParams && contextParams.track;
  const trackNavigation = trackId && entry.navigationByTrack && entry.navigationByTrack[trackId];
  const navigation = trackNavigation || entry;
  const previous = lessonReference(navigation.previous);
  const next = lessonReference(navigation.next);
  const context = contextLabel(entry.context);
  const sourceUrl = typeof entry.sourceUrl === 'string' && /^https:\/\/github\.com\/[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+\/(?:tree|blob)\/[^/?#]+\//.test(entry.sourceUrl)
    ? entry.sourceUrl
    : '';
  const links = [];
  if (previous) links.push(`<a class="lesson-nav-btn prev" href="${lessonHref(previous, contextParams)}"><span class="nav-label">&larr; 上一节</span><span class="nav-title">${escapeHtml(previous.title)}</span></a>`);
  if (next) links.push(`<a class="lesson-nav-btn next" href="${lessonHref(next, contextParams)}"><span class="nav-label">下一节 &rarr;</span><span class="nav-title">${escapeHtml(next.title)}</span></a>`);
  const summary = entry.description || entry.excerpt;
  const blocks = readLessonCode(assets, lessonPath);
  const body = markdown ? `<h1>${escapeHtml(heading)}</h1>` + parseMd(markdown, { renderCode: prerenderedCode(blocks) }).replace(/<h1 id="[^"]*">[\s\S]*?<\/h1>/, '') : '';
  const disclaimer = certificationDisclaimer(entry);

  return [
    '        <article class="lesson-article lesson-seo-fallback" data-server-rendered="true">',
    `          <p class="lesson-meta-tag">${escapeHtml(context)}</p>`,
    disclaimer ? `          <aside class="cert-notice lesson-cert-notice" aria-label="独立社区备考"><strong>独立社区备考</strong><p>${escapeHtml(disclaimer)}</p></aside>` : '',
    body || `          <h1>${escapeHtml(heading)}</h1>`,
    !body && summary ? `          <p class="motto">${escapeHtml(summary)}</p>` : '',
    `          <p data-markdown-ignore>这是 AI Engineering from Scratch 简体中文版的免费课程。你可以阅读完整说明、运行课程代码，并在交互阅读器或仓库源码中核验结果。</p>`,
    '          <p data-markdown-ignore><a href="catalog.html">浏览完整课程目录</a>' + (sourceUrl ? `，或<a href="${escapeHtml(sourceUrl)}">在 GitHub 打开本课</a>` : '') + '。</p>',
    links.length ? `          <nav class="lesson-nav-bottom" aria-label="课程导航">${links.join('')}</nav>` : '',
    '        </article>',
    markdown ? `        <script type="application/json" id="lessonMarkdown">${jsonForHtml({ path: lessonPath, lang: 'zh', markdown })}</script>` : '',
    '        <div class="lesson-loading lesson-seo-loading" role="status" aria-live="polite"><div class="spinner"></div><div class="lesson-loading-text">课程加载中...</div></div>',
  ].filter(Boolean).join('\n');
}

// Hub 由整合构建声明；helper 或清单尚未就绪时不生成悬空链接。
function declaredLessonHub(entry, assets) {
  const hub = entry.context && entry.context.hub;
  if (!hub || !assets.hubRoutes) return '';
  return hub === assets.hubRoutes.phaseHubPath(entry.path) ? hub : '';
}

const MAX_HUB_LINKS = 6;
const MAX_COMPARISON_LINKS = 3;

function mappedLinks(lessonPath, map, pattern, label = 'title') {
  const list = map && Object.prototype.hasOwnProperty.call(map, lessonPath) && Array.isArray(map[lessonPath]) ? map[lessonPath] : [];
  return list
    .filter(item => item && typeof item[label] === 'string' && pattern.test(item.href || ''))
    .slice(0, MAX_HUB_LINKS)
    .map(item => `<a href="${escapeHtml(item.href)}">${escapeHtml(item[label])}</a>`);
}

function sheetLinks(lessonPath, sheets) {
  const links = mappedLinks(lessonPath, sheets, /^\/cheatsheets\/[a-z0-9-]+$/);
  return links.length ? `        <p class="lesson-hub-terms"><span>速查表：</span> ${links.join(', ')}</p>` : '';
}

function practiceLinks(lessonPath, practice) {
  const links = mappedLinks(lessonPath, practice, /^\/practice\/[a-z0-9-]+$/);
  return links.length ? `<p class="lesson-hub-terms lesson-practice"><span>动手练习：</span>${links.join('、')}</p>` : '';
}

const UPSTREAM_SITE = 'https://aiengineeringfromscratch.com';
const UPSTREAM_LICENSE = 'https://github.com/rohitg00/ai-engineering-from-scratch/blob/main/LICENSE';

// 英文原站的同一课：沿用原站 lessonLocation 规则。核心课去掉阶段和课程目录的数字前缀，
// 走 /learn/<阶段>/<课程>；认证课等其它课程走 /lesson?path=。
function upstreamLessonUrl(lessonPath) {
  const course = /^phases\/([a-z0-9][a-z0-9-]*)\/([a-z0-9][a-z0-9-]*)$/.exec(lessonPath || '');
  if (course) return `${UPSTREAM_SITE}/learn/${course[1].replace(/^\d+-/, '')}/${course[2].replace(/^\d+-/, '')}`;
  return `${UPSTREAM_SITE}/lesson?path=${encodeURIComponent(lessonPath)}`;
}

function sourceAttribution(lessonPath) {
  if (!/^(?:phases\/[a-z0-9-]+\/[a-z0-9-]+|certifications\/[a-z0-9-]+\/lessons\/[a-z0-9-]+)$/.test(lessonPath || '')) return '';
  return `        <p class="lesson-hub-terms lesson-source"><span>英文原文：</span><a href="${escapeHtml(upstreamLessonUrl(lessonPath))}" lang="en">AI Engineering from Scratch</a> · Rohit Ghumare · <a href="${UPSTREAM_LICENSE}">MIT 许可</a></p>`;
}

function interviewLinks(lessonPath, interviews) {
  const links = mappedLinks(lessonPath, interviews, /^\/interviews\/[a-z0-9-]+\/[a-z0-9-]+$/);
  return links.length ? `        <p class="lesson-hub-terms lesson-interviews"><span>面试题：</span> ${links.join('、')}</p>` : '';
}

function comparisonLinks(lessonPath, comparisons) {
  const links = mappedLinks(lessonPath, comparisons, /^\/compare\/[a-z0-9-]+$/).slice(0, MAX_COMPARISON_LINKS);
  return links.length ? `        <p class="lesson-hub-terms lesson-comparisons"><span>对比：</span> ${links.join('、')}</p>` : '';
}

function lessonHubLinks(entry, heading, assets) {
  const hub = declaredLessonHub(entry, assets);
  const source = sourceAttribution(entry.path);
  // 认证课没有阶段 Hub，只保留署名原文这一行。
  if (!hub) return source ? ['      <nav class="lesson-hub-links" aria-label="英文原文">', source, '      </nav>'].join('\n') : '';
  const links = mappedLinks(entry.path, assets.lessonTerms, /^\/glossary[/#][a-z0-9-]+$/, 'term');
  return [
    '      <nav class="lesson-hub-links" aria-label="阶段与术语链接">',
    `        <ol class="lesson-hub-trail"><li><a href="/">首页</a></li><li><a href="${escapeHtml(hub)}">${escapeHtml(contextLabel(entry.context))}</a></li><li aria-current="page">${escapeHtml(heading)}</li></ol>`,
    links.length ? `        <p class="lesson-hub-terms"><span>本课术语：</span> ${links.join('、')}</p>` : '',
    sheetLinks(entry.path, assets.cheatsheets),
    practiceLinks(entry.path, assets.practice),
    interviewLinks(entry.path, assets.interviews),
    comparisonLinks(entry.path, assets.comparisons),
    source,
    '      </nav>',
  ].filter(Boolean).join('\n');
}

function errorPage(title, message) {
  return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><meta name="robots" content="noindex"><title>${escapeHtml(title)} - AI Engineering from Scratch 中文版</title></head><body><main><h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p><nav aria-label="恢复导航"><ul><li><a href="/catalog.html">课程目录</a></li><li><a href="/sitemap.xml">站点地图</a></li><li><a href="/llms.txt">Agent 课程索引</a></li></ul></nav></main></body></html>`;
}

function send(res, method, status, body, cacheControl, type = 'text/html') {
  const payload = String(body || '');
  res.statusCode = status;
  res.setHeader('Content-Type', `${type}; charset=utf-8`);
  res.setHeader('Cache-Control', cacheControl);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Length', String(Buffer.byteLength(payload)));
  res.end(method === 'HEAD' ? '' : payload);
}

// 404、405、500 按 Accept 返回 HTML 错误页、Markdown 或 problem details。
function sendError(req, res, status, code, title, detail) {
  pageError(req, res, { status, code, title, detail, html: errorPage(title, detail), type: markdownSuffix(req) ? 'text/markdown' : undefined });
}

// /lessons/<阶段>/<课程>.md 与 /lesson.md 由 vercel.json 重写成 format=md，总是返回 Markdown。
function markdownSuffix(req) {
  return queryValue(req, 'format') === 'md';
}

// 相对链接按构建记录在 sourceUrl 里的仓库与版本解析；sourceUrl 不指向本课时回退到中文仓 main。
function sourceBases(entry, lessonPath) {
  const match = /^https:\/\/github\.com\/([A-Za-z0-9-]+)\/([A-Za-z0-9_.-]+)\/(?:tree|blob)\/([^?#]+)$/.exec(String(entry.sourceUrl || ''));
  const location = match ? match[3].replace(/\/+$/, '') : '';
  const suffix = `/${lessonPath}`;
  const revision = location.endsWith(suffix) ? location.slice(0, -suffix.length) : '';
  if (!/^[^/]+(?:\/[^/]+)*$/.test(revision)) return { blob: SOURCE_BLOB, raw: SOURCE_RAW };
  return { blob: `https://github.com/${match[1]}/${match[2]}/blob/${revision}/`, raw: `https://raw.githubusercontent.com/${match[1]}/${match[2]}/${revision}/` };
}

// 课程正文里的相对链接（../code/main.py、图片等）在站点地址下会 404，改成 GitHub 绝对地址；代码围栏内不改。
function absoluteLinks(markdown, lessonPath, { blob, raw }) {
  const base = `${blob}${lessonPath}/docs/zh.md`;
  let fence = null;
  return markdown.split('\n').map(function (line) {
    const open = /^\s*(`{3,}|~{3,})/.exec(line);
    if (open && !fence) { fence = open[1]; return line; }
    if (open && fence && open[1][0] === fence[0] && open[1].length >= fence.length) { fence = null; return line; }
    if (fence) return line;
    return line.replace(/(!?)\[([^\]]*)\]\(([^)\s]+)((?:\s+"[^"]*")?)\)/g, function (match, image, label, target, title) {
      if (/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(target)) return match;
      try {
        const url = new URL(target, base).href;
        return `${image}[${label}](${image ? url.replace(blob, raw) : url}${title})`;
      } catch (_) {
        return match;
      }
    });
  }).join('\n');
}

const CERTIFICATION_DISCLAIMER = '这是独立社区备考课程，与认证提供方没有隶属、认可、赞助或授权关系。不包含真实考题，不颁发证书，也不保证通过考试。';

function certificationDisclaimer(entry) {
  const context = entry && entry.context;
  if (!context || context.kind !== 'certification') return '';
  return typeof context.disclaimer === 'string' && context.disclaimer.trim() ? context.disclaimer.trim() : CERTIFICATION_DISCLAIMER;
}

// 课程 Markdown 在一级标题下补四行页头：agent 提示、阶段（或认证项目）、规范页面。
// 页头行数固定，除此之外的每一行与 docs/zh.md 一一对应（只有相对链接变成绝对链接）。
function servedMarkdown(markdown, entry, lessonPath) {
  const disclaimer = certificationDisclaimer(entry);
  const canonical = entry.canonicalUrl || `${ORIGIN}/lesson?path=${encodeURIComponent(lessonPath)}`;
  const lines = [AGENT_DIRECTIVE_MARKDOWN, '', `${contextLabel(entry.context)}${disclaimer ? `：${disclaimer}` : ''}  `, `规范页面：${canonical}`];
  return withMarkdownDirective(absoluteLinks(markdown, lessonPath, sourceBases(entry, lessonPath))).replace(AGENT_DIRECTIVE_MARKDOWN, () => lines.join('\n'));
}

function normalizedLessonLocation(req, lessonPath, entry, assets) {
  const params = new URLSearchParams();
  const certificationLesson = /^certifications\/[a-z0-9][a-z0-9-]*\/lessons\//.test(lessonPath);
  const navigationByTrack = entry.navigationByTrack && typeof entry.navigationByTrack === 'object'
    ? entry.navigationByTrack
    : {};
  let needsRedirect = hasQuery(req, 'legacy') || Array.from(queryNames(req)).some(function (name) {
    return !LESSON_QUERY_NAMES.has(name);
  });
  params.set('path', lessonPath);

  if (certificationLesson && hasQuery(req, 'track')) {
    const track = queryValue(req, 'track');
    if (validTrackId(track) && Object.prototype.hasOwnProperty.call(navigationByTrack, track)) {
      params.set('track', track);
    } else {
      needsRedirect = true;
    }
  } else if (hasQuery(req, 'track')) {
    needsRedirect = true;
  }

  let hasNavigationContext = params.has('track');
  if (!certificationLesson && hasQuery(req, 'learningPath')) {
    const requestedLearningPath = queryValue(req, 'learningPath');
    const learningPath = LEARNING_PATH_ALIASES[requestedLearningPath] || requestedLearningPath;
    if (validTrackId(learningPath) && listedValue(entry.learningPathIds, learningPath)) {
      params.set('learningPath', learningPath);
      hasNavigationContext = true;
      if (learningPath !== requestedLearningPath) needsRedirect = true;
    } else {
      needsRedirect = true;
    }
  } else if (certificationLesson && hasQuery(req, 'learningPath')) {
    needsRedirect = true;
  }

  if (!certificationLesson && hasQuery(req, 'fromTrack')) {
    const fromTrack = queryValue(req, 'fromTrack');
    if (!hasNavigationContext && validTrackId(fromTrack) && listedValue(entry.fromTrackIds, fromTrack)) {
      params.set('fromTrack', fromTrack);
      hasNavigationContext = true;
    } else {
      needsRedirect = true;
    }
  } else if (certificationLesson && hasQuery(req, 'fromTrack')) {
    needsRedirect = true;
  }

  if (hasQuery(req, 'lang')) {
    const lang = queryValue(req, 'lang');
    if (!certificationLesson && lang !== 'en' && validLanguageCode(lang) && listedValue(assets.languageCodes, lang)) {
      params.set('lang', lang);
    } else {
      needsRedirect = true;
    }
  }

  if (hasQuery(req, 'playground')) {
    if (queryValue(req, 'playground') === '1') params.set('playground', '1');
    else needsRedirect = true;
  }

  if (hasQuery(req, 'ttsTest')) {
    if (isLocalRequest(req) && queryValue(req, 'ttsTest') === 'silent') {
      params.set('ttsTest', 'silent');
    } else {
      needsRedirect = true;
    }
  }

  const requestQuery = rawUrlQuery(req);
  if (requestQuery !== null && requestQuery !== params.toString()) {
    needsRedirect = true;
  }

  return {
    location: `/lesson?${params.toString()}`,
    needsRedirect,
    params,
  };
}

function sendRedirect(res, method, location) {
  res.setHeader('Location', location);
  send(res, method, 308, '', 'public, max-age=300, s-maxage=86400, stale-while-revalidate=604800');
}

function learnRedirectLocation(req, lessonPath, entry) {
  const staticPath = lessonStaticPath(lessonPath);
  const params = new URLSearchParams();
  let hasNavigationContext = false;

  if (hasQuery(req, 'learningPath')) {
    const requestedLearningPath = queryValue(req, 'learningPath');
    const learningPath = LEARNING_PATH_ALIASES[requestedLearningPath] || requestedLearningPath;
    if (validTrackId(learningPath) && listedValue(entry.learningPathIds, learningPath)) {
      params.set('learningPath', learningPath);
      hasNavigationContext = true;
    }
  }

  if (!hasNavigationContext && hasQuery(req, 'fromTrack')) {
    const fromTrack = queryValue(req, 'fromTrack');
    if (validTrackId(fromTrack) && listedValue(entry.fromTrackIds, fromTrack)) {
      params.set('fromTrack', fromTrack);
    }
  }

  if (hasQuery(req, 'playground') && queryValue(req, 'playground') === '1') {
    params.set('playground', '1');
  }

  if (hasQuery(req, 'ttsTest') && isLocalRequest(req) && queryValue(req, 'ttsTest') === 'silent') {
    params.set('ttsTest', 'silent');
  }

  const query = params.toString();
  return `${staticPath}${query ? `?${query}` : ''}`;
}

function createHandler(options) {
  const loadAssets = options && typeof options.loadAssets === 'function'
    ? options.loadAssets
    : loadProductionAssets;
  return function lessonHandler(req, res) {
    const method = String(req.method || 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') {
      res.setHeader('Allow', 'GET, HEAD');
      sendError(req, res, 405, 'method_not_allowed', '不支持该方法', '课程页面只接受 GET 或 HEAD。');
      return;
    }

    const accept = req.headers && req.headers.accept;
    const requestedRepresentation = representation(accept);
    const suffix = markdownSuffix(req);
    if (suffix) res.setHeader('X-Robots-Tag', 'noindex');
    const jsonRequested = !suffix && prefersJson(accept);
    if (!suffix && !requestedRepresentation && !jsonRequested) {
      res.setHeader('Vary', 'Accept, Accept-Encoding');
      send(res, method, 406, errorPage('不支持该内容格式', '请在 Accept 头中指定 text/html 或 text/markdown。'), 'no-store');
      return;
    }
    const isLearn = isLearnRequest(req);
    const learnRequest = isLearn ? learnRequestPath(req) : '';
    const queryPath = isLearn ? '' : queryValue(req, 'path');
    if (!learnRequest && !validLessonPath(queryPath)) {
      sendError(req, res, 404, 'resource_not_found', '找不到课程', '这个课程路径不存在。请从课程目录、站点地图或 agent 课程索引继续。');
      return;
    }
    try {
      const assets = loadAssets();
      const template = assets && assets.template;
      const manifest = assets && assets.manifest;
      if (typeof template !== 'string') throw new Error('template-shape');
      if (!manifest || !manifest.lessons || typeof manifest.lessons !== 'object') throw new Error('manifest-shape');
      const lessonPath = learnRequest ? lessonPathForLearnPath(manifest, learnRequest) : queryPath;
      const entry = Object.prototype.hasOwnProperty.call(manifest.lessons, lessonPath)
        ? manifest.lessons[lessonPath]
        : null;
      if (!entry || entry.path !== lessonPath || !entry.title) {
        sendError(req, res, 404, 'resource_not_found', '找不到课程', '这个路径不在当前课程中。请从课程目录、站点地图或 agent 课程索引继续。');
        return;
      }
      if (learnRequest) {
        sendRedirect(res, method, learnRedirectLocation(req, lessonPath, entry));
        return;
      }
      const normalized = normalizedLessonLocation(req, lessonPath, entry, assets);
      if (normalized.needsRedirect && !suffix) {
        sendRedirect(res, method, normalized.location);
        return;
      }
      const contextParams = {};
      for (const name of ['track', 'fromTrack', 'learningPath', 'lang']) {
        if (normalized.params.has(name)) contextParams[name] = normalized.params.get(name);
      }
      const heading = lessonHeading(entry, manifest);
      const markdown = typeof assets.readMarkdown === 'function' ? assets.readMarkdown(lessonPath) : null;
      const markdownRequested = suffix || requestedRepresentation === 'text/markdown';
      if (jsonRequested && typeof markdown === 'string' && markdown.trim()) {
        res.setHeader('Vary', 'Accept, Accept-Encoding');
        res.setHeader('Content-Language', 'zh-CN');
        send(res, method, 200, JSON.stringify({
          path: lessonPath,
          kind: 'lesson',
          title: heading,
          description: entry.description || '',
          url: entry.canonicalUrl || `${ORIGIN}/lesson?path=${encodeURIComponent(lessonPath)}`,
          sourceUrl: entry.sourceUrl || '',
          lang: 'zh-CN',
          markdown,
        }) + '\n', 'public, max-age=300, s-maxage=86400, stale-while-revalidate=604800', 'application/json');
        return;
      }
      if (markdownRequested && typeof markdown === 'string' && markdown.trim()) {
        res.setHeader('Vary', 'Accept, Accept-Encoding');
        res.setHeader('Content-Language', 'zh-CN');
        if (suffix && entry.canonicalUrl) res.setHeader('Link', `<${entry.canonicalUrl}>; rel="alternate"; type="text/html"`);
        send(res, method, 200, servedMarkdown(markdown, entry, lessonPath), 'public, max-age=300, s-maxage=86400, stale-while-revalidate=604800', 'text/markdown');
        return;
      }
      if ((markdownRequested || jsonRequested) && (suffix || !quality(accept, 'text/html'))) {
        res.setHeader('Vary', 'Accept, Accept-Encoding');
        problem({ method }, res, 406, 'representation_not_supported', 'This lesson has no Markdown source. Request text/html.');
        return;
      }
      let html = replaceMarkedRegion(template, SEO_START, SEO_END, lessonHead(entry, lessonPath, heading, assets));
      html = replaceMarkedRegion(html, FALLBACK_START, FALLBACK_END, lessonFallback(entry, lessonPath, contextParams, heading, markdown, assets));
      if (html.includes(HUBS_START)) html = replaceMarkedRegion(html, HUBS_START, HUBS_END, lessonHubLinks(entry, heading, assets));
      res.setHeader('Vary', 'Accept, Accept-Encoding');
      res.setHeader('Content-Language', 'zh-CN');
      send(res, method, 200, html, 'public, max-age=300, s-maxage=86400, stale-while-revalidate=604800');
    } catch (_) {
      sendError(req, res, 500, 'content_unavailable', '课程页面暂不可用', '课程页面组装失败，请先从课程目录继续。');
    }
  };
}

module.exports = createHandler();
module.exports.createHandler = createHandler;
module.exports.validLessonPath = validLessonPath;
module.exports.validTrackId = validTrackId;
module.exports.lessonHeading = lessonHeading;

module.exports.loadProductionAssets = loadProductionAssets;
module.exports.lessonHubLinks = lessonHubLinks;
module.exports.upstreamLessonUrl = upstreamLessonUrl;
module.exports.lessonResourceFacts = lessonResourceFacts;
module.exports.lessonLinkMaps = lessonLinkMaps;
module.exports.servedMarkdown = servedMarkdown;

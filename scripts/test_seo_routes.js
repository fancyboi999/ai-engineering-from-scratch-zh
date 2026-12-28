const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const lessonApi = require('../api/lesson');
const certificationApi = require('../api/certification');

function makeAssets() {
  return {
    lesson: {
      template: [
        '<!DOCTYPE html><html><head>',
        '<!-- AIFS:LESSON-SEO:START --><title>Fallback</title><!-- AIFS:LESSON-SEO:END -->',
        '</head><body><main><div id="lessonContent">',
        '<!-- AIFS:LESSON-FALLBACK:START --><p>Loading</p><!-- AIFS:LESSON-FALLBACK:END -->',
        '</div></main></body></html>',
      ].join('\n'),
      manifest: {
        version: 1,
        certificationTrackIds: ['claude-example'],
        lessons: {
          'phases/01-math/01-vectors': {
            path: 'phases/01-math/01-vectors',
            title: 'Vectors & <Matrices>',
            seoTitle: 'Vectors & Matrices - AI Engineering from Scratch',
            description: 'Build vector operations from first principles.',
            excerpt: 'See how direction and magnitude become useful model inputs.',
            context: { kind: 'course', phaseId: 1, phaseName: 'Math Foundations' },
            previous: null,
            next: { path: 'phases/01-math/02-calculus', title: 'Calculus' },
            learningPathIds: ['math', 'model-context-protocol'],
            fromTrackIds: ['claude-example'],
            sourceUrl: 'https://github.com/fancyboi999/ai-engineering-from-scratch-zh/tree/main/phases/01-math/01-vectors',
            canonicalUrl: 'https://aieng-zh.cn/lessons/01-math/01-vectors/',
          },
          'phases/07-transformers/09-vectors': {
            path: 'phases/07-transformers/09-vectors',
            title: 'Vectors & <Matrices>',
            seoTitle: 'Vectors & Matrices - Transformers Deep Dive',
            description: 'Apply vector operations inside transformer representations.',
            excerpt: 'Connect vector geometry to attention and representation learning.',
            context: { kind: 'course', phaseId: 7, phaseName: 'Transformers Deep Dive' },
            previous: null,
            next: null,
            learningPathIds: [],
            fromTrackIds: [],
            canonicalUrl: 'https://aieng-zh.cn/lessons/07-transformers/09-vectors/',
          },
          'certifications/claude/lessons/01-models': {
            path: 'certifications/claude/lessons/01-models',
            title: 'Model Decisions',
            seoTitle: 'Model Decisions - AI Engineering from Scratch',
            description: 'Choose model boundaries from requirements and evidence.',
            excerpt: 'A certification lesson about model selection and system boundaries.',
            context: {
              kind: 'certification',
              programName: 'Independent Claude Certification Preparation',
              trackIds: ['claude-example'],
            },
            previous: null,
            next: { path: 'phases/14-agent-engineering/01-the-agent-loop', title: 'The Agent Loop' },
            navigationByTrack: {
              'claude-example': {
                previous: null,
                next: { path: 'certifications/claude/lessons/02-tools', title: 'Tool Decisions' },
              },
            },
            learningPathIds: [],
            fromTrackIds: [],
            sourceUrl: 'https://github.com/fancyboi999/ai-engineering-from-scratch-zh/tree/main/certifications/claude/lessons/01-models',
            canonicalUrl: 'https://aieng-zh.cn/lesson?path=certifications%2Fclaude%2Flessons%2F01-models',
          },
        },
      },
      languageCodes: ['en', 'hi'],
    },
    certification: {
      template: [
        '<!DOCTYPE html><html><head>',
        '<!-- AIFS:CERTIFICATION-SEO:START --><title>Fallback</title><!-- AIFS:CERTIFICATION-SEO:END -->',
        '</head><body><main><section id="trackHero">',
        '<!-- AIFS:CERTIFICATION-FALLBACK:START --><p>Loading</p><!-- AIFS:CERTIFICATION-FALLBACK:END -->',
        '</section></main></body></html>',
      ].join('\n'),
      manifest: {
        version: 1,
        tracks: {
          'claude-example': {
            id: 'claude-example',
            slug: 'example',
            examCode: 'EXAMPLE',
            title: 'Example Architecture Track',
            seoTitle: 'Example Architecture Track - AI Engineering from Scratch',
            description: 'Independent preparation through practical architecture decisions.',
            excerpt: 'Move from blueprint domains to evidence-backed engineering work.',
            canonicalUrl: 'https://aieng-zh.cn/certification?id=claude-example',
            lessons: [
              { path: 'certifications/claude/lessons/01-models', title: 'Model Decisions' },
              { path: 'phases/14-agent-engineering/01-the-agent-loop', title: 'The Agent Loop' },
            ],
          },
        },
      },
    },
  };
}

function withSecondProgram(assets) {
  assets.lesson.manifest.certificationTrackIds.push('mcpa-example');
  assets.lesson.manifest.lessons['certifications/mcpa/lessons/01-discovery'] = {
    path: 'certifications/mcpa/lessons/01-discovery',
    title: 'MCP 发现决策',
    seoTitle: 'MCP 发现决策 - AI Engineering from Scratch',
    description: '在每次请求中协商协议能力，而不是依赖一次性的会话初始化。',
    excerpt: '一节讲解无状态发现与能力协商的认证课程。',
    context: {
      kind: 'certification',
      programName: '独立 MCPA 认证备考',
      trackIds: ['mcpa-example'],
    },
    previous: null,
    next: null,
    navigationByTrack: {
      'mcpa-example': {
        previous: null,
        next: { path: 'certifications/mcpa/lessons/02-tools', title: 'Tool 合约' },
      },
    },
    learningPathIds: [],
    fromTrackIds: [],
    sourceUrl: 'https://github.com/fancyboi999/ai-engineering-from-scratch-zh/tree/main/certifications/mcpa/lessons/01-discovery',
    canonicalUrl: 'https://aieng-zh.cn/lesson?path=certifications%2Fmcpa%2Flessons%2F01-discovery',
  };
  assets.certification.manifest.tracks['mcpa-example'] = {
    id: 'mcpa-example',
    slug: 'mcpa-example',
    examCode: 'MCPA',
    title: 'MCP 协议示例路线',
    seoTitle: 'MCP 协议示例路线 - AI Engineering from Scratch',
    description: '通过协议实现决策进行独立备考。',
    excerpt: '从协议蓝图知识域走向可运行的 host、client 与 server。',
    canonicalUrl: 'https://aieng-zh.cn/certification?id=mcpa-example',
    lessons: [
      { path: 'certifications/mcpa/lessons/01-discovery', title: 'MCP 发现决策' },
      { path: 'phases/13-tools-and-protocols/06-mcp-fundamentals', title: 'MCP 基础' },
    ],
  };
  return assets;
}

function invoke(handler, req) {
  const response = { statusCode: 200, headers: {}, body: undefined };
  const res = {
    setHeader(name, value) {
      response.headers[String(name).toLowerCase()] = String(value);
    },
    end(body) {
      response.body = body == null ? '' : String(body);
    },
  };
  Object.defineProperty(res, 'statusCode', {
    get() { return response.statusCode; },
    set(value) { response.statusCode = value; },
  });
  handler(req, res);
  return response;
}

test('production lesson handler loads the zh-only repository without languages.json', function () {
  const response = invoke(lessonApi, {
    method: 'GET',
    url: '/lesson?path=phases%2F13-tools-and-protocols%2F06-mcp-fundamentals',
    query: { path: 'phases/13-tools-and-protocols/06-mcp-fundamentals' },
    headers: { host: 'aieng-zh.cn' },
  });

  assert.equal(response.statusCode, 200);
  assert.match(response.body, /<html lang="zh-CN"/);
  assert.match(response.body, /rel="canonical" href="https:\/\/aieng-zh\.cn\/lessons\/13-tools-and-protocols\/06-mcp-fundamentals\/"/);
});

test('lesson route drops lang=en with a permanent redirect', function () {
  const assets = makeAssets();
  const handler = lessonApi.createHandler({ loadAssets: function () { return assets.lesson; } });
  const response = invoke(handler, {
    method: 'GET',
    url: '/lesson?path=phases%2F01-math%2F01-vectors&lang=en',
    query: { path: 'phases/01-math/01-vectors', lang: 'en' },
  });

  assert.equal(response.statusCode, 308);
  assert.equal(response.headers.location, '/lesson?path=phases%2F01-math%2F01-vectors');
});

test('lesson structured data states type, time, objectives and date only when the lesson has them', function () {
  const read = function (assets) {
    const handler = lessonApi.createHandler({ loadAssets: function () { return assets.lesson; } });
    const response = invoke(handler, { method: 'GET', url: '/lesson?path=phases%2F01-math%2F01-vectors', query: { path: 'phases/01-math/01-vectors' } });
    assert.equal(response.statusCode, 200);
    return JSON.parse(response.body.match(/<script type="application\/ld\+json" id="lessonJsonLd">([\s\S]*?)<\/script>/)[1])['@graph'][0];
  };
  const bare = read(makeAssets());
  for (const field of ['learningResourceType', 'timeRequired', 'teaches', 'dateModified']) assert.equal(field in bare, false, field);
  const assets = makeAssets();
  const entry = assets.lesson.manifest.lessons['phases/01-math/01-vectors'];
  Object.assign(entry, { learningResourceType: 'Build', timeRequired: 'PT75M', dateModified: '2026-11-09', teaches: ['加两个向量。', '安全处理 </script>。'] });
  const full = read(assets);
  assert.equal(full.inLanguage, 'zh-CN');
  assert.equal(full.learningResourceType, 'Build');
  assert.equal(full.timeRequired, 'PT75M');
  assert.equal(full.dateModified, '2026-11-09');
  assert.deepEqual(full.teaches, entry.teaches);
  entry.dateModified = 'yesterday';
  assert.equal('dateModified' in read(assets), false);
});

test('prerendered lesson pages carry the same structured data facts as the API', function () {
  const repoRoot = path.join(__dirname, '..');
  const manifest = JSON.parse(fs.readFileSync(path.join(repoRoot, 'site', 'lesson-seo.json'), 'utf8'));
  const lessonPath = 'phases/00-setup-and-tooling/01-dev-environment';
  const entry = manifest.lessons[lessonPath];
  assert.ok(entry.learningResourceType && entry.timeRequired && entry.teaches.length, 'lesson file states type, time and objectives');
  const html = fs.readFileSync(path.join(repoRoot, 'site', 'lessons', '00-setup-and-tooling', '01-dev-environment', 'index.html'), 'utf8');
  const node = JSON.parse(html.match(/<script type="application\/ld\+json" id="lessonJsonLd">([\s\S]*?)<\/script>/)[1])['@graph'][0];
  assert.equal(node.inLanguage, 'zh-CN');
  for (const field of ['learningResourceType', 'timeRequired', 'teaches', 'dateModified']) {
    assert.deepEqual(node[field], lessonApi.lessonResourceFacts(entry)[field], field);
  }
});

test('lesson route renders unique crawlable HTML with a path-only canonical', function () {
  const assets = makeAssets();
  const handler = lessonApi.createHandler({ loadAssets: function () { return assets.lesson; } });
  const response = invoke(handler, {
    method: 'GET',
    url: '/lesson?path=phases%2F01-math%2F01-vectors&learningPath=math&lang=hi',
    query: { path: 'phases/01-math/01-vectors', learningPath: 'math', lang: 'hi' },
  });

  assert.equal(response.statusCode, 200);
  assert.match(response.headers['cache-control'], /s-maxage=86400/);
  assert.match(response.body, /<title>Vectors &amp; Matrices - AI Engineering from Scratch<\/title>/);
  assert.match(response.body, /rel="canonical" href="https:\/\/aieng-zh\.cn\/lessons\/01-math\/01-vectors\/"/);
  assert.doesNotMatch(response.body, /canonical"[^>]+learningPath=/);
  assert.equal((response.body.match(/<h1(?:\s|>)/g) || []).length, 1);
  assert.match(response.body, /<h1>Vectors &amp; &lt;Matrices&gt; - Math Foundations<\/h1>/);
  assert.match(response.body, /"@type":"LearningResource"/);
  assert.match(response.body, /"@type":"BreadcrumbList"/);
  assert.doesNotMatch(response.body, /"@type":"Person"|#person|rohitghumare\.com/);
  assert.doesNotMatch(response.body, /<script>Vectors/);
  assert.match(response.body, /path=phases%2F01-math%2F02-calculus/);
});

test('lesson route gives JavaScript a loading state and no-JavaScript readers a concise fallback', function () {
  const assets = makeAssets();
  assets.lesson.template = fs.readFileSync(path.join(__dirname, '..', 'site', 'lesson.html'), 'utf8');
  const entry = assets.lesson.manifest.lessons['certifications/claude/lessons/01-models'];
  entry.excerpt = 'A long scraped excerpt '.repeat(200);
  const handler = lessonApi.createHandler({ loadAssets: function () { return assets.lesson; } });
  const response = invoke(handler, {
    method: 'GET',
    url: '/lesson?path=certifications%2Fclaude%2Flessons%2F01-models&track=claude-example',
    query: { path: 'certifications/claude/lessons/01-models', track: 'claude-example' },
  });
  assert.equal(response.statusCode, 200);
  assert.match(response.body, /document\.documentElement\.classList\.add\('js'\)/);
  assert.match(response.body, /\.js \.lesson-seo-fallback \{ display: none; \}/);
  assert.match(response.body, /html:not\(\.js\) \.lesson-seo-loading \{ display: none; \}/);
  assert.match(response.body, /class="lesson-loading lesson-seo-loading"/);
  assert.match(response.body, /Choose model boundaries from requirements and evidence\./);
  assert.doesNotMatch(response.body, /A long scraped excerpt A long scraped excerpt/);
  assert.equal((response.body.match(/<h1(?:\s|>)/g) || []).length, 1);
});

test('certification supplements keep only a declared origin and never combine it with track', function () {
  const assets = makeAssets();
  const path = 'certifications/claude/lessons/01-models';
  const base = '/lesson?path=' + encodeURIComponent(path);
  const handler = lessonApi.createHandler({ loadAssets: () => assets.lesson });
  assets.lesson.manifest.lessons[path].fromTrackIds = ['aws-aib-c01'];
  function request(params) {
    return invoke(handler, { method: 'GET', query: { path, ...params }, url: base + '&' + new URLSearchParams(params) });
  }
  const origin = request({ fromTrack: 'aws-aib-c01' });
  assert.equal(origin.statusCode, 200);
  assert.doesNotMatch(origin.body, /canonical"[^>]+fromTrack=/);
  for (const fromTrack of ['not-declared', 'claude-example', '../bad']) {
    const rejected = request({ fromTrack });
    assert.equal(rejected.statusCode, 308);
    assert.equal(rejected.headers.location, base);
  }
  const mutuallyExclusive = request({ track: 'claude-example', fromTrack: 'aws-aib-c01' });
  assert.equal(mutuallyExclusive.statusCode, 308);
  assert.equal(mutuallyExclusive.headers.location, base + '&track=claude-example');
});

test('lesson route keeps certification navigation inside the selected track', function () {
  const assets = makeAssets();
  const handler = lessonApi.createHandler({ loadAssets: function () { return assets.lesson; } });
  const response = invoke(handler, {
    method: 'GET',
    url: '/lesson?path=certifications%2Fclaude%2Flessons%2F01-models&track=claude-example',
    query: { path: 'certifications/claude/lessons/01-models', track: 'claude-example' },
  });

  assert.equal(response.statusCode, 200);
  assert.match(response.body, /path=certifications%2Fclaude%2Flessons%2F02-tools&amp;track=claude-example/);
  assert.doesNotMatch(response.body, /path=phases%2F14-agent-engineering%2F01-the-agent-loop/);
  assert.doesNotMatch(response.body, /canonical"[^>]+track=/);
});

test('lesson route serves every certification program and keeps its track navigation', function () {
  const assets = withSecondProgram(makeAssets());
  const handler = lessonApi.createHandler({ loadAssets: function () { return assets.lesson; } });
  const response = invoke(handler, {
    method: 'GET',
    url: '/lesson?path=certifications%2Fmcpa%2Flessons%2F01-discovery&track=mcpa-example',
    query: { path: 'certifications/mcpa/lessons/01-discovery', track: 'mcpa-example' },
  });

  assert.equal(response.statusCode, 200);
  assert.match(response.body, /rel="canonical" href="https:\/\/aieng-zh\.cn\/lesson\?path=certifications%2Fmcpa%2Flessons%2F01-discovery"/);
  assert.match(response.body, /path=certifications%2Fmcpa%2Flessons%2F02-tools&amp;track=mcpa-example/);
});

test('lesson route disambiguates duplicate H1 values across pages', function () {
  const assets = makeAssets();
  const handler = lessonApi.createHandler({ loadAssets: function () { return assets.lesson; } });
  const first = invoke(handler, { method: 'GET', query: { path: 'phases/01-math/01-vectors' } });
  const second = invoke(handler, { method: 'GET', query: { path: 'phases/07-transformers/09-vectors' } });
  const firstHeading = first.body.match(/<h1>(.*?)<\/h1>/)[1];
  const secondHeading = second.body.match(/<h1>(.*?)<\/h1>/)[1];

  assert.notEqual(firstHeading, secondHeading);
  assert.equal(firstHeading, 'Vectors &amp; &lt;Matrices&gt; - Math Foundations');
  assert.equal(secondHeading, 'Vectors &amp; &lt;Matrices&gt; - Transformers Deep Dive');
});

test('production lesson manifest yields one distinct server heading per URL', function () {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'site', 'lesson-seo.json'), 'utf8'));
  const headings = Object.values(manifest.lessons).map(function (entry) {
    return lessonApi.lessonHeading(entry, manifest);
  });

  assert.equal(headings.length, Object.keys(manifest.lessons).length);
  assert.equal(new Set(headings).size, headings.length);
  assert.ok(Array.isArray(manifest.certificationTrackIds));
  assert.ok(manifest.certificationTrackIds.length > 0);
  Object.values(manifest.lessons).forEach(function (entry) {
    assert.ok(Array.isArray(entry.learningPathIds), entry.path);
    assert.ok(Array.isArray(entry.fromTrackIds), entry.path);
  });
});

test('legacy lesson route keeps one navigation mode plus language and local TTS state', function () {
  const assets = makeAssets();
  const handler = lessonApi.createHandler({ loadAssets: function () { return assets.lesson; } });
  const response = invoke(handler, {
    method: 'GET',
    url: '/api/lesson?legacy=1&path=phases%2F01-math%2F01-vectors&learningPath=math&fromTrack=claude-example&lang=hi&ttsTest=silent&utm_source=old-link',
    query: {
      legacy: '1',
      path: 'phases/01-math/01-vectors',
      learningPath: 'math',
      fromTrack: 'claude-example',
      lang: 'hi',
      ttsTest: 'silent',
      utm_source: 'old-link',
    },
    headers: { host: '127.0.0.1:4277' },
  });

  assert.equal(response.statusCode, 308);
  assert.equal(response.headers.location, '/lesson?path=phases%2F01-math%2F01-vectors&learningPath=math&lang=hi&ttsTest=silent');
  assert.equal(response.body, '');
});

test('lesson route normalizes unknown or unsupported query context before caching HTML', function () {
  const assets = makeAssets();
  const handler = lessonApi.createHandler({ loadAssets: function () { return assets.lesson; } });
  const unknown = invoke(handler, {
    method: 'GET',
    url: '/lesson?path=phases%2F01-math%2F01-vectors&learningPath=math&lang=hi&ttsTest=silent&utm_source=random',
  });
  assert.equal(unknown.statusCode, 308);
  assert.equal(unknown.headers.location, '/lesson?path=phases%2F01-math%2F01-vectors&learningPath=math&lang=hi');
  assert.equal(unknown.body, '');

  const unsupported = invoke(handler, {
    method: 'GET',
    query: {
      path: 'phases/01-math/01-vectors',
      fromTrack: 'missing-track',
      learningPath: 'missing-path',
      lang: 'zz',
      ttsTest: 'verbose',
    },
  });
  assert.equal(unsupported.statusCode, 308);
  assert.equal(unsupported.headers.location, '/lesson?path=phases%2F01-math%2F01-vectors');

  const certificationLanguage = invoke(handler, {
    method: 'GET',
    query: {
      path: 'certifications/claude/lessons/01-models',
      track: 'claude-example',
      lang: 'hi',
    },
  });
  assert.equal(certificationLanguage.statusCode, 308);
  assert.equal(certificationLanguage.headers.location, '/lesson?path=certifications%2Fclaude%2Flessons%2F01-models&track=claude-example');

  const silentTts = invoke(handler, {
    method: 'GET',
    query: { path: 'phases/01-math/01-vectors', ttsTest: 'silent' },
    headers: { host: 'localhost:4277' },
  });
  assert.equal(silentTts.statusCode, 200);

  const deployedTts = invoke(handler, {
    method: 'GET',
    url: '/lesson?path=phases%2F01-math%2F01-vectors&ttsTest=silent',
    headers: { host: 'aieng-zh.cn' },
  });
  assert.equal(deployedTts.statusCode, 308);
  assert.equal(deployedTts.headers.location, '/lesson?path=phases%2F01-math%2F01-vectors');
});

test('lesson route canonicalizes valid query parameter order before caching HTML', function () {
  const assets = makeAssets();
  const handler = lessonApi.createHandler({ loadAssets: function () { return assets.lesson; } });
  const response = invoke(handler, {
    method: 'GET',
    url: '/lesson?lang=hi&path=phases/01-math/01-vectors&learningPath=math',
  });

  assert.equal(response.statusCode, 308);
  assert.equal(response.headers.location, '/lesson?path=phases%2F01-math%2F01-vectors&learningPath=math&lang=hi');
  assert.equal(response.body, '');
});

test('lesson route keeps certification return context on supplemental course lessons', function () {
  const assets = makeAssets();
  const handler = lessonApi.createHandler({ loadAssets: function () { return assets.lesson; } });
  const response = invoke(handler, {
    method: 'GET',
    url: '/lesson?path=phases%2F01-math%2F01-vectors&fromTrack=claude-example&lang=hi',
  });

  assert.equal(response.statusCode, 200);
  assert.match(response.body, /fromTrack=claude-example&amp;lang=hi/);
});

test('lesson route rejects certification return context outside its actual supplemental lessons', function () {
  const assets = makeAssets();
  const handler = lessonApi.createHandler({ loadAssets: function () { return assets.lesson; } });
  const response = invoke(handler, {
    method: 'GET',
    url: '/lesson?path=phases%2F07-transformers%2F09-vectors&fromTrack=claude-example',
  });

  assert.equal(response.statusCode, 308);
  assert.equal(response.headers.location, '/lesson?path=phases%2F07-transformers%2F09-vectors');
});

test('lesson route rejects learning paths that do not contain the lesson', function () {
  const assets = makeAssets();
  const handler = lessonApi.createHandler({ loadAssets: function () { return assets.lesson; } });
  const response = invoke(handler, {
    method: 'GET',
    url: '/lesson?path=phases%2F01-math%2F01-vectors&learningPath=using-coding-agents',
  });

  assert.equal(response.statusCode, 308);
  assert.equal(response.headers.location, '/lesson?path=phases%2F01-math%2F01-vectors');
});

test('lesson route redirects the former MCP path name to the canonical path ID', function () {
  const assets = makeAssets();
  const handler = lessonApi.createHandler({ loadAssets: function () { return assets.lesson; } });
  const response = invoke(handler, {
    method: 'GET',
    url: '/lesson?path=phases%2F01-math%2F01-vectors&learningPath=mcp-engineering',
  });

  assert.equal(response.statusCode, 308);
  assert.equal(response.headers.location, '/lesson?path=phases%2F01-math%2F01-vectors&learningPath=model-context-protocol');
});

test('lesson route redirects equivalent raw path encodings to one cache key', function () {
  const assets = makeAssets();
  const handler = lessonApi.createHandler({ loadAssets: function () { return assets.lesson; } });
  for (const encodedPath of ['phases/01-math/01-vectors', 'phases%2f01-math%2f01-vectors']) {
    const response = invoke(handler, {
      method: 'GET',
      url: `/lesson?path=${encodedPath}`,
    });
    assert.equal(response.statusCode, 308);
    assert.equal(response.headers.location, '/lesson?path=phases%2F01-math%2F01-vectors');
  }
});

test('lesson route supports HEAD and rejects unsupported methods', function () {
  const assets = makeAssets();
  const handler = lessonApi.createHandler({ loadAssets: function () { return assets.lesson; } });
  const head = invoke(handler, { method: 'HEAD', query: { path: 'phases/01-math/01-vectors' } });
  assert.equal(head.statusCode, 200);
  assert.equal(head.body, '');
  assert.ok(Number(head.headers['content-length']) > 0);

  const post = invoke(handler, { method: 'POST', query: { path: 'phases/01-math/01-vectors' } });
  assert.equal(post.statusCode, 405);
  assert.equal(post.headers.allow, 'GET, HEAD');
  assert.equal(post.headers['cache-control'], 'no-store');
});

test('lesson route returns recoverable 404s and reloads injected fixture assets', function () {
  const assets = makeAssets();
  let loadCount = 0;
  const handler = lessonApi.createHandler({
    loadAssets: function () {
      loadCount += 1;
      return assets.lesson;
    },
  });
  const missing = invoke(handler, { method: 'GET', query: { path: 'phases/01-math/99-missing' } });
  assert.equal(missing.statusCode, 404);
  assert.equal(missing.headers['cache-control'], 'no-store');
  assert.match(missing.body, /href="\/sitemap\.xml"/);
  assert.match(missing.body, /href="\/llms\.txt"/);

  const traversal = invoke(handler, { method: 'GET', query: { path: '../site/lesson' } });
  assert.equal(traversal.statusCode, 404);

  const initial = invoke(handler, { method: 'GET', query: { path: 'phases/01-math/01-vectors' } });
  assert.equal(initial.statusCode, 200);

  assets.lesson.template = '<!DOCTYPE html><html><body>marker missing</body></html>';
  const broken = invoke(handler, { method: 'GET', query: { path: 'phases/01-math/01-vectors' } });
  assert.equal(broken.statusCode, 500);
  assert.equal(broken.headers['cache-control'], 'no-store');
  assert.equal(loadCount, 3);
});

test('certification route renders a crawlable track with an id-only canonical', function () {
  const assets = makeAssets();
  const handler = certificationApi.createHandler({ loadAssets: function () { return assets.certification; } });
  const response = invoke(handler, {
    method: 'GET',
    url: '/certification?id=claude-example',
    query: { id: 'claude-example' },
  });

  assert.equal(response.statusCode, 200);
  assert.match(response.headers['cache-control'], /s-maxage=86400/);
  assert.match(response.body, /rel="canonical" href="https:\/\/aieng-zh\.cn\/certification\?id=claude-example"/);
  assert.doesNotMatch(response.body, /canonical"[^>]+result=/);
  assert.equal((response.body.match(/<h1(?:\s|>)/g) || []).length, 1);
  assert.match(response.body, /"@type":"Course"/);
  assert.match(response.body, /"@type":"CollectionPage"/);
  assert.match(response.body, /path=certifications%2Fclaude%2Flessons%2F01-models&amp;track=claude-example/);
  assert.match(response.body, /path=phases%2F14-agent-engineering%2F01-the-agent-loop&amp;fromTrack=claude-example/);
});

test('certification route links every lesson in the track without JavaScript', function () {
  const assets = makeAssets();
  const track = Object.values(assets.certification.manifest.tracks)[0];
  track.lessons = Array.from({ length: 30 }, (_, index) => ({ path: `certifications/claude/lessons/${String(index).padStart(2, '0')}-x`, title: `课程 ${index}` }));
  const handler = certificationApi.createHandler({ loadAssets: function () { return assets.certification; } });
  const response = invoke(handler, { method: 'GET', url: '/certification?id=claude-example', query: { id: 'claude-example' } });
  assert.equal((response.body.match(/<li><a href="\/lesson\?path=certifications/g) || []).length, 30);
});

test('certification route keeps the real track hero around its server-rendered fallback', function () {
  const assets = makeAssets();
  assets.certification.template = fs.readFileSync(path.join(__dirname, '..', 'site', 'certification.html'), 'utf8');
  const handler = certificationApi.createHandler({ loadAssets: function () { return assets.certification; } });
  const response = invoke(handler, { method: 'GET', url: '/certification?id=claude-example', query: { id: 'claude-example' } });
  const main = response.body.split('<main id="main" class="cert-page">')[1].split('</main>')[0];
  assert.equal(response.statusCode, 200);
  assert.equal((main.match(/id="trackHero"/g) || []).length, 1);
  assert.match(main, /<section class="cert-container cert-track-hero" id="trackHero"[^>]*>[\s\S]*?data-server-rendered="true"[\s\S]*?<\/section>/);
  assert.equal((main.match(/<h1(?:\s|>)/g) || []).length, 1);
});

test('certification route renders tracks from a second certification program', function () {
  const assets = withSecondProgram(makeAssets());
  const handler = certificationApi.createHandler({ loadAssets: function () { return assets.certification; } });
  const response = invoke(handler, {
    method: 'GET',
    url: '/certification?id=mcpa-example',
    query: { id: 'mcpa-example' },
  });

  assert.equal(response.statusCode, 200);
  assert.match(response.body, /rel="canonical" href="https:\/\/aieng-zh\.cn\/certification\?id=mcpa-example"/);
  assert.match(response.body, /path=certifications%2Fmcpa%2Flessons%2F01-discovery&amp;track=mcpa-example/);
  assert.match(response.body, /path=phases%2F13-tools-and-protocols%2F06-mcp-fundamentals&amp;fromTrack=mcpa-example/);
});

test('certification route strips unknown query parameters before serving cached HTML', function () {
  const assets = makeAssets();
  const handler = certificationApi.createHandler({ loadAssets: function () { return assets.certification; } });
  const response = invoke(handler, {
    method: 'GET',
    url: '/certification?id=claude-example&result=latest&utm_source=random',
    query: { id: 'claude-example', result: 'latest', utm_source: 'random' },
  });

  assert.equal(response.statusCode, 308);
  assert.equal(response.headers.location, '/certification?id=claude-example');
  assert.equal(response.body, '');
});

test('certification route redirects legacy and alias URLs to the canonical ID', function () {
  const assets = makeAssets();
  const handler = certificationApi.createHandler({ loadAssets: function () { return assets.certification; } });
  const alias = invoke(handler, { method: 'GET', query: { id: 'EXAMPLE' } });
  const track = invoke(handler, { method: 'GET', query: { track: 'example' } });
  const legacy = invoke(handler, { method: 'GET', query: { legacy: '1', id: 'claude-example' } });

  [alias, track, legacy].forEach(function (response) {
    assert.equal(response.statusCode, 308);
    assert.equal(response.headers.location, '/certification?id=claude-example');
    assert.equal(response.body, '');
  });
});

test('certification route returns recoverable 404s and rejects unsupported methods', function () {
  const assets = makeAssets();
  const handler = certificationApi.createHandler({ loadAssets: function () { return assets.certification; } });
  const missing = invoke(handler, { method: 'GET', query: { id: 'missing-track' } });
  assert.equal(missing.statusCode, 404);
  assert.equal(missing.headers['cache-control'], 'no-store');
  assert.match(missing.body, /href="\/certifications\.html"/);

  const traversal = invoke(handler, { method: 'GET', query: { id: '../secret' } });
  assert.equal(traversal.statusCode, 404);

  const post = invoke(handler, { method: 'PATCH', query: { id: 'claude-example' } });
  assert.equal(post.statusCode, 405);
  assert.equal(post.headers.allow, 'GET, HEAD');
});

test('certification route fails closed and reloads injected fixture assets', function () {
  const assets = makeAssets();
  let loadCount = 0;
  const handler = certificationApi.createHandler({
    loadAssets: function () {
      loadCount += 1;
      return assets.certification;
    },
  });
  const initial = invoke(handler, { method: 'GET', query: { id: 'claude-example' } });
  assert.equal(initial.statusCode, 200);

  assets.certification.template = '<!DOCTYPE html><html><body>marker missing</body></html>';
  const broken = invoke(handler, { method: 'GET', query: { id: 'claude-example' } });
  assert.equal(broken.statusCode, 500);
  assert.equal(broken.headers['cache-control'], 'no-store');
  assert.equal(loadCount, 2);
});

test('deployment routes the root and extensionless pages through handlers without intercepting legacy HTML', function () {
  const repoRoot = path.join(__dirname, '..');
  const config = JSON.parse(fs.readFileSync(path.join(repoRoot, 'vercel.json'), 'utf8'));
  const rewrites = new Map(config.rewrites.map(function (rule) { return [rule.source, rule.destination]; }));
  const routes = new Map((config.routes || []).map(function (rule) { return [rule.src, rule]; }));
  assert.equal(rewrites.get('/lesson'), '/api/lesson');
  assert.equal(
    rewrites.get('/learn/:cleanPhase([a-z0-9-]+)/:cleanLesson([a-z0-9-]+)'),
    '/api/lesson?cleanPhase=:cleanPhase&cleanLesson=:cleanLesson'
  );
  assert.equal(
    rewrites.get('/learn/:cleanPhase([a-z0-9-]+)/:cleanLesson([a-z0-9-]+)/'),
    '/api/lesson?cleanPhase=:cleanPhase&cleanLesson=:cleanLesson'
  );
  assert.equal(rewrites.get('/certification'), '/api/certification');
  assert.equal(rewrites.has('/'), false);
  assert.equal(routes.get('/').dest, '/api/markdown?path=/');
  assert.deepEqual(routes.get('/').methods, ['GET', 'HEAD']);
  assert.equal(routes.has('/lesson\\.html'), false);
  assert.equal(routes.has('/certification\\.html'), false);

  const lessonTemplate = fs.readFileSync(path.join(repoRoot, 'site', 'lesson.html'), 'utf8');
  const certificationTemplate = fs.readFileSync(path.join(repoRoot, 'site', 'certification.html'), 'utf8');
  const certificationsScript = fs.readFileSync(path.join(repoRoot, 'site', 'certifications.js'), 'utf8');
  assert.equal((lessonTemplate.match(/AIFS:LESSON-SEO:START/g) || []).length, 1);
  assert.equal((lessonTemplate.match(/AIFS:LESSON-FALLBACK:START/g) || []).length, 1);
  assert.equal((certificationTemplate.match(/AIFS:CERTIFICATION-SEO:START/g) || []).length, 1);
  assert.equal((certificationTemplate.match(/AIFS:CERTIFICATION-FALLBACK:START/g) || []).length, 1);
  assert.match(lessonTemplate, /aieng-zh\.cn\/lesson\.html/);
  assert.doesNotMatch(certificationsScript, /aiengineeringfromscratch\.com/);
});

test('site runtime sources keep zh static lesson canonicals and contextual routes', function () {
  const repoRoot = path.join(__dirname, '..');
  [
    'site/index.html',
    'site/app.js',
    'site/header.js',
    'site/cmdpalette.js',
    'site/lesson.html',
    'site/catalog.html',
    'site/glossary.html',
    'site/roadmap.js',
    'site/certifications.html',
    'site/certifications.js',
    'site/learning-paths.html',
  ].forEach(function (relativePath) {
    const source = fs.readFileSync(path.join(repoRoot, relativePath), 'utf8');
    assert.doesNotMatch(source, /aiengineeringfromscratch\.com/, relativePath);
  });
});

test('command palette destinations resolve from the site root', function () {
  // 命令面板挂在 /lessons/<phase>/<lesson>/、/project/<id>/<stage>/ 等子目录页上，相对地址会解析成 404。
  const source = fs.readFileSync(path.join(__dirname, '..', 'site', 'cmdpalette.js'), 'utf8');
  const branch = source.slice(source.indexOf("r.kind === 'certification-lesson'"), source.indexOf("r.kind === 'certification-track'"));
  assert.match(branch, /dest = '\/lesson\?path=' \+ encodeURIComponent\(r\.lessonPath\)/);
  assert.match(source, /url: +'\/certification\?id=' \+ encodeURIComponent\(trackId\)/);
  assert.match(source, /'\/glossary\.html#' \+ encodeURIComponent\(r\.slug\)/);
  assert.match(source, /'\/glossary\.html\?q=' \+ encodeURIComponent\(r\.name\)/);
  assert.doesNotMatch(source, /'(?:lesson|certification|glossary)(?:\.html)?[?#]/);
});

test('GitHub source links use immutable preview revisions and main in production', function () {
  const build = require('../site/build.js');
  const names = [
    'VERCEL_ENV',
    'VERCEL_GIT_COMMIT_REF',
    'VERCEL_GIT_COMMIT_SHA',
    'VERCEL_GIT_REPO_OWNER',
    'VERCEL_GIT_REPO_SLUG',
  ];
  const previous = Object.fromEntries(names.map(function (name) { return [name, process.env[name]]; }));

  try {
    process.env.VERCEL_ENV = 'preview';
    process.env.VERCEL_GIT_COMMIT_REF = 'feat/source-links';
    process.env.VERCEL_GIT_COMMIT_SHA = '0123456789abcdef0123456789abcdef01234567';
    process.env.VERCEL_GIT_REPO_OWNER = 'preview-owner';
    process.env.VERCEL_GIT_REPO_SLUG = 'preview-repo';
    assert.equal(
      build.githubSourceUrl('phases/14-agent-engineering/47-outcomes-before-output'),
      'https://github.com/preview-owner/preview-repo/tree/0123456789abcdef0123456789abcdef01234567/phases/14-agent-engineering/47-outcomes-before-output'
    );

    process.env.VERCEL_GIT_COMMIT_SHA = '';
    assert.equal(
      build.githubSourceUrl('phases/14-agent-engineering/47-outcomes-before-output'),
      'https://github.com/preview-owner/preview-repo/tree/feat/source-links/phases/14-agent-engineering/47-outcomes-before-output'
    );
    process.env.VERCEL_GIT_COMMIT_REF = 'feat/source+links';
    assert.equal(
      build.githubSourceUrl('phases/14-agent-engineering/47-outcomes-before-output'),
      'https://github.com/preview-owner/preview-repo/tree/feat/source%2Blinks/phases/14-agent-engineering/47-outcomes-before-output'
    );

    process.env.VERCEL_ENV = 'production';
    assert.equal(
      build.githubSourceUrl('certifications/claude/tracks/example.json', 'blob'),
      'https://github.com/preview-owner/preview-repo/blob/main/certifications/claude/tracks/example.json'
    );

    delete process.env.VERCEL_ENV;
    process.env.VERCEL_GIT_COMMIT_REF = 'local-unpushed-branch';
    assert.equal(
      build.githubSourceUrl('phases/01-math/01-vectors'),
      'https://github.com/preview-owner/preview-repo/tree/main/phases/01-math/01-vectors'
    );
  } finally {
    names.forEach(function (name) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    });
  }
});

test('server and browser source links honor generated repository identity', function () {
  const assets = makeAssets();
  assets.lesson.manifest.lessons['phases/01-math/01-vectors'].sourceUrl =
    'https://github.com/preview-owner/preview-repo/tree/0123456789abcdef/phases/01-math/01-vectors';
  const handler = lessonApi.createHandler({ loadAssets: function () { return assets.lesson; } });
  const response = invoke(handler, {
    method: 'GET',
    url: '/lesson?path=phases%2F01-math%2F01-vectors',
  });
  assert.equal(response.statusCode, 200);
  assert.match(response.body, /https:\/\/github\.com\/preview-owner\/preview-repo\/tree\/0123456789abcdef/);

  const repoRoot = path.join(__dirname, '..');
  const buildMeta = fs.readFileSync(path.join(repoRoot, 'site', 'build-meta.js'), 'utf8');
  const contentSource = fs.readFileSync(path.join(repoRoot, 'site', 'content-source.js'), 'utf8');
  const lessonTemplate = fs.readFileSync(path.join(repoRoot, 'site', 'lesson.html'), 'utf8');
  assert.match(buildMeta, /__AIFS_SOURCE/);
  assert.match(contentSource, /__AIFS_SOURCE/);
  assert.match(lessonTemplate, /AIFSContentSource/);
  assert.doesNotMatch(lessonTemplate, /api\.github\.com\/repos\/rohitg00\/ai-engineering-from-scratch\/contents/);
});

function withLessonMarkdown(assets) {
  assets.lesson.readMarkdown = () => '# 中文向量\n\n> 完整课程摘要。\n\n## 核心概念\n\n这是完整正文，不是抓取摘要。\n\n```python\nprint("</script><script>unsafe</script>")\n```\n';
  return assets;
}

test('lesson Markdown negotiation returns the Chinese source under a fixed header and byte-accurate HEAD metadata', () => {
  const assets = withLessonMarkdown(makeAssets());
  const handler = lessonApi.createHandler({ loadAssets: () => assets.lesson });
  const query = { path: 'phases/01-math/01-vectors' };
  for (const accept of ['text/markdown', 'text/markdown, text/html;q=0.8', 'text/html;q=0, text/*']) {
    const get = invoke(handler, { method: 'GET', query, headers: { accept } });
    const head = invoke(handler, { method: 'HEAD', query, headers: { accept } });
    assert.equal(get.statusCode, 200);
    // 一级标题下多出 agent 提示、阶段与规范页面的固定页头，其余行与中文源逐行一致。
    const served = get.body.split('\n');
    assert.match(served[2], /^> 给 AI agent：本站索引是 \[\/llms\.txt\]/);
    assert.match(served[5], /^规范页面：https:\/\/aieng-zh\.cn\//);
    assert.equal(served.slice(0, 2).concat(served.slice(7)).join('\n'), assets.lesson.readMarkdown());
    assert.equal(get.headers['content-type'], 'text/markdown; charset=utf-8');
    assert.equal(get.headers['content-language'], 'zh-CN');
    assert.equal(get.headers.vary, 'Accept, Accept-Encoding');
    assert.equal(Number(get.headers['content-length']), Buffer.byteLength(get.body));
    assert.deepEqual(head.headers, get.headers);
    assert.equal(head.body, '');
  }
});

test('lesson HTML uses the shared renderer for full Chinese body and safely embeds source', () => {
  const assets = withLessonMarkdown(makeAssets());
  const handler = lessonApi.createHandler({ loadAssets: () => assets.lesson });
  for (const accept of [undefined, 'text/html, text/markdown;q=0.5', 'text/markdown;q=0, */*']) {
    const response = invoke(handler, { method: 'GET', query: { path: 'phases/01-math/01-vectors' }, headers: { accept } });
    assert.equal(response.statusCode, 200);
    assert.match(response.headers['content-type'], /^text\/html/);
    assert.match(response.body, /这是完整正文，不是抓取摘要。/);
    assert.match(response.body, /核心概念<\/h2>/);
    assert.equal((response.body.match(/<h1(?:\s|>)/g) || []).length, 1);
    assert.doesNotMatch(response.body, /<script>unsafe/);
    const embedded = JSON.parse(response.body.match(/id="lessonMarkdown">([\s\S]*?)<\/script>/)[1]);
    assert.equal(embedded.lang, 'zh');
    assert.equal(embedded.path, 'phases/01-math/01-vectors');
    assert.equal(embedded.markdown, assets.lesson.readMarkdown());
    assert.match(response.body, /rel="canonical" href="https:\/\/aieng-zh\.cn\/lessons\/01-math\/01-vectors\/"/);
  }
});

test('lesson negotiation fails closed for unsupported types and source failures', () => {
  const assets = withLessonMarkdown(makeAssets());
  const handler = lessonApi.createHandler({ loadAssets: () => assets.lesson });
  for (const accept of ['image/png', '*/*;q=0', 'text/html;q=0, text/markdown;q=0']) {
    const response = invoke(handler, { method: 'GET', query: { path: 'phases/01-math/01-vectors' }, headers: { accept } });
    assert.equal(response.statusCode, 406);
    assert.equal(response.headers['cache-control'], 'no-store');
  }
  const json = invoke(handler, { method: 'GET', query: { path: 'phases/01-math/01-vectors' }, headers: { accept: 'application/json' } });
  assert.equal(json.statusCode, 200);
  assert.match(json.headers['content-type'], /^application\/json/);
  const body = JSON.parse(json.body);
  assert.deepEqual(Object.keys(body), ['path', 'kind', 'title', 'description', 'url', 'sourceUrl', 'lang', 'markdown']);
  assert.equal(body.markdown, assets.lesson.readMarkdown());
  const missing = invoke(handler, { method: 'GET', query: { path: 'phases/99-none/01-none' }, headers: { accept: 'application/json' } });
  assert.equal(missing.statusCode, 404);
  assert.match(missing.headers['content-type'], /^application\/problem\+json/);
  const missingMarkdown = invoke(handler, { method: 'GET', query: { path: 'phases/99-none/01-none' }, headers: { accept: 'text/markdown' } });
  assert.equal(missingMarkdown.statusCode, 404);
  assert.match(missingMarkdown.body, /^# 找不到课程/);
  assets.lesson.readMarkdown = () => { throw new Error('SourceBoundary: symlink'); };
  for (const accept of ['text/html', 'text/markdown']) {
    const response = invoke(handler, { method: 'GET', query: { path: 'phases/01-math/01-vectors' }, headers: { accept } });
    assert.equal(response.statusCode, 500);
    assert.equal(response.headers['cache-control'], 'no-store');
    assert.doesNotMatch(response.body, /完整正文/);
  }
});

test('both published certification programs serve Markdown and independent-preparation HTML', () => {
  const assets = withLessonMarkdown(withSecondProgram(makeAssets()));
  const handler = lessonApi.createHandler({ loadAssets: () => assets.lesson });
  for (const lessonPath of ['certifications/claude/lessons/01-models', 'certifications/mcpa/lessons/01-discovery']) {
    const markdown = invoke(handler, { method: 'GET', query: { path: lessonPath }, headers: { accept: 'text/markdown' } });
    assert.equal(markdown.statusCode, 200);
    const served = markdown.body.split('\n');
    assert.match(served[4], /独立社区备考课程.*不保证通过考试。 {2}$/);
    assert.equal(served.slice(0, 2).concat(served.slice(7)).join('\n'), assets.lesson.readMarkdown());
    const html = invoke(handler, { method: 'GET', query: { path: lessonPath } });
    assert.equal(html.statusCode, 200);
    assert.match(html.body, /独立社区备考/);
    assert.match(html.body, /不颁发证书，也不保证通过考试/);
  }
});

test('lesson Markdown requests preserve legacy redirects and reject unknown or unsafe paths before reading source', () => {
  const assets = withLessonMarkdown(makeAssets());
  let reads = 0;
  assets.lesson.readMarkdown = () => { reads++; return '# 正文'; };
  const handler = lessonApi.createHandler({ loadAssets: () => assets.lesson });
  for (const lessonPath of ['phases/01-math/99-missing', '../README', 'phases/01-math/../01-vectors', 'certifications/unknown/lessons/01-test', '__proto__']) {
    for (const method of ['GET', 'HEAD']) {
      const response = invoke(handler, { method, query: { path: lessonPath }, headers: { accept: 'text/markdown' } });
      assert.equal(response.statusCode, 404, lessonPath);
      assert.equal(response.headers['cache-control'], 'no-store');
      if (method === 'HEAD') assert.equal(response.body, '');
    }
  }
  const legacy = invoke(handler, { method: 'GET', query: { path: 'phases/01-math/01-vectors', legacy: '1' }, headers: { accept: 'text/markdown' } });
  assert.equal(legacy.statusCode, 308);
  assert.equal(legacy.headers.location, '/lesson?path=phases%2F01-math%2F01-vectors');
  assert.equal(reads, 0);
});

test('Hub mount only activates with a declared, matching phase route and filters glossary links', () => {
  const assets = withLessonMarkdown(makeAssets());
  const entry = assets.lesson.manifest.lessons['phases/01-math/01-vectors'];
  assets.lesson.template = assets.lesson.template.replace('</main>', '<!-- AIFS:LESSON-HUBS:START --><!-- AIFS:LESSON-HUBS:END --></main>');
  assets.lesson.hubRoutes = { phaseHubPath: () => '/phase/math' };
  assets.lesson.lessonTerms = { [entry.path]: [{ term: '向量', href: '/glossary/vector' }, { term: '危险', href: 'javascript:alert(1)' }] };
  const handler = lessonApi.createHandler({ loadAssets: () => assets.lesson });
  const request = () => invoke(handler, { method: 'GET', query: { path: entry.path } });
  // 没有匹配的阶段 Hub 时不出现阶段路径和术语，只保留署名英文原文。
  const unmatched = request().body;
  assert.doesNotMatch(unmatched, /class="lesson-hub-trail"|\/glossary\/vector/);
  assert.match(unmatched, /class="lesson-hub-terms lesson-source"/);
  entry.context.hub = '/phase/wrong';
  assert.doesNotMatch(request().body, /class="lesson-hub-trail"/);
  entry.context.hub = '/phase/math';
  const html = request().body;
  assert.match(html, /class="lesson-hub-links"/);
  assert.match(html, /href="\/phase\/math"/);
  assert.match(html, /href="\/glossary\/vector">向量/);
  assert.doesNotMatch(html, /javascript:alert|危险/);
  assert.match(html, /"item":"https:\/\/aieng-zh\.cn\/phase\/math"/);
  assert.equal((html.match(/class="lesson-hub-terms lesson-source"/g) || []).length, 1);
  assets.lesson.hubRoutes = null;
  assert.doesNotMatch(request().body, /class="lesson-hub-trail"/);
});

test('OG reader adapter uses Chinese helper card IDs and never swallows rendering failures', () => {
  const assets = withLessonMarkdown(makeAssets());
  const calls = [];
  const ogCards = {
    lessonCard(entry) { calls.push(['lesson', entry.path]); return { title: entry.title }; },
    trackCard(entry) { calls.push(['track', entry.id]); return { title: entry.title }; },
    cardUrl(type, id, spec, lang) { assert.equal(lang, undefined); return `https://aieng-zh.cn/og/${type}/${id}.png?v=helper-version`; },
    cardTags(url) { return [`<meta property="og:image" content="${url}">`]; },
  };
  assets.lesson.ogCards = assets.certification.ogCards = ogCards;
  const lesson = lessonApi.createHandler({ loadAssets: () => assets.lesson });
  const track = certificationApi.createHandler({ loadAssets: () => assets.certification });
  assert.match(invoke(lesson, { method: 'GET', query: { path: 'phases/01-math/01-vectors' } }).body, /og\/lesson\/phases\/01-math\/01-vectors\.png\?v=helper-version/);
  assert.match(invoke(track, { method: 'GET', query: { id: 'claude-example' } }).body, /og\/track\/claude-example\.png\?v=helper-version/);
  assert.deepEqual(calls, [['lesson', 'phases/01-math/01-vectors'], ['track', 'claude-example']]);
  ogCards.cardTags = () => { throw new Error('OG rendering failed'); };
  assert.equal(invoke(lesson, { method: 'GET', query: { path: 'phases/01-math/01-vectors' } }).statusCode, 500);
  assert.equal(invoke(track, { method: 'GET', query: { id: 'claude-example' } }).statusCode, 500);
  assert.equal(invoke(lesson, { method: 'GET', query: { path: 'phases/01-math/01-vectors' }, headers: { accept: 'text/markdown' } }).statusCode, 200);
});

test('the playground query survives the lesson and /learn/ routes and every redirect ends on a page', function () {
  const assets = makeAssets();
  const handler = lessonApi.createHandler({ loadAssets: function () { return assets.lesson; } });
  const land = function (url) {
    const hops = [];
    let response = invoke(handler, { method: 'GET', url });
    while (response.statusCode === 308 && hops.length < 3) {
      hops.push(response.headers.location);
      if (hops[hops.length - 1].indexOf('/lessons/') === 0) return { status: 308, hops };
      response = invoke(handler, { method: 'GET', url: hops[hops.length - 1] });
    }
    return { status: response.statusCode, hops };
  };
  assert.deepEqual(land('/lesson?path=phases%2F01-math%2F01-vectors&playground=1'), { status: 200, hops: [] });
  assert.deepEqual(land('/lesson?path=phases%2F01-math%2F01-vectors&learningPath=math&playground=1'), { status: 200, hops: [] });
  assert.deepEqual(land('/lesson?path=phases%2F01-math%2F01-vectors&playground=1&learningPath=math'), { status: 200, hops: ['/lesson?path=phases%2F01-math%2F01-vectors&learningPath=math&playground=1'] });
  assert.deepEqual(land('/api/lesson?legacy=1&path=phases%2F01-math%2F01-vectors&playground=1'), { status: 200, hops: ['/lesson?path=phases%2F01-math%2F01-vectors&playground=1'] });
  assert.deepEqual(land('/lesson?path=phases%2F01-math%2F01-vectors&playground=1&utm_source=feed'), { status: 200, hops: ['/lesson?path=phases%2F01-math%2F01-vectors&playground=1'] });
  for (const value of ['yes', '', '0']) {
    assert.deepEqual(land(`/lesson?path=phases%2F01-math%2F01-vectors&playground=${value}`), { status: 200, hops: ['/lesson?path=phases%2F01-math%2F01-vectors'] }, value);
  }
  assert.deepEqual(land('/learn/math/vectors?playground=1'), { status: 308, hops: ['/lessons/01-math/01-vectors/?playground=1'] });
  assert.deepEqual(land('/learn/math/vectors?playground=0'), { status: 308, hops: ['/lessons/01-math/01-vectors/'] });
});

test('/learn/<phase>/<lesson> with or without trailing slash permanently redirects 308 to /lessons/<phase>/<lesson>/', () => {
  const assets = makeAssets();
  let markdownReads = 0;
  assets.lesson.readMarkdown = () => {
    markdownReads += 1;
    return '# 不应在 308 跳转时读取正文';
  };
  const handler = lessonApi.createHandler({ loadAssets: () => assets.lesson });
  const query = { cleanPhase: 'math', cleanLesson: 'vectors' };
  const redirectShapes = [
    { url: '/learn/math/vectors' },
    { url: '/learn/math/vectors/' },
    { url: '/learn/01-math/01-vectors' },
    { url: '/learn/01-math/01-vectors/' },
    { url: '/learn/math/vectors', query },
    { url: '/learn/math/vectors/', query },
    { url: '/learn/math/vectors?cleanPhase=math&cleanLesson=vectors', query },
    { url: '/api/lesson?cleanPhase=math&cleanLesson=vectors', query },
    { url: '/learn/math/vectors', query: { cleanPhase: ['math', 'math'], cleanLesson: ['vectors', 'vectors'] } },
    { url: '/learn/math/vectors/', headers: { accept: 'text/markdown' } },
    { url: '/learn/math/vectors?lang=zh&utm_source=upstream' },
    { url: '/learn/math/vectors/?lang=en&learningPath=missing-path' },
    { url: '/learn/math/vectors/?learningPath=__proto__&fromTrack=toString' },
    { url: '/api/lesson?cleanPhase=math&cleanLesson=vectors&path=phases/07-transformers/09-vectors', query: { cleanPhase: 'math', cleanLesson: 'vectors', path: 'phases/07-transformers/09-vectors' } },
  ];

  for (const shape of redirectShapes) {
    for (const method of ['GET', 'HEAD']) {
      const response = invoke(handler, Object.assign({ method }, shape));
      assert.equal(response.statusCode, 308, `${method} ${JSON.stringify(shape)}`);
      assert.equal(response.headers.location, '/lessons/01-math/01-vectors/', `${method} ${JSON.stringify(shape)}`);
      assert.equal(response.body, '');
    }
  }
  assert.equal(markdownReads, 0);

  const withLearningPath = invoke(handler, {
    method: 'GET',
    url: '/learn/math/vectors/?learningPath=mcp-engineering&lang=hi&utm_source=x',
  });
  assert.equal(withLearningPath.statusCode, 308);
  assert.equal(withLearningPath.headers.location, '/lessons/01-math/01-vectors/?learningPath=model-context-protocol');

  const withFromTrack = invoke(handler, {
    method: 'GET',
    url: '/learn/math/vectors?fromTrack=claude-example',
  });
  assert.equal(withFromTrack.statusCode, 308);
  assert.equal(withFromTrack.headers.location, '/lessons/01-math/01-vectors/?fromTrack=claude-example');

  for (const bad of [
    { method: 'GET', url: '/learn/math/missing' },
    { method: 'GET', url: '/learn/math/missing/' },
    { method: 'GET', url: '/learn/claude/models' },
    { method: 'GET', url: '/learn?path=phases/01-math/01-vectors', query: { path: 'phases/01-math/01-vectors' } },
    { method: 'GET', url: '/learn/-bad/slug?path=phases/01-math/01-vectors', query: { cleanPhase: '-bad', cleanLesson: 'slug', path: 'phases/01-math/01-vectors' } },
    { method: 'GET', url: '/learn/__proto__/toString?path=phases/01-math/01-vectors' },
    { method: 'GET', url: '/learn/__proto__/toString?cleanPhase=math&cleanLesson=vectors', query },
    { method: 'GET', url: '/api/lesson?cleanPhase=-bad&cleanLesson=slug&path=phases/01-math/01-vectors', query: { cleanPhase: '-bad', cleanLesson: 'slug', path: 'phases/01-math/01-vectors' } },
    { method: 'GET', url: '/api/lesson?cleanPhase=__proto__&cleanLesson=toString&path=phases/01-math/01-vectors', query: Object.assign(Object.create(null), { cleanPhase: '__proto__', cleanLesson: 'toString', path: 'phases/01-math/01-vectors' }) },
    { method: 'GET', url: '/lesson?cleanPhase=math&cleanLesson=vectors', query },
    { method: 'GET', url: '/lesson.html?cleanPhase=math&cleanLesson=vectors', query },
  ]) {
    const response = invoke(handler, bad);
    assert.equal(response.statusCode, 404, JSON.stringify(bad));
    assert.equal(response.headers['cache-control'], 'no-store');
  }

  for (const prodUrl of [
    '/learn/setup-and-tooling/dev-environment',
    '/learn/setup-and-tooling/dev-environment/',
    '/learn/00-setup-and-tooling/01-dev-environment',
    '/learn/00-setup-and-tooling/01-dev-environment/',
  ]) {
    const prodResponse = invoke(lessonApi, { method: 'GET', url: prodUrl, headers: { host: 'aieng-zh.cn' } });
    assert.equal(prodResponse.statusCode, 308, prodUrl);
    assert.equal(prodResponse.headers.location, '/lessons/00-setup-and-tooling/01-dev-environment/', prodUrl);
  }
});

test('course canonical URLs, prerendered pages, sitemap.xml, llms.txt, and OG cards stay on /lessons/<phase>/<lesson>/', () => {
  const repoRoot = path.join(__dirname, '..');
  const ogCards = require('../lib/og-cards');
  const manifest = JSON.parse(fs.readFileSync(path.join(repoRoot, 'site', 'lesson-seo.json'), 'utf8'));
  const sitemap = fs.readFileSync(path.join(repoRoot, 'site', 'sitemap.xml'), 'utf8');
  const llms = fs.readFileSync(path.join(repoRoot, 'site', 'llms.txt'), 'utf8');
  const llmsFull = fs.readFileSync(path.join(repoRoot, 'site', 'llms-full.txt'), 'utf8');

  assert.doesNotMatch(sitemap, /\/learn\//);
  assert.doesNotMatch(llms, /https:\/\/aieng-zh\.cn\/learn\//);
  assert.doesNotMatch(llmsFull, /https:\/\/aieng-zh\.cn\/learn\//);

  const certLinks = [...sitemap.matchAll(/<loc>([^<]+\/lesson\?path=certifications%2F[^<]+)<\/loc>/g)].map(match => match[1]);
  assert.ok(certLinks.length > 0);
  for (const link of certLinks) {
    assert.ok(!link.includes('track='), link);
    assert.ok(llmsFull.includes('](' + link + ')'), link);
  }

  const samplePath = 'phases/00-setup-and-tooling/01-dev-environment';
  const expectedPath = '/lessons/00-setup-and-tooling/01-dev-environment/';
  const expectedCanonical = 'https://aieng-zh.cn' + expectedPath;
  const entry = manifest.lessons[samplePath];
  assert.equal(entry.canonicalUrl, expectedCanonical);
  assert.equal(ogCards.lessonCard(entry).path, expectedPath);
  assert.ok(sitemap.includes(`<loc>${expectedCanonical}</loc>`));
  // lastmod 只来自 git 历史：必须是不晚于今天的日期，不能是构建日。
  // 有完整历史时每条都要有；浅克隆拿不到历史时整体缺失，不能只缺一部分。
  const today = new Date().toISOString().slice(0, 10);
  const blocks = sitemap.split('<url>').slice(1);
  const dates = blocks.map(block => (block.match(/<lastmod>([^<]*)<\/lastmod>/) || [])[1]).filter(Boolean);
  for (const date of dates) {
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(date <= today, date);
  }
  const shallow = require('node:child_process').execFileSync('git', ['rev-parse', '--is-shallow-repository'], { cwd: repoRoot, encoding: 'utf8' }).trim() !== 'false';
  assert.equal(dates.length, shallow ? 0 : blocks.length, 'every sitemap URL has a lastmod when git history is available');

  // sitemap 只列 canonical：没有 track 等阅读上下文参数，没有重复；认证课与其页面 canonical 一致。
  const locs = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map(match => match[1].replace(/&amp;/g, '&'));
  assert.equal(new Set(locs).size, locs.length);
  assert.ok(locs.every(loc => !/[?&]track=/.test(loc)));
  for (const [lessonPath, lesson] of Object.entries(manifest.lessons)) {
    if (lessonPath.startsWith('certifications/')) assert.ok(locs.includes(lesson.canonicalUrl), lesson.canonicalUrl);
  }
  assert.ok(llmsFull.includes(`(${expectedCanonical})`));

  const prerenderedHtml = fs.readFileSync(
    path.join(repoRoot, 'site', 'lessons', '00-setup-and-tooling', '01-dev-environment', 'index.html'),
    'utf8'
  );
  assert.match(prerenderedHtml, new RegExp(`<link rel="canonical" href="${expectedCanonical}">`));
  assert.match(prerenderedHtml, new RegExp(`<meta property="og:url" content="${expectedCanonical}">`));
  // 署名英文原文：链到原站同一课，canonical 仍自引用，不输出 hreflang。
  assert.match(prerenderedHtml, /<p class="lesson-hub-terms lesson-source"><span>英文原文：<\/span><a href="https:\/\/aiengineeringfromscratch\.com\/learn\/setup-and-tooling\/dev-environment" lang="en">AI Engineering from Scratch<\/a> · Rohit Ghumare · <a href="https:\/\/github\.com\/rohitg00\/ai-engineering-from-scratch\/blob\/main\/LICENSE">MIT 许可<\/a><\/p>/);
  assert.doesNotMatch(prerenderedHtml, /hreflang/);
  assert.match(prerenderedHtml, /<meta property="og:image" content="https:\/\/aieng-zh\.cn\/og\/lesson\/phases\/00-setup-and-tooling\/01-dev-environment\.png\?v=[0-9a-f]{12}">/);
});

test('lessons credit the same lesson on the English site with its author and license', function () {
  assert.equal(lessonApi.upstreamLessonUrl('phases/00-setup-and-tooling/01-dev-environment'),
    'https://aiengineeringfromscratch.com/learn/setup-and-tooling/dev-environment');
  assert.equal(lessonApi.upstreamLessonUrl('certifications/claude/lessons/00-certification-strategy'),
    'https://aiengineeringfromscratch.com/lesson?path=certifications%2Fclaude%2Flessons%2F00-certification-strategy');
  const assets = makeAssets();
  const entry = assets.lesson.manifest.lessons['certifications/claude/lessons/01-models'];
  const html = lessonApi.lessonHubLinks(entry, 'Models', assets.lesson);
  assert.match(html, /英文原文：<\/span><a href="https:\/\/aiengineeringfromscratch\.com\/lesson\?path=certifications%2Fclaude%2Flessons%2F01-models" lang="en">/);
  assert.match(html, /Rohit Ghumare · <a href="https:\/\/github\.com\/rohitg00\/ai-engineering-from-scratch\/blob\/main\/LICENSE">MIT 许可<\/a>/);
});

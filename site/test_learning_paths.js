const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const homepage = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const learningPaths = fs.readFileSync(path.join(__dirname, 'learning-paths.html'), 'utf8');
const learningPathsCss = fs.readFileSync(path.join(__dirname, 'learning-paths.css'), 'utf8');
const learningPathsJs = fs.readFileSync(path.join(__dirname, 'learning-paths.js'), 'utf8');
const startGuide = require('./start-guide.js');

const domains = [
  { id: 'building-and-deploying', title: '构建与部署 AI 应用', children: 6 },
  { id: 'software-fundamentals', title: '软件工程基础', children: 5 },
  { id: 'coding-agents', title: 'Agent 辅助工程', children: 8 },
  { id: 'shaping-the-build', title: '产品判断与交付', children: 8 },
];

const expectedCareerTitles = new Map([
  ['forward-deployed-ai-engineer', '客户 AI 部署'],
  ['ai-developer-relations-engineer', '开发者体验与教育'],
  ['ai-data-engineer', 'AI 数据系统'],
  ['agentic-ai-engineer', 'Agent 系统工程'],
  ['applied-ai-engineer', 'LLM 产品工程'],
  ['ai-evaluation-reliability-engineer', 'AI 评估与可靠性'],
]);

const careerRoutes = Array.from(expectedCareerTitles, ([id, title]) => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'learning-paths', `${id}.json`), 'utf8'));
  return { id, title, manifest };
});

function sectionSource(id) {
  const start = learningPaths.indexOf(`<section class="skills-domain" id="${id}"`);
  assert.notEqual(start, -1, `${id} section is missing`);
  const end = learningPaths.indexOf('</section>', start);
  assert.notEqual(end, -1, `${id} section is not closed`);
  return learningPaths.slice(start, end);
}

function careerSectionSource() {
  const start = learningPaths.indexOf('<section class="career-routes learning-paths-container" id="career-routes"');
  assert.notEqual(start, -1, 'career routes section is missing');
  const end = learningPaths.indexOf('<section class="lp-door-panel" id="door-advanced"', start);
  assert.notEqual(end, -1, 'career routes section is not closed before the advanced door');
  return learningPaths.slice(start, end);
}

test('homepage nodes open the expanded learning paths domains', () => {
  assert.match(homepage, /href="learning-paths\.html"[\s\S]*?>\s*<span>查看学习路径<\/span>/);
  assert.match(homepage, /href="learning-paths\.html#career-routes">浏览职业路线<\/a>/);
  assert.match(homepage, /<figcaption class="learning-paths-compact-root">\s*<strong>AI 工程<\/strong>\s*<span>4 个相连领域<\/span>\s*<\/figcaption>/);
  assert.match(homepage, /@media \(max-width: 600px\)[\s\S]*?\.learning-paths-figure\s*\{[\s\S]*?display: grid;[\s\S]*?gap: 8px;[\s\S]*?padding: 12px;/);
  assert.match(homepage, /@media \(max-width: 600px\)[\s\S]*?\.learning-paths-figure picture\s*\{\s*display: none;\s*\}/);
  assert.match(homepage, /@media \(max-width: 600px\)[\s\S]*?\.learning-paths-node\s*\{[\s\S]*?position: relative;[\s\S]*?min-height: 48px;/);
  assert.match(homepage, /@media \(max-width: 600px\)[\s\S]*?\.learning-paths-node-label\s*\{[\s\S]*?position: static;[\s\S]*?clip: auto;/);
  for (const domain of domains) {
    assert.match(homepage, new RegExp(`href="learning-paths\\.html#${domain.id}"`));
    assert.match(learningPaths, new RegExp(`href="#${domain.id}"`));
  }
});

test('every core learning path exposes clickable child competencies', () => {
  let totalChildren = 0;
  for (const domain of domains) {
    const source = sectionSource(domain.id);
    assert.match(source, new RegExp(`<h2[^>]*>${domain.title}</h2>`));
    assert.match(source, /class="skills-domain-root-link"[^>]+learningPath=/);
    const children = source.match(/<a class="skills-node"/g) || [];
    assert.equal(children.length, domain.children, `${domain.id} child count drifted`);
    totalChildren += children.length;
  }
  assert.equal(totalChildren, 27);
});

test('software foundations follows five capability branches backed by lessons', () => {
  const source = sectionSource('software-fundamentals');
  for (const branch of [
    '端到端应用交付',
    '数据生命周期与存储',
    '系统架构与边界',
    '安全且有韧性的系统',
    '生产规模与服务负责',
  ]) {
    assert.match(source, new RegExp(`<strong>${branch}</strong>`));
  }
  assert.match(source, /class="skills-domain-children skills-domain-children--five"/);
  assert.match(source, /打开代表性课程/);
  assert.match(source, /13 节课基础路径 · 730 分钟/);
  assert.match(source, /17-infrastructure-and-production\/25-security-secrets-audit/);
});

test('domain route totals match their canonical manifests', () => {
  assert.match(sectionSource('building-and-deploying'), /12 节课路径 · 780 分钟/);
  assert.match(sectionSource('software-fundamentals'), /13 节课基础路径 · 730 分钟/);
  assert.match(sectionSource('coding-agents'), /16 节课路径 · 900 分钟/);
});

test('every child node resolves to a real local lesson', () => {
  const hrefs = Array.from(learningPaths.matchAll(/<a class="skills-node" href="\/lessons\/([^?"]+)\/\?learningPath=([^"]+)"/g));
  assert.equal(hrefs.length, 27);
  for (const match of hrefs) {
    const lessonPath = 'phases/' + match[1];
    const learningPath = match[2];
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'learning-paths', `${learningPath}.json`), 'utf8'));
    assert.equal(
      fs.existsSync(path.join(root, lessonPath, 'docs', 'zh.md')),
      true,
      `${lessonPath} does not resolve to a published lesson`
    );
    assert.equal(
      manifest.lessons.some(lesson => lesson.path === lessonPath),
      true,
      `${lessonPath} is not part of ${learningPath}`
    );
  }
});

test('career routes are collapsed guides with one plain line each', () => {
  const source = careerSectionSource();
  assert.equal((source.match(/<details class="career-guide"/g) || []).length, careerRoutes.length);
  assert.doesNotMatch(source, /<details class="career-guide"[^>]*\sopen[\s>]/);
  assert.equal((source.match(/<span class="career-guide-line">[^<]{10,}<\/span>/g) || []).length, careerRoutes.length);
  assert.equal((source.match(/<span>角色<\/span>/g) || []).length, careerRoutes.length);
  assert.doesNotMatch(source, /工作类型|<dt>基础要求<\/dt>|专项叠加|data-career-choice|先读这里/);
  assert.equal((source.match(/>学习专项课程<\/a>/g) || []).length, careerRoutes.length);
  assert.doesNotMatch(source, /career-path-card|Start path/);

  for (const career of careerRoutes) {
    const manifest = career.manifest;
    const guideId = `career-route-${career.id}`;
    const firstLesson = manifest.lessons[0].path;
    const href = `/lessons/${firstLesson.replace(/^phases\//, '')}/?learningPath=${career.id}`;
    assert.equal(source.includes(`id="${guideId}" data-career-guide="${career.id}"`), true, `${career.id} guide is missing`);
    assert.equal(source.includes(`<strong>${career.title}</strong>`), true, `${career.id} work-family title is missing`);
    assert.equal(source.includes(manifest.commonTitles.join(' · ')), true, `${career.id} search titles drifted from its manifest`);
    assert.equal(source.includes(`${manifest.lessons.length} 节专项课 · ${manifest.estimatedMinutes} 分钟`), true, `${career.id} guided time is missing`);
    assert.equal(source.includes(`href="${href}"`), true, `${career.id} guide does not open its specialist lessons`);
  }
});

test('career route manifests are honest evidence-building overlays', () => {
  for (const career of careerRoutes) {
    const manifest = career.manifest;
    assert.equal(manifest.id, career.id);
    assert.equal(manifest.title, career.title);
    assert.equal(manifest.kind, 'career-route');
    assert.equal(manifest.workFamily, career.title);
    assert.equal(manifest.sourceBasis.reviewedAt, '2026-08-29');
    assert.match(manifest.sourceBasis.method, /主要职位描述/);
    assert.ok(manifest.commonTitles.length >= 3);
    assert.ok(manifest.responsibilities.length >= 3);
    assert.ok(manifest.goodFitIf.length >= 2);
    assert.ok(manifest.baseline.length >= 2);
    assert.ok(manifest.portfolioProof.evidence.length >= 3);
    assert.ok(manifest.readinessCriteria.length >= 4);
    assert.ok(manifest.coverage.strong.length >= 2);
    assert.ok(manifest.coverage.partial.length >= 1);
    assert.ok(manifest.coverage.outsideCourse.length >= 1);
    assert.match(manifest.boundary, /专业路线/);
    assert.match(manifest.timeNote, /课程时间/);
    assert.match(manifest.completionClaim, /不保证获得/);
    assert.equal(manifest.stages.length, 4);
    assert.deepEqual(
      manifest.stages.map(stage => stage.id),
      ['common-core', 'role-practice', 'proof-project', 'interview-readiness-evidence']
    );
    for (const stage of manifest.stages) {
      assert.ok(Array.from(stage.outcome).length >= 16, `${career.id} ${stage.id} needs a concrete outcome`);
      assert.ok(stage.artifact.length > 20, `${career.id} ${stage.id} needs a concrete artifact`);
      assert.ok(stage.lessonPaths.length > 0, `${career.id} ${stage.id} needs lessons`);
    }

    const lessonPaths = manifest.lessons.map(lesson => lesson.path);
    const stagePaths = manifest.stages.flatMap(stage => stage.lessonPaths);
    assert.deepEqual(stagePaths, lessonPaths, `${career.id} stages must partition lessons in route order`);
    assert.deepEqual(manifest.lessons.map(lesson => lesson.order), Array.from({ length: manifest.lessons.length }, (_, index) => index + 1));
    assert.equal(manifest.lessons.reduce((total, lesson) => total + lesson.minutes, 0), manifest.estimatedMinutes);
    assert.equal(new Set(lessonPaths).size, manifest.lessons.length);
    assert.doesNotMatch(JSON.stringify(manifest), /https?:\/\/|[–—]/);
    for (const lesson of manifest.lessons) {
      assert.equal(
        fs.existsSync(path.join(root, lesson.path, 'docs', 'zh.md')),
        true,
        `${career.id} references missing lesson ${lesson.path}`
      );
    }
  }
});

test('career guidance states the prerequisite and employment boundaries', () => {
  const source = careerSectionSource();
  assert.match(source, /这些路线是打好基础之后再学的专项课程/i);
  assert.match(source, /不保证获得工作/i);
  assert.match(source, /仅指课程引导时间/i);
  assert.match(source, /不含基础学习、独立项目和职业经验/i);
  assert.match(source, /href="#software-fundamentals">工程基础<\/a>/);
  assert.match(source, /href="#building-and-deploying">AI 应用基础<\/a>/);
  assert.match(source, /你愿意每周重复做哪类工作？/);
  assert.match(source, /你要负责什么/);
  assert.match(source, /作品集证据/);
  assert.match(source, /课程覆盖与缺口/);
  assert.doesNotMatch(source, /[–—]/);
});

test('learning paths stays navigable on narrow screens and uses a neutral root', () => {
  assert.match(learningPaths, /<title>AI 工程学习路径 - AI 工程从零开始 · 简体中文版<\/title>/);
  assert.match(learningPaths, /<span class="learning-paths-eyebrow">4 条核心路径 · 6 条职业路线<\/span>/);
  assert.match(learningPaths, /<h1 id="learningPathsTitle">AI 工程学习路径<\/h1>/);
  assert.match(learningPathsCss, /@media \(max-width: 600px\)[\s\S]*?\.skills-domain-children\s*\{[\s\S]*?grid-template-columns: 1fr/);
  assert.match(learningPathsCss, /\.skills-domain-children\s*\{[\s\S]*?grid-template-columns: repeat\(4, minmax\(0, 1fr\)\);[\s\S]*?min-width: 0;/);
  assert.match(learningPathsCss, /\.skills-domain-children--five\s*\{[\s\S]*?grid-template-columns: repeat\(5, minmax\(0, 1fr\)\)/);
  assert.match(learningPathsCss, /@media \(max-width: 900px\)[\s\S]*?\.skills-domain-children--five\s*\{[\s\S]*?grid-template-columns: 1fr/);
  assert.match(learningPathsCss, /@media \(max-width: 900px\)[\s\S]*?\.skills-domain-children--five \.skills-node::before\s*\{[\s\S]*?display: block/);
  assert.match(learningPathsCss, /@media \(max-width: 600px\)[\s\S]*?\.skills-domain-children \.skills-node::before\s*\{[\s\S]*?display: block/);
  assert.match(learningPathsCss, /\.skills-domain-children:not\(\.skills-domain-children--five\) \.skills-node:nth-child\(n \+ 5\)::before\s*\{\s*display: block;\s*height: 28px;\s*\}/);
  assert.match(learningPathsCss, /@media \(max-width: 900px\)[\s\S]*?\.skills-domain-children:not\(\.skills-domain-children--five\) \.skills-node:nth-child\(n \+ 3\)::before\s*\{\s*display: block;\s*height: 28px;\s*\}/);
  assert.match(learningPathsCss, /@media \(max-width: 600px\)[\s\S]*?\.skills-domain-children:not\(\.skills-domain-children--five\) \.skills-node:nth-child\(n \+ 3\)::before\s*\{\s*height: 0;\s*\}/);
  assert.doesNotMatch(learningPathsCss, /\.skills-node:nth-child\(n \+ (?:3|5)\)::before\s*\{[^}]*display:\s*none/);
  assert.match(learningPathsCss, /\.career-guide-grid\s*\{[\s\S]*?grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(learningPathsCss, /@media \(max-width: 900px\)[\s\S]*?\.career-guide-grid\s*\{[\s\S]*?grid-template-columns: 1fr/);
  assert.match(learningPathsCss, /\.career-guide-grid p,[\s\S]*?\.career-guide-grid li\s*\{[\s\S]*?font-size: 1rem/);
  assert.doesNotMatch(learningPathsCss, /min-width: calc\(var\(--child-count\)/);
  assert.doesNotMatch(learningPaths, /class="skills-domain-scroller" tabindex=/);
  assert.match(learningPathsCss, /\.learning-paths-domain-link:focus-visible/);
  assert.match(learningPathsCss, /\.career-guide > summary:focus-visible/);
  assert.match(learningPathsCss, /\.career-guide-cta:focus-visible/);
  assert.match(learningPathsCss, /\.skills-node:focus-visible/);
  for (const filename of ['006-ai-engineering-learning-paths.svg', '006-ai-engineering-learning-paths-mobile.svg']) {
    const svg = fs.readFileSync(path.join(__dirname, 'assets', 'figures', filename), 'utf8');
    assert.match(svg, /\.root\{fill:#fafaf5;stroke:#1a1a1a;stroke-width:3\}/);
    assert.doesNotMatch(svg, /\.root\{fill:#3553ff/);
  }
});

test('placement deep links reveal and focus the test on entry and on hash changes', () => {
  assert.match(learningPaths, /href="#placementCheck"/);
  for (const hash of ['#placementCheck', '#door-new']) {
    const page = loadCareerPage(hash);
    if (hash === '#door-new') {
      assert.equal(page.placement.scrolled, 0);
      page.location.hash = '#placementCheck';
      page.listeners.window.hashchange();
    }
    assert.equal(page.documentElement.getAttribute('data-lp-door'), 'builder');
    assert.equal(page.placement.scrolled, 1);
    assert.ok(page.placement.focused);
    assert.deepEqual(page.history.calls, []);
  }
});

test('career chooser hash navigation reveals and focuses a guide', () => {
  assert.match(learningPathsJs, /function careerGuideFromHash\(hash\)/);
  assert.match(learningPathsJs, /guide\.matches\('details\.career-guide'\)/);
  assert.match(learningPathsJs, /function closeOtherCareerGuides\(activeGuide\)/);
  assert.match(learningPathsJs, /if \(guide !== activeGuide\) guide\.open = false/);
  assert.match(learningPathsJs, /guide\.open = true/);
  assert.match(learningPathsJs, /addEventListener\('hashchange'/);
  assert.match(learningPathsJs, /if \(revealCareerGuide\(hash, moveFocus\)\) return;/);
  assert.match(learningPathsJs, /prefers-reduced-motion: reduce/);
});

test('learning paths shares the site theme preference', () => {
  assert.match(learningPaths, /<script src="start-guide\.js\?v=[a-z0-9]+"><\/script>\s*<script src="learning-paths\.js\?v=[a-z0-9]+"><\/script>/);
  assert.match(learningPaths, /<link rel="stylesheet" href="learning-paths\.css\?v=[a-z0-9]+">/);
  assert.match(learningPathsJs, /localStorage\.getItem\('theme'\)/);
  assert.match(learningPathsJs, /localStorage\.setItem\('theme', theme\)/);
  assert.match(learningPathsJs, /prefers-color-scheme: dark/);
  assert.match(learningPathsJs, /addEventListener\('storage'/);
});

function loadCareerPage(initialHash) {
  const vm = require('node:vm');
  const listeners = { document: {}, window: {} };
  const attrs = el => ({
    setAttribute(name, value) { el.attributes[name] = String(value); },
    getAttribute(name) { return name in el.attributes ? el.attributes[name] : null; },
    removeAttribute(name) { delete el.attributes[name]; },
  });
  const guide = {
    id: 'career-route-ai-data-engineer',
    open: false,
    listeners: {},
    matches: selector => selector === 'details.career-guide',
    addEventListener(type, fn) { this.listeners[type] = fn; },
    querySelector: () => null,
    scrollIntoView() {},
  };
  const placement = {
    focused: false, scrolled: 0,
    querySelector() { return { focus: () => { this.focused = true; } }; },
    scrollIntoView() { this.scrolled++; },
  };
  const location = { pathname: '/learning-paths.html', search: '', hash: initialHash };
  const history = { state: null, length: 1, calls: [], replaceState(state, title, url) { this.calls.push(url); location.hash = url.includes('#') ? url.slice(url.indexOf('#')) : ''; } };
  const documentElement = { attributes: {} };
  Object.assign(documentElement, attrs(documentElement));
  const document = {
    documentElement,
    addEventListener: (type, fn) => { listeners.document[type] = fn; },
    getElementById: id => (id === guide.id ? guide : id === 'placementCheck' ? placement : null),
    querySelectorAll: selector => (selector === 'details.career-guide' ? [guide] : []),
  };
  const window = {
    location,
    history,
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame: fn => fn(),
    addEventListener: (type, fn) => { listeners.window[type] = fn; },
  };
  vm.runInContext(learningPathsJs, vm.createContext({ window, document, localStorage: { getItem: () => null, setItem() {} } }));
  listeners.document.DOMContentLoaded();
  return { guide, location, history, documentElement, placement, listeners };
}

test('opening and closing a career guide keeps the hash in step without new history entries', () => {
  const page = loadCareerPage('');
  page.guide.open = true;
  page.guide.listeners.toggle();
  assert.equal(page.location.hash, '#career-route-ai-data-engineer');
  page.guide.open = false;
  page.guide.listeners.toggle();
  assert.equal(page.location.hash, '');
  assert.deepEqual(page.history.calls, ['/learning-paths.html#career-route-ai-data-engineer', '/learning-paths.html']);
  assert.equal(page.history.length, 1);
});

test('closing a guide that is not the current hash leaves the hash alone', () => {
  const page = loadCareerPage('#overview');
  page.guide.open = false;
  page.guide.listeners.toggle();
  assert.equal(page.location.hash, '#overview');
  assert.deepEqual(page.history.calls, []);
});

test('a career route hash opens the builder door and the guide without saving the level', () => {
  const page = loadCareerPage('#career-route-ai-data-engineer');
  assert.equal(page.documentElement.getAttribute('data-lp-door'), 'builder');
  assert.equal(page.documentElement.getAttribute('data-lp-js'), '');
  assert.equal(page.guide.open, true);
});

test('hero asks one question with three door buttons built from the shared start guide', () => {
  const hero = learningPaths.slice(learningPaths.indexOf('<section class="lp-hero'), learningPaths.indexOf('<section class="lp-door-panel"'));
  assert.match(hero, /<p class="lp-question" id="lpQuestion">你从哪里起步？<\/p>/);
  assert.match(hero, /class="lp-doors" role="group" aria-labelledby="lpQuestion"/);
  const buttons = Array.from(hero.matchAll(/<button class="lp-door" type="button" data-door="([a-z]+)" aria-pressed="false" aria-controls="door-\1"><span class="lp-door-label">([^<]+)<\/span><strong class="lp-door-question">([^<]+)<\/strong><span class="lp-door-promise">([^<]+)<\/span><\/button>/g));
  assert.deepEqual(buttons.map(match => [match[1], match[2], match[3], match[4]]), startGuide.DOORS.map(door => [door.id, door.label, door.question, door.promise]));
  assert.match(hero, /<a class="lp-search" href="catalog\.html" data-cmd-palette>/);
  assert.match(hero, /<p class="lp-nojs">[^<]*<a href="catalog\.html">课程表<\/a>[^<]*<a href="prereqs\.html">路线图<\/a>/);
  assert.doesNotMatch(hero, /按知识探索|按目标探索|learning-paths-entry-nav/);
  for (const door of startGuide.DOORS) {
    assert.match(learningPaths, new RegExp(`<section class="lp-door-panel" id="door-${door.id}" data-door-panel="${door.id}"`));
  }
  assert.equal((learningPaths.match(/data-door-change/g) || []).length, 3);
  assert.match(learningPathsCss, /\[data-lp-js\] \.lp-door-panel\s*\{\s*display: none;/);
  assert.match(learningPathsCss, /\[data-lp-door="new"\] #door-new,\s*\[data-lp-door="builder"\] #door-builder,\s*\[data-lp-door="advanced"\] #door-advanced\s*\{\s*display: block;/);
});

test('door choice is applied before first paint and persisted through the shared start guide', () => {
  assert.match(learningPathsJs, /root\.setAttribute\('data-lp-js', ''\);\s*setAttr\('data-lp-door', doorFromHash\(window\.location\.hash\) \|\| savedLevel\(\)\);/);
  assert.match(learningPathsJs, /if \(!persist\) return;\s*if \(Start\) Start\.setLevel\(level\);/);
  assert.match(learningPathsJs, /if \(door && door !== level && window\.history && window\.history\.replaceState\)/);
  assert.match(learningPathsJs, /showDoor\(null, true\)/);
  assert.match(learningPathsJs, /Start\.setGoal\(goal\.id\)/);
  assert.match(learningPathsJs, /var keyboard = event\.detail === 0;/);
  assert.match(learningPathsJs, /Start\.lessonUrl\(first\.path, \{ playground: '1' \}\)/);
  const head = learningPaths.slice(0, learningPaths.indexOf('</head>'));
  assert.ok(head.indexOf('start-guide.js') < head.indexOf('learning-paths.js'), 'start guide loads before the page script');
  assert.doesNotMatch(head, /learning-paths\.js[^"]*" (?:defer|async)/);
});

test('builder door holds goals, the placement mount, and the career routes', () => {
  const builder = learningPaths.slice(learningPaths.indexOf('id="door-builder"'), learningPaths.indexOf('id="door-advanced"'));
  assert.match(builder, /data-door-render="builder"/);
  assert.match(builder, /<div id="placementCheck"><\/div>/);
  assert.match(builder, /id="career-routes"/);
  assert.match(learningPaths, /<link rel="stylesheet" href="placement\.css\?v=[a-z0-9]+">/);
  assert.match(learningPaths, /<script src="content-source\.js\?v=[a-z0-9]+"><\/script>\s*<script src="placement\.js\?v=[a-z0-9]+" defer><\/script>/);
});

test('the truth note sits under the route list as one line with the full text folded', () => {
  const source = careerSectionSource();
  assert.ok(source.indexOf('<details class="career-truth-note">') > source.indexOf('class="career-guides"'));
  assert.ok(source.indexOf('<details class="career-truth-note">') > source.lastIndexOf('data-career-guide='));
  assert.match(source, /<details class="career-truth-note">\s*<summary>[^<]{10,80}<\/summary>\s*<p>[^<]*不保证获得工作[^<]*<\/p>/);
});

test('builders can choose a focused tools and MCP goal in curriculum order', () => {
  assert.deepEqual(startGuide.GOALS.map(goal => goal.id), ['rag', 'agent', 'llm', 'production', 'tools-mcp']);
  const goal = startGuide.goalById('tools-mcp');
  assert.equal(goal.title, '用 MCP 接入工具');
  assert.equal(goal.lessons.length, 8);
  assert.equal(new Set(goal.lessons).size, goal.lessons.length);
  assert.deepEqual(goal.lessons.map(lesson => path.basename(lesson)), [
    '02-function-calling-deep-dive',
    '05-tool-schema-design',
    '06-mcp-fundamentals',
    '07-building-an-mcp-server',
    '08-building-an-mcp-client',
    '09-mcp-transports',
    '15-mcp-security-tool-poisoning',
    '16-mcp-security-oauth-2-1',
  ]);
  for (const lessonPath of goal.lessons) {
    assert.ok(lessonPath.startsWith('phases/13-tools-and-protocols/'));
  }
  assert.equal(goal.project, 'phases/19-capstone-projects/21-tool-registry-schema-validation');
  for (const lessonPath of goal.lessons.concat(goal.project)) {
    const title = learningPathsJs.match(new RegExp(`'${lessonPath}': '([^']+)'`));
    assert.ok(title, `${lessonPath} needs a title`);
    const heading = fs.readFileSync(path.join(root, lessonPath, 'docs', 'zh.md'), 'utf8').split('\n')[0];
    assert.equal(title[1], heading.replace(/^# /, ''), `${lessonPath} title must match its H1 exactly`);
  }
});

test('five goal cards use five desktop columns and stack on smaller screens', () => {
  assert.match(learningPathsCss, /\.lp-goals\s*\{[^}]*grid-template-columns: repeat\(5, minmax\(0, 1fr\)\);/);
  assert.match(learningPathsCss, /@media \(max-width: 1100px\)\s*\{\s*\.lp-goals\s*\{\s*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
  assert.match(learningPathsCss, /@media \(max-width: 600px\)[\s\S]*?\.lp-goals,\s*\.lp-links\s*\{\s*grid-template-columns: 1fr;/);
});

test('every goal lesson has a Chinese title that matches its lesson heading', () => {
  for (const goal of startGuide.GOALS) {
    for (const lessonPath of goal.lessons.concat(goal.project)) {
      const match = learningPathsJs.match(new RegExp(`'${lessonPath}': '([^']+)'`));
      assert.ok(match, `${lessonPath} has no title`);
      const heading = fs.readFileSync(path.join(root, lessonPath, 'docs', 'zh.md'), 'utf8').split('\n')[0];
      assert.ok(heading.includes(match[1]), `${match[1]} is not in ${heading}`);
    }
  }
  assert.match(learningPathsJs, /var REPO_TREE = 'https:\/\/github\.com\/fancyboi999\/ai-engineering-from-scratch-zh\/tree\/main\/'/);
  assert.match(learningPathsJs, /item\.repo \? REPO_TREE \+ item\.href : item\.href/);
  assert.doesNotMatch(learningPathsJs, /rohitg00/);
});

test('domains expand under the diagram with one start button and the rest folded', () => {
  const overview = learningPaths.slice(learningPaths.indexOf('id="overview"'), learningPaths.indexOf('</main>'));
  const starts = {
    'building-and-deploying': ['phases/11-llm-engineering/01-prompt-engineering', 'building-and-deploying-ai-applications'],
    'software-fundamentals': ['phases/00-setup-and-tooling/01-dev-environment', 'software-engineering-fundamentals'],
    'coding-agents': ['phases/14-agent-engineering/31-agent-workbench-why-models-fail', 'using-coding-agents'],
    'shaping-the-build': ['phases/14-agent-engineering/47-outcomes-before-output', 'shaping-the-build'],
  };
  for (const domain of domains) {
    assert.ok(overview.includes(`id="${domain.id}"`), `${domain.id} must live inside the overview region`);
    assert.match(overview, new RegExp(`class="learning-paths-domain-link" href="#${domain.id}" aria-controls="${domain.id}"`));
    const source = sectionSource(domain.id);
    const [lessonPath, learningPath] = starts[domain.id];
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'learning-paths', `${learningPath}.json`), 'utf8'));
    assert.equal(manifest.lessons[0].path, lessonPath);
    const heading = fs.readFileSync(path.join(root, lessonPath, 'docs', 'zh.md'), 'utf8').split('\n')[0];
    const button = source.match(/<a class="skills-domain-root-link" href="([^"]+)">从这里开始：([^<]+)<\/a>/);
    assert.ok(button, `${domain.id} needs a start button`);
    assert.equal(button[1], `/lessons/${lessonPath.replace(/^phases\//, '')}/?learningPath=${learningPath}`);
    assert.ok(heading.includes(button[2]), `${button[2]} is not the first lesson title`);
    assert.equal((source.match(/class="skills-domain-root-link"/g) || []).length, 1);
    assert.match(source, new RegExp(`<details class="skills-domain-more">\\s*<summary><span>查看全部 ${domain.children} 项能力</span></summary>`));
    assert.doesNotMatch(source, /<details class="skills-domain-more" open/);
  }
  assert.match(learningPathsCss, /\[data-lp-js\] \.skills-domain\s*\{\s*display: none;/);
  assert.match(learningPathsJs, /var DOMAINS = \['building-and-deploying', 'software-fundamentals', 'coding-agents', 'shaping-the-build'\];/);
  assert.match(learningPathsJs, /setAttr\('data-lp-domain', domainFromHash\(window\.location\.hash\)\);/);
  const main = learningPaths.slice(learningPaths.indexOf('<main'), learningPaths.indexOf('</main>'));
  assert.ok(main.lastIndexOf('<section class="lp-door-panel"') < main.indexOf('id="overview"'), 'the overview must be the last section in main');
});

test('page copy is Chinese, plain, and keeps the Chinese site links', () => {
  const visible = learningPaths.replace(/<head>[\s\S]*?<\/head>/, '').replace(/<[^>]+>/g, ' ');
  assert.doesNotMatch(visible, /[–—]/);
  assert.doesNotMatch(visible, /Where are you starting from|New to AI|Career routes|Start with:|See all \d+ capabilities/);
  assert.doesNotMatch(learningPaths, /rohitg00|aiengineeringfromscratch\.com/);
  assert.match(learningPaths, /<link rel="canonical" href="https:\/\/aieng-zh\.cn\/learning-paths\.html">/);
  assert.doesNotMatch(learningPathsCss, /transition:[^;]*\b(?:all|height|width|padding|margin|top|left)\b/);
  assert.match(learningPathsCss, /@media \(hover: hover\) and \(pointer: fine\)/);
  assert.match(learningPathsCss, /\.lp-door:active,[\s\S]*?\{\s*transform: scale\(0\.97\);/);
  assert.match(learningPathsCss, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.lp-door-panel\.lp-enter \.lp-panel-inner\s*\{\s*animation: none;/);
  assert.match(learningPathsCss, /\.lp-door:focus-visible/);
  const hoverOutside = learningPathsCss.replace(/@media \(hover: hover\) and \(pointer: fine\) \{[\s\S]*?\n\}\n/, '');
  assert.doesNotMatch(hoverOutside, /\.lp-[a-z-]+:hover/);
});

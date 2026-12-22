#!/usr/bin/env node

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { HEADER_ASSET_VERSION } = require('../lib/site-navigation');
const { lessonFacts } = require('../lib/lesson-document');

const {
  FIGURE_PROVIDER_ORDER,
  buildSeoManifests,
  buildFigureProviderManifest,
  discoverFigureProviderOrder,
  discoverUsedFigureIds,
  discoverArtifacts,
  lessonDirectoryEntries,
  lessonDocumentSeo,
  parseLearningPaths,
  parseCertifications,
  parseReadme,
  parseRoadmap,
  renderCatalogDiscovery,
  renderCertificationDiscovery,
  serializeFigureProviderManifest,
  sharedScriptVersion,
  versionBuiltPages,
} = require('./build.js');
const {
  learningPathDestination,
  rebuildIndex,
  resultIndexForEnter,
  search,
} = require('./cmdpalette.js');

function loadContentSource(options = {}) {
  const context = {
    URL,
    window: {
      __AIFS_SOURCE: options.source,
      __AIFS_REF: options.ref,
      location: {
        hostname: options.hostname || 'localhost',
        pathname: options.pathname || '/site/lesson.html',
        href: 'http://localhost' + (options.pathname || '/site/lesson.html'),
      },
    },
  };
  vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, 'content-source.js'), 'utf8'),
    context
  );
  return context.window.AIFSContentSource;
}

function createMcpTestDom() {
  const ids = new Map();

  class TestNode {
    constructor(tagName, text = '') {
      this.nodeType = tagName ? 1 : 3;
      this.tagName = tagName ? tagName.toUpperCase() : '';
      this.parentNode = null;
      this.childNodes = [];
      this.attributes = new Map();
      this.listeners = new Map();
      this.className = '';
      this._id = '';
      this._text = String(text);
      this._innerHtml = '';
    }

    get children() {
      return this.childNodes.filter(child => child.nodeType === 1);
    }

    get firstChild() {
      return this.childNodes[0] || null;
    }

    get id() {
      return this._id;
    }

    set id(value) {
      if (this._id && ids.get(this._id) === this) ids.delete(this._id);
      this._id = String(value || '');
      if (this._id) ids.set(this._id, this);
    }

    get textContent() {
      if (this.nodeType === 3) return this._text;
      return this._text + this.childNodes.map(child => child.textContent).join('');
    }

    set textContent(value) {
      this.childNodes.forEach(child => { child.parentNode = null; });
      this.childNodes = [];
      this._text = String(value ?? '');
      this._innerHtml = '';
    }

    get innerHTML() {
      return this._innerHtml || this.textContent;
    }

    set innerHTML(value) {
      this.childNodes.forEach(child => { child.parentNode = null; });
      this.childNodes = [];
      this._text = '';
      this._innerHtml = String(value ?? '');
    }

    setAttribute(name, value) {
      const normalized = String(value);
      if (name === 'id') this.id = normalized;
      else if (name === 'class') this.className = normalized;
      else this.attributes.set(name, normalized);
    }

    getAttribute(name) {
      if (name === 'id') return this.id || null;
      if (name === 'class') return this.className || null;
      return this.attributes.has(name) ? this.attributes.get(name) : null;
    }

    hasAttribute(name) {
      return this.getAttribute(name) !== null;
    }

    appendChild(child) {
      if (child.parentNode) child.parentNode.removeChild(child);
      this._text = '';
      this._innerHtml = '';
      this.childNodes.push(child);
      child.parentNode = this;
      return child;
    }

    removeChild(child) {
      const index = this.childNodes.indexOf(child);
      if (index < 0) throw new Error('Cannot remove a node that is not a child');
      this.childNodes.splice(index, 1);
      child.parentNode = null;
      return child;
    }

    addEventListener(type, listener) {
      const listeners = this.listeners.get(type) || [];
      listeners.push(listener);
      this.listeners.set(type, listeners);
    }

    dispatchEvent(event) {
      const normalized = typeof event === 'string' ? { type: event } : event;
      if (!normalized.target) normalized.target = this;
      for (const listener of this.listeners.get(normalized.type) || []) listener.call(this, normalized);
      return true;
    }

    click() {
      this.dispatchEvent({ type: 'click', target: this });
    }
  }

  const document = {
    createElement(tagName) {
      return new TestNode(tagName);
    },
    createTextNode(text) {
      return new TestNode('', text);
    },
    getElementById(id) {
      return ids.get(id) || null;
    },
  };
  document.head = document.createElement('head');

  function el(tag, attrs, kids) {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(attrs || {})) {
      if (name === 'class') node.className = value;
      else if (name === 'html') node.innerHTML = value;
      else node.setAttribute(name, value);
    }
    for (const child of kids || []) {
      node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    }
    return node;
  }

  function findAll(root, predicate) {
    const matches = [];
    function visit(node) {
      if (predicate(node)) matches.push(node);
      node.childNodes.forEach(visit);
    }
    visit(root);
    return matches;
  }

  return { document, el, findAll };
}

test('课程元数据只在引言中生效，兼容中英文标点且不吞掉正文首段', () => {
  const { parseMd } = require('./md-render');
  const html = parseMd('# 标题\n\n> 题记\n\n**类型：** Learn\n**语言**: Python\n\n## 实验\n**警告：** 不要跳过验证');
  assert.doesNotMatch(parseMd('### 步骤\n**指标**：内容'), /lesson-meta-tag/);
  assert.doesNotMatch(parseMd('**配置基准**：仅正文', { lessonIntro: false }), /lesson-meta-tag/);
  assert.equal((html.match(/lesson-meta-tag/g) || []).length, 2);
  assert.match(html, /<strong>类型：<\/strong> Learn/);
  assert.match(html, /<p class="drop-cap"><strong>警告：<\/strong> 不要跳过验证<\/p>/);
});

test('行内代码按成对的反引号数量匹配，内容可以包含反引号', () => {
  const { parseMd } = require('./md-render');
  assert.match(parseMd('按 `` Ctrl+` `` 切换终端'), /按 <code>Ctrl\+`<\/code> 切换终端/);
  assert.match(parseMd('发送 `{"content": "```json"}`，继续'), /发送 <code>[^<]*```json[^<]*<\/code>，继续/);
  assert.match(parseMd('围栏 ```` ```request ```` 结束'), /围栏 <code>```request<\/code> 结束/);
  assert.match(parseMd('用 `a` 和 `b`'), /<code>a<\/code> 和 <code>b<\/code>/);
});

function loadMcpLabLogic() {
  const file = path.join(__dirname, 'figures-mcp.js');
  const source = fs.readFileSync(file, 'utf8');
  const registrationMarker = '\n  LF.register({';
  assert.ok(source.includes(registrationMarker), 'MCP lab registration marker is missing');
  const testExport = `
  window.__MCP_LAB_TEST_API = {
    contractScenarios: contractScenarios,
    transportScenarios: transportScenarios,
    requestScenarios: requestScenarios,
    dispatchScenarios: dispatchScenarios,
    conformanceScenarios: conformanceScenarios,
    reliabilityScenarios: reliabilityScenarios,
    admissionScenarios: admissionScenarios,
    primitiveScenarios: primitiveScenarios,
    retryScenarios: retryScenarios,
    driftScenarios: driftScenarios,
    mergeScenarios: mergeScenarios,
    boundaryScenarios: boundaryScenarios,
    taskScenarios: taskScenarios,
    appScenarios: appScenarios,
    poisonScenarios: poisonScenarios,
    oauthScenarios: oauthScenarios,
    jwksScenarios: jwksScenarios,
    evaluateContract: evaluateContract,
    evaluateTransport: evaluateTransport,
    evaluateRequestScenario: evaluateRequestScenario,
    evaluateDispatch: evaluateDispatch,
    evaluateConformance: evaluateConformance,
    evaluateReliability: evaluateReliability,
    evaluateAdmission: evaluateAdmission,
    evaluatePrimitive: evaluatePrimitive,
    evaluateRetry: evaluateRetry,
    evaluateDrift: evaluateDrift,
    evaluateMerge: evaluateMerge,
    evaluateBoundary: evaluateBoundary,
    evaluateTask: evaluateTask,
    evaluateApp: evaluateApp,
    evaluatePoison: evaluatePoison,
    evaluateOAuth: evaluateOAuth,
    evaluateJwks: evaluateJwks
  };
`;
  const dom = createMcpTestDom();
  const registrations = {};
  const context = {
    window: {
      LF: {
        el: dom.el,
        register(entries) {
          Object.assign(registrations, entries);
        },
      },
    },
    document: dom.document,
  };
  vm.runInNewContext(
    source.replace(registrationMarker, testExport + registrationMarker),
    context,
    { filename: file }
  );
  return {
    ...context.window.__MCP_LAB_TEST_API,
    registeredFigureIds: Object.keys(registrations).sort(),
    document: dom.document,
    renderFigure(id) {
      const host = dom.document.createElement('div');
      assert.equal(typeof registrations[id], 'function', `missing renderer for ${id}`);
      registrations[id](host);
      return host;
    },
    findAll: dom.findAll,
  };
}

function plainMcpValue(value) {
  return JSON.parse(JSON.stringify(value));
}

function loadProgressRuntime(seed = {}) {
  const storage = new Map(Object.entries(seed));
  const localStorage = {
    getItem(key) { return storage.has(key) ? storage.get(key) : null; },
    setItem(key, value) { storage.set(key, String(value)); },
    removeItem(key) { storage.delete(key); },
  };
  const context = {
    localStorage,
    window: { addEventListener() {} },
  };
  vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, 'progress.js'), 'utf8'),
    context,
    { filename: path.join(__dirname, 'progress.js') }
  );
  return { api: context.window.AIFSProgress, storage };
}

function loadFigureRuntime({ reducedMotion = false, runtimeConsole = console } = {}) {
  let nextFrame = 0;
  let cancelledFrames = 0;
  const scheduledFrames = new Map();
  const windowListeners = {};

  function element(tagName) {
    const listeners = {};
    const node = {
      tagName,
      id: '',
      className: '',
      textContent: '',
      disabled: false,
      hidden: false,
      dataset: {},
      style: {},
      attributes: {},
      children: [],
      parentNode: null,
      setAttribute(name, value) {
        this.attributes[name] = String(value);
        if (name === 'id') this.id = String(value);
        if (name === 'class') this.className = String(value);
      },
      getAttribute(name) { return this.attributes[name] || null; },
      removeAttribute(name) { delete this.attributes[name]; },
      appendChild(child) {
        child.parentNode = this;
        this.children.push(child);
        return child;
      },
      insertBefore(child, before) {
        child.parentNode = this;
        const index = before ? this.children.indexOf(before) : -1;
        if (index >= 0) this.children.splice(index, 0, child);
        else this.children.push(child);
        return child;
      },
      removeChild(child) {
        const index = this.children.indexOf(child);
        if (index >= 0) this.children.splice(index, 1);
        child.parentNode = null;
        return child;
      },
      addEventListener(type, handler) { listeners[type] = handler; },
      removeEventListener(type) { delete listeners[type]; },
      click() { if (listeners.click) listeners.click({ target: this }); },
      dispatchEvent(event) { if (listeners[event.type]) listeners[event.type]({ ...event, target: this }); },
      querySelector() { return null; },
      querySelectorAll() { return []; },
    };
    Object.defineProperty(node, 'firstChild', {
      get() { return this.children.length ? this.children[0] : null; },
    });
    node.classList = {
      add(name) {
        const names = new Set(node.className.split(/\s+/).filter(Boolean));
        names.add(name);
        node.className = [...names].join(' ');
      },
      remove(name) {
        node.className = node.className.split(/\s+/).filter(value => value && value !== name).join(' ');
      },
      contains(name) { return node.className.split(/\s+/).includes(name); },
      toggle(name, force) {
        if (force) this.add(name);
        else this.remove(name);
      },
    };
    return node;
  }

  const head = element('head');
  const document = {
    hidden: false,
    head,
    createElement: element,
    createElementNS(_namespace, tagName) { return element(tagName); },
    createTextNode(text) { return { textContent: String(text), parentNode: null }; },
    getElementById(id) { return head.children.find(child => child.id === id) || null; },
    addEventListener() {},
    removeEventListener() {},
  };
  const window = {
    document,
    matchMedia() { return { matches: reducedMotion }; },
    requestAnimationFrame(callback) {
      const id = ++nextFrame;
      scheduledFrames.set(id, callback);
      return id;
    },
    cancelAnimationFrame(id) {
      if (scheduledFrames.delete(id)) cancelledFrames++;
    },
    addEventListener(type, handler) { windowListeners[type] = handler; },
    removeEventListener(type) { delete windowListeners[type]; },
  };
  const context = {
    console: runtimeConsole,
    document,
    performance: { now() { return 0; } },
    window,
  };
  vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, 'lesson-figures.js'), 'utf8'),
    context,
    { filename: path.join(__dirname, 'lesson-figures.js') }
  );
  return {
    window,
    element,
    scheduledFrames,
    dispatchWindow(type) { if (windowListeners[type]) windowListeners[type](); },
    cancelledFrames() { return cancelledFrames; },
  };
}

function loadLearningPathProgressRuntime(storage) {
  const lessonHtml = fs.readFileSync(path.join(__dirname, 'lesson.html'), 'utf8');
  const match = lessonHtml.match(/<script id="learningPathProgressRuntime">([\s\S]*?)<\/script>/);
  assert.ok(match, 'lesson reader is missing the learning-path progress runtime');
  const context = { window: { localStorage: storage } };
  vm.runInNewContext(match[1], context, { filename: 'lesson.html#learningPathProgressRuntime' });
  return context.window.AIFSLearningPathProgress;
}

function createMemoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
    removeItem(key) {
      values.delete(key);
    },
    value(key) {
      return values.get(key);
    },
  };
}

function writeMarkdown(file, { name, description, version }) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, [
    '---',
    `name: ${name}`,
    `description: ${description}`,
    `version: ${version}`,
    'license: MIT',
    'tags: [skills, testing]',
    '---',
    '',
    `# ${name}`,
    '',
  ].join('\n'));
}

test('shared script cache keys follow file content and ignore the build timestamp', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aieng-script-version-'));
  const file = path.join(dir, 'data.js');
  const body = 'const PHASES = [];\n';
  fs.writeFileSync(file, '// Auto-generated\n// Last built: 2026-01-01T00:00:00.000Z\n' + body);
  const first = sharedScriptVersion('data.js', dir);
  assert.match(first, /^[0-9a-f]{12}$/);
  fs.writeFileSync(file, '// Auto-generated\n// Last built: 2026-02-02T00:00:00.000Z\n' + body);
  fs.utimesSync(file, new Date(), new Date(Date.now() + 5000));
  assert.equal(sharedScriptVersion('data.js', dir), first, 'a rebuild with the same content keeps the key');
  fs.writeFileSync(file, '// Auto-generated\n// Last built: 2026-02-02T00:00:00.000Z\nconst PHASES = [1];\n');
  fs.utimesSync(file, new Date(), new Date(Date.now() + 10000));
  assert.notEqual(sharedScriptVersion('data.js', dir), first, 'changed content must change the key');
  for (const page of ['index.html', 'catalog.html', 'lesson.html']) {
    const source = fs.readFileSync(path.join(__dirname, page), 'utf8');
    assert.ok(source.includes('src="data.js?v=' + sharedScriptVersion('data.js') + '"'), `${page} must load the current data.js`);
  }

  const projectsFile = path.join(dir, 'projects-data.js');
  const projectsBody = '  "projects": []\n};\n';
  fs.writeFileSync(projectsFile, 'window.AIFS_PROJECTS = {\n  "generated": "2026-01-01",\n' + projectsBody);
  const projectsFirst = sharedScriptVersion('projects-data.js', dir);
  assert.match(projectsFirst, /^[0-9a-f]{12}$/);
  fs.writeFileSync(projectsFile, 'window.AIFS_PROJECTS = {\n  "generated": "2026-02-02",\n' + projectsBody);
  fs.utimesSync(projectsFile, new Date(), new Date(Date.now() + 5000));
  assert.equal(sharedScriptVersion('projects-data.js', dir), projectsFirst, 'a rebuild on another date keeps the projects-data.js key');
  fs.writeFileSync(projectsFile, 'window.AIFS_PROJECTS = {\n  "generated": "2026-02-02",\n  "projects": [{"id": "demo"}]\n};\n');
  fs.utimesSync(projectsFile, new Date(), new Date(Date.now() + 10000));
  assert.notEqual(sharedScriptVersion('projects-data.js', dir), projectsFirst, 'changed projects content must change the key');
  for (const page of ['project.html', 'projects.html']) {
    const source = fs.readFileSync(path.join(__dirname, page), 'utf8');
    assert.ok(source.includes('src="projects-data.js?v=' + sharedScriptVersion('projects-data.js') + '"'), `${page} must load the current projects-data.js`);
  }
});

test('built pages, nested manual sections and the lesson loader carry content cache keys', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aieng-built-pages-'));
  const lesson = path.join(dir, 'lesson.html');
  const section = path.join(dir, 'manual', 'manual-demo', 'intro.html');
  fs.writeFileSync(path.join(dir, 'data.js'), '// Last built: 2026-01-01T00:00:00.000Z\nconst PHASES = [];\n');
  fs.writeFileSync(path.join(dir, 'certification-catalog.js'), 'window.CERTS = [];\n');
  fs.writeFileSync(lesson, "<script>script.src = 'certification-catalog.js?v=20260831a';</script>\n<script src=\"data.js\"></script>\n");
  fs.mkdirSync(path.dirname(section), { recursive: true });
  fs.writeFileSync(section, '<script src="/data.js"></script>\n');

  versionBuiltPages(dir);
  const certKey = sharedScriptVersion('certification-catalog.js', dir);
  const dataKey = sharedScriptVersion('data.js', dir);
  assert.ok(fs.readFileSync(lesson, 'utf8').includes(`script.src = 'certification-catalog.js?v=${certKey}'`), 'the on-demand loader must use the content key');
  assert.ok(fs.readFileSync(section, 'utf8').includes(`<script src="/data.js?v=${dataKey}">`), 'nested manual sections must use the content key');

  const snapshot = [lesson, section].map(file => fs.readFileSync(file, 'utf8'));
  versionBuiltPages(dir);
  assert.deepEqual([lesson, section].map(file => fs.readFileSync(file, 'utf8')), snapshot, 'a second pass must not change the pages');

  fs.writeFileSync(path.join(dir, 'certification-catalog.js'), 'window.CERTS = [1];\n');
  fs.utimesSync(path.join(dir, 'certification-catalog.js'), new Date(), new Date(Date.now() + 5000));
  versionBuiltPages(dir);
  assert.notEqual(sharedScriptVersion('certification-catalog.js', dir), certKey);
  assert.ok(fs.readFileSync(lesson, 'utf8').includes(`certification-catalog.js?v=${sharedScriptVersion('certification-catalog.js', dir)}'`), 'changed content must change the loader key');
});

test('prerendered supplemental lessons request an existing site-root bundle only in track context', async () => {
  const route = '/lessons/11-llm-engineering/14-model-context-protocol/';
  const html = fs.readFileSync(path.join(__dirname, route, 'index.html'), 'utf8');
  const loader = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g), match => match[1])
    .find(source => source.includes('window.__AIFS_CERTIFICATION_DATA_READY ='));
  assert.ok(loader, 'built lesson must contain the conditional loader');
  for (const [entry, search, prefix] of [
    [route, '', ''], [route, '?fromTrack=google-paa', ''], [route, '?track=google-paa', ''],
    ['/site/lesson.html', '?path=certifications/google/lessons/31-cloud-run-deployment', '/site'],
  ]) {
    const requests = [];
    const location = new URL(entry + search, 'https://aieng-zh.cn');
    const document = {
      createElement: tag => { assert.equal(tag, 'script'); return {}; },
      head: { appendChild: script => { requests.push(new URL(script.src, location).pathname); script.onload(); } },
    };
    const window = { location };
    const loads = [];
    vm.runInNewContext(loader, { window, document, URLSearchParams, CERTIFICATIONS: { loadLesson: path => loads.push(path) } });
    await window.__AIFS_CERTIFICATION_DATA_READY;
    assert.deepEqual(loads, entry === route ? [] : [location.searchParams.get('path')]);
    assert.equal(requests.length, search ? 1 : 0);
    for (const request of requests) {
      assert.equal(request, prefix + '/certification-catalog.js');
      assert.ok(fs.existsSync(path.join(__dirname, request.slice(prefix.length))), request);
    }
  }
});

test('generated manual sections and the lesson reader load the current data bundles', () => {
  const lessonHtml = fs.readFileSync(path.join(__dirname, 'lesson.html'), 'utf8');
  assert.ok(lessonHtml.includes(`var src = '/certification-catalog.js?v=${sharedScriptVersion('certification-catalog.js')}'`));
  const sectionRoot = path.join(__dirname, 'manual');
  if (!fs.existsSync(sectionRoot)) return;
  const pages = fs.readdirSync(sectionRoot, { recursive: true }).filter(name => name.endsWith('.html'));
  assert.ok(pages.length > 0);
  const expected = `src="/data.js?v=${sharedScriptVersion('data.js')}"`;
  for (const page of pages) assert.ok(fs.readFileSync(path.join(sectionRoot, page), 'utf8').includes(expected), `manual/${page} must load the current data.js`);
});

test('shared site asset families use the expected cache keys on every page', () => {
  const release = '20261222a';
  const styleRelease = HEADER_ASSET_VERSION;
  const navigationRelease = HEADER_ASSET_VERSION;
  assert.match(navigationRelease, /^\d{8}[a-z]$/);
  const narrationRelease = '20261021a';
  const roadmapRelease = '20261215a';
  const pages = [
    'about.html',
    'assessment.html',
    'catalog.html',
    'certification.html',
    'certifications.html',
    'glossary.html',
    'index.html',
    'lesson.html',
    'prereqs.html',
  ];
  const sourceFor = page => fs.readFileSync(path.join(__dirname, page), 'utf8');
  const versionFor = (source, asset) => {
    const escaped = asset.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = source.match(new RegExp(`${escaped}\\?v=([a-z0-9.-]+)`, 'i'));
    assert.ok(match, `${asset} is missing a cache key`);
    return match[1];
  };

  for (const page of pages) {
    const source = sourceFor(page);
    assert.equal(versionFor(source, 'style.css'), styleRelease, `${page} has stale style.css`);
    for (const asset of ['learning-paths.css', 'roadmap.css', 'intelligence-check.css', 'certifications.css']) {
      if (source.includes(asset + '?v=')) assert.equal(versionFor(source, asset), release, `${page} has stale ${asset}`);
    }
    assert.equal(versionFor(source, 'progress.js'), sharedScriptVersion('progress.js'), `${page} has stale progress.js`);
    assert.equal(versionFor(source, 'header.js'), navigationRelease, `${page} has stale header.js`);
    assert.equal(versionFor(source, 'cmdpalette.js'), sharedScriptVersion('cmdpalette.js'), `${page} has stale cmdpalette.js`);
    if (source.includes('src="certifications.js')) assert.equal(versionFor(source, 'certifications.js'), sharedScriptVersion('certifications.js'), `${page} has stale certifications.js`);
  }

  assert.equal(versionFor(sourceFor('index.html'), 'app.js'), sharedScriptVersion('app.js'));
  assert.equal(versionFor(sourceFor('prereqs.html'), 'roadmap.css'), release);
  assert.equal(versionFor(sourceFor('prereqs.html'), 'roadmap.js'), roadmapRelease);
  assert.equal(versionFor(sourceFor('developer.html'), 'header.js'), navigationRelease);
  assert.match(
    fs.readFileSync(path.join(__dirname, 'header.js'), 'utf8'),
    new RegExp(`NARRATION_VERSION = '${narrationRelease}'`)
  );
});

test('every public HTML page shares the real favicon assets', () => {
  const faviconRelease = '20260831a';
  const pages = fs.readdirSync(__dirname)
    .filter(name => name.endsWith('.html') && !/^(?:google[a-z0-9]+|baidu_verify_[A-Za-z0-9_-]+)\.html$/i.test(name))
    .sort();
  const svg = fs.readFileSync(path.join(__dirname, 'favicon.svg'), 'utf8');
  const ico = fs.readFileSync(path.join(__dirname, 'favicon.ico'));

  assert.ok(pages.length >= 14);
  assert.match(svg, /viewBox="0 0 32 32"/);
  assert.match(svg, />AI<\/text>/);
  assert.deepEqual(Array.from(ico.subarray(0, 4)), [0, 0, 1, 0]);
  assert.ok(ico.length > 100, 'favicon.ico is unexpectedly empty');

  for (const page of pages) {
    const source = fs.readFileSync(path.join(__dirname, page), 'utf8');
    assert.equal(
      (source.match(new RegExp(`<link rel="icon" href="/favicon\\.ico\\?v=${faviconRelease}" sizes="32x32">`, 'g')) || []).length,
      1,
      `${page} must reference /favicon.ico exactly once`
    );
    assert.equal(
      (source.match(new RegExp(`<link rel="icon" href="/favicon\\.svg\\?v=${faviconRelease}" type="image/svg\\+xml">`, 'g')) || []).length,
      1,
      `${page} must reference /favicon.svg exactly once`
    );
    assert.doesNotMatch(source, /<link rel="icon"[^>]+data:image\//, `${page} still embeds a favicon data URI`);
  }

  for (const [page, marker] of [
    ['lesson.html', 'AIFS:LESSON-SEO:START'],
    ['certification.html', 'AIFS:CERTIFICATION-SEO:START'],
  ]) {
    const source = fs.readFileSync(path.join(__dirname, page), 'utf8');
    assert.ok(source.indexOf('/favicon.ico') < source.indexOf(marker), `${page} favicon must survive SEO replacement`);
  }
});

test('build-time SEO manifests cover every readable lesson and expose canonical no-JavaScript discovery links', () => {
  const root = path.resolve(__dirname, '..');
  const roadmap = parseRoadmap(fs.readFileSync(path.join(root, 'ROADMAP.md'), 'utf8'));
  const phases = parseReadme(fs.readFileSync(path.join(root, 'README.md'), 'utf8'), roadmap);
  const learningPaths = parseLearningPaths(root, phases);
  const certifications = parseCertifications();
  const { lessonManifest, certificationManifest } = buildSeoManifests(phases, certifications, learningPaths);
  const expectedCoursePaths = phases.flatMap(phase => phase.lessons.map(lesson => {
    const match = lesson.url && lesson.url.match(/(phases\/[^/?#]+\/[^/?#]+)/);
    if (!match || !fs.existsSync(path.join(root, match[1], 'docs', 'zh.md'))) return null;
    return match[1];
  }).filter(Boolean));
  const expectedCertificationPaths = Object.keys(certifications.lessonsByPath);
  const expectedPaths = expectedCoursePaths.concat(expectedCertificationPaths).sort();

  assert.equal(lessonManifest.version, 1);
  assert.deepEqual(
    lessonManifest.certificationTrackIds,
    certifications.tracks.map(track => track.id).sort()
  );
  assert.deepEqual(Object.keys(lessonManifest.lessons).sort(), expectedPaths);
  assert.equal(certificationManifest.version, 1);
  assert.equal(Object.keys(certificationManifest.tracks).length, certifications.tracks.length);

  function inspectKeys(value) {
    if (!value || typeof value !== 'object') return;
    for (const [key, child] of Object.entries(value)) {
      assert.ok(!['quiz', 'questions', 'correct', 'options', 'answerKey'].includes(key), `SEO manifest leaked ${key}`);
      inspectKeys(child);
    }
  }
  inspectKeys(lessonManifest);

  const lessonEntries = Object.values(lessonManifest.lessons);
  assert.equal(new Set(lessonEntries.map(entry => entry.seoTitle)).size, lessonEntries.length);
  const visionTransformerEntries = [
    lessonManifest.lessons['phases/04-computer-vision/14-vision-transformers'],
    lessonManifest.lessons['phases/07-transformers-deep-dive/09-vision-transformers'],
  ];
  assert.ok(visionTransformerEntries.every(Boolean));
  assert.equal(new Set(visionTransformerEntries.map(entry => entry.seoTitle)).size, 2);

  const expectedLearningPathIds = new Map();
  for (const learningPath of learningPaths) {
    for (const lesson of learningPath.lessons.concat(learningPath.optionalLessons)) {
      const ids = expectedLearningPathIds.get(lesson.path) || [];
      ids.push(learningPath.id);
      expectedLearningPathIds.set(lesson.path, ids);
    }
  }
  // Cross-track supplements may originate in either a deep dive or a
  // remediation reference. Same-track certification lessons use track only.
  const expectedFromTrackIds = new Map();
  for (const track of certifications.tracks) {
    const pathOf = ref => typeof ref === 'string' ? ref : ref?.path;
    const enrolled = track.lessons.map(pathOf);
    const references = (track.assessments || []).flatMap(meta =>
      (certifications.assessmentsById[meta.id]?.questions || []).flatMap(question => question.references || [])
    );
    const supplemental = [...(track.deepDives || []), ...references].map(pathOf);
    for (const lessonPath of new Set([...enrolled, ...supplemental])) {
      if (!Object.hasOwn(lessonManifest.lessons, lessonPath)) continue;
      if (lessonPath.startsWith('certifications/') && enrolled.includes(lessonPath)) continue;
      const ids = expectedFromTrackIds.get(lessonPath) || [];
      ids.push(track.id);
      expectedFromTrackIds.set(lessonPath, ids);
    }
  }
  const supplement = lessonManifest.lessons['certifications/google/lessons/31-use-case-and-workflow-prioritization'];
  assert.ok(supplement.fromTrackIds.includes('aws-aib-c01'));
  assert.ok(!supplement.fromTrackIds.includes('google-gai-l'));

  for (const [lessonPath, entry] of Object.entries(lessonManifest.lessons)) {
    assert.equal(entry.path, lessonPath);
    const expectedKeys = ['path', 'title', 'seoTitle', 'description', 'excerpt'];
    for (const optional of ['learningResourceType', 'timeRequired', 'teaches']) if (optional in entry) expectedKeys.push(optional);
    if ('timeRequired' in entry) assert.match(entry.timeRequired, /^PT(?=\d)(?:\d{1,3}H)?(?:\d{1,4}M)?$/);
    if ('teaches' in entry) assert.ok(entry.teaches.length >= 1 && entry.teaches.length <= 8 && entry.teaches.every(item => item && item.length <= 200));
    expectedKeys.push('context', 'previous', 'next');
    // 清单里的课程事实必须与课程文件逐项一致（含「不该有」的情形）。
    const facts = lessonFacts(fs.readFileSync(path.join(__dirname, '..', lessonPath, 'docs', 'zh.md'), 'utf8'));
    for (const optional of ['learningResourceType', 'timeRequired', 'teaches']) assert.deepEqual(entry[optional], facts[optional], `${lessonPath} ${optional}`);
    if (entry.context.kind === 'certification') expectedKeys.push('navigationByTrack');
    expectedKeys.push('learningPathIds');
    expectedKeys.push('fromTrackIds');
    expectedKeys.push('sourceUrl', 'canonicalUrl');
    if ('dateModified' in entry) {
      assert.match(entry.dateModified, /^\d{4}-\d{2}-\d{2}$/);
      expectedKeys.push('dateModified');
    }
    assert.deepEqual(
      Object.keys(entry),
      expectedKeys
    );
    assert.ok(entry.title && entry.seoTitle && entry.description && entry.excerpt);
    assert.ok(entry.seoTitle.length <= 60);
    assert.ok(entry.description.length <= 160);
    assert.ok(entry.excerpt.split(/\s+/).length <= 220);
    if (entry.context.kind === 'course') {
      assert.match(entry.canonicalUrl, /^https:\/\/aieng-zh\.cn\/lessons\//);
      assert.doesNotMatch(entry.canonicalUrl, /[?&](?:track|learningPath)=/);
    } else {
      assert.match(entry.canonicalUrl, /^https:\/\/aieng-zh\.cn\/lesson\?path=/);
    }
    assert.match(entry.sourceUrl, /^https:\/\/github\.com\/fancyboi999\/ai-engineering-from-scratch-zh\//);
    assert.ok(['course', 'certification'].includes(entry.context.kind));
    assert.deepEqual(entry.learningPathIds, (expectedLearningPathIds.get(lessonPath) || []).sort());
    assert.deepEqual(entry.fromTrackIds, (expectedFromTrackIds.get(lessonPath) || []).sort());
    for (const neighbor of [entry.previous, entry.next]) {
      if (!neighbor) continue;
      assert.deepEqual(Object.keys(neighbor), ['path', 'title', 'canonicalUrl']);
      assert.equal(neighbor.canonicalUrl, lessonManifest.lessons[neighbor.path].canonicalUrl);
    }
    if (entry.context.kind === 'certification') {
      assert.deepEqual(
        Object.keys(entry.navigationByTrack).sort(),
        [...new Set(entry.context.trackIds)].sort()
      );
      for (const navigation of Object.values(entry.navigationByTrack)) {
        for (const neighbor of [navigation.previous, navigation.next]) {
          if (!neighbor) continue;
          assert.deepEqual(Object.keys(neighbor), ['path', 'title', 'canonicalUrl']);
          assert.equal(neighbor.canonicalUrl, lessonManifest.lessons[neighbor.path].canonicalUrl);
        }
      }
    }
  }

  const trackEntries = Object.values(certificationManifest.tracks);
  for (const field of ['title', 'description', 'excerpt', 'canonicalUrl']) {
    assert.equal(new Set(trackEntries.map(track => track[field])).size, trackEntries.length, `track ${field} values are not unique`);
  }
  for (const track of trackEntries) {
    assert.ok(track.seoTitle.length <= 60);
    assert.ok(track.description.length <= 160);
    assert.ok(track.excerpt.split(/\s+/).length <= 220);
    assert.match(track.canonicalUrl, /^https:\/\/aieng-zh\.cn\/certification\?id=/);
    assert.doesNotMatch(track.canonicalUrl, /certification\.html/);
    assert.ok(track.lessons.length > 0);
    for (const lesson of track.lessons) {
      assert.equal(lesson.canonicalUrl, lessonManifest.lessons[lesson.path].canonicalUrl);
    }
  }

  const catalogDiscovery = renderCatalogDiscovery(phases, lessonManifest);
  const certificationDiscovery = renderCertificationDiscovery(certifications, certificationManifest);
  assert.equal((catalogDiscovery.match(/href="\/lessons\//g) || []).length, expectedCoursePaths.length);
  assert.equal((certificationDiscovery.match(/href="certification\?id=/g) || []).length, certifications.tracks.length);
  assert.ok((certificationDiscovery.match(/href="\/lesson\?path=/g) || []).length >= expectedCertificationPaths.length);
  assert.doesNotMatch(catalogDiscovery, /lesson\.html\?/);
  assert.doesNotMatch(catalogDiscovery, /<td>(?:Build|Learn|Capstone|Reference|complete|in-progress|planned)<\/td>/, 'no-JavaScript discovery displays Chinese labels rather than internal enums');

  for (const file of ['index.html', 'prereqs.html']) {
    const source = fs.readFileSync(path.join(__dirname, file), 'utf8');
    const description = source.match(/<meta name="description" content="([^"]+)">/);
    assert.ok(description, `${file} lacks a meta description`);
    assert.ok(description[1].length <= 160, `${file} meta description exceeds 160 characters`);
  }

  const longDocument = lessonDocumentSeo(
    '# A Deliberately Long Lesson Title for Search Metadata Validation\n\n' +
    '> A compact hook that needs supporting prose before it can describe the lesson well.\n\n' +
    '## The mechanism\n\n' +
    Array.from({ length: 260 }, (_, index) => `evidence${index + 1}`).join(' '),
    'Fallback title'
  );
  assert.ok(longDocument.seoTitle.length <= 60);
  assert.ok(longDocument.description.length >= 120 && longDocument.description.length <= 160);
  assert.ok(longDocument.sourceWordCount >= 180);
  assert.ok(longDocument.excerpt.split(/\s+/).length >= 180);
  assert.ok(longDocument.excerpt.split(/\s+/).length <= 220);
});

test('site discovery emits one bundle linked to SKILL.md and preserves flat records', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aiefs-site-artifacts-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const outputs = path.join(root, 'phases', '14-agent-engineering', '22-skill-runtime', 'outputs');
  const flat = path.join(outputs, 'skill-flat-reviewer.md');
  writeMarkdown(flat, {
    name: 'flat-reviewer',
    description: 'Review a flat artifact.',
    version: '1.0.0',
  });
  const bundle = path.join(outputs, 'release-gate');
  writeMarkdown(path.join(bundle, 'SKILL.md'), {
    name: 'release-gate',
    description: 'Gate a release.',
    version: '2.1.0',
  });
  writeMarkdown(path.join(bundle, 'references', 'guide.md'), {
    name: 'nested-guide',
    description: 'Not a second artifact.',
    version: '1.0.0',
  });
  fs.mkdirSync(path.join(bundle, 'scripts'));
  fs.writeFileSync(path.join(bundle, 'scripts', 'check.py'), "print('ok')\n");

  const artifacts = discoverArtifacts(root);

  assert.equal(artifacts.length, 2);
  assert.deepEqual(artifacts[0], {
    kind: 'skill',
    name: 'flat-reviewer',
    description: 'Review a flat artifact.',
    tags: ['skills', 'testing'],
    phase: 14,
    lesson: 22,
    lessonPath: 'phases/14-agent-engineering/22-skill-runtime',
    file: 'phases/14-agent-engineering/22-skill-runtime/outputs/skill-flat-reviewer.md',
  });
  assert.deepEqual(artifacts[1], {
    kind: 'skill',
    name: 'release-gate',
    description: 'Gate a release.',
    tags: ['skills', 'testing'],
    version: '2.1.0',
    license: 'MIT',
    phase: 14,
    lesson: 22,
    lessonPath: 'phases/14-agent-engineering/22-skill-runtime',
    file: 'phases/14-agent-engineering/22-skill-runtime/outputs/release-gate/SKILL.md',
    bundle: true,
    bundlePath: 'phases/14-agent-engineering/22-skill-runtime/outputs/release-gate',
    files: ['SKILL.md', 'references/guide.md', 'scripts/check.py'],
  });
});

test('site discovery rejects bundle symlinks instead of following escapes', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aiefs-site-artifacts-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const bundle = path.join(
    root,
    'phases',
    '14-agent-engineering',
    '22-skill-runtime',
    'outputs',
    'release-gate'
  );
  writeMarkdown(path.join(bundle, 'SKILL.md'), {
    name: 'release-gate',
    description: 'Gate a release.',
    version: '2.1.0',
  });
  const outside = path.join(root, 'private.txt');
  fs.writeFileSync(outside, 'do not read\n');
  fs.mkdirSync(path.join(bundle, 'references'));
  fs.symlinkSync(outside, path.join(bundle, 'references', 'private.txt'));

  assert.throws(
    () => discoverArtifacts(root),
    /Skill bundle contains a symlink/
  );
});

test('site discovery rejects a bundle reached through an escaping parent symlink', t => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aiefs-site-artifacts-'));
  t.after(() => fs.rmSync(tempRoot, { recursive: true, force: true }));
  const root = path.join(tempRoot, 'workspace');
  const lesson = path.join(root, 'phases', '14-agent-engineering', '22-skill-runtime');
  fs.mkdirSync(lesson, { recursive: true });
  const outsideOutputs = path.join(tempRoot, 'outside-outputs');
  writeMarkdown(path.join(outsideOutputs, 'release-gate', 'SKILL.md'), {
    name: 'release-gate',
    description: 'Gate a release.',
    version: '2.1.0',
  });
  writeMarkdown(path.join(outsideOutputs, 'skill-leaked-reviewer.md'), {
    name: 'leaked-reviewer',
    description: 'This flat artifact must never be ingested.',
    version: '1.0.0',
  });
  fs.symlinkSync(outsideOutputs, path.join(lesson, 'outputs'), 'dir');

  assert.throws(
    () => discoverArtifacts(root),
    /Lesson outputs escapes the repository/
  );
});

test('site discovery rejects an in-repository outputs directory symlink', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aiefs-site-artifacts-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const lesson = path.join(root, 'phases', '14-agent-engineering', '22-skill-runtime');
  const sharedOutputs = path.join(root, 'shared-outputs');
  fs.mkdirSync(lesson, { recursive: true });
  writeMarkdown(path.join(sharedOutputs, 'skill-shared-reviewer.md'), {
    name: 'shared-reviewer',
    description: 'This artifact is in the repository but behind a symlink.',
    version: '1.0.0',
  });
  fs.symlinkSync(sharedOutputs, path.join(lesson, 'outputs'), 'dir');

  assert.throws(
    () => discoverArtifacts(root),
    /Lesson outputs must be a regular directory/
  );
});

test('lesson output merging preserves bundle identity and unmatched live files', () => {
  const source = loadContentSource();
  const lesson = 'phases/13-agent-development/22-skill-runtime';
  const outputs = `${lesson}/outputs`;
  const liveReport = {
    name: 'report.json',
    path: `${outputs}/report.json`,
  };
  const live = [
    { name: 'skill-flat-reviewer.md', path: `${outputs}/skill-flat-reviewer.md` },
    { name: 'release-gate', path: `${outputs}/release-gate`, type: 'dir' },
    liveReport,
  ];
  const flat = {
    kind: 'skill',
    name: 'flat-reviewer',
    lessonPath: lesson,
    file: `${outputs}/skill-flat-reviewer.md`,
  };
  const bundle = {
    kind: 'skill',
    name: 'release-gate',
    lessonPath: lesson,
    file: `${outputs}/release-gate/SKILL.md`,
    bundle: true,
    bundlePath: `${outputs}/release-gate`,
    files: ['SKILL.md', 'references/guide.md', 'scripts/check.py'],
  };
  const artifacts = [
    flat,
    bundle,
    { kind: 'mission', name: 'mission', lessonPath: lesson, file: `${lesson}/mission.md` },
    {
      kind: 'skill',
      name: 'other-lesson',
      lessonPath: 'phases/13-agent-development/24-other',
      file: 'phases/13-agent-development/24-other/outputs/other/SKILL.md',
    },
  ];

  const merged = source.mergeLessonOutputs(lesson, live, artifacts);
  assert.equal(merged.length, 3);
  assert.equal(merged[0], flat);
  assert.equal(merged[1], bundle);
  assert.equal(merged[2], liveReport);
  assert.equal(merged[1].files, bundle.files);
  assert.deepEqual(Array.from(merged, entry => entry.name), [
    'flat-reviewer',
    'release-gate',
    'report.json',
  ]);

  const withoutDirectoryListing = source.mergeLessonOutputs(lesson, [], artifacts);
  assert.equal(withoutDirectoryListing.length, 2);
  assert.equal(withoutDirectoryListing[0], flat);
  assert.equal(withoutDirectoryListing[1], bundle);
});

test('remote content source rejects dot-segment repositories and revisions', () => {
  const invalid = loadContentSource({
    source: { owner: 'example-owner', repo: '..', revision: 'release/../private' },
    ref: 'preview/ref',
  });
  assert.equal(
    invalid.rawRepoUrl('phases/00-setup-and-tooling/01-dev-environment/docs/zh.md'),
    'https://raw.githubusercontent.com/example-owner/ai-engineering-from-scratch-zh/preview/ref/phases/00-setup-and-tooling/01-dev-environment/docs/zh.md'
  );

  const invalidFallback = loadContentSource({
    source: { owner: 'example-owner', repo: 'course', revision: 'a/../b' },
    ref: '../main',
  });
  assert.throws(() => invalidFallback.rawRepoUrl('README.md'), /outside the allowed lesson trees/);
  assert.equal(invalidFallback.rawRepoUrl('phases/00-setup-and-tooling/01-dev-environment/docs/zh.md'),
    'https://raw.githubusercontent.com/example-owner/course/main/phases/00-setup-and-tooling/01-dev-environment/docs/zh.md');

  const valid = loadContentSource({
    source: { owner: 'example-owner', repo: 'course.repo', revision: 'feature/lesson-copy' },
  });
  assert.equal(valid.rawRepoUrl('phases/00-setup-and-tooling/01-dev-environment/docs/zh.md'),
    'https://raw.githubusercontent.com/example-owner/course.repo/feature/lesson-copy/phases/00-setup-and-tooling/01-dev-environment/docs/zh.md');

  const staticPreview = loadContentSource({
    pathname: '/lessons/00-setup-and-tooling/01-dev-environment/',
  });
  assert.equal(
    staticPreview.repoUrl('phases/00-setup-and-tooling/01-dev-environment/docs/zh.md'),
    'https://raw.githubusercontent.com/fancyboi999/ai-engineering-from-scratch-zh/main/phases/00-setup-and-tooling/01-dev-environment/docs/zh.md'
  );
});

test('learning path manifests preserve route order and use canonical lesson titles', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aiefs-learning-paths-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'learning-paths'), { recursive: true });
  fs.writeFileSync(path.join(root, 'learning-paths', 'agent-skills.json'), JSON.stringify({
    id: 'agent-skills',
    title: 'Agent Skills',
    summary: 'Build portable skills that agents can discover and invoke.',
    estimatedMinutes: 570,
    quickStart: {
      lessonPath: 'phases/13-tools-and-protocols/22-skills-and-agent-sdks',
      estimatedMinutes: 10,
      command: 'python3 code/main.py',
    },
    lessons: [
      {
        order: 1,
        path: 'phases/13-tools-and-protocols/22-skills-and-agent-sdks',
        title: 'Stale title',
        minutes: 90,
        group: 'core',
        checkpointEvidence: ['A real host invocation transcript.'],
      },
      {
        order: 2,
        path: 'phases/13-tools-and-protocols/24-skill-discovery-and-progressive-disclosure',
        prerequisitePaths: ['phases/13-tools-and-protocols/22-skills-and-agent-sdks'],
      },
    ],
    optionalLessons: [
      { path: 'phases/13-tools-and-protocols/23-capstone-tool-ecosystem' },
    ],
  }));
  const github = 'https://github.com/rohitg00/ai-engineering-from-scratch/tree/main/';
  const phases = [{
    id: 13,
    name: 'Tools and Protocols',
    lessons: [
      { name: 'Skills and Agent SDKs', type: 'Build', lang: 'Python', url: github + 'phases/13-tools-and-protocols/22-skills-and-agent-sdks/' },
      { name: 'Tool Ecosystem Capstone', type: 'Capstone', lang: 'Python', url: github + 'phases/13-tools-and-protocols/23-capstone-tool-ecosystem/' },
      { name: 'Skill Discovery and Progressive Disclosure', type: 'Learn', lang: 'Python', url: github + 'phases/13-tools-and-protocols/24-skill-discovery-and-progressive-disclosure/' },
    ],
  }];

  const [learningPath] = parseLearningPaths(root, phases);

  assert.equal(learningPath.id, 'agent-skills');
  assert.deepEqual(learningPath.lessons.map(entry => entry.path), [
    'phases/13-tools-and-protocols/22-skills-and-agent-sdks',
    'phases/13-tools-and-protocols/24-skill-discovery-and-progressive-disclosure',
  ]);
  assert.deepEqual(learningPath.lessons.map(entry => entry.title), [
    'Skills and Agent SDKs',
    'Skill Discovery and Progressive Disclosure',
  ]);
  assert.equal(learningPath.lessons[0].required, true);
  assert.equal(learningPath.lessons[0].minutes, 90);
  assert.equal(learningPath.lessons[0].group, 'core');
  assert.deepEqual(learningPath.lessons[0].checkpointEvidence, ['A real host invocation transcript.']);
  assert.equal(learningPath.quickStart.estimatedMinutes, 10);
  assert.equal(learningPath.quickStart.command, 'python3 code/main.py');
  assert.deepEqual(learningPath.lessons[1].prerequisitePaths, [
    'phases/13-tools-and-protocols/22-skills-and-agent-sdks',
  ]);
  assert.equal(learningPath.optionalLessons[0].required, false);
});

test('learning path manifests reject duplicate and unresolved prerequisite checks', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aiefs-learning-paths-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'learning-paths'), { recursive: true });
  const lessonPath = 'phases/13-tools-and-protocols/22-skills-and-agent-sdks';
  const phases = [{
    id: 13,
    name: 'Tools and Protocols',
    lessons: [{
      name: 'Skills and Agent SDKs',
      type: 'Build',
      lang: 'Python',
      url: 'https://github.com/rohitg00/ai-engineering-from-scratch/tree/main/' + lessonPath + '/',
    }],
  }];
  const manifestFile = path.join(root, 'learning-paths', 'agent-skills.json');

  fs.writeFileSync(manifestFile, JSON.stringify({
    id: 'agent-skills',
    prerequisites: [{ id: 'poisoning' }, { id: 'poisoning' }],
    lessons: [{ path: lessonPath, prerequisiteChecks: ['poisoning'] }],
  }));
  assert.throws(
    () => parseLearningPaths(root, phases),
    /repeats prerequisite id: poisoning/
  );

  fs.writeFileSync(manifestFile, JSON.stringify({
    id: 'agent-skills',
    prerequisites: [{ id: 'poisoning' }],
    lessons: [{ path: lessonPath, prerequisiteChecks: ['poisoning-typo'] }],
  }));
  assert.throws(
    () => parseLearningPaths(root, phases),
    /references an unknown prerequisite check: poisoning-typo/
  );
});

test('learning path manifests reject invalid prerequisite path graphs', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aiefs-learning-paths-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'learning-paths'), { recursive: true });
  const paths = [
    'phases/13-tools-and-protocols/22-skills-and-agent-sdks',
    'phases/13-tools-and-protocols/24-skill-discovery-and-progressive-disclosure',
    'phases/13-tools-and-protocols/25-skill-invocation-and-routing',
  ];
  const github = 'https://github.com/rohitg00/ai-engineering-from-scratch/tree/main/';
  const phases = [{
    id: 13,
    name: 'Tools and Protocols',
    lessons: paths.map((lessonPath, index) => ({
      name: `Lesson ${index + 1}`,
      type: 'Build',
      lang: 'Python',
      url: github + lessonPath + '/',
    })),
  }];
  const manifestFile = path.join(root, 'learning-paths', 'route.json');
  const writeRoute = lessons => fs.writeFileSync(
    manifestFile,
    JSON.stringify({ id: 'route', lessons })
  );

  writeRoute([
    { path: paths[0] },
    { path: paths[1], prerequisitePaths: ['phases/13-tools-and-protocols/99-missing'] },
  ]);
  assert.throws(
    () => parseLearningPaths(root, phases),
    /references an unknown prerequisite path/
  );

  writeRoute([
    { path: paths[0] },
    { path: paths[1], prerequisitePaths: [paths[1]] },
  ]);
  assert.throws(
    () => parseLearningPaths(root, phases),
    /cannot depend on itself/
  );

  writeRoute([
    { path: paths[0], prerequisitePaths: [paths[1]] },
    { path: paths[1] },
  ]);
  assert.throws(
    () => parseLearningPaths(root, phases),
    /has a forward prerequisite/
  );

  writeRoute([
    { path: paths[0], prerequisitePaths: [paths[1]] },
    { path: paths[1], prerequisitePaths: [paths[0]] },
  ]);
  assert.throws(
    () => parseLearningPaths(root, phases),
    /contains a prerequisite cycle/
  );
});

test('repository Agent Skills path routes 22 to 24 and keeps 23 optional', () => {
  const root = path.resolve(__dirname, '..');
  const roadmap = parseRoadmap(fs.readFileSync(path.join(root, 'ROADMAP.md'), 'utf8'));
  const phases = parseReadme(fs.readFileSync(path.join(root, 'README.md'), 'utf8'), roadmap);
  const learningPath = parseLearningPaths(root, phases).find(entry => entry.id === 'agent-skills');

  assert.ok(learningPath);
  assert.deepEqual(learningPath.lessons.map(entry => entry.lesson), [22, 24, 25, 26, 27]);
  assert.deepEqual(learningPath.optionalLessons.map(entry => entry.lesson), [23]);
  assert.equal(learningPath.lessons[0].path, 'phases/13-tools-and-protocols/22-skills-and-agent-sdks');
  assert.equal(learningPath.lessons[1].path, 'phases/13-tools-and-protocols/24-skill-discovery-and-progressive-disclosure');
  assert.deepEqual(learningPath.lessons[3].prerequisitePaths, [
    'phases/13-tools-and-protocols/25-skill-invocation-and-routing',
  ]);
  assert.deepEqual(learningPath.lessons[3].prerequisiteChecks, [
    'tool-poisoning-and-untrusted-instructions',
  ]);
  const poisoningPreflight = learningPath.prerequisites.find(
    entry => entry.id === 'tool-poisoning-and-untrusted-instructions'
  );
  assert.equal(poisoningPreflight.title, '工具投毒与不可信指令');
  assert.equal(poisoningPreflight.required, true);
  assert.equal(Object.hasOwn(poisoningPreflight, 'path'), false);
});

test('optional MCP capstone keeps its prerequisite gate in every lesson reader surface', () => {
  const root = path.resolve(__dirname, '..');
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'learning-paths', 'model-context-protocol.json'), 'utf8'));
  const capstone = manifest.optionalLessons.find(entry => entry.lesson === 23);
  const completedPaths = new Set();
  const progress = loadLearningPathProgressRuntime(createMemoryStorage());
  const isLessonComplete = lessonPath => completedPaths.has(lessonPath);

  assert.ok(capstone);
  assert.equal(capstone.required, false);
  assert.deepEqual(capstone.prerequisitePaths, [
    'phases/13-tools-and-protocols/19-a2a-protocol',
    'phases/13-tools-and-protocols/20-opentelemetry-genai',
  ]);
  assert.equal(progress.canEnter(manifest, capstone, isLessonComplete), false);
  assert.deepEqual(Array.from(progress.unmetPaths(capstone, isLessonComplete)), capstone.prerequisitePaths);
  completedPaths.add(capstone.prerequisitePaths[0]);
  assert.equal(progress.canEnter(manifest, capstone, isLessonComplete), false);
  completedPaths.add(capstone.prerequisitePaths[1]);
  assert.equal(progress.canEnter(manifest, capstone, isLessonComplete), true);

  const lessonHtml = fs.readFileSync(path.join(__dirname, 'lesson.html'), 'utf8');
  assert.match(lessonHtml, /var focusedEntry = flatLessons\.find\(function \(item\) \{ return item\.path === lessonPath; \}\) \|\| null/);
  assert.match(lessonHtml, /learningPathPrerequisiteCallout\(focusedEntry, '学习本课前需要完成'\)/);
  assert.match(lessonHtml, /var focusedOptionalLocked = learningPathEntryLocked\(focusedOptionalLesson\)/);
  assert.match(
    lessonHtml,
    /class="path-completion-link' \+ learningPathGateClass\(focusedOptionalLesson\)[\s\S]{0,300}learningPathGateAttributes\(focusedOptionalLesson\)/
  );
  assert.match(lessonHtml, /focusedOptionalLocked \? '尚未解锁的选修综合项目：' : '选修综合项目：'/);
});

test('Agent Skills knowledge preflight persists per path and gates Lesson 26 deterministically', () => {
  const root = path.resolve(__dirname, '..');
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'learning-paths', 'agent-skills.json'), 'utf8'));
  const lesson = manifest.lessons.find(entry => entry.lesson === 26);
  const checkId = 'tool-poisoning-and-untrusted-instructions';
  const storage = createMemoryStorage();
  const progress = loadLearningPathProgressRuntime(storage);

  assert.equal(progress.storageKey, 'aifs:learning-path-progress:v1');
  const completedPaths = new Set();
  const isLessonComplete = lessonPath => completedPaths.has(lessonPath);
  assert.equal(progress.canEnter(manifest, lesson, isLessonComplete), false);
  assert.deepEqual(Array.from(progress.unmetPaths(lesson, isLessonComplete)), [
    'phases/13-tools-and-protocols/25-skill-invocation-and-routing',
  ]);
  assert.deepEqual(
    Array.from(progress.unmetChecks(manifest, lesson), check => check.id),
    [checkId]
  );

  assert.equal(progress.confirm(manifest.id, checkId), true);
  assert.equal(progress.canEnter(manifest, lesson, isLessonComplete), false);
  completedPaths.add('phases/13-tools-and-protocols/25-skill-invocation-and-routing');
  assert.equal(progress.canEnter(manifest, lesson, isLessonComplete), true);
  assert.equal(
    storage.value(progress.storageKey),
    JSON.stringify({ version: 1, paths: { 'agent-skills': { checks: { [checkId]: true } } } })
  );

  const restored = loadLearningPathProgressRuntime(storage);
  assert.equal(restored.isConfirmed('agent-skills', checkId), true);
  assert.equal(restored.isConfirmed('model-context-protocol', checkId), false);
  assert.equal(restored.canEnter(manifest, lesson, isLessonComplete), true);
});

test('learning path navigation selects the first actually unmet knowledge check', () => {
  const manifest = {
    id: 'agent-skills',
    prerequisites: [
      { id: 'first', title: 'First check' },
      { id: 'second', title: 'Second check' },
    ],
  };
  const lesson = { prerequisiteChecks: ['first', 'second'] };
  const progress = loadLearningPathProgressRuntime(createMemoryStorage());

  assert.equal(progress.firstUnmetCheckId(manifest, lesson), 'first');
  assert.equal(progress.confirm(manifest.id, 'first'), true);
  assert.equal(progress.firstUnmetCheckId(manifest, lesson), 'second');
});

test('generic course skills dispatch every supported state to an installed owner', () => {
  const root = path.resolve(__dirname, '..');
  const routeOwners = [
    ['LEARNING.md', 'learn'],
    ['MCP-LEARNING.md', 'learn-mcp'],
    ['AGENT-SKILLS-LEARNING.md', 'learn-agent-skills'],
    ['CLAUDE-CERTIFICATION.md', 'claude-certification'],
  ];

  for (const name of ['learn', 'start-learning']) {
    const source = fs.readFileSync(path.join(root, 'skills', name, 'SKILL.md'), 'utf8');
    const mirror = fs.readFileSync(path.join(root, '.claude', 'skills', name, 'SKILL.md'), 'utf8');
    const section = source.match(/## 专门 Agent Skills 交接\s+([\s\S]*?)(?=\n## |$)/);
    assert.ok(section, `${name} is missing the focused Agent Skills handoff`);
    assert.match(section[1], /AGENT-SKILLS-LEARNING\.md/);
    assert.match(section[1], /learn-agent-skills/);
    assert.match(section[1], /(?:不要将 Agent Skills 状态复制到|不创建) `LEARNING\.md`/);
    const resume = source.match(/## 跨课程模式的续学路由\s+([\s\S]*?)(?=\n## |$)/);
    assert.ok(resume, `${name} is missing cross-route resume handling`);
    for (const [stateFile, owner] of routeOwners) {
      assert.match(
        resume[1],
        new RegExp('`' + stateFile.replace('.', '\\.') + '` 属于[^\n]*`' + owner + '`'),
        `${name} does not dispatch ${stateFile} to ${owner}`
      );
      assert.ok(fs.existsSync(path.join(root, 'skills', owner, 'SKILL.md')), `${owner} is not installed`);
      assert.ok(fs.existsSync(path.join(root, '.claude', 'skills', owner, 'SKILL.md')), `${owner} mirror is not installed`);
    }
    assert.match(
      resume[1],
      /`MCP-ENGINEERING-LEARNING\.md` 是同一 `learn-mcp` 路线的旧文件名，不是独立路线/
    );
    assert.match(resume[1], /续学请求中点名路线[\s\S]*?立即分派给(?:该)?所有者/);
    assert.match(resume[1], /收集存在状态文件的所有者/);
    assert.match(resume[1], /若(?:恰有|仅剩)一个路线所有者[\s\S]*?(?:恢复|调用)它/);
    assert.match(resume[1], /若有两个或更多(?:路线)?所有者/);
    assert.match(resume[1], /询问要恢复哪(?:条|一条)/);
    assert.match(source, /旧 runtime[\s\S]*?`learn-mcp-engineering`[\s\S]*?`learn-mcp`/);
    assert.match(source, /learning-paths\/model-context-protocol\.json/);
    assert.doesNotMatch(source, /learning-paths\/mcp-engineering\.json/);
    assert.equal(source, mirror, `${name} skill mirrors diverged`);

    const genericStart = source.indexOf(name === 'learn' ? '## 第 0 步' : '## 第 1 步');
    assert.ok(source.indexOf('## 跨课程模式的续学路由') < genericStart);
  }

  assert.ok(fs.existsSync(path.join(root, 'learning-paths', 'model-context-protocol.json')));
  assert.ok(fs.existsSync(path.join(root, 'learning-paths', 'agent-skills.json')));
  assert.equal(fs.existsSync(path.join(root, 'learning-paths', 'mcp-engineering.json')), false);
  assert.equal(fs.existsSync(path.join(root, 'skills', 'learn-mcp-engineering')), false);
});

test('terminal quiz skills isolate answer keys and use neutral reply formats', () => {
  const root = path.resolve(__dirname, '..');
  const neutralSkills = [
    'check-understanding',
    'find-your-level',
    'learn',
    'learn-agent-skills',
    'learn-mcp',
    'start-learning',
  ];
  const sources = neutralSkills.map(name => {
    const canonical = fs.readFileSync(path.join(root, 'skills', name, 'SKILL.md'), 'utf8');
    const mirror = fs.readFileSync(path.join(root, '.claude', 'skills', name, 'SKILL.md'), 'utf8');
    assert.equal(canonical, mirror, `${name} skill mirrors diverged`);
    return canonical;
  });
  const placement = sources[neutralSkills.indexOf('find-your-level')];
  const canonicalKey = fs.readFileSync(
    path.join(root, 'skills', 'find-your-level', 'references', 'answer-key.md'),
    'utf8'
  );
  const mirrorKey = fs.readFileSync(
    path.join(root, '.claude', 'skills', 'find-your-level', 'references', 'answer-key.md'),
    'utf8'
  );

  assert.match(placement, /references\/answer-key\.md/);
  assert.match(placement, /请按此格式回复：Q1: <letter>, Q2: <letter>。/);
  assert.doesNotMatch(placement, /\*\*Correct:/);
  assert.equal(canonicalKey, mirrorKey);
  const answers = new Map(
    Array.from(canonicalKey.matchAll(/^- Q(\d+)[：:]([A-D])[。.]/gm), match => [Number(match[1]), match[2]])
  );
  const questionBlocks = Array.from(
    placement.matchAll(/\*\*Q(\d+)\.\*\*[\s\S]*?(?=\n---|\n\*\*Q\d+\.\*\*|\n## )/g)
  );
  assert.equal(questionBlocks.length, 10);
  for (const match of questionBlocks) {
    const questionNumber = Number(match[1]);
    const options = Array.from(match[0].matchAll(/^- ([A-D])\) (.+)$/gm), option => ({
      letter: option[1],
      text: option[2].trim(),
    }));
    const correct = options.find(option => option.letter === answers.get(questionNumber));
    assert.ok(correct, `Q${questionNumber} is missing its keyed answer`);
    assert.ok(
      options.some(option => option.letter !== correct.letter && option.text.length >= correct.text.length),
      `Q${questionNumber} exposes its answer as the uniquely longest option`
    );
  }
  for (let round = 1; round <= 5; round++) {
    assert.match(canonicalKey, new RegExp(`## 第 ${round} 轮[：:]`));
  }
  const combined = sources.join('\n');
  assert.match(combined, /Reply with one letter: <A\|B\|C\|D>\./);
  assert.doesNotMatch(combined, /Reply like Q\d+:\s*[A-D]\b/i);
  assert.doesNotMatch(combined, /Reply with[^.\n]{0,80}\b[A-D]\s*,\s*[A-D]\b/i);
});

test('the vectors and matrices quiz has parallel choices and varied answer positions', () => {
  const root = path.resolve(__dirname, '..');
  const file = path.join(
    root,
    'phases',
    '01-math-foundations',
    '02-vectors-matrices-operations',
    'quiz.json'
  );
  const questions = JSON.parse(fs.readFileSync(file, 'utf8')).questions;
  const expectedAnswers = [
    '第一个矩阵的列数等于第二个矩阵的行数',
    '对角线为 1、其余位置为 0 的方阵',
    '逐元素乘法按对应位置相乘；矩阵乘法计算行与列的点积',
    '在相加前把 b 扩展到兼容的 batch 维度',
    '矩阵奇异，不能有逆矩阵',
    '交换矩阵的行与列',
  ];

  assert.equal(questions.length, expectedAnswers.length);
  assert.deepEqual(
    questions.map(question => question.options[question.correct]),
    expectedAnswers
  );
  assert.ok(new Set(questions.map(question => question.correct)).size >= 3);
  assert.match(questions[3].explanation, /b\[:, None\]/);
  assert.match(questions[3].explanation, /尾部维度对齐/);
  assert.match(questions[3].explanation, /不能可靠地沿 batch 轴扩展/);
  for (const question of questions) {
    const wordCounts = question.options.map(option => /[\u3400-\u9fff]/.test(option)
      ? Array.from(option.replace(/\s+/g, '')).length
      : option.trim().split(/\s+/).length);
    const correctWords = wordCounts[question.correct];
    const distractorWords = wordCounts.filter((_, index) => index !== question.correct).sort((a, b) => a - b);
    const medianDistractor = distractorWords[1];
    assert.ok(
      correctWords <= medianDistractor * 1.6,
      `correct option is an obvious length outlier: ${question.question}`
    );
  }
});

test('new Phase 14 quizzes use one pre, three check, and two post questions', () => {
  const root = path.resolve(__dirname, '..');
  const quizPaths = [
    '44-plan-from-evidence',
    '47-outcomes-before-output',
    '48-discover-the-real-workflow',
    '51-write-specifications-that-preserve-judgment',
    '54-build-the-feedback-ratchet',
  ];

  for (const lesson of quizPaths) {
    const quiz = JSON.parse(fs.readFileSync(
      path.join(root, 'phases', '14-agent-engineering', lesson, 'quiz.json'),
      'utf8'
    ));
    const stages = quiz.questions.map(question => question.stage);
    assert.equal(stages.filter(stage => stage === 'pre').length, 1, lesson);
    assert.equal(stages.filter(stage => stage === 'check').length, 3, lesson);
    assert.equal(stages.filter(stage => stage === 'post').length, 2, lesson);
  }
});

test('course guide shape count matches its six routing bullets in both mirrors', () => {
  const root = path.resolve(__dirname, '..');
  for (const file of [
    path.join(root, 'skills', 'course-guide', 'SKILL.md'),
    path.join(root, '.claude', 'skills', 'course-guide', 'SKILL.md'),
  ]) {
    const source = fs.readFileSync(file, 'utf8');
    const routing = source.match(/1\. \*\*理解请求\*\*[\s\S]*?(?=\n2\. \*\*扫描 Contents 表格\*\*)/);
    assert.ok(routing, `${file} is missing the routing-shape section`);
    assert.match(routing[0], /六种形态/);
    assert.equal(Array.from(routing[0].matchAll(/^\s+- \*[^*]+\*/gm)).length, 6);
  }
});

test('repository exposes the canonical Model Context Protocol learning path only', () => {
  const root = path.resolve(__dirname, '..');
  const roadmap = parseRoadmap(fs.readFileSync(path.join(root, 'ROADMAP.md'), 'utf8'));
  const phases = parseReadme(fs.readFileSync(path.join(root, 'README.md'), 'utf8'), roadmap);
  const learningPaths = parseLearningPaths(root, phases);
  const modelContextProtocol = learningPaths.find(entry => entry.id === 'model-context-protocol');

  assert.ok(modelContextProtocol);
  assert.equal(modelContextProtocol.title, '模型上下文协议（MCP）');
  assert.equal(modelContextProtocol.lessons[0].path, 'phases/13-tools-and-protocols/06-mcp-fundamentals');
  assert.equal(learningPaths.some(entry => entry.id === 'mcp-engineering'), false);
  assert.equal(fs.existsSync(path.join(root, 'learning-paths', 'mcp-engineering.json')), false);
});

test('repository exposes the four core AI engineering learning paths', () => {
  const root = path.resolve(__dirname, '..');
  const roadmap = parseRoadmap(fs.readFileSync(path.join(root, 'ROADMAP.md'), 'utf8'));
  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
  const phases = parseReadme(readme, roadmap);
  const learningPaths = parseLearningPaths(root, phases);
  const homepage = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const domains = [
    ['building-and-deploying-ai-applications', '构建与部署 AI 应用', 12],
    ['software-engineering-fundamentals', '软件工程基础', 13],
    ['using-coding-agents', 'Agent 辅助工程', 16],
    ['shaping-the-build', '产品判断与交付', 8],
  ];

  for (const [id, title, lessonCount] of domains) {
    const learningPath = learningPaths.find(entry => entry.id === id);
    assert.ok(learningPath, `${id} manifest is missing`);
    assert.equal(learningPath.title, title);
    assert.equal(learningPath.lessons.length, lessonCount);
    assert.match(homepage, new RegExp(`>${title}<`, 'i'));
  }

  const shaping = learningPaths.find(entry => entry.id === 'shaping-the-build');
  assert.deepEqual(
    shaping.lessons.map(entry => entry.path),
    [
      'phases/14-agent-engineering/47-outcomes-before-output',
      'phases/14-agent-engineering/48-discover-the-real-workflow',
      'phases/14-agent-engineering/49-map-assumptions-and-risk',
      'phases/14-agent-engineering/50-choose-the-smallest-testable-slice',
      'phases/14-agent-engineering/51-write-specifications-that-preserve-judgment',
      'phases/14-agent-engineering/52-design-success-metrics',
      'phases/14-agent-engineering/53-prototype-pilot-or-production',
      'phases/14-agent-engineering/54-build-the-feedback-ratchet',
    ]
  );
  assert.match(homepage, /assets\/figures\/006-ai-engineering-learning-paths\.svg/);
  assert.match(homepage, /assets\/figures\/006-ai-engineering-learning-paths-mobile\.svg/);
  assert.equal((homepage.match(/class="learning-paths-node /g) || []).length, domains.length);
  const homepageTargets = new Map([
    ['building-and-deploying-ai-applications', ['构建与部署 AI 应用', 'building-and-deploying']],
    ['software-engineering-fundamentals', ['软件工程基础', 'software-fundamentals']],
    ['using-coding-agents', ['Agent 辅助工程', 'coding-agents']],
    ['shaping-the-build', ['产品判断与交付', 'shaping-the-build']],
  ]);
  for (const [id] of domains) {
    const [title, anchor] = homepageTargets.get(id);
    assert.match(
      homepage,
      new RegExp(`class="learning-paths-node [^"]+"[^>]+href="learning-paths\\.html#${anchor}"[^>]+aria-label="查看\\s*${title}所需的能力"`)
    );
  }
  assert.match(readme, /542 节课，20 个阶段/);
  assert.match(readme, /https:\/\/aieng-zh\.cn\/learning-paths\.html/);
  assert.doesNotMatch(readme, /<!-- STATS:START|<\/b> readers/);
  assert.doesNotMatch(readme, /\[stats-start\]: #/);
  assert.doesNotMatch(readme, /## AI Engineering Learning Paths|site\/assets\/figures\/006-ai-engineering-learning-paths\.svg/);
});

test('reverse engineering is a focused route with all fourteen canonical lessons and its ownership gate', () => {
  const root = path.resolve(__dirname, '..');
  const roadmap = parseRoadmap(fs.readFileSync(path.join(root, 'ROADMAP.md'), 'utf8'));
  const phases = parseReadme(fs.readFileSync(path.join(root, 'README.md'), 'utf8'), roadmap);
  const learningPaths = parseLearningPaths(root, phases);
  const route = learningPaths.find(entry => entry.id === 'reverse-engineering');
  assert.ok(route, 'reverse-engineering manifest is missing');
  assert.equal(route.title, '逆向工程');
  assert.equal(route.stateFile, 'REVERSE-ENGINEERING-LEARNING.md');
  assert.equal(route.lessons.length, 14);
  assert.deepEqual(route.lessons.map(lesson => lesson.order), Array.from({ length: 14 }, (_, index) => index + 1));
  assert.deepEqual(
    route.lessons.map(lesson => Number(lesson.path.match(/^phases\/13-tools-and-protocols\/(\d+)-/)[1])),
    Array.from({ length: 14 }, (_, index) => index + 32)
  );
  const canonicalLessons = new Map(phases.flatMap(phase => phase.lessons.map(lesson => [
    lesson.url.split('/tree/main/')[1].replace(/\/$/, ''), lesson.name,
  ])));
  for (const lesson of route.lessons) {
    assert.ok(canonicalLessons.has(lesson.path), `${lesson.path} is missing from the canonical catalog`);
    assert.equal(lesson.title, canonicalLessons.get(lesson.path), `${lesson.path} title drifted`);
    assert.ok(fs.existsSync(path.join(root, lesson.path, 'docs', 'zh.md')), `${lesson.path} has no Chinese source`);
  }
  const ownershipGate = route.prerequisites.find(entry => entry.id === 'own-binaries-only');
  assert.ok(ownershipGate, 'the ownership and authorization prerequisite is missing');
  assert.equal(ownershipGate.required, true);
  assert.equal(ownershipGate.type, 'knowledge');
  assert.match(ownershipGate.title, /自己构建|获授权/);
  assert.deepEqual(route.lessons[0].prerequisiteChecks, ['own-binaries-only']);
  assert.equal(route.quickStart.lessonPath, route.lessons[0].path);
});

test('homepage preserves live GitHub CTAs and the motion-aware learner marquee', () => {
  const homepage = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const headerSource = fs.readFileSync(path.join(__dirname, 'header.js'), 'utf8');
  const mastheadCta = homepage.match(/<div class="masthead-cta[^"]*"[^>]*>([\s\S]*?)<\/div>\s*<nav class="masthead-start[\s\S]*?<\/nav>\s*<div class="masthead-install/);
  const wideMasthead = homepage.match(/@media \(min-width: 1280px\) \{([\s\S]*?)\n    \}\n\n    @media \(min-width: 1440px\)/);

  assert.ok(mastheadCta, 'prominent masthead CTA row is missing');
  assert.match(mastheadCta[0], /<span>在 GitHub 上 Star<\/span>/);
  assert.match(homepage, /href="learning-paths\.html"/);
  assert.doesNotMatch(mastheadCta[0], /Start (?:MCP Engineering|Agent Skills)/i);
  assert.match(
    mastheadCta[0],
    /<a class="masthead-btn masthead-btn--primary" id="mastheadStart" href="\/lessons\/00-setup-and-tooling\/01-dev-environment\/">[\s\S]*?<span id="mastheadStartLabel">开始学习第一课<\/span>/
  );
  assert.match(mastheadCta[0], /<a class="masthead-btn" href="learning-paths\.html">[\s\S]*?<span>探索学习路径<\/span>/);
  assert.match(
    mastheadCta[0],
    /<a class="masthead-btn masthead-btn--quiet" href="https:\/\/github\.com\/fancyboi999\/ai-engineering-from-scratch-zh"[^>]*>[\s\S]*?<span>在 GitHub 上 Star<\/span>[\s\S]*?<span class="masthead-btn-count" data-gh-stars="fancyboi999\/ai-engineering-from-scratch-zh" data-loading="true">/
  );
  assert.doesNotMatch(homepage, /class="manual-attribution/, 'the homepage attribution line stays removed');
  assert.match(
    mastheadCta[0],
    /<a class="masthead-btn masthead-btn--quiet" href="https:\/\/github\.com\/fancyboi999"[^>]*>[\s\S]*?<span>关注 @fancyboi999<\/span>/
  );
  assert.match(homepage, /<script src="header\.js\?v=[^"]+" defer><\/script>/);
  assert.match(headerSource, /\[data-gh-stars="' \+ REPO \+ '"\]/);
  assert.match(headerSource, /fetch\('https:\/\/api\.github\.com\/repos\/' \+ REPO/);
  assert.match(headerSource, /var n = data\.stargazers_count;[\s\S]*?paint\(n\)/);

  assert.doesNotMatch(homepage, /data-masthead-figure/);
  assert.doesNotMatch(homepage, /data-intelligence-check/);
  assert.match(homepage, /@media \(min-width: 601px\) and \(max-width: 1279px\) \{[\s\S]*?\.manual-masthead\.container\s*\{[\s\S]*?padding-left: clamp\(24px, 2\.5vw, 32px\);[\s\S]*?padding-right: clamp\(24px, 2\.5vw, 32px\);/);
  assert.ok(wideMasthead, 'wide-screen masthead layout is missing');
  assert.match(wideMasthead[0], /grid-template-columns: minmax\(0, 1fr\) minmax\(360px, 400px\)/);
  assert.match(wideMasthead[0], /"title curiosity"/);
  assert.match(wideMasthead[0], /"install curiosity"/);
  assert.match(wideMasthead[0], /\.masthead-start\s*\{[^}]*align-self: center/);
  assert.match(homepage, /\.masthead-cta\s*\{\s*display: grid;\s*grid-template-columns: minmax\(0, 1fr\) minmax\(0, 1fr\) minmax\(0, 1\.28fr\) minmax\(0, 1\.12fr\)/);

  assert.doesNotMatch(mastheadCta[0], /github\.com\/rohitg00/);
});

test('homepage hero starts the learner on one of four real lessons through static /lessons/ routes', () => {
  const homepage = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const card = homepage.match(/<nav class="masthead-start[\s\S]*?<\/nav>/);
  assert.ok(card, 'the "start where you are" card is missing');
  const rows = [...card[0].matchAll(/<a class="masthead-start-row" href="([^"]+)">/g)].map(match => match[1]);
  assert.deepEqual(rows, [
    '/lessons/00-setup-and-tooling/01-dev-environment/',
    '/lessons/01-math-foundations/01-linear-algebra-intuition/',
    '/lessons/10-llms-from-scratch/01-tokenizers/',
    '/lessons/14-agent-engineering/31-agent-workbench-why-models-fail/',
  ]);
  for (const href of rows) {
    const lesson = path.join(__dirname, '..', 'phases', href.replace(/^\/lessons\//, '').replace(/\/$/, ''), 'docs', 'zh.md');
    assert.ok(fs.existsSync(lesson), `${href} has no Chinese lesson`);
  }
  assert.match(card[0], /href="#contents"/);
  assert.doesNotMatch(card[0], /lesson\.html\?path=/);
});

test('homepage explains the agent tutor with commands the Chinese repository really ships', () => {
  const homepage = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const section = homepage.match(/<section class="agent-tutor container"[\s\S]*?<\/section>/);
  assert.ok(section, 'the agent tutor section is missing');
  const commands = [...section[0].matchAll(/<code class="tutor-step-cmd">([^<]+)<\/code>/g)].map(match => match[1]);
  assert.deepEqual(commands, ['npx skills add fancyboi999/ai-engineering-from-scratch-zh', '/find-your-level', '/start-learning', '/learn']);
  for (const skill of ['find-your-level', 'start-learning', 'course-guide']) {
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'skills', skill, 'SKILL.md')), `${skill} skill is missing`);
  }
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'skills', 'learn', 'SKILL.md')), 'learn skill is missing');
  assert.doesNotMatch(section[0], /rohitg00/);
  assert.match(section[0], /href="skills\.html"/);
  assert.ok(homepage.indexOf('class="agent-tutor ') < homepage.indexOf('id="contents"'), 'the tutor comes before the curriculum');
});

test('homepage drops the carousel, thought experiment, duplicate preface, route rows and progress bars', () => {
  const homepage = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const app = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
  for (const gone of ['masthead-figure', 'fig-plate', 'intelligence-check', 'course-route', 'class="preface container"', 'stat-row', 'manual-meta-row']) {
    assert.ok(!homepage.includes(gone), `${gone} must be gone from the homepage`);
  }
  assert.doesNotMatch(app, /initMastheadFigure|populateStats|setBarScale/);
  assert.match(homepage, /<section class="stat-block lesson-loop container"/);
  assert.match(homepage, /333 节中文配音动画/);
  assert.doesNotMatch(homepage, /whats-new|What.s New/i);
  assert.ok(!fs.existsSync(path.join(__dirname, 'whats-new.html')));
});

test('lesson pages hide the desktop sidebar on demand and remember the choice', () => {
  const lesson = fs.readFileSync(path.join(__dirname, 'lesson.html'), 'utf8');
  assert.match(lesson, /<button class="lesson-sidebar-toggle" id="sidebarToggle"[^>]*>[\s\S]*?sidebar-toggle-hide[\s\S]*?<\/button>/);
  assert.match(lesson, /@media \(min-width: 901px\) \{[\s\S]*?\.sidebar-collapsed \.lesson-sidebar \{ transform: translateX\(-100%\); \}[\s\S]*?\.sidebar-collapsed \.lesson-main \{ margin-left: 0; \}/);
  assert.match(lesson, /@media \(min-width: 901px\) \{[\s\S]*?\.lesson-sidebar-toggle \.sidebar-toggle-menu \{ display: none; \}[\s\S]*?\.sidebar-collapsed \.lesson-sidebar-toggle \.sidebar-toggle-menu,\s*\.sidebar-collapsed \.lesson-sidebar-toggle \.sidebar-toggle-label \{ display: inline; \}/, 'desktop shows only the hide arrow while open, and the menu icon with its label once collapsed');
  assert.match(lesson, /<script>try\{if\(localStorage\.getItem\('aifs:lesson-sidebar-collapsed'\)==='1'&&matchMedia\('\(min-width: 901px\)'\)\.matches\)document\.documentElement\.classList\.add\('sidebar-collapsed'\);\}catch\(e\)\{\}<\/script>/, 'the saved choice applies before first paint');
  const script = lesson.match(/      function initSidebarToggle\(\) \{[\s\S]*?\n      \}/)[0];
  const stored = new Map();
  const classes = new Set();
  const attrs = {};
  const listeners = {};
  const sidebar = { inert: false, classList: { toggle(name, on) { on ? classes.add('sidebar:' + name) : classes.delete('sidebar:' + name); }, contains: name => classes.has('sidebar:' + name), remove: name => classes.delete('sidebar:' + name) }, contains: () => false };
  let focused = 0;
  const toggle = { setAttribute: (key, value) => { attrs[key] = value; }, addEventListener: (type, fn) => { listeners[type] = fn; }, contains: () => false, focus: () => { focused++; } };
  const media = { matches: true, addEventListener: (type, fn) => { listeners['media:' + type] = fn; } };
  const root = { classList: { toggle(name, on) { on ? classes.add(name) : classes.delete(name); } } };
  const make = () => vm.runInNewContext(script + '\ninitSidebarToggle;', {
    document: { getElementById: id => (id === 'sidebarToggle' ? toggle : sidebar), documentElement: root, addEventListener: (type, fn) => { listeners['document:' + type] = fn; } },
    window: { matchMedia: () => media, innerWidth: 1440 },
    localStorage: { getItem: key => (stored.has(key) ? stored.get(key) : null), setItem: (key, value) => stored.set(key, value) },
  });
  make()();
  assert.equal(classes.has('sidebar-collapsed'), false);
  assert.equal(attrs['aria-expanded'], 'true');
  listeners.click();
  assert.equal(classes.has('sidebar-collapsed'), true);
  assert.equal(sidebar.inert, true);
  assert.equal(attrs['aria-expanded'], 'false');
  assert.equal(stored.get('aifs:lesson-sidebar-collapsed'), '1');
  classes.clear();
  make()();
  assert.equal(classes.has('sidebar-collapsed'), true, 'a reload restores the hidden sidebar');
  media.matches = false;
  listeners['media:change']();
  assert.equal(classes.has('sidebar-collapsed'), false, 'narrow screens keep the drawer behaviour');
  listeners.click();
  assert.equal(classes.has('sidebar:open'), true);
  assert.equal(stored.get('aifs:lesson-sidebar-collapsed'), '1', 'the drawer does not change the desktop choice');

  const drawer = () => ({ open: classes.has('sidebar:open'), inert: sidebar.inert, expanded: attrs['aria-expanded'] });
  const press = key => {
    const event = { key, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } };
    listeners['document:keydown'](event);
    return event.defaultPrevented;
  };
  const OPEN = { open: true, inert: false, expanded: 'true' };
  const CLOSED = { open: false, inert: true, expanded: 'false' };
  assert.deepEqual(drawer(), OPEN);
  assert.equal(press('Tab'), false);
  assert.deepEqual(drawer(), OPEN);
  assert.equal(press('Escape'), true);
  assert.deepEqual(drawer(), CLOSED, 'a closed drawer cannot take keyboard focus');
  assert.equal(focused, 1, 'Escape returns focus to the button that opened the drawer');
  assert.equal(press('Escape'), false, 'Escape stays available to other panels while the drawer is closed');
  listeners.click();
  listeners['document:click']({ target: {} });
  assert.deepEqual(drawer(), CLOSED);
  assert.equal(focused, 1, 'a click elsewhere keeps its own focus');

  listeners.click();
  media.matches = true;
  listeners['media:change']();
  assert.equal(classes.has('sidebar-collapsed'), true, 'the desktop choice returns after leaving the narrow layout');
  listeners.click();
  assert.deepEqual(drawer(), { open: false, inert: false, expanded: 'true' });
  assert.equal(press('Escape'), false, 'Escape does not hide the desktop sidebar');
  media.matches = false;
  listeners['media:change']();
  assert.deepEqual(drawer(), CLOSED, 'the drawer starts closed after the breakpoint changes');
});

test('homepage uses consistent responsive grids for controls, routes, and curriculum rows', () => {
  const homepage = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');

  assert.match(
    homepage,
    /@media \(min-width: 761px\) and \(max-width: 1023px\),\s*\(min-width: 1280px\) \{[\s\S]*?\.masthead-cta\s*\{[\s\S]*?grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/
  );
  assert.match(homepage, /@media \(min-width: 761px\) \{\s*\.masthead-cta\s*\{\s*min-height: 44px;/);
  assert.doesNotMatch(homepage, /\.masthead-cta\s*\{[^}]*[^-]height: 44px/, 'a fixed height clips the second row of buttons');
  assert.match(
    homepage,
    /@media \(min-width: 601px\) and \(max-width: 1279px\) \{[\s\S]*?\.masthead-install,[\s\S]*?\.masthead-install-caption\s*\{[\s\S]*?max-width: none;/
  );
  assert.match(
    homepage,
    /@media \(max-width: 900px\) \{[\s\S]*?\.toc-row\s*\{[\s\S]*?grid-template-columns: 36px 1fr auto;[\s\S]*?\.toc-row \.toc-meta \+ \.toc-meta\s*\{[\s\S]*?display: none;/
  );
});

test('reader prose stays ragged-right without browser-inserted hyphens', () => {
  const styles = fs.readFileSync(path.join(__dirname, 'style.css'), 'utf8');
  const homepage = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const lessonHtml = fs.readFileSync(path.join(__dirname, 'lesson.html'), 'utf8');

  assert.match(styles, /body\s*\{[\s\S]*?hyphens: none;[\s\S]*?-webkit-hyphens: none;/);
  assert.match(lessonHtml, /\.lesson-article p\s*\{[\s\S]*?text-align: left;[\s\S]*?hyphens: none;[\s\S]*?-webkit-hyphens: none;/);
  assert.match(homepage, /\.preface-body\s*\{[\s\S]*?text-align: left;[\s\S]*?hyphens: none;[\s\S]*?-webkit-hyphens: none;/);

  [styles, homepage, lessonHtml].forEach(source => {
    assert.doesNotMatch(source, /(?:-webkit-)?hyphens:\s*auto/);
    assert.doesNotMatch(source, /text-align:\s*justify/);
  });
});

test('shared header keeps priority links, GitHub stars and search beside the menu', () => {
  const headerSource = fs.readFileSync(path.join(__dirname, 'header.js'), 'utf8');
  const styles = fs.readFileSync(path.join(__dirname, 'style.css'), 'utf8');
  const movableTools = headerSource.match(/function isMovableTool\(child\) \{([\s\S]*?)\n    \}/);

  assert.match(headerSource, /var NARROW_HEADER_QUERY = '\(max-width: 820px\)'/);
  assert.match(headerSource, /var COMPACT_HEADER_QUERY = '\(max-width: 1180px\)'/);
  assert.match(headerSource, /var COMPACT_PRIORITY_COUNT = 3/);
  assert.match(headerSource, /function setupTabBar\(\) \{[\s\S]*?document\.querySelector\('\.lesson-layout'\)\) return;/);
  assert.match(headerSource, /priorityNav\.className = 'header-priority-nav'/);
  assert.match(headerSource, /link\.hasAttribute\('data-header-priority'\)/);
  assert.doesNotMatch(headerSource, /ensureNavigationLink|addNavigationLinks|restoreDesktopTools/);
  assert.match(headerSource, /if \(isNarrow\) restorePriorityLinks\(\);[\s\S]*?else movePriorityLinksOut\(\)/);
  assert.match(styles, /\.search-toggle\s*\{[\s\S]*?width:\s*44px;[\s\S]*?height:\s*44px;[\s\S]*?flex:\s*0 0 44px;/);
  assert.match(styles, /\.search-toggle svg\s*\{[\s\S]*?width:\s*20px;[\s\S]*?height:\s*20px;[\s\S]*?stroke-width:\s*2;/);

  assert.match(
    headerSource,
    /github\.setAttribute\('data-header-persistent', 'true'\);[\s\S]*?inner\.insertBefore\(github, nav\.nextSibling\)/
  );
  assert.match(headerSource, /classList\.contains\('search-toggle'\)/);
  assert.ok(movableTools, 'compact header tool filter is missing');
  ['priorityNav', 'github', 'search'].forEach(control => {
    assert.match(movableTools[0], new RegExp(`child !== ${control}`));
  });
  assert.match(headerSource, /function appendTool\(child\) \{[\s\S]*?tts-toggle[\s\S]*?tools\.appendChild\(child\)/);
  assert.match(headerSource, /new MutationObserver\([\s\S]*?isMovableTool\(added\[j\]\)[\s\S]*?appendTool\(added\[j\]\)/);

  assert.match(headerSource, /toggle\.setAttribute\('aria-controls', nav\.id\)/);
  assert.match(headerSource, /toggle\.setAttribute\('aria-expanded', open \? 'true' : 'false'\)/);
  assert.match(headerSource, /event\.key !== 'ArrowDown'[\s\S]*?setOpen\(true, false\)[\s\S]*?firstLink\.focus\(\)/);
  assert.match(headerSource, /open && !header\.contains\(event\.target\)[\s\S]*?setOpen\(false, false\)/);
  assert.match(headerSource, /event\.key === 'Escape'[\s\S]*?setOpen\(false, true\)/);

  assert.match(styles, /\.header-inner\s*\{[\s\S]*?width: 100%;[\s\S]*?max-width: 1480px;[\s\S]*?min-width: 0;/);
  assert.match(styles, /\.header-nav,\s*\n\.header-priority-nav\s*\{[\s\S]*?white-space: nowrap;/);
  assert.match(styles, /\.header-priority-nav\s*\{[\s\S]*?\.header-inner > \.header-github[\s\S]*?\.header-inner > \.search-toggle[\s\S]*?\.header-nav\s*\{[\s\S]*?width: min\(360px, calc\(100vw - 32px\)\);[\s\S]*?overflow-y: auto;/);
  assert.match(styles, /@media \(max-width: 820px\) \{[\s\S]*?\.header-priority-nav\s*\{\s*display: none;[\s\S]*?\.header-inner > \.header-github[\s\S]*?\.header-inner > \.search-toggle/);
  assert.match(styles, /@media \(max-width: 480px\) \{[\s\S]*?\.header-inner > \.header-github svg\s*\{\s*display: none;[\s\S]*?\.header-inner > \.header-github::before/);
});

test('website motion contracts keep interaction state stable and compositor-friendly', () => {
  const homepage = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const appSource = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
  const agentSource = fs.readFileSync(path.join(__dirname, 'figures-agents-alignment.js'), 'utf8');
  const ttsSource = fs.readFileSync(path.join(__dirname, 'tts.js'), 'utf8');
  const roadmapSource = fs.readFileSync(path.join(__dirname, 'roadmap.js'), 'utf8');

  assert.doesNotMatch(homepage, /stat-row|statRows|statExport/, 'the homepage keeps no progress-bar block');
  assert.match(appSource, /barFill\.style\.transform = 'scaleX\('/);
  assert.doesNotMatch(appSource, /barFill\.style\.width\s*=/);
  assert.doesNotMatch(appSource, /initScrollExplode\s*\(/);

  const agentLoop = agentSource.match(/function agentLoop\(host\) \{[\s\S]*?\n  \}\n\n  \/\/ .* react-trace/);
  assert.ok(agentLoop, 'persistent Agent Loop renderer is missing');
  const agentSteps = agentLoop[0].match(/var steps = \[([\s\S]*?)\n    \];/);
  assert.ok(agentSteps, 'Agent Loop step sequence is missing');
  assert.equal((agentSteps[1].match(/\{ node:/g) || []).length, 12);
  assert.match(agentLoop[0], /transition:stroke 180ms[^'\"]*,opacity 180ms/);
  assert.doesNotMatch(agentLoop[0], /transition:[^'\"]*stroke-width/);
  assert.doesNotMatch(agentLoop[0], /edgeEls\[i\]\.setAttribute\('stroke-width'/);
  assert.match(agentLoop[0], /STEP ' \+ \(state\.step \+ 1\) \+ ' OF 12/);

  const place = ttsSource.match(/function place\(x, y, persist, limits\) \{[\s\S]*?\n  \}/);
  const placeDuringDrag = ttsSource.match(/function placeDuringDrag\(x, y, limits\) \{[\s\S]*?\n  \}/);
  assert.ok(place && placeDuringDrag, 'TTS placement functions are missing');
  assert.match(place[0], /style\.transform = 'translate3d\('/);
  assert.match(placeDuringDrag[0], /style\.transform = 'translate3d\('/);
  assert.doesNotMatch(place[0] + placeDuringDrag[0], /style\.(?:left|top)\s*=/);
  assert.match(ttsSource, /if \(!els\.bar \|\| els\.bar\.classList\.contains\('is-placed'\)\) return;/);
  assert.match(ttsSource, /function glide\(now\)[\s\S]*?place\(x, y, false, limits\)/);
  assert.match(ttsSource, /return !!\(reducedMotion && reducedMotion\.matches\)/);
  assert.match(ttsSource, /if \(event\.matches\) commitDragInertiaForReducedMotion\(\)/);
  assert.match(ttsSource, /reducedMotion\.addEventListener\('change', reducedMotionListener\)/);

  assert.match(roadmapSource, /group\.addEventListener\('keydown'[\s\S]*?togglePhaseSelection\(phase\.id, \{ animate: false \}\)/);
  assert.match(roadmapSource, /jump\.addEventListener\('change'[\s\S]*?selectPhase\(id, \{ updateHistory: true, animate: false \}\)/);
  assert.match(roadmapSource, /event\.key === 'Escape'[\s\S]*?clearSelection\(true, \{ animate: false \}\)/);
  assert.match(roadmapSource, /var keyboardTriggered = event\.detail === 0;[\s\S]*?animate: !keyboardTriggered/);
});

test('TTS continuation accepts canonical and legacy lesson routes under one route key', () => {
  const source = fs.readFileSync(path.join(__dirname, 'tts.js'), 'utf8');
  const routeKeySource = source.match(/function routeKey\(url\) \{[\s\S]*?\n  \}/);
  const continuationSource = source.match(/function isLessonContinuationLink\(link\) \{[\s\S]*?\n  \}/);
  assert.ok(routeKeySource, 'TTS route key helper is missing');
  assert.ok(continuationSource, 'TTS continuation helper is missing');

  const origin = 'https://aiengineeringfromscratch.com';
  const context = {
    URL,
    URLSearchParams,
    location: {
      href: origin + '/lesson?path=phases%2F00-setup-and-tooling%2F01-dev-environment',
      origin,
    },
  };
  vm.runInNewContext(
    `${routeKeySource[0]}\n${continuationSource[0]}\nthis.routeKey = routeKey; this.isLessonContinuationLink = isLessonContinuationLink;`,
    context
  );

  const query = 'path=phases%2F00-setup-and-tooling%2F01-dev-environment&learningPath=software-engineering-fundamentals';
  assert.equal(context.routeKey(origin + '/lesson.html?' + query), context.routeKey(origin + '/lesson?' + query));
  const link = href => ({ href, matches: selector => selector === '.lesson-nav-btn,.continue-link' });
  assert.equal(context.isLessonContinuationLink(link(origin + '/lesson?' + query)), true);
  assert.equal(context.isLessonContinuationLink(link(origin + '/lesson.html?' + query)), true);
  assert.equal(context.isLessonContinuationLink(link(origin + '/certification?id=claude-architect')), false);
});

test('learning path query and Enter fallback open the first result predictably', () => {
  assert.equal(
    learningPathDestination('phases/13-tools-and-protocols/22-skills-and-agent-sdks', 'agent-skills'),
    '/lessons/13-tools-and-protocols/22-skills-and-agent-sdks/?learningPath=agent-skills'
  );
  assert.equal(resultIndexForEnter(-1, 5), 0);
  assert.equal(resultIndexForEnter(3, 5), 3);
  assert.equal(resultIndexForEnter(-1, 0), -1);
});

test('career lessons return to their exact learning paths guide without a fake catalog search', () => {
  const lessonHtml = fs.readFileSync(path.join(__dirname, 'lesson.html'), 'utf8');

  assert.match(lessonHtml, /var pathReturnHref = '\/catalog\.html';/);
  assert.match(lessonHtml, /if \(learningPath\.kind === 'career-route'\)/);
  assert.match(lessonHtml, /pathReturnHref = '\/learning-paths\.html#career-route-' \+ encodeURIComponent\(learningPath\.id\);/);
  assert.match(lessonHtml, /pathReturnLabel = '返回职业路线';/);
  assert.match(lessonHtml, /href="' \+ pathReturnHref \+ '">&larr; ' \+ pathReturnLabel/);
  assert.doesNotMatch(lessonHtml, /catalog\.html\?q=' \+ encodeURIComponent\(learningPath\.title/);
});

test('exact Agent Skills search ranks the focused path before individual lessons', () => {
  global.LEARNING_PATHS = [{
    id: 'agent-skills',
    title: 'Agent Skills Engineering',
    summary: 'A focused route.',
    estimatedMinutes: 570,
    lessons: [{ path: 'phases/13-tools-and-protocols/22-skills-and-agent-sdks' }],
  }];
  global.PHASES = [{
    id: 13,
    name: 'Tools and Protocols',
    lessons: [{
      name: 'Agent Skills: Portable Contract and Runtime Boundary',
      summary: 'Learn agent skills.',
      url: 'https://github.com/rohitg00/ai-engineering-from-scratch/tree/main/phases/13-tools-and-protocols/22-skills-and-agent-sdks/',
    }],
  }];

  try {
    rebuildIndex();
    const [first] = search('Agent Skills');
    assert.equal(first.kind, 'learning-path');
    assert.equal(first.url, '/lessons/13-tools-and-protocols/22-skills-and-agent-sdks/?learningPath=agent-skills');
  } finally {
    delete global.LEARNING_PATHS;
    delete global.PHASES;
    rebuildIndex();
  }
});

test('lesson reader keeps learning-path context and renders a copyable full-depth install', () => {
  const lessonHtml = fs.readFileSync(path.join(__dirname, 'lesson.html'), 'utf8');

  assert.match(lessonHtml, /'mcp-engineering': 'model-context-protocol'/);
  assert.match(lessonHtml, /requestedLearningPathId = LEARNING_PATH_ID_ALIASES\[incomingLearningPathId\]/);
  assert.match(lessonHtml, /searchParams\.set\('learningPath', pathId\)/);
  assert.match(lessonHtml, /var href = lessonHref\(path\);[\s\S]*?'learningPath=' \+ encodeURIComponent\(learningPath\.id\)/);
  assert.doesNotMatch(lessonHtml, /return 'lesson\?path=' \+ encodeURIComponent\(path\) \+[\s\S]{0,100}'&learningPath='/);
  assert.match(lessonHtml, /'第 ' \+ \(focusedIndex \+ 1\) \+ '\/' \+ focusedLessons\.length \+ ' 课'/);
  assert.match(lessonHtml, /prerequisitePaths: pathEntry/);
  assert.match(lessonHtml, /prerequisiteChecks: pathEntry/);
  assert.match(lessonHtml, /data-prerequisite-paths/);
  assert.match(lessonHtml, /learningPathEntryLocked/);
  assert.match(lessonHtml, /firstId = linkUnmetLearningPathCheckIds\(link\)\[0\]/);
  assert.match(lessonHtml, /data-learning-path-prerequisite-callout="true"/);
  assert.match(lessonHtml, /function linkUnmetLearningPathPrerequisitePaths\(link\)/);
  assert.match(lessonHtml, /function ensureLearningPathPrerequisiteCallout\(link\)/);
  assert.match(lessonHtml, /var pathCallout = button \? null : ensureLearningPathPrerequisiteCallout\(link\)/);
  assert.match(lessonHtml, /feedbackTarget\.scrollIntoView/);
  assert.match(lessonHtml, /feedbackTarget\.focus\(\)/);
  assert.match(lessonHtml, /var nextLocked = learningPathMode && learningPathEntryLocked\(next\)/);
  assert.match(lessonHtml, /var SOURCE_OWNER = [^;]+\? SOURCE_CONFIG\.owner : 'fancyboi999'/);
  assert.match(lessonHtml, /var SOURCE_REPO = [^;]+\? SOURCE_CONFIG\.repo : 'ai-engineering-from-scratch-zh'/);
  assert.doesNotMatch(lessonHtml, /url \+= '&(?:fromTrack|track)='/);
  assert.match(
    lessonHtml,
    /data-learning-path-gate-label>'\s*\+\s*\(nextLocked\s*\?\s*'尚未解锁'\s*:\s*'下一节 &rarr;'\)/
  );
  assert.doesNotMatch(lessonHtml, /\|\| \{ id: checkId, title: checkId, description: '' \}/);
  assert.match(lessonHtml, /learningPathPrerequisiteCallout\(nextRequired/);
  assert.match(lessonHtml, /--skill ' \+ skillName \+ ' --full-depth/);
  assert.match(lessonHtml, /class="output-btn output-install-copy"/);
  assert.match(lessonHtml, /class="output-btn output-install-toggle" type="button" aria-expanded="false" aria-controls="' \+ installId/);
  assert.match(lessonHtml, /btn\.setAttribute\('aria-expanded', expanded \? 'true' : 'false'\)/);
  assert.match(lessonHtml, /currentLessonIndex - 1/);
  assert.doesNotMatch(lessonHtml, /currentLessonIndex - 2/);
  assert.match(lessonHtml, /需要先 clone 本仓库/);
  assert.doesNotMatch(lessonHtml, /git rev-parse --show-toplevel/);
  assert.match(lessonHtml, /lessonQuizCorrectAnswers\[qid\] = q\.correct/);
  assert.doesNotMatch(lessonHtml, /data-correct=/);
  assert.match(lessonHtml, /在 Claude、Cursor、Codex、OpenClaw、Hermes/);
  assert.match(lessonHtml, /\/check-understanding/);
  assert.match(lessonHtml, /把这节课落实成行动/);
  assert.match(lessonHtml, /if \(article && !article\.querySelector\('#lessonActionPanel'\)\) renderLessonActionPanel\(article\)/);
  assert.match(lessonHtml, /data-checkpoint="read"/);
  assert.match(lessonHtml, /data-checkpoint="built"/);
  assert.match(lessonHtml, /data-checkpoint="ran"/);
  assert.match(lessonHtml, /data-checkpoint="evidence"/);
  assert.match(lessonHtml, /data-lesson-complete="true"/);
  assert.match(lessonHtml, /learningPath\.estimatedMinutes/);
  assert.match(lessonHtml, /entry\.checkpointEvidence/);
  assert.match(lessonHtml, /quickStart\.expectedEvidence/);
  assert.match(lessonHtml, /function repoRootCommand\(filename, path\)/);
  assert.equal((lessonHtml.match(/repoRootCommand\(file\.name, filePath\)/g) || []).length, 2);
  assert.match(lessonHtml, /\.code-card-run \{[\s\S]*?white-space: pre-wrap;[\s\S]*?overflow-wrap: anywhere;/);
  assert.doesNotMatch(lessonHtml, /\.code-card-run::-[a-z-]*scrollbar/);
  assert.match(lessonHtml, /\.output-cards,[\s\S]*?\.code-cards \{[\s\S]*?grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
  assert.match(lessonHtml, /\.code-card \{[\s\S]*?display: grid;[\s\S]*?grid-template-rows: auto minmax\(0, 1fr\) auto;[\s\S]*?height: 100%;/);
  assert.match(lessonHtml, /\.code-card-actions \{[\s\S]*?grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
  assert.match(lessonHtml, /\.code-cards:not\(\.single\) \.code-card:last-child:nth-child\(odd\) \{[\s\S]*?grid-column: 1 \/ -1;/);
  assert.match(lessonHtml, /\.output-card-heading \{[\s\S]*?display: flex;[\s\S]*?flex-wrap: wrap;/);
  assert.match(lessonHtml, /\.output-card-name \{[\s\S]*?overflow-wrap: anywhere;[\s\S]*?word-break: normal;/);
  assert.match(lessonHtml, /\.output-cards\.single \.output-card \{[\s\S]*?grid-template-columns: minmax\(0, 1fr\) auto;[\s\S]*?align-items: center;/);
  assert.match(lessonHtml, /\.output-cards\.single \.output-actions \{[\s\S]*?grid-column: 2;[\s\S]*?grid-row: 1;[\s\S]*?margin-top: 0;/);
  assert.match(lessonHtml, /\.output-cards\.single \.output-card--stacked-actions \{[\s\S]*?grid-template-columns: minmax\(0, 1fr\);[\s\S]*?align-items: start;/);
  assert.match(lessonHtml, /\.output-cards\.single \.output-card--stacked-actions \.output-actions \{[\s\S]*?grid-column: 1;[\s\S]*?grid-row: auto;[\s\S]*?justify-content: flex-start;/);
  assert.match(lessonHtml, /var actionCount = 1 \+ \(bundleUrl \? 1 : 0\) \+ \(installHint \? 1 : 0\) \+ \(installCommand \? 1 : 0\);/);
  assert.match(lessonHtml, /actionCount > 2 \? ' output-card--stacked-actions' : ''/);
  assert.match(lessonHtml, /\.output-cards\.single \.output-install-hint \{[\s\S]*?grid-column: 1 \/ -1;/);
  assert.match(lessonHtml, /var visibleOutputs = Array\.isArray\(data\) \? data\.filter\(isRenderableOutput\) : \[\];/);
  assert.match(lessonHtml, /name\.charAt\(0\) !== '\.'/);
  assert.match(lessonHtml, /else if \(isMarkdownOutput\(file\)\)/);
  assert.match(lessonHtml, /data-output-description=/);
  assert.match(lessonHtml, /if \(!response\.ok\) throw new Error\('fetch-failed'\)/);
  assert.doesNotMatch(lessonHtml, /extractFrontmatterDesc/);
  assert.doesNotMatch(lessonHtml, /id="desc-/);
  assert.match(lessonHtml, /@media \(max-width: 768px\) \{[\s\S]*?\.output-cards,[\s\S]*?\.code-cards \{ grid-template-columns: 1fr; \}/);
  assert.match(lessonHtml, /@media \(max-width: 480px\) \{[\s\S]*?\.code-card-actions,[\s\S]*?\.output-actions \{[\s\S]*?grid-template-columns: 1fr;/);
  assert.match(lessonHtml, /仓库根目录（包含 README\.md 和 phases\/ 的目录）运行/);
  assert.doesNotMatch(lessonHtml, /shell is anywhere inside the repository/);
  assert.match(lessonHtml, /learningPath = !certificationMode && !certificationSupplementalMode && !certificationFoundation\s*\? findLearningPath\(requestedLearningPathId\)\s*:\s*null/);
  assert.doesNotMatch(lessonHtml, /inferLearningPath\(lessonPath\)/);
  assert.doesNotMatch(lessonHtml, /preferredIds = \['agent-skills', 'model-context-protocol'\]/);
  assert.match(lessonHtml, /代码围栏不自动等于可运行程序/);
  assert.equal((lessonHtml.match(/var fetchOptions = localPreview \? \{ cache: 'no-store' \} : undefined/g) || []).length, 2);
  assert.match(lessonHtml, /fetch\(rawUrl, fetchOptions\)/);
  assert.match(lessonHtml, /fetch\(quizUrl, fetchOptions\)/);
  assert.doesNotMatch(lessonHtml, /<script src="figures(?:\.js|-(?!manifest))/);
  assert.match(lessonHtml, /<script src="figure-manifest\.js/);
  const localeLoaderVersion = crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, 'figures-manifest.js'))).digest('hex').slice(0, 12);
  assert.ok(lessonHtml.includes('<script src="figures-manifest.js?v=' + localeLoaderVersion + '"'),
    'the lesson must load the current content-addressed locale loader');
  assert.ok(lessonHtml.includes('<script src="progress.js?v=' + sharedScriptVersion('progress.js') + '"'));
  assert.match(fs.readFileSync(path.join(__dirname, 'lesson-figures.js'), 'utf8'), /providerBaseUrl \+ provider/);
  assert.match(lessonHtml, /mermaidPromise = import\(MERMAID_URL\)/);
  const mermaidUrls = ['site/lesson.html', 'skills/lesson-screen/templates/frame.html'].map(name => (
    fs.readFileSync(path.join(__dirname, '..', name), 'utf8').match(/https:\/\/cdn\.jsdelivr\.net\/npm\/mermaid@[^'"]+/g)
  ));
  assert.match(mermaidUrls[0][0], /mermaid@\d+\.\d+\.\d+\//, 'a floating major version can change every diagram without a commit');
  assert.equal(mermaidUrls[0].length, 1, 'the version lives in one constant');
  assert.deepEqual(mermaidUrls[1], mermaidUrls[0], 'lessons and lesson screens render with the same version');
});

test('MCP lesson labs override legacy figures with modern inspectable protocol outcomes', () => {
  const root = path.resolve(__dirname, '..');
  const manifest = buildFigureProviderManifest(root, __dirname);
  const moduleSource = fs.readFileSync(path.join(__dirname, 'figures-mcp.js'), 'utf8');
  const legacyIndex = manifest.providerOrder.indexOf('figures-tools3.js');
  const mcpIndex = manifest.providerOrder.indexOf('figures-mcp.js');

  assert.ok(legacyIndex >= 0);
  assert.ok(mcpIndex > legacyIndex);
  assert.deepEqual(manifest.providersByFigure['t3-dispatch-loop'], [
    'figures-tools3.js',
    'figures-mcp.js',
  ]);
  assert.equal(manifest.providersByFigure['mcp-tool-call'].at(-1), 'figures-mcp.js');

  const expectedFigureIds = [
    'mcp-tool-call',
    't3-dispatch-loop',
    'tp-client-merge',
    'tp-transport-handshake',
    't3-primitive-sort',
    't3-sampling-flip',
    't3-roots-boundary',
    'tp-task-lifecycle',
    't3-ui-sandbox',
    'tp-tool-poisoning',
    't3-scope-stepup',
    't3-gateway-funnel',
    't3-jwks-rotate',
    'mcp-contract-pipeline',
    'mcp-reliability-race',
    'mcp-registry-admission',
    'mcp-conformance-operations',
  ].sort();
  const logic = loadMcpLabLogic();
  assert.deepEqual(logic.registeredFigureIds, expectedFigureIds);

  assert.doesNotMatch(moduleSource, /repeatCount\s*[:=]/);
  assert.doesNotMatch(moduleSource, /rpcRequest\([^)]*notifications\/progress/);
  assert.doesNotMatch(moduleSource, /httpStatus:\s*202|HTTP 202|202 Accepted|accept-no-response/);
  assert.match(moduleSource, /el\('figure'/);
  assert.match(moduleSource, /el\('figcaption'/);
  assert.match(moduleSource, /'aria-live': 'polite'/);
  assert.match(moduleSource, /'aria-pressed'/);
  assert.match(moduleSource, /prefers-reduced-motion:reduce/);
  assert.match(moduleSource, /@media\(max-width:640px\)/);
  assert.match(moduleSource, /\.mcp-lab__scenario,\.mcp-lab__choice,\.mcp-lab__action\{transition:transform var\(--motion-press,160ms\) var\(--ease-out/);
  assert.match(moduleSource, /\.mcp-lab__stage\{transition:transform var\(--motion-drawer,250ms\) var\(--ease-in-out/);
  assert.match(moduleSource, /opacity var\(--motion-feedback,180ms\) var\(--ease-out/);
  assert.match(moduleSource, /var stageViews = \[\]/);
  assert.match(moduleSource, /if \(stageViews\[index\]\) return stageViews\[index\]/);
  assert.match(moduleSource, /pipeline\.appendChild\(node\)/);
  assert.match(moduleSource, /stageView\.node\.hidden = false/);
  assert.doesNotMatch(moduleSource, /pipeline\.(?:replaceChildren|innerHTML\s*=|textContent\s*=)/);

  for (const figureId of expectedFigureIds) {
    const host = logic.renderFigure(figureId);
    const figures = logic.findAll(host, node => node.tagName === 'FIGURE');
    assert.equal(figures.length, 1, `${figureId} must render one semantic figure`);
    const figure = figures[0];
    const captions = logic.findAll(figure, node => node.tagName === 'FIGCAPTION');
    assert.equal(captions.length, 1, `${figureId} must render one figcaption`);
    assert.ok(captions[0].textContent.trim(), `${figureId} must explain its outcome`);
    const titleId = figure.getAttribute('aria-labelledby');
    assert.ok(titleId && logic.document.getElementById(titleId), `${figureId} must label its figure`);

    const verdict = logic.findAll(figure, node => node.getAttribute && node.getAttribute('class') === 'mcp-lab__verdict')[0];
    assert.equal(verdict.getAttribute('role'), 'status');
    assert.equal(verdict.getAttribute('aria-live'), 'polite');
    assert.equal(verdict.getAttribute('aria-atomic'), 'true');

    const scenarioButtons = logic.findAll(figure, node =>
      node.tagName === 'BUTTON' && String(node.className).split(/\s+/).includes('mcp-lab__scenario')
    );
    assert.ok(scenarioButtons.length > 1, `${figureId} must expose multiple scenarios`);
    assert.equal(scenarioButtons[0].getAttribute('aria-pressed'), 'true');
    assert.equal(scenarioButtons[1].getAttribute('aria-pressed'), 'false');
    scenarioButtons[1].click();
    assert.equal(scenarioButtons[0].getAttribute('aria-pressed'), 'false');
    assert.equal(scenarioButtons[1].getAttribute('aria-pressed'), 'true');

    const action = logic.findAll(figure, node =>
      node.tagName === 'BUTTON' && String(node.className).split(/\s+/).includes('mcp-lab__action')
    )[0];
    const runBefore = figure.getAttribute('data-run');
    action.click();
    assert.notEqual(figure.getAttribute('data-run'), runBefore);
    assert.ok(verdict.getAttribute('data-announced'));
  }

  const styles = logic.document.getElementById('mcp-lab-styles');
  assert.ok(styles, 'rendering must install the MCP lab styles');
  assert.match(styles.textContent, /@media\(max-width:640px\)/);
  assert.match(styles.textContent, /@media\(prefers-reduced-motion:reduce\)/);
  assert.match(styles.textContent, /transform:none!important/);
  assert.equal(
    logic.document.head.children.filter(child => child.id === 'mcp-lab-styles').length,
    1,
    'rendering many labs must not duplicate the style element'
  );
});

test('MCP evaluators expose each protocol boundary in its owning scenario', () => {
  const logic = loadMcpLabLogic();
  const byId = (entries, id) => entries.find(entry => entry.id === id);

  const discovery = plainMcpValue(logic.evaluateRequestScenario(byId(logic.requestScenarios, 'discover')));
  assert.equal(discovery.evidence.request.body.method, 'server/discover');
  assert.equal(discovery.evidence.request.body.params._meta['io.modelcontextprotocol/protocolVersion'], '2026-07-28');
  assert.deepEqual(discovery.evidence.request.body.params._meta['io.modelcontextprotocol/clientCapabilities'], { tools: {} });
  assert.equal(discovery.evidence.request.body.params._meta['io.modelcontextprotocol/clientInfo'].name, 'course-host');
  assert.equal(discovery.evidence.request.headers['MCP-Protocol-Version'], '2026-07-28');
  assert.equal(discovery.evidence.request.headers['Mcp-Method'], 'server/discover');
  assert.deepEqual(discovery.evidence.response.body.result.supportedVersions, ['2026-07-28']);
  assert.equal(discovery.evidence.response.body.result._meta['io.modelcontextprotocol/serverInfo'].name, 'notes-replica-b');

  const subscription = plainMcpValue(logic.evaluateTransport(byId(logic.transportScenarios, 'listen')));
  assert.equal(subscription.evidence.request.body.method, 'subscriptions/listen');
  assert.equal(subscription.evidence.response.events[0].params._meta['io.modelcontextprotocol/subscriptionId'], 'listen-1');

  const retry = plainMcpValue(logic.evaluateRetry(byId(logic.retryScenarios, 'valid')));
  assert.equal(retry.evidence.firstResponse.result.resultType, 'input_required');
  assert.ok(retry.evidence.firstResponse.result.inputRequests.pick_files);
  assert.ok(retry.evidence.retryRequest.params.inputResponses.pick_files);
  assert.equal(retry.evidence.retryRequest.params.requestState, retry.evidence.firstResponse.result.requestState);
  assert.equal(retry.evidence.finalResponse.result.resultType, 'complete');
  assert.deepEqual(retry.evidence.finalResponse.result.structuredContent.filesUsed, ['README.md', 'server.py', 'docs/intro.md']);

  const completion = plainMcpValue(logic.evaluateContract(byId(logic.contractScenarios, 'completion')));
  assert.equal(completion.evidence.callRequest.method, 'completion/complete');
  const cursor = plainMcpValue(logic.evaluateContract(byId(logic.contractScenarios, 'cursor')));
  assert.equal(cursor.evidence.callResponse.result.nextCursor, 'cur_J9opaque');
  assert.equal(cursor.evidence.continuationRequest.params.cursor, 'cur_J9opaque');

  const taskInput = plainMcpValue(logic.evaluateTask(byId(logic.taskScenarios, 'input')));
  assert.equal(taskInput.evidence.request.method, 'tasks/get');
  assert.ok(taskInput.evidence.response.result.inputRequests.approve_outline);
  const taskUpdate = plainMcpValue(logic.evaluateTask(byId(logic.taskScenarios, 'update')));
  assert.equal(taskUpdate.evidence.request.method, 'tasks/update');
  assert.equal(taskUpdate.evidence.request.params.inputResponses.approve_outline.action, 'accept');
  const taskCancelled = plainMcpValue(logic.evaluateTask(byId(logic.taskScenarios, 'cancelled')));
  assert.equal(taskCancelled.evidence.request.method, 'tasks/cancel');
  assert.equal(taskCancelled.evidence.after.status, 'cancelled');

  const app = plainMcpValue(logic.evaluateApp(byId(logic.appScenarios, 'lifecycle')));
  const descriptor = app.evidence.toolDiscovery.result.tools[0];
  assert.equal(descriptor._meta.ui.resourceUri, 'ui://notes/timeline.html');
  assert.equal(app.evidence.uiResourceRead.params.uri, descriptor._meta.ui.resourceUri);
  assert.deepEqual(app.evidence.bridge.map(message => message.method).filter(Boolean), [
    'ui/initialize',
    'ui/notifications/initialized',
  ]);

  const collision = plainMcpValue(logic.evaluateMerge(byId(logic.mergeScenarios, 'collision'), 'prefix'));
  assert.deepEqual(collision.evidence.collisions, ['search']);
  assert.equal(collision.evidence.canonicalRouteTable['issues/search'].peer, 'issues');

  const oauth = plainMcpValue(logic.evaluateOAuth(byId(logic.oauthScenarios, 'valid')));
  assert.equal(oauth.evidence.boundaryValues.protectedResource, oauth.evidence.boundaryValues.requestedResource);
  assert.equal(oauth.evidence.boundaryValues.tokenAudience, oauth.evidence.boundaryValues.requestedResource);
  assert.equal(oauth.evidence.boundaryValues.returnedIss, oauth.evidence.boundaryValues.authorizationServer);
  const opaque = plainMcpValue(logic.evaluateJwks(byId(logic.jwksScenarios, 'opaque')));
  assert.equal(opaque.evidence.token.format, 'opaque');
  assert.match(opaque.evidence.actions.join(' '), /introspection/);
  const singleflight = plainMcpValue(logic.evaluateJwks(byId(logic.jwksScenarios, 'singleflight')));
  assert.match(singleflight.evidence.actions.join(' '), /singleflightRefresh/);

  const drift = plainMcpValue(logic.evaluateDrift(byId(logic.driftScenarios, 'aligned')));
  assert.equal(drift.evidence.identityRule, 'display name and serverInfo are not security identity');
  const conformance = plainMcpValue(logic.evaluateConformance(byId(logic.conformanceScenarios, 'unknown-result'), 'differential'));
  assert.equal(conformance.kind, 'nonconformant');
  assert.deepEqual(conformance.evidence.normalizedDiff.map(entry => entry.path), ['$.decision', '$.normalized']);
});

test('every Agent Skills figure mounts through the shared lesson runtime', () => {
  const rootPath = path.resolve(__dirname, '..');
  const manifest = buildFigureProviderManifest(rootPath, __dirname);
  const figureIds = Object.entries(manifest.providersByFigure)
    .filter(([, providers]) => providers.at(-1) === 'figures-agent-skills.js')
    .map(([figureId]) => figureId)
    .sort();
  assert.equal(figureIds.length, 19);

  const runtime = loadFigureRuntime({ reducedMotion: true });
  vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, 'figures-agent-skills.js'), 'utf8'),
    {
      console,
      document: runtime.window.document,
      window: runtime.window,
    },
    { filename: path.join(__dirname, 'figures-agent-skills.js') }
  );

  const hosts = figureIds.map(figureId => {
    const host = runtime.element('div');
    host.dataset.figure = figureId;
    return host;
  });
  const root = runtime.element('article');
  root.querySelectorAll = selector => selector === '.lesson-figure[data-figure]' ? hosts : [];
  runtime.window.mountLessonFigures(root);

  const findDescendant = (node, predicate) => {
    if (predicate(node)) return node;
    for (const child of node.children || []) {
      const match = findDescendant(child, predicate);
      if (match) return match;
    }
    return null;
  };

  for (const host of hosts) {
    assert.equal(host.dataset.lfMounted, '1', `${host.dataset.figure} did not mount`);
    assert.ok(
      findDescendant(host, node => node.className === 'asf-shell'),
      `${host.dataset.figure} did not render its staged shell`
    );
    const range = findDescendant(host, node => node.className === 'asf-range');
    assert.ok(range, `${host.dataset.figure} did not render its step control`);
    assert.match(range.getAttribute('aria-valuetext'), /^Step \d+ of \d+:/);
  }

  runtime.window.AIFSFigureRuntime.disposeRoot(root);
});

test('lesson figures never animate a color through CSS var() values', () => {
  const manifest = buildFigureProviderManifest(path.resolve(__dirname, '..'), __dirname);
  const runtime = loadFigureRuntime({ reducedMotion: true });
  const context = { console, document: runtime.window.document, window: runtime.window };
  for (const provider of manifest.providerOrder) {
    const file = path.join(__dirname, provider);
    vm.runInNewContext(fs.readFileSync(file, 'utf8'), context, { filename: file });
  }

  const colorAttributes = new Set(['fill', 'stroke', 'stop-color', 'color', 'flood-color', 'lighting-color']);
  const offenders = new Set();
  const visit = (figureId, node) => {
    const attribute = node.getAttribute ? node.getAttribute('attributeName') : null;
    if (colorAttributes.has(attribute)) {
      const values = ['values', 'from', 'to'].map(name => node.getAttribute(name) || '').join(';');
      if (values.includes('var(')) offenders.add(`${figureId} animates ${attribute} through var()`);
    }
    for (const child of node.children || []) visit(figureId, child);
  };

  const figures = Object.entries(runtime.window.LESSON_FIGURES);
  let mounted = 0;
  for (const [figureId, figure] of figures) {
    const host = runtime.element('div');
    try {
      figure(host, {});
    } catch {
      continue;
    }
    mounted++;
    visit(figureId, host);
  }

  assert.ok(mounted >= figures.length * 0.95, `only ${mounted} of ${figures.length} figures mounted in the test DOM`);
  assert.deepEqual([...offenders], []);
});

test('figure manifest deterministically routes only providers needed by lesson figure IDs', () => {
  const root = path.resolve(__dirname, '..');
  const first = buildFigureProviderManifest(root, __dirname);
  const second = buildFigureProviderManifest(root, __dirname);
  const usedIds = discoverUsedFigureIds(root);

  assert.deepEqual(first, second);
  assert.deepEqual(first.providerOrder, discoverFigureProviderOrder(__dirname));
  assert.deepEqual(first.providerOrder.slice(0, FIGURE_PROVIDER_ORDER.length), FIGURE_PROVIDER_ORDER);
  assert.equal(
    first.providerVersions['figures.js'],
    crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, 'figures.js'), 'utf8')).digest('hex').slice(0, 12)
  );
  assert.ok(usedIds.length > 500);
  assert.ok(Object.keys(first.providersByFigure).length < usedIds.length, 'runtime-local figures should not load a provider');
  assert.deepEqual(first.providersByFigure['tokenizer-bpe'], ['figures.js']);
  const cloudLessons = Object.values(parseCertifications().lessonsByPath)
    .filter(lesson => /^certifications\/(google|aws)\//.test(lesson.path));
  for (const lesson of cloudLessons) {
    const ids = Array.from(lesson.markdown.matchAll(/```figure\s*\n\s*([a-z0-9-]+)/g), match => match[1]);
    assert.ok(ids.length > 0, lesson.path);
    const provider = lesson.path.startsWith('certifications/google/') ? 'figures-google-certifications.js'
      : /\/(4[0-9]|5[0-4])-/.test(lesson.path) ? 'figures-aws-ai-practitioner.js' : 'figures-aws.js';
    for (const id of ids) assert.deepEqual(first.providersByFigure[id], [provider], id);
  }
  for (const providers of Object.values(first.providersByFigure)) {
    const indexes = providers.map(provider => first.providerOrder.indexOf(provider));
    assert.deepEqual(indexes, [...indexes].sort((a, b) => a - b));
  }

  const manifestSource = serializeFigureProviderManifest(first);
  const manifestVersion = crypto.createHash('sha256').update(manifestSource).digest('hex').slice(0, 12);
  const runtimeSource = fs.readFileSync(path.join(__dirname, 'lesson-figures.js'), 'utf8');
  const runtimeVersion = crypto.createHash('sha256').update(runtimeSource).digest('hex').slice(0, 12);
  const lessonHtml = fs.readFileSync(path.join(__dirname, 'lesson.html'), 'utf8');
  assert.match(manifestSource, /window\.AIFS_FIGURE_PROVIDER_VERSIONS =/);
  assert.match(lessonHtml, new RegExp(`lesson-figures\\.js\\?v=${runtimeVersion}`));
  assert.match(lessonHtml, new RegExp(`figure-manifest\\.js\\?v=${manifestVersion}`));
});

function loadContextCacheConsumer({ failOnce = false } = {}) {
  const warnings = [];
  const runtimeConsole = { warn(...args) { warnings.push(args.map(String).join(' ')); } };
  const runtime = loadFigureRuntime({ reducedMotion: true, runtimeConsole });
  const requests = [];
  const context = {
    window: runtime.window, document: runtime.window.document,
    console: runtimeConsole,
  };
  const manifest = buildFigureProviderManifest(path.resolve(__dirname, '..'), __dirname);
  vm.runInNewContext(serializeFigureProviderManifest(manifest), context);
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'figures-manifest.js'), 'utf8'), context);
  const append = context.document.head.appendChild.bind(context.document.head);
  context.document.head.appendChild = script => {
    append(script);
    if (script.tagName !== 'script') return script;
    const provider = new URL(script.src, 'https://course.example/').pathname.replace(/^\//, '');
    requests.push(provider);
    queueMicrotask(() => {
      if (failOnce && provider === 'figures-llmeng.js') {
        failOnce = false;
        script.onerror();
        return;
      }
      try {
        vm.runInNewContext(fs.readFileSync(path.join(__dirname, provider), 'utf8'), context, { filename: provider });
        script.onload();
      } catch (error) { script.onerror(); throw error; }
    });
    return script;
  };
  const host = runtime.element('div');
  host.dataset.figure = '04-context-cache';
  const root = runtime.element('article');
  root.appendChild(host);
  root.querySelectorAll = selector => selector === '.lesson-figure[data-figure]' ? [host] : [];
  const localeRequests = ['lesson-figures.js', 'figures-llmeng.js', 'figures-claude-certifications.js']
    .map(file => 'figure-locales/' + file).filter(file => fs.existsSync(path.join(__dirname, file)));
  return { ...runtime, host, root, requests, warnings, localeRequests };
}

function cacheNodes(root, predicate) {
  const nodes = [];
  function visit(node) {
    if (predicate(node)) nodes.push(node);
    for (const child of node.children || []) visit(child);
  }
  visit(root);
  return nodes;
}

test('04 context cache consumer lazily loads real prefix and semantic renderers', async t => {
  const runtime = loadContextCacheConsumer();
  await Promise.all([
    runtime.window.AIFS_mountLessonFigures(runtime.root),
    runtime.window.AIFS_mountLessonFigures(runtime.root),
  ]);
  t.diagnostic(JSON.stringify({ fence: '04-context-cache', requests: runtime.requests, prefix: typeof runtime.window.LESSON_FIGURES['prompt-cache-hit'], semantic: typeof runtime.window.LESSON_FIGURES['semantic-cache'], inputCount: cacheNodes(runtime.host, node => node.tagName === 'input').length }));
  assert.equal(typeof runtime.window.LESSON_FIGURES['prompt-cache-hit'], 'function');
  assert.equal(typeof runtime.window.LESSON_FIGURES['semantic-cache'], 'function');
  assert.deepEqual(runtime.requests, ['figures-llmeng.js', 'figures-claude-certifications.js', ...runtime.localeRequests, 'figures-i18n-zh.js']);
  assert.equal(runtime.host.dataset.lfMounted, '1');
  assert.equal(cacheNodes(runtime.host, node => node.className === 'cf-shell').length, 1);
  let ranges = cacheNodes(runtime.host, node => node.tagName === 'input');
  assert.equal(ranges.length, 2, 'prefix controls must not be an empty stage');
  const output = () => cacheNodes(runtime.host, node => node.className === 'lf-num')[0].innerHTML;
  assert.match(output(), /^56\.0 /);
  ranges[0].value = '50';
  ranges[0].dispatchEvent({ type: 'input' });
  assert.match(output(), /^40\.0 /);
  let mode = cacheNodes(runtime.host, node => node.tagName === 'select')[0];
  mode.value = 'semantic';
  mode.dispatchEvent({ type: 'change' });
  ranges = cacheNodes(runtime.host, node => node.tagName === 'input');
  assert.equal(ranges.length, 1);
  assert.match(output(), /^4 /);
  assert.match(cacheNodes(runtime.host, node => node.className === 'lf-meta')[0].textContent, /0 of those hits/);
  ranges[0].value = '0.70';
  ranges[0].dispatchEvent({ type: 'input' });
  assert.match(output(), /^8 /);
  assert.match(cacheNodes(runtime.host, node => node.className === 'lf-meta')[0].textContent, /3 of those hits/);
  mode.value = 'prefix';
  mode.dispatchEvent({ type: 'change' });
  assert.match(output(), /^56\.0 /, 'switching back retains the original renderer defaults');
  runtime.window.AIFSFigureRuntime.disposeRoot(runtime.root);
  const remountHost = runtime.element('div');
  remountHost.dataset.figure = '04-context-cache';
  const remountRoot = runtime.element('article');
  remountRoot.appendChild(remountHost);
  remountRoot.querySelectorAll = selector => selector === '.lesson-figure[data-figure]' ? [remountHost] : [];
  await runtime.window.AIFS_mountLessonFigures(remountRoot);
  assert.equal(cacheNodes(remountHost, node => node.className === 'cf-shell').length, 1);
  assert.equal(runtime.requests.length, 3 + runtime.localeRequests.length, 'remount must reuse provider and locale loads');
  assert.deepEqual(runtime.warnings, []);
  t.diagnostic('prefix saved: 56.0% -> 40.0% (prefix 70 -> 50, hit 80); semantic: 4/10 hits, 0 wrong -> 8/10 hits, 3 wrong (threshold .85 -> .70); prefix reset: 56.0%');
});

test('04 context cache missing dependency fails loudly and retries without an empty mounted stage', async () => {
  const runtime = loadContextCacheConsumer({ failOnce: true });
  const sibling = runtime.element('div');
  sibling.dataset.figure = 'softmax-temperature';
  runtime.root.appendChild(sibling);
  runtime.root.querySelectorAll = selector => selector === '.lesson-figure[data-figure]' ? [runtime.host, sibling] : [];
  await runtime.window.AIFS_mountLessonFigures(runtime.root);
  assert.equal(runtime.host.dataset.lfMounted, undefined);
  assert.equal(runtime.host.children.length, 0);
  assert.ok(runtime.warnings.some(message => message.includes('prompt-cache-hit')), 'missing renderer must name its dependency');
  assert.equal(sibling.dataset.lfMounted, '1', 'a failed host must not block the next real figure');
  assert.ok(cacheNodes(sibling, node => node.tagName === 'input').length > 0);
  await runtime.window.AIFS_mountLessonFigures(runtime.root);
  assert.equal(runtime.host.dataset.lfMounted, '1');
  assert.equal(cacheNodes(runtime.host, node => node.tagName === 'input').length, 2);
  assert.deepEqual(runtime.requests, ['figures-llmeng.js', 'figures-claude-certifications.js', ...runtime.localeRequests, 'figures-i18n-zh.js', 'figures-llmeng.js']);
});

test('04 context cache manifest guard delegates unchanged and rewraps provider registrations once', async () => {
  const runtime = loadContextCacheConsumer();
  await runtime.window.AIFS_mountLessonFigures(runtime.root);
  const firstGuard = runtime.window.LESSON_FIGURES['04-context-cache'];
  await runtime.window.AIFS_mountLessonFigures(runtime.root);
  assert.equal(runtime.window.LESSON_FIGURES['04-context-cache'], firstGuard, 'repeat mounts must not stack guards');

  // Boundary-only spy: the separate consumer test executes the real providers.
  const calls = [];
  let disposed = 0;
  const disposer = () => { disposed++; };
  function replacement() {
    calls.push({ receiver: this, args: [...arguments] });
    return disposer;
  }
  runtime.window.LF.register({ '04-context-cache': replacement });
  await runtime.window.AIFS_mountLessonFigures(runtime.root);
  const guard = runtime.window.LESSON_FIGURES['04-context-cache'];
  assert.notEqual(guard, replacement, 'a newly registered provider must be validated');
  const receiver = {};
  const host = runtime.element('div');
  const cfg = { mode: 'semantic', threshold: 0.85 };
  const extra = {};
  assert.equal(guard.call(receiver, host, cfg, extra), disposer);
  assert.equal(calls[0].receiver, receiver);
  assert.deepEqual(calls[0].args, [host, cfg, extra]);
  await runtime.window.AIFS_mountLessonFigures(runtime.root);
  assert.equal(runtime.window.LESSON_FIGURES['04-context-cache'], guard);

  delete runtime.window.LESSON_FIGURES['semantic-cache'];
  assert.throws(() => guard(host, cfg), /04-context-cache -> semantic-cache/);
  assert.equal(calls.length, 1, 'missing dependency must not invoke the renderer');
  const retryHost = runtime.element('div');
  retryHost.dataset.figure = '04-context-cache';
  const retryRoot = runtime.element('article');
  retryRoot.appendChild(retryHost);
  retryRoot.querySelectorAll = selector => selector === '.lesson-figure[data-figure]' ? [retryHost] : [];
  await runtime.window.AIFS_mountLessonFigures(retryRoot);
  assert.equal(retryHost.dataset.lfMounted, undefined);
  assert.equal(retryHost.children.length, 0);
  assert.equal(calls.length, 1);
  assert.equal(disposed, 0);

  // Re-register the real dependency and retry the same host without new scripts.
  const registrations = {};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'figures-llmeng.js'), 'utf8'), {
    window: { LF: { ...runtime.window.LF, register(entries) { Object.assign(registrations, entries); } } },
  });
  runtime.window.LF.register({ 'semantic-cache': registrations['semantic-cache'] });
  await runtime.window.AIFS_mountLessonFigures(retryRoot);
  assert.equal(retryHost.dataset.lfMounted, '1');
  assert.equal(calls.length, 2);
  runtime.window.AIFSFigureRuntime.disposeRoot(retryRoot);
  assert.equal(disposed, 1, 'delegated disposer must remain owned by the shared runtime');
  assert.equal(runtime.requests.length, 3 + runtime.localeRequests.length);
});

test('04 context cache manifest requires real dependency registrations even with only its fence', t => {
  const repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aiefs-context-cache-'));
  t.after(() => fs.rmSync(repoRoot, { recursive: true, force: true }));
  const docs = path.join(repoRoot, 'certifications/claude/lessons/04-context-knowledge-memory-and-caching/docs');
  const siteDir = path.join(repoRoot, 'site');
  fs.mkdirSync(docs, { recursive: true });
  fs.mkdirSync(siteDir);
  fs.writeFileSync(path.join(docs, 'zh.md'), '```figure\n04-context-cache\n```');
  fs.writeFileSync(path.join(siteDir, 'lesson-figures.js'), '');
  for (const provider of ['figures-llmeng.js', 'figures-claude-certifications.js']) {
    fs.copyFileSync(path.join(__dirname, provider), path.join(siteDir, provider));
  }
  const order = ['figures-llmeng.js', 'figures-claude-certifications.js'];
  const manifest = buildFigureProviderManifest(repoRoot, siteDir, order);
  assert.deepEqual(manifest.providersByFigure, { '04-context-cache': order });
  assert.deepEqual(manifest.figureDependencies, { '04-context-cache': ['prompt-cache-hit', 'semantic-cache'] });
  assert.throws(() => buildFigureProviderManifest(repoRoot, siteDir, ['figures-claude-certifications.js']),
    /04-context-cache -> prompt-cache-hit.*04-context-cache -> semantic-cache/);
});

test('new figure provider modules are appended deterministically without disturbing legacy order', t => {
  const siteDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aiefs-figure-providers-'));
  t.after(() => fs.rmSync(siteDir, { recursive: true, force: true }));
  fs.writeFileSync(path.join(siteDir, 'figures.js'), '');
  fs.writeFileSync(path.join(siteDir, 'figures-zeta.js'), '');
  fs.writeFileSync(path.join(siteDir, 'figures-agent-skills.js'), '');
  fs.writeFileSync(path.join(siteDir, 'lesson-figures.js'), '');

  assert.deepEqual(discoverFigureProviderOrder(siteDir, ['figures.js']), [
    'figures.js',
    'figures-agent-skills.js',
    'figures-zeta.js',
  ]);
});

test('completion listeners see only saved work and can retry after a failed write', () => {
  const { api, storage } = loadProgressRuntime();
  const lesson = 'phases/00-setup-and-tooling/01-dev-environment';
  const snapshots = [];
  api.onChange(state => snapshots.push([...api.completedLessonPaths(state)]));
  const fail = () => { throw new Error('Storage unavailable'); };
  storage.set = fail;
  api.markLessonComplete(lesson);
  delete storage.set;
  api.markLessonComplete(lesson);
  storage.set = fail;
  api.unmarkLessonComplete(lesson);
  storage.delete = fail;
  api.reset();
  delete storage.set;
  api.unmarkLessonComplete(lesson);
  assert.deepEqual(snapshots, [[], [lesson], [lesson], [lesson], []]);
});

test('a completion already saved in another tab refreshes listeners without writing over it', () => {
  const key = 'aifs:progress:v2';
  const { api, storage } = loadProgressRuntime();
  const lesson = 'phases/00-setup-and-tooling/01-dev-environment';
  const updates = [];
  api.onChange(state => updates.push([...api.completedLessonPaths(state)]));
  const otherTab = JSON.stringify({ schemaVersion: 2, lessons: { [lesson]: { completedAt: 100 } } });
  storage.set(key, otherTab);
  assert.equal(api.markLessonComplete(lesson), true);
  assert.equal(storage.get(key), otherTab);
  storage.delete(key);
  assert.equal(api.unmarkLessonComplete(lesson), true);
  assert.equal(storage.has(key), false);
  assert.deepEqual(updates, [[lesson], []]);
});

test('a temporary read error keeps the last good progress without overwriting newer work', () => {
  const { api, storage } = loadProgressRuntime();
  const key = 'aifs:progress:v2';
  const first = 'phases/00-setup-and-tooling/01-dev-environment';
  const next = 'phases/00-setup-and-tooling/02-terminal';
  api.recordVisit(first);
  assert.equal(api.markLessonComplete(first), true);
  const otherTab = JSON.parse(storage.get(key));
  otherTab.lessons[first].quizPassedAt = 123;
  storage.set(key, JSON.stringify(otherTab));
  const updates = [];
  api.onChange(state => updates.push([...api.completedLessonPaths(state)]));
  storage.get = () => { throw new Error('Read blocked'); };
  assert.equal(api.markLessonComplete(next), false);
  assert.equal(api.unmarkLessonComplete(first), false);
  assert.deepEqual(updates, [[first], [first]]);
  assert.equal(api.lastVisited('phases/'), first);
  delete storage.get;
  assert.equal(api.markLessonComplete(next), true);
  assert.equal(api.getLessonProgress(first).quizPassedAt, 123);
  assert.deepEqual([...api.completedLessonPaths()], [first, next]);
  storage.delete(key);
  assert.deepEqual([...api.completedLessonPaths()], []);
});

test('progress v2 migrates quiz completion and keeps workflow checkpoints distinct', () => {
  const lesson = 'phases/13-tools-and-protocols/06-mcp-fundamentals';
  const legacy = JSON.stringify({
    lessons: {
      [lesson]: {
        answers: { q1: { picked: 1, correct: true, t: 100 } },
        completedAt: 200,
        visitedAt: 50,
      },
    },
    updatedAt: 200,
  });
  const migrated = loadProgressRuntime({ 'aifs:progress:v1': legacy });
  const historical = migrated.api.getLessonProgress(lesson);
  assert.equal(historical.completedAt, 200);
  assert.equal(historical.quizPassedAt, 200);
  assert.equal(historical.completionSource, 'migrated-v1');
  assert.equal(JSON.parse(migrated.storage.get('aifs:progress:v2')).schemaVersion, 2);

  const fresh = loadProgressRuntime();
  fresh.api.recordVisit(lesson);
  fresh.api.setCheckpoint(lesson, 'read', true);
  fresh.api.setCheckpoint(lesson, 'built', true);
  fresh.api.setCheckpoint(lesson, 'ran', true);
  fresh.api.setCheckpoint(lesson, 'evidence', true);
  fresh.api.markQuizPassed(lesson);
  assert.equal(fresh.api.isLessonComplete(lesson), false);
  assert.ok(fresh.api.getLessonProgress(lesson).quizPassedAt);
  assert.ok(fresh.api.getLessonProgress(lesson).checkpoints.evidenceAt);
  fresh.api.markLessonComplete(lesson, 'learner');
  fresh.api.unmarkQuizPassed(lesson);
  assert.equal(fresh.api.isLessonComplete(lesson), true);
  assert.equal(fresh.api.getLessonProgress(lesson).quizPassedAt, null);
});

test('figure toolkit sizes and wraps labels and hides a mover until it starts', () => {
  const runtime = loadFigureRuntime();
  const { LF } = runtime.window;

  assert.equal(LF.textWidth('policy check', 10), 72);
  assert.ok(Math.abs(LF.textWidth('policy check', 10, true) - 64.8) < 1e-9);
  assert.deepEqual(Array.from(LF.wrapText('answer cites file and line from the top chunk', 10, 120)), ['answer cites file', 'and line from the', 'top chunk']);
  assert.deepEqual(Array.from(LF.wrapText('unbreakable_identifier_that_is_wider', 10, 60)), ['unbreakable_identifier_that_is_wider']);
  assert.deepEqual(Array.from(LF.wrapText('', 10, 60)), []);
  for (const line of LF.wrapText('registers: a in rdi, b in rsi, c in rdx, d in rcx, e in r8, f in r9', 9.5, 150)) {
    assert.ok(LF.textWidth(line, 9.5) <= 150, line);
  }

  // 中文：全角字符按 1 个字号计宽，无空格的中文也能按字断行，中英混排保留原空格。
  assert.equal(LF.textWidth('参数寄存器', 10), 50);
  assert.equal(LF.textWidth('KV 缓存', 10), 38);
  assert.deepEqual(Array.from(LF.wrapText('答案引用最相关片段的文件与行号', 10, 60)), ['答案引用最相', '关片段的文件', '与行号']);
  assert.deepEqual(Array.from(LF.wrapText('读取 KV 缓存', 10, 200)), ['读取 KV 缓存']);
  for (const line of LF.wrapText('参数寄存器：a 位于 rdi, b 位于 rsi, c 位于 rdx', 9.5, 120)) {
    assert.ok(LF.textWidth(line, 9.5) <= 120, line);
  }

  const dot = runtime.element('circle');
  assert.equal(LF.hold(dot, 1.2), dot);
  assert.equal(dot.getAttribute('opacity'), '0');
  assert.equal(dot.children.length, 1);
  assert.equal(dot.children[0].getAttribute('begin'), '1.2s');
  assert.equal(dot.children[0].getAttribute('to'), '1');
});

test('lesson figure runtime mounts once and disposes its animation frame and control', () => {
  const runtime = loadFigureRuntime();
  const host = runtime.element('div');
  host.dataset.figure = 'runtime-test';
  const root = runtime.element('article');
  root.querySelectorAll = selector => selector === '.lesson-figure[data-figure]' ? [host] : [];
  let staticFrames = 0;

  runtime.window.LF.register({
    'runtime-test': figureHost => {
      runtime.window.LF.autoplay(figureHost, () => { staticFrames++; }, 1000, { staticT: 0.5 });
    },
  });
  runtime.window.mountLessonFigures(root);
  runtime.window.mountLessonFigures(root);

  assert.equal(staticFrames, 1, 'a mounted host must not receive a duplicate SVG loop');
  assert.equal(host.dataset.lfMounted, '1');
  const tools = host.children.find(child => child.className === 'lf-tools');
  assert.ok(tools);
  const control = tools.children.find(child => child.className === 'lf-motion-toggle');
  assert.ok(control);
  assert.equal(control.getAttribute('aria-pressed'), 'false');
  assert.equal(runtime.scheduledFrames.size, 1);

  runtime.dispatchWindow('beforeprint');
  assert.equal(staticFrames, 2);
  assert.equal(runtime.scheduledFrames.size, 0);
  runtime.dispatchWindow('afterprint');
  assert.equal(runtime.scheduledFrames.size, 1);

  control.click();
  assert.equal(control.getAttribute('aria-pressed'), 'true');
  assert.equal(runtime.scheduledFrames.size, 0);
  runtime.window.AIFSFigureRuntime.disposeRoot(root);
  assert.equal(host.dataset.lfMounted, undefined);
  assert.equal(host.children.includes(control), false);
  assert.ok(runtime.cancelledFrames() >= 1);
});

test('reduced motion holds SMIL figures on a meaningful static frame', () => {
  const runtime = loadFigureRuntime({ reducedMotion: true });
  const host = runtime.element('div');
  host.dataset.figure = 'smil-test';
  const svg = runtime.element('svg');
  let staticTime = null;
  let pauses = 0;
  svg.setCurrentTime = value => { staticTime = value; };
  svg.pauseAnimations = () => { pauses++; };
  svg.unpauseAnimations = () => {};
  host.querySelector = selector => selector === 'svg' ? svg : null;
  host.querySelectorAll = selector => {
    if (selector === 'svg') return [svg];
    if (selector.includes('repeatCount="indefinite"')) return [{}];
    return [];
  };
  const root = runtime.element('article');
  root.querySelectorAll = selector => selector === '.lesson-figure[data-figure]' ? [host] : [];
  runtime.window.LF.register({ 'smil-test': figureHost => figureHost.appendChild(svg) });

  runtime.window.mountLessonFigures(root);

  assert.equal(staticTime, 1.5);
  assert.ok(pauses >= 1);
  const tools = host.children.find(child => child.className === 'lf-tools');
  assert.ok(tools);
  const control = tools.children.find(child => child.className === 'lf-motion-toggle');
  assert.ok(control);
  assert.equal(control.disabled, true);
  assert.equal(control.textContent, 'Motion reduced');
  assert.equal(control.getAttribute('aria-label'), 'Animation disabled because reduced motion is enabled');
  assert.equal(runtime.scheduledFrames.size, 0);
});

test('MCP contract evaluator follows empty cursors and validates every structuredContent JSON type', () => {
  const logic = loadMcpLabLogic();
  const scenario = id => logic.contractScenarios.find(entry => entry.id === id);

  const emptyCursor = plainMcpValue(logic.evaluateContract(scenario('empty-cursor')));
  assert.equal(emptyCursor.kind, 'valid-complete');
  assert.equal(emptyCursor.tone, 'pass');
  assert.equal(emptyCursor.evidence.callResponse.result.nextCursor, '');
  assert.equal(emptyCursor.evidence.validation.cursorPresent, true);
  assert.equal(emptyCursor.evidence.validation.follow, true);
  assert.equal(emptyCursor.evidence.continuationRequest.params.cursor, '');
  assert.match(emptyCursor.verdict, /even when it is the empty string/i);

  const scalar = plainMcpValue(logic.evaluateContract(scenario('scalar')));
  assert.equal(scalar.kind, 'valid-complete');
  assert.equal(scalar.tone, 'pass');
  assert.equal(scalar.evidence.authoredDefinition.outputSchema.type, 'string');
  assert.equal(typeof scalar.evidence.callResponse.result.structuredContent, 'string');
  assert.equal(scalar.evidence.validation.outputSchemaMatched, true);
  assert.match(scalar.verdict, /any JSON value/i);

  const mismatch = plainMcpValue(logic.evaluateContract(scenario('schema')));
  assert.equal(mismatch.kind, 'protocol-error');
  assert.equal(mismatch.tone, 'fail');
  assert.equal(mismatch.evidence.callResponse.result.isError, true);
  assert.equal(mismatch.evidence.validation.valid, false);
  assert.equal(mismatch.evidence.validation.outputSchemaMatched, false);
  assert.match(mismatch.verdict, /does not waive outputSchema/i);

  const toolError = plainMcpValue(logic.evaluateContract(scenario('tool-error')));
  assert.equal(toolError.kind, 'tool-error');
  assert.equal(toolError.evidence.callResponse.result.isError, true);
  assert.equal(toolError.evidence.validation.valid, true);
  assert.equal(toolError.evidence.validation.outputSchemaMatched, true);
});

test('MCP progress is server-to-client and every reliability Task snapshot is complete', () => {
  const logic = loadMcpLabLogic();
  const byId = (entries, id) => entries.find(entry => entry.id === id);

  assert.ok(logic.requestScenarios.every(scenario => scenario.method !== 'notifications/progress'));
  assert.ok(logic.requestScenarios.every(scenario => scenario.idValue !== null));
  assert.ok(logic.transportScenarios.every(scenario => scenario.mode !== 'notification'));
  assert.ok(logic.dispatchScenarios.every(scenario => scenario.id !== 'notification'));

  const resourceRead = plainMcpValue(logic.evaluateRequestScenario(byId(logic.requestScenarios, 'resource-read')));
  assert.equal(resourceRead.tone, 'pass');
  assert.equal(resourceRead.evidence.request.body.method, 'resources/read');
  assert.equal(resourceRead.evidence.response.body.id, resourceRead.evidence.request.body.id);

  const stream = plainMcpValue(logic.evaluateTransport(byId(logic.transportScenarios, 'request-sse')));
  assert.equal(stream.evidence.request.body.method, 'tools/call');
  assert.equal(stream.evidence.response.progressDirection, 'server-to-client on the request-scoped response');
  assert.equal(stream.evidence.response.events[0].method, 'notifications/progress');
  assert.equal(stream.evidence.response.events[0].params.progressToken, stream.evidence.request.body.params._meta.progressToken);
  assert.equal(stream.evidence.response.events[1].id, stream.evidence.request.body.id);

  const conformance = plainMcpValue(logic.evaluateConformance(byId(logic.conformanceScenarios, 'request-progress'), 'differential'));
  assert.equal(conformance.kind, 'conformant');
  assert.equal(conformance.tone, 'pass');
  assert.equal(conformance.evidence.input.request.method, 'tools/call');
  assert.equal(conformance.evidence.input.responseEvents[0].method, 'notifications/progress');
  assert.equal(conformance.evidence.input.responseEvents[0].params.progressToken, conformance.evidence.input.request.params._meta.progressToken);
  assert.equal(conformance.evidence.input.responseEvents[1].id, conformance.evidence.input.request.id);
  assert.equal(conformance.evidence.expected.normalized.progressDirection, 'server-to-client');

  const toolsListDispatch = plainMcpValue(logic.evaluateDispatch(byId(logic.dispatchScenarios, 'tools-list')));
  assert.equal(toolsListDispatch.kind, 'response');
  assert.equal(JSON.parse(toolsListDispatch.evidence.stdinLine).method, 'tools/list');
  assert.equal(toolsListDispatch.evidence.stdout.id, JSON.parse(toolsListDispatch.evidence.stdinLine).id);

  const taskSnapshots = [];
  const collectTaskSnapshots = value => {
    if (!value || typeof value !== 'object') return;
    if (typeof value.taskId === 'string' && typeof value.status === 'string') taskSnapshots.push(value);
    Object.values(value).forEach(collectTaskSnapshots);
  };
  for (const scenario of logic.reliabilityScenarios) {
    for (const operation of ['observe', 'request', 'task']) {
      collectTaskSnapshots(plainMcpValue(logic.evaluateReliability(scenario, operation)));
    }
  }
  assert.ok(taskSnapshots.length > 0, 'reliability evaluator did not expose any Task snapshots');
  for (const task of taskSnapshots) {
    assert.equal(typeof task.createdAt, 'string', `Task ${task.taskId} lacks createdAt`);
    assert.equal(typeof task.lastUpdatedAt, 'string', `Task ${task.taskId} lacks lastUpdatedAt`);
    assert.equal(typeof task.ttlMs, 'number', `Task ${task.taskId} lacks ttlMs`);
  }
});

test('MCP registry drift quarantines and deactivates only the drifted release', () => {
  const logic = loadMcpLabLogic();
  const scenario = logic.admissionScenarios.find(entry => entry.id === 'rollback');
  const result = plainMcpValue(logic.evaluateAdmission(scenario));

  assert.equal(result.kind, 'quarantined');
  assert.equal(result.tone, 'fail');
  assert.equal(result.evidence.computedState, 'quarantined');
  assert.equal(result.evidence.currentReleaseState.version, '4.0.0');
  assert.equal(result.evidence.currentReleaseState.quarantined, true);
  assert.equal(result.evidence.currentReleaseState.activeRouting, false);
  assert.match(result.evidence.currentReleaseState.quarantineReason, /descriptor digest/i);
  assert.equal(result.evidence.routingState.releaseVersion, '4.0.0');
  assert.equal(result.evidence.routingState.active, false);
  assert.equal(result.evidence.routingState.action, 'remove-from-active-routing');

  assert.notEqual(result.evidence.rollbackCandidate.version, result.evidence.currentReleaseState.version);
  assert.equal(result.evidence.rollbackCandidate.version, '3.9.2');
  assert.equal(result.evidence.rollbackCandidate.admissionState, 'admitted');
  assert.equal(result.evidence.rollbackCandidate.healthStatus, 'healthy');
  assert.equal(result.evidence.rollbackCandidate.rollbackEligible, true);
  assert.equal(result.evidence.rollbackCandidate.activeRouting, false);
  assert.equal(result.evidence.rollbackCandidate.activationRequires, 'explicit rollback decision');
  assert.match(result.verdict, /separately admitted, healthy 3\.9\.2 release/i);
});

test('lesson page includes completion panel and button contract', () => {
  const lessonHtml = fs.readFileSync(path.join(__dirname, 'lesson.html'), 'utf8');
  assert.match(lessonHtml, /renderLessonCompletionPanel\(container\)/);
  assert.match(lessonHtml, /function mountLessonCompletionPanel/);
  assert.match(lessonHtml, /function renderLessonCompletionPanel/);
  assert.match(lessonHtml, /function syncLessonCompletionUi/);
  assert.match(lessonHtml, /完成课程/);
  assert.match(lessonHtml, /已完成 ✓/);
  assert.match(lessonHtml, /标记为未完成/);
  assert.match(lessonHtml, /\.ai-panel--complete/);
  assert.match(lessonHtml, /\.lesson-complete-btn/);
  assert.match(lessonHtml, /\.lesson-complete-btn\.is-completed/);
  assert.match(lessonHtml, /\.lesson-complete-btn:disabled\.is-completed/);
  assert.match(lessonHtml, /\.lesson-unmark-btn/);
  assert.match(lessonHtml, /completeBtn\.disabled = isDone/);
  assert.doesNotMatch(lessonHtml, /completeBtn\.setAttribute\('aria-pressed'/);
  assert.match(lessonHtml, /statusEl\.setAttribute\('data-state', 'complete'\)/);
  assert.match(lessonHtml, /statusEl\.setAttribute\('data-state', 'incomplete'\)/);
  assert.match(lessonHtml, /statusState !== \(isDone \? 'complete' : 'incomplete'\)/);

  const runtime = loadProgressRuntime();
  const lesson = 'phases/01-math-foundations/01-scalar-derivatives';
  assert.equal(runtime.api.isLessonComplete(lesson), false);

  runtime.api.markLessonComplete(lesson, 'learner');
  assert.equal(runtime.api.isLessonComplete(lesson), true);
  const firstCompletedAt = runtime.api.getLessonProgress(lesson).completedAt;
  assert.ok(firstCompletedAt > 0);

  runtime.api.markLessonComplete(lesson, 'learner');
  assert.equal(runtime.api.getLessonProgress(lesson).completedAt, firstCompletedAt);

  runtime.api.unmarkLessonComplete(lesson);
  assert.equal(runtime.api.isLessonComplete(lesson), false);
  assert.equal(runtime.api.getLessonProgress(lesson).completedAt, null);
});

test('all shared headers render one complete menu before JavaScript runs', () => {
  const expected = [
    ['how-to-learn.html', '学习方法'], ['skills.html', 'Agent 技能'], ['catalog.html', '课程表'], ['learning-paths.html', '学习路径'],
    ['index.html#contents', '课程目录'], ['prereqs.html', '路线图'],
    ['projects.html', '实战项目'], ['practice', '编程练习'], ['interviews', '面试题库'], ['manuals.html', '技术手册'],
    ['cheatsheets', '速查表'], ['inside-an-ai-agent.html', 'Agent 内部机制'], ['highlights.html', '我的高亮'], ['glossary.html', '术语表'],
    ['landscape.html', '工具全景'], ['free-credits', '免费额度'], ['certifications.html', '认证'], ['about.html', '关于'],
  ];
  const files = fs.readdirSync(__dirname).filter(name => name.endsWith('.html') && !name.endsWith('-print.html')).concat([
    'hubs/phase/tools-and-protocols.html', 'hubs/glossary/activation-checkpointing.html',
    'cheatsheets/index.html', 'cheatsheets/sglang-serving.html',
    'lessons/13-tools-and-protocols/32-program-anatomy-elf-from-scratch/index.html',
    'project/binary-inspector/index.html',
  ]);
  let checked = 0;
  for (const file of files) {
    const html = fs.readFileSync(path.join(__dirname, file), 'utf8');
    const nav = html.match(/<nav\b[^>]*class="header-nav"[^>]*>([\s\S]*?)<\/nav>/);
    if (!nav) continue; // Standalone print/404 surfaces have no shared navigation.
    const links = [...nav[1].matchAll(/<a href="([^"]+)"[^>]*data-header-page="[^"]+"[^>]*>([^<]+)<\/a>/g)]
      .map(match => [new URL(match[1], 'https://aieng-zh.cn/' + file).href, match[2]]);
    assert.deepEqual(links, expected.map(([href, label]) => [new URL(href, 'https://aieng-zh.cn/').href, label]), file);
    assert.doesNotMatch(nav[1], /header-mobile-only/, file);
    assert.ok(html.includes('header.js?v=' + HEADER_ASSET_VERSION), file + ' has stale header.js');
    const shell = html.match(/<header\b[^>]*class="site-header"[^>]*>[\s\S]*?<\/header>/)[0];
    assert.equal((shell.match(/class="search-toggle"/g) || []).length, 1, file);
    assert.equal((shell.match(/class="header-github"/g) || []).length, 1, file);
    assert.equal((shell.match(/class="header-menu-toggle"/g) || []).length, 1, file);
    assert.match(shell, /<script>[\s\S]*?header-pending[\s\S]*?<\/script>[\s\S]*?<nav class="header-nav"/, file);
    assert.match(shell, /<circle cx="11" cy="11" r="8"\/>/, file);
    assert.doesNotMatch(shell, /⌕/, file);
    assert.equal((shell.match(/id="themeToggle"/g) || []).length, 1, file);
    assert.equal((shell.match(/class="header-narration-slot"/g) || []).length, 1, file);
    assert.match(shell, /class="logo-label">AI \/ FROM SCRATCH<\/span>/, file);
    checked++;
  }
  assert.ok(checked >= 25, `only ${checked} shared headers checked`);
});

test('manual progress export always lets the reader choose where to save', () => {
  const app = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
  // 首页进度区块随上游删除后，弹窗导出是唯一手动入口；自动备份（reminder.js）仍静默复用已记住的文件。
  assert.match(app, /exportJSON\(false, true\)/);
  const reminder = fs.readFileSync(path.join(__dirname, 'reminder.js'), 'utf8');
  assert.match(reminder, /exportJSON\(true\)/);
});

test('lesson drop cap is driven only by the renderer-marked paragraph, never by the first paragraph', () => {
  const css = fs.readFileSync(path.join(__dirname, 'lesson.html'), 'utf8');
  assert.doesNotMatch(css, /p:first-of-type::first-letter/);
  assert.match(css, /\.lesson-article \.drop-cap::first-letter \{/);
});

function loadRepoRootCommand() {
  const html = fs.readFileSync(path.join(__dirname, 'lesson.html'), 'utf8');
  const match = html.match(/function repoRootCommand\(filename, path\) \{[\s\S]*?\n      \}\n/);
  assert.ok(match, 'repoRootCommand must stay extractable');
  const context = {};
  vm.runInNewContext(match[0] + 'this.repoRootCommand = repoRootCommand;', context);
  return context.repoRootCommand;
}

test('lesson run commands compile Rust as edition 2021 and run Go with go run', () => {
  const repoRootCommand = loadRepoRootCommand();
  const rs = 'phases/13-tools-and-protocols/32-program-anatomy-elf-from-scratch/code/main.rs';
  assert.equal(
    repoRootCommand('main.rs', rs),
    'rustc --edition 2021 ' + rs + ' -o /tmp/aieng-zh-lesson-main && /tmp/aieng-zh-lesson-main'
  );
  const go = 'phases/13-tools-and-protocols/07-building-an-mcp-server/code/main.go';
  assert.equal(repoRootCommand('main.go', go), 'go run ' + go);
  assert.equal(repoRootCommand('main.py', 'phases/x/y/code/main.py'), 'python3 phases/x/y/code/main.py');
});

test('prerendered lessons carry their code and outputs listings so file panels skip the GitHub API', () => {
  const lesson = 'phases/13-tools-and-protocols/07-building-an-mcp-server';
  const code = lessonDirectoryEntries(lesson, 'code');
  assert.deepEqual(code.map(entry => [entry.name, entry.type]), [
    ['main.go', 'file'], ['main.py', 'file'], ['main.ts', 'file'], ['tests', 'dir'],
  ]);
  for (const entry of code) {
    assert.equal(entry.path, lesson + '/code/' + entry.name);
    if (entry.type === 'file') assert.ok(entry.size > 0);
  }
  assert.deepEqual(lessonDirectoryEntries(lesson, 'outputs').map(entry => entry.name), ['skill-mcp-server-scaffolder.md']);
  assert.deepEqual(lessonDirectoryEntries(lesson, 'missing-folder'), []);
  assert.deepEqual(lessonDirectoryEntries('phases/../..', 'code'), []);

  const build = fs.readFileSync(path.join(__dirname, 'build.js'), 'utf8');
  assert.match(build, /files: \{\s*code: lessonDirectoryEntries\(f\.rel, 'code'\),\s*outputs: lessonDirectoryEntries\(f\.rel, 'outputs'\),/);
  const html = fs.readFileSync(path.join(__dirname, 'lesson.html'), 'utf8');
  const fetcher = html.match(/function repositoryDirectoryFetch\(apiPath, cb\) \{[\s\S]*?\n      \}\n/)[0];
  assert.ok(fetcher.indexOf('prerendered.files') < fetcher.indexOf('githubDirectoryFetch'), 'build-time listing must win over the GitHub API');
  assert.match(html, /if \(file\.type === 'dir'\) \{[\s\S]*?打开目录[\s\S]*?return;/);
});

test('curriculum filters cover each published phase exactly once and start unfiltered', () => {
  const homepage = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const root = path.resolve(__dirname, '..');
  const roadmap = parseRoadmap(fs.readFileSync(path.join(root, 'ROADMAP.md'), 'utf8'));
  const phases = parseReadme(fs.readFileSync(path.join(root, 'README.md'), 'utf8'), roadmap);
  const filters = [...homepage.matchAll(/<button [^>]*data-phases="([^"]+)" aria-pressed="([^"]+)"/g)];
  assert.deepEqual(filters[0].slice(1), ['all', 'true']);
  assert.ok(filters.slice(1).every(([, , pressed]) => pressed === 'false'));
  assert.deepEqual(filters.slice(1).flatMap(([, ids]) => ids.split(' ').map(Number)), phases.map(p => p.id));
  const app = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
  assert.match(app, /completedLessonPaths/);
  assert.match(app, /completed\.has\(lp\)/);
});

test('each learning rate follows the displayed loss surface and stays on the plot', () => {
  const homepage = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const { loss, minimum, descent, project, steps } = require('./descent');
  const rates = [...homepage.matchAll(/<option value="([\d.]+)" data-hint/g)].map(match => Number(match[1]));
  assert.deepEqual(rates, [0.08, 0.3, 1.5]);
  assert.equal(loss(minimum.x, minimum.y), 0);
  for (const rate of rates) {
    const path = descent(rate);
    assert.equal(path.length, steps + 1);
    for (const [i, point] of path.entries()) {
      const { x, y } = point;
      assert.equal(point.loss, loss(x, y));
      assert.ok(Math.abs(x) <= 2.4 && Math.abs(y) <= 1.95);
      const [u, v] = project(point);
      assert.ok(u > 0 && u < 620 && v > 0 && v < 355);
      if (i === steps) continue;
      const delta = 1e-6;
      assert.ok(Math.abs(path[i + 1].x - x + rate * (loss(x + delta, y) - point.loss) / delta) < 1e-5);
      assert.ok(Math.abs(path[i + 1].y - y + rate * (loss(x, y + delta) - point.loss) / delta) < 1e-5);
    }
  }
  const [slow, normal, fast] = rates.map(descent);
  assert.ok(normal.every((p, i) => !i || p.loss < normal[i - 1].loss));
  assert.ok(normal[steps].loss < 0.02 && slow[steps].loss > 1);
  assert.ok(fast[4].loss > fast[3].loss, 'the example calls out overshooting at step 4');
});

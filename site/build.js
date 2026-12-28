#!/usr/bin/env node
/**
 * Build script for AI Engineering from Scratch website.
 * Parses README.md, ROADMAP.md, and glossary/terms.md from the repo root
 * and generates data.js with all phase/lesson/glossary data.
 *
 * Run: node site/build.js
 * Called automatically by GitHub Actions on every push.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { lessonDates, pathDates, headingDates } = require('./build-dates.js');
const { courseFacts, syncFacts } = require('./course-facts.js');
const { writeCompare } = require('./build-compare.js');
const { writeCredits, syncMenuTotal } = require('./build-credits.js');
const { normalizeHeaderNavigation, HEADER_ASSET_VERSION } = require('../lib/site-navigation');
const { writeLandscape } = require('./build-landscape.js');

const REPO_ROOT = path.resolve(__dirname, '..');
const README_PATH = path.join(REPO_ROOT, 'README.md');
const ROADMAP_PATH = path.join(REPO_ROOT, 'ROADMAP.md');
const GLOSSARY_PATH = path.join(REPO_ROOT, 'glossary', 'terms.md');
const OUTPUT_PATH = path.join(__dirname, 'data.js');
const CERTIFICATIONS_PATH = path.join(REPO_ROOT, 'certifications');
const CERTIFICATION_OUTPUT_PATH = path.join(__dirname, 'certification-data.js');
const FIGURE_MANIFEST_OUTPUT_PATH = path.join(__dirname, 'figure-manifest.js');
const LESSON_SEO_OUTPUT_PATH = path.join(__dirname, 'lesson-seo.json');
const CERTIFICATION_SEO_OUTPUT_PATH = path.join(__dirname, 'certification-seo.json');
const SEO_MANIFEST_VERSION = 1;
const CATALOG_DISCOVERY_START = '<!-- GENERATED:LESSON-DISCOVERY:START -->';
const CATALOG_DISCOVERY_END = '<!-- GENERATED:LESSON-DISCOVERY:END -->';
const CERTIFICATION_DISCOVERY_START = '<!-- GENERATED:CERTIFICATION-DISCOVERY:START -->';
const CERTIFICATION_DISCOVERY_END = '<!-- GENERATED:CERTIFICATION-DISCOVERY:END -->';

// 注册顺序属于公开行为；后注册的 provider 可以覆盖旧 renderer。
const FIGURE_PROVIDER_ORDER = [
  'figures.js',
  'figures-math.js',
  'figures-ml.js',
  'figures-dl.js',
  'figures-vision-speech.js',
  'figures-transformers.js',
  'figures-genai-rl.js',
  'figures-llms-systems.js',
  'figures-agents-alignment.js',
  'figures-math2.js',
  'figures-nlp2.js',
  'figures-llms2.js',
  'figures-infra.js',
  'figures-frontier.js',
  'figures-llmeng.js',
  'figures-multimodal.js',
  'figures-agents2.js',
  'figures-alignment2.js',
  'figures-foundations2.js',
  'figures-capstone-a.js',
  'figures-capstone-b.js',
  'figures-agents3.js',
  'figures-nlp3.js',
  'figures-cv2.js',
  'figures-llms3.js',
  'figures-autonomous2.js',
  'figures-swarms2.js',
  'figures-infra2.js',
  'figures-systems3.js',
  'figures-capstone-c.js',
  'figures-capstone-d.js',
  'figures-cv3.js',
  'figures-speech2.js',
  'figures-multimodal2.js',
  'figures-tools2.js',
  'figures-agents4.js',
  'figures-swarms3.js',
  'figures-genai3.js',
  'figures-misc2.js',
  'figures-history.js',
  'figures-capstone-e.js',
  'figures-capstone-f.js',
  'figures-capstone-g.js',
  'figures-capstone-h.js',
  'figures-capstone-i.js',
  'figures-alignment3.js',
  'figures-alignment4.js',
  'figures-workbench.js',
  'figures-tools3.js',
  'figures-mcp.js',
  'figures-setup.js',
  'figures-foundations3.js',
  'figures-visaudio4.js',
  'figures-nlp5.js',
  'figures-llmstack5.js',
  'figures-autoswarm5.js',
  'figures-infra4.js',
  'figures-claude-certifications.js',
  'figures-mcpa-certifications.js',
  'figures-iso.js',
];

// fork 部署可通过环境变量覆盖；默认始终指向中文站。
const GITHUB_BASE = process.env.GITHUB_BASE || 'https://github.com/fancyboi999/ai-engineering-from-scratch-zh/tree/main/';
const GITHUB_BLOB_BASE = process.env.GITHUB_BLOB_BASE || 'https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/';
const SITE_ORIGIN = process.env.SITE_ORIGIN || 'https://aieng-zh.cn';

// 浏览器与构建时共用同一份 Markdown 渲染器。
const mdRender = require('./md-render.js');
const code = require('./lib/code');

// GITHUB_BASE lesson url -> site path "phases/<phase>/<lesson>"
function lessonPath(url) {
  if (!url) return null;
  const m = url.match(/(phases\/[^/]+\/[^/]+)\/?$/);
  return m ? m[1] : null;
}

function lessonStaticHref(relPath) {
  return '/lessons/' + relPath.replace(/^phases\//, '') + '/';
}

// ─── Parse ROADMAP.md for lesson statuses ────────────────────────────
function parseRoadmap(content) {
  const statuses = {}; // { "Phase 0": { phaseStatus, lessons: { "Dev Environment": "complete" } } }
  let currentPhase = null;
  let currentPhaseStatus = null;

  for (const line of content.split(/\r?\n/)) {
    // Match phase headers like: ## Phase 0: Setup & Tooling — ✅
    const phaseMatch = line.match(/^##\s+Phase\s+(\d+).*?—\s*(✅|🚧|⬚)/);
    if (phaseMatch) {
      const phaseId = parseInt(phaseMatch[1]);
      const statusEmoji = phaseMatch[2];
      currentPhaseStatus = statusEmoji === '✅' ? 'complete' : statusEmoji === '🚧' ? 'in-progress' : 'planned';
      currentPhase = `Phase ${phaseId}`;
      statuses[currentPhase] = { phaseStatus: currentPhaseStatus, lessons: {} };
      continue;
    }

    // Match lesson rows like: | 01 | Dev Environment | ✅ |
    if (currentPhase) {
      const lessonMatch = line.match(/^\|\s*\d+\s*\|\s*(.+?)\s*\|\s*(✅|🚧|⬚)\s*\|/);
      if (lessonMatch) {
        const lessonName = lessonMatch[1].trim();
        const statusEmoji = lessonMatch[2];
        const status = statusEmoji === '✅' ? 'complete' : statusEmoji === '🚧' ? 'in-progress' : 'planned';
        statuses[currentPhase].lessons[lessonName] = status;
      }
    }
  }

  return statuses;
}

// ─── Parse README.md for phases and lessons ──────────────────────────
function parseReadme(content, roadmapStatuses) {
  const phases = [];

  // Split into phase blocks
  // Phase 0 is in a <table> block, phases 1-19 are in <details> blocks
  // We'll parse line by line to extract phase headers and lesson tables

  const lines = content.split(/\r?\n/);
  let currentPhase = null;
  let inLessonTable = false;
  let isCapstoneTable = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Match Phase header - multiple formats supported:
    // Old: ### Phase 0: Setup & Tooling `12 lessons`
    // Old: <summary><strong>Phase 1: Math Foundations</strong> <code>22 lessons</code> ... <em>Description</em></summary>
    // New: ### ![](https://img.shields.io/badge/Phase_0-Setup_&_Tooling-95A5A6?style=for-the-badge) `12 lessons`
    // New: <summary><b>🟣 Phase 1 — Math Foundations</b> &nbsp;<code>22 lessons</code>&nbsp; <em>Description</em></summary>
    const phaseHeaderMatch =
      line.match(/###\s+Phase\s+(\d+):\s+(.+?)\s*`(\d+)\s+lessons?`/) ||
      line.match(/###\s+!\[\]\([^)]*?Phase[_\s]+(\d+)[-_]([^?)]+?)-[A-F0-9]{6}[^)]*\)\s*`(\d+)\s+lessons?`/i);
    const detailsHeaderMatch =
      line.match(/<summary><strong>Phase\s+(\d+):\s+(.+?)<\/strong>\s*<code>(\d+)\s+(?:lessons?|projects?)<\/code>.*?<em>(.*?)<\/em>/) ||
      line.match(/<summary>\s*<b>\s*(?:[^\w\s]+\s+)?Phase\s+(\d+)\s*[—\-:]\s*(.+?)<\/b>.*?<code>(\d+)\s+(?:lessons?|projects?)<\/code>.*?<em>(.*?)<\/em>/);

    if (phaseHeaderMatch) {
      const [, idStr, rawName] = phaseHeaderMatch;
      const id = parseInt(idStr);
      const name = rawName.replace(/_/g, ' ').trim();
      // Look for the description on the next line (blockquote)
      let desc = '';
      for (let j = i + 1; j < Math.min(i + 5, lines.length); j++) {
        if (lines[j].startsWith('>')) {
          desc = lines[j].replace(/^>\s*/, '').trim();
          break;
        }
      }
      const roadmapKey = `Phase ${id}`;
      const phaseStatus = roadmapStatuses[roadmapKey]?.phaseStatus || 'planned';
      currentPhase = { id, name: name.trim(), status: phaseStatus, desc, lessons: [] };
      phases.push(currentPhase);
      inLessonTable = false;
      continue;
    }

    if (detailsHeaderMatch) {
      const [, idStr, name, , desc] = detailsHeaderMatch;
      const id = parseInt(idStr);
      const roadmapKey = `Phase ${id}`;
      const phaseStatus = roadmapStatuses[roadmapKey]?.phaseStatus || 'planned';
      currentPhase = { id, name: name.trim(), status: phaseStatus, desc: desc?.trim() || '', lessons: [] };
      phases.push(currentPhase);
      inLessonTable = false;
      continue;
    }

    // Detect start of lesson table
    if (currentPhase && line.match(/^\|\s*#\s*\|\s*Lesson/)) {
      inLessonTable = true;
      isCapstoneTable = false;
      continue;
    }

    // Skip table separator
    if (inLessonTable && line.match(/^\|[\s:|-]+\|$/)) {
      continue;
    }

    // Parse lesson rows
    if (inLessonTable && currentPhase && line.startsWith('|')) {
      // | 01 | [Dev Environment](phases/00-setup-and-tooling/01-dev-environment/) | Build | Python, Node, Rust |
      // | 02 | Multi-Layer Networks & Forward Pass | Build | Python |
      const cols = line.split('|').map(c => c.trim()).filter(c => c.length > 0);
      if (cols.length >= 4) {
        const lessonCol = cols[1];
        const typeRaw = cols[2];
        const langRaw = cols[3];

        // Type may be plain ("Build") or a shield image: ![Build](https://...)
        const typeBadgeMatch = typeRaw.match(/!\[([^\]]+)\]/);
        const type = typeBadgeMatch ? typeBadgeMatch[1] : typeRaw;

        // Lang may be plain ("Python, Rust") or emoji flags (🐍 🟦 🦀 🟣 ⚛️)
        const EMOJI_LANG = {
          '🐍': 'Python',
          '🟦': 'TypeScript',
          '🦀': 'Rust',
          '🟣': 'Julia',
          '⚛️': 'React',
          '⚛': 'React',
        };
        let lang = langRaw;
        if (/[\uD800-\uDBFF\u2600-\u27BF\u1F300-\u1FAFF]/.test(langRaw) || /[🐍🟦🦀🟣⚛]/u.test(langRaw)) {
          const tokens = Array.from(langRaw)
            .map(ch => EMOJI_LANG[ch])
            .filter(Boolean);
          if (tokens.length) lang = [...new Set(tokens)].join(', ');
          else if (langRaw.trim() === '—' || langRaw.trim() === '-') lang = '';
        }
        if (lang === '—' || lang === '-') lang = '';

        // Check if lesson has a link (meaning it has content)
        const linkMatch = lessonCol.match(/\[(.+?)\]\((.+?)\)/);
        let lessonName, url;
        if (linkMatch) {
          lessonName = linkMatch[1];
          const relativePath = linkMatch[2];
          url = GITHUB_BASE + relativePath.replace(/^\//, '');
        } else {
          lessonName = lessonCol;
          url = null;
        }

        // Get status from roadmap
        const roadmapKey = `Phase ${currentPhase.id}`;
        const roadmapPhase = roadmapStatuses[roadmapKey];
        let status = 'planned';
        if (roadmapPhase) {
          // Try to find matching lesson by fuzzy match
          const lessonNameClean = lessonName.replace(/[-–—:]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
          for (const [rName, rStatus] of Object.entries(roadmapPhase.lessons)) {
            const rNameClean = rName.replace(/[-–—:]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
            if (rNameClean.includes(lessonNameClean) || lessonNameClean.includes(rNameClean) ||
                rNameClean.split(' ').slice(0, 3).join(' ') === lessonNameClean.split(' ').slice(0, 3).join(' ')) {
              status = rStatus;
              break;
            }
          }
        }

        // If it has a link, it's at least complete (override roadmap if needed)
        if (url && status === 'planned') {
          status = 'complete';
        }

        // Capstone tables use the middle column for prerequisite phase tokens
        // (e.g., "P11 P13 P14"), not a Build/Learn enum. Keep `type` on the
        // Build/Learn axis so CSS selectors (data-type="Build"/"Learn") stay
        // valid, and emit the prereq string in a dedicated `combines` field.
        const lessonEntry = {
          name: lessonName.trim(),
          status,
          type: isCapstoneTable ? 'Capstone' : type.trim(),
          lang: lang.trim() || '—',
          ...(isCapstoneTable && { combines: type.trim() }),
          ...(url && { url }),
        };
        currentPhase.lessons.push(lessonEntry);
      }
    }

    // End of table
    if (inLessonTable && (line.match(/<\/td>/) || line.match(/<\/details>/) || (line.trim() === '' && i + 1 < lines.length && !lines[i + 1].startsWith('|')))) {
      inLessonTable = false;
    }

    // Also detect capstone table format (# | Project | Combines | Lang)
    if (currentPhase && line.match(/^\|\s*#\s*\|\s*Project/)) {
      inLessonTable = true;
      isCapstoneTable = true;
      continue;
    }
  }

  return phases;
}

// ─── Parse focused learning paths ────────────────────────────────────
// A learning path is an ordered overlay on the canonical PHASES data. The
// manifest owns intent and pacing; README owns the lesson title and URL.
function parseLearningPaths(repoRoot = REPO_ROOT, phases = []) {
  const learningPathsDir = path.join(repoRoot, 'learning-paths');
  if (!fs.existsSync(learningPathsDir)) return [];

  const lessonsByPath = new Map();
  for (const phase of phases) {
    for (const lesson of phase.lessons || []) {
      const canonicalPath = lessonPath(lesson.url);
      if (!canonicalPath) continue;
      lessonsByPath.set(canonicalPath, {
        title: lesson.name,
        phaseId: phase.id,
        phaseName: phase.name,
        type: lesson.type,
        lang: lesson.lang,
      });
    }
  }

  const manifests = fs.readdirSync(learningPathsDir)
    .filter(file => file.endsWith('.json'))
    .sort();
  const ids = new Set();

  return manifests.map(file => {
    const manifestPath = path.join(learningPathsDir, file);
    const manifest = readJson(manifestPath, `learning path ${file}`);
    const id = String(manifest.id || path.basename(file, '.json')).trim();
    if (!id) throw new Error(`Learning path ${file} needs an id`);
    if (ids.has(id)) throw new Error(`Duplicate learning path id: ${id}`);
    ids.add(id);

    const prerequisiteIds = new Set();
    const prerequisites = (Array.isArray(manifest.prerequisites) ? manifest.prerequisites : [])
      .map((entry, index) => {
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
          throw new Error(`Learning path ${id} prerequisite ${index + 1} must be an object`);
        }
        const normalized = { ...entry };
        if (!Object.prototype.hasOwnProperty.call(normalized, 'id')) return normalized;
        const checkId = String(normalized.id || '').trim();
        if (!checkId) {
          throw new Error(`Learning path ${id} prerequisite ${index + 1} has an empty id`);
        }
        if (prerequisiteIds.has(checkId)) {
          throw new Error(`Learning path ${id} repeats prerequisite id: ${checkId}`);
        }
        prerequisiteIds.add(checkId);
        normalized.id = checkId;
        return normalized;
      });

    function normalizePrerequisiteChecks(value, lessonPath) {
      if (value === undefined) return [];
      if (!Array.isArray(value)) {
        throw new Error(`Learning path ${id} lesson ${lessonPath} prerequisiteChecks must be an array`);
      }
      const seen = new Set();
      return value.map(rawId => {
        if (typeof rawId !== 'string' || !rawId.trim()) {
          throw new Error(`Learning path ${id} lesson ${lessonPath} has an invalid prerequisite check id`);
        }
        const checkId = rawId.trim();
        if (seen.has(checkId)) {
          throw new Error(`Learning path ${id} lesson ${lessonPath} repeats prerequisite check: ${checkId}`);
        }
        if (!prerequisiteIds.has(checkId)) {
          throw new Error(`Learning path ${id} lesson ${lessonPath} references an unknown prerequisite check: ${checkId}`);
        }
        seen.add(checkId);
        return checkId;
      });
    }

    function normalizePrerequisitePaths(value, lessonPath) {
      if (value === undefined) return [];
      if (!Array.isArray(value)) {
        throw new Error(`Learning path ${id} lesson ${lessonPath} prerequisitePaths must be an array`);
      }
      const seen = new Set();
      return value.map(rawPath => {
        if (typeof rawPath !== 'string') {
          throw new Error(`Learning path ${id} lesson ${lessonPath} has an invalid prerequisite path`);
        }
        const prerequisitePath = rawPath.replace(/^\/+|\/+$/g, '');
        if (!prerequisitePath) {
          throw new Error(`Learning path ${id} lesson ${lessonPath} has an invalid prerequisite path`);
        }
        if (seen.has(prerequisitePath)) {
          throw new Error(`Learning path ${id} lesson ${lessonPath} repeats prerequisite path: ${prerequisitePath}`);
        }
        seen.add(prerequisitePath);
        return prerequisitePath;
      });
    }

    function normalizeEntry(entry, index, required) {
      const source = typeof entry === 'string' ? { path: entry } : { ...(entry || {}) };
      const canonicalPath = String(source.path || '').replace(/^\/+|\/+$/g, '');
      if (!canonicalPath) {
        throw new Error(`Learning path ${id} has a lesson without a path`);
      }
      const lesson = lessonsByPath.get(canonicalPath);
      if (!lesson) {
        throw new Error(`Learning path ${id} references an unknown lesson: ${canonicalPath}`);
      }
      return {
        ...source,
        order: Number.isFinite(Number(source.order)) ? Number(source.order) : index + 1,
        path: canonicalPath,
        title: lesson.title,
        phaseId: lesson.phaseId,
        phaseName: lesson.phaseName,
        type: lesson.type,
        lang: lesson.lang,
        required: required ? source.required !== false : false,
        prerequisiteChecks: normalizePrerequisiteChecks(source.prerequisiteChecks, canonicalPath),
        ...(source.prerequisitePaths !== undefined && {
          prerequisitePaths: normalizePrerequisitePaths(source.prerequisitePaths, canonicalPath),
        }),
      };
    }

    const requiredEntries = Array.isArray(manifest.lessons) ? manifest.lessons : [];
    const optionalEntries = Array.isArray(manifest.optionalLessons) ? manifest.optionalLessons : [];
    if (!requiredEntries.length) throw new Error(`Learning path ${id} needs at least one lesson`);

    const byOrder = (a, b) => a.order - b.order;
    const lessons = requiredEntries
      .map((entry, index) => normalizeEntry(entry, index, true))
      .sort(byOrder);
    const optionalLessons = optionalEntries
      .map((entry, index) => normalizeEntry(entry, index, false))
      .sort(byOrder);
    const seenPaths = new Set();
    for (const entry of lessons.concat(optionalLessons)) {
      if (seenPaths.has(entry.path)) {
        throw new Error(`Learning path ${id} repeats lesson: ${entry.path}`);
      }
      seenPaths.add(entry.path);
    }

    const routeEntries = lessons.concat(optionalLessons);
    const routeIndex = new Map(routeEntries.map((entry, index) => [entry.path, index]));
    const prerequisiteGraph = new Map();
    for (const entry of routeEntries) {
      const prerequisitePaths = Array.isArray(entry.prerequisitePaths)
        ? entry.prerequisitePaths
        : [];
      for (const prerequisitePath of prerequisitePaths) {
        if (!lessonsByPath.has(prerequisitePath)) {
          throw new Error(
            `Learning path ${id} lesson ${entry.path} references an unknown prerequisite path: ${prerequisitePath}`
          );
        }
        if (prerequisitePath === entry.path) {
          throw new Error(`Learning path ${id} lesson ${entry.path} cannot depend on itself`);
        }
      }
      prerequisiteGraph.set(
        entry.path,
        prerequisitePaths.filter(prerequisitePath => routeIndex.has(prerequisitePath))
      );
    }

    const visiting = [];
    const visitingSet = new Set();
    const visited = new Set();
    function visitPrerequisites(lessonPath) {
      if (visitingSet.has(lessonPath)) {
        const cycleStart = visiting.indexOf(lessonPath);
        const cycle = visiting.slice(cycleStart).concat(lessonPath);
        throw new Error(`Learning path ${id} contains a prerequisite cycle: ${cycle.join(' -> ')}`);
      }
      if (visited.has(lessonPath)) return;
      visiting.push(lessonPath);
      visitingSet.add(lessonPath);
      for (const prerequisitePath of prerequisiteGraph.get(lessonPath) || []) {
        visitPrerequisites(prerequisitePath);
      }
      visiting.pop();
      visitingSet.delete(lessonPath);
      visited.add(lessonPath);
    }
    for (const entry of routeEntries) visitPrerequisites(entry.path);

    for (const entry of routeEntries) {
      for (const prerequisitePath of prerequisiteGraph.get(entry.path) || []) {
        if (routeIndex.get(prerequisitePath) >= routeIndex.get(entry.path)) {
          throw new Error(
            `Learning path ${id} lesson ${entry.path} has a forward prerequisite: ${prerequisitePath}`
          );
        }
      }
    }

    return {
      ...manifest,
      id,
      title: String(manifest.title || id).trim(),
      summary: String(manifest.summary || '').trim(),
      estimatedMinutes: Number(manifest.estimatedMinutes || 0),
      prerequisites,
      lessons,
      optionalLessons,
    };
  });
}

// ─── Resolve figure IDs to the provider scripts that register them ─────────
// Lessons are fetched at runtime and translated lessons can retain figure
// fences, so the browser resolves providers from the rendered data-figure IDs.
// The build emits only IDs that are actually used by lesson Markdown.
function collectMarkdownFiles(directory, files = []) {
  if (!fs.existsSync(directory)) return files;
  const entries = fs.readdirSync(directory, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) collectMarkdownFiles(fullPath, files);
    else if (entry.isFile() && entry.name.endsWith('.md')) files.push(fullPath);
  }
  return files;
}

function discoverUsedFigureIds(repoRoot = REPO_ROOT) {
  const ids = new Set();
  const roots = [path.join(repoRoot, 'phases'), path.join(repoRoot, 'certifications')];
  for (const root of roots) {
    for (const file of collectMarkdownFiles(root, [])) {
      const markdown = fs.readFileSync(file, 'utf8');
      for (const match of markdown.matchAll(/```figure\s*\r?\n([\s\S]*?)```/g)) {
        const id = match[1].trim().split(/\s+/)[0];
        if (id) ids.add(id);
      }
    }
  }
  return [...ids].sort();
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function assetVersion(content) {
  return crypto.createHash('sha256').update(content).digest('hex').slice(0, 12);
}

function discoverFigureProviderOrder(siteDir = __dirname, baseOrder = FIGURE_PROVIDER_ORDER) {
  const known = new Set(baseOrder);
  const additions = fs.readdirSync(siteDir)
    .filter(file => /^figures(?:-[a-z0-9-]+)?\.js$/i.test(file) &&
      file !== 'figures-manifest.js' &&
      file !== 'figures-i18n-zh.js' &&
      !known.has(file))
    .sort((a, b) => a.localeCompare(b));
  return baseOrder.concat(additions);
}

// Dynamic renderer names inside the certification wrapper are not figure fences.
const FIGURE_DEPENDENCIES = {
  '04-context-cache': ['prompt-cache-hit', 'semantic-cache'],
};

function buildFigureProviderManifest(
  repoRoot = REPO_ROOT,
  siteDir = __dirname,
  providerOrder
) {
  const resolvedProviderOrder = Array.isArray(providerOrder)
    ? providerOrder.slice()
    : discoverFigureProviderOrder(siteDir);
  const providerSources = new Map();
  const providerVersions = {};
  for (const provider of resolvedProviderOrder) {
    const providerPath = path.join(siteDir, provider);
    if (!fs.existsSync(providerPath)) throw new Error(`Missing figure provider: ${provider}`);
    const source = fs.readFileSync(providerPath, 'utf8');
    providerSources.set(provider, source);
    providerVersions[provider] = assetVersion(source);
  }
  const localSource = fs.readFileSync(path.join(siteDir, 'lesson-figures.js'), 'utf8');
  const providersByFigure = {};
  const unresolved = [];
  const figureDependencies = {};
  for (const id of discoverUsedFigureIds(repoRoot)) {
    const quotedId = new RegExp(`['"]${escapeRegExp(id)}['"]`);
    // lesson-figures.js 自带的本地 widget 不需要再加载 provider；即使同名
    // 字符串也出现在 figures.js，仍由共享 runtime 直接挂载。
    if (quotedId.test(localSource)) continue;
    const providers = resolvedProviderOrder.filter(provider => quotedId.test(providerSources.get(provider)));
    const dependencies = FIGURE_DEPENDENCIES[id] || [];
    if (dependencies.length) figureDependencies[id] = dependencies.slice();
    for (const dependency of dependencies) {
      // Match registration keys, not references in the consuming wrapper.
      const registration = new RegExp(`^\\s*['"]${escapeRegExp(dependency)}['"]\\s*:`, 'm');
      const dependencyProviders = resolvedProviderOrder.filter(provider => registration.test(providerSources.get(provider)));
      if (!dependencyProviders.length) unresolved.push(`${id} -> ${dependency}`);
      providers.push(...dependencyProviders);
    }
    if (providers.length) providersByFigure[id] = resolvedProviderOrder.filter(provider => providers.includes(provider));
    else unresolved.push(id);
  }
  if (unresolved.length) {
    throw new Error(`Figure IDs have no provider: ${unresolved.join(', ')}`);
  }
  const localeSources = {};
  for (const provider of ['lesson-figures.js', ...resolvedProviderOrder]) {
    const relative = `figure-locales/${provider}`;
    const filename = path.join(siteDir, relative);
    if (fs.existsSync(filename)) localeSources[provider] = `${relative}?v=${assetVersion(fs.readFileSync(filename, 'utf8'))}`;
  }
  const overlayPath = path.join(siteDir, 'figures-i18n-zh.js');
  const localeVersion = fs.existsSync(overlayPath) ? assetVersion(fs.readFileSync(overlayPath, 'utf8')) : '';
  return { providerOrder: resolvedProviderOrder, providerVersions, providersByFigure, figureDependencies, localeSources, localeVersion };
}

function syncFigureAssetVersions(siteDir, manifestSource) {
  const lessonPath = path.join(siteDir, 'lesson.html');
  const runtimePath = path.join(siteDir, 'lesson-figures.js');
  if (!fs.existsSync(lessonPath) || !fs.existsSync(runtimePath)) return;

  const versions = {
    'lesson-figures.js': assetVersion(fs.readFileSync(runtimePath, 'utf8')),
    'figure-manifest.js': assetVersion(manifestSource),
  };
  const loaderPath = path.join(siteDir, 'figures-manifest.js');
  if (fs.existsSync(loaderPath)) versions['figures-manifest.js'] = assetVersion(fs.readFileSync(loaderPath, 'utf8'));
  let html = fs.readFileSync(lessonPath, 'utf8');
  for (const [file, version] of Object.entries(versions)) {
    const reference = new RegExp(`(<script src="${escapeRegExp(file)})(?:\\?v=[^"]*)?("></script>)`);
    if (!reference.test(html)) throw new Error(`lesson.html is missing the ${file} script reference`);
    html = html.replace(reference, `$1?v=${version}$2`);
  }
  fs.writeFileSync(lessonPath, html, 'utf8');
}

function serializeFigureProviderManifest(manifest) {
  return '// Auto-generated by build.js from lesson figure fences and provider registrations.\n' +
    '// Provider order is significant: later registrations override earlier ones.\n' +
    `window.AIFS_FIGURE_PROVIDER_ORDER = ${JSON.stringify(manifest.providerOrder, null, 2)};\n` +
    `window.AIFS_FIGURE_PROVIDER_VERSIONS = ${JSON.stringify(manifest.providerVersions, null, 2)};\n` +
    `window.AIFS_FIGURE_PROVIDERS = ${JSON.stringify(manifest.providersByFigure, null, 2)};\n` +
    `window.AIFS_FIGURE_DEPENDENCIES = ${JSON.stringify(manifest.figureDependencies, null, 2)};\n` +
    `window.AIFS_FIGURE_LOCALE_SOURCES = ${JSON.stringify(manifest.localeSources || {}, null, 2)};\n` +
    `window.AIFS_FIGURE_I18N_VERSION = ${JSON.stringify(manifest.localeVersion || '')};\n`;
}

function writeFigureManifest(repoRoot = REPO_ROOT, siteDir = __dirname) {
  const manifest = buildFigureProviderManifest(repoRoot, siteDir);
  const output = serializeFigureProviderManifest(manifest);
  const outputPath = siteDir === __dirname
    ? FIGURE_MANIFEST_OUTPUT_PATH
    : path.join(siteDir, 'figure-manifest.js');
  fs.writeFileSync(outputPath, output, 'utf8');
  syncFigureAssetVersions(siteDir, output);
  console.log(`   wrote figure-manifest.js (${Object.keys(manifest.providersByFigure).length} routed figures)`);
  return manifest;
}

// ─── Parse the canonical phase dependency graph from README.md ───────
// The public Mermaid diagram under "The shape of the curriculum" owns the
// phase-level learning path. Keeping the website graph generated from it
// prevents the interactive roadmap from drifting into a second curriculum.
function parseCurriculumPrereqs(content, phases) {
  const section = content.match(/## (?:课程的结构|The shape of the curriculum)[\s\S]*?```mermaid\s*\r?\n([\s\S]*?)```/);
  if (!section) throw new Error('README.md 缺少课程依赖 Mermaid 图');

  const phaseIds = phases.map(phase => phase.id).sort((a, b) => a - b);
  const validIds = new Set(phaseIds);
  const prerequisites = {};
  const children = {};
  const seenEdges = new Set();
  for (const id of phaseIds) {
    prerequisites[id] = [];
    children[id] = [];
  }

  for (const line of section[1].split(/\r?\n/)) {
    const match = line.match(/^\s*P(\d+)(?:\[[^\]]*\])?\s*-->\s*P(\d+)/);
    if (!match) continue;
    const from = Number(match[1]);
    const to = Number(match[2]);
    if (!validIds.has(from) || !validIds.has(to)) {
      throw new Error(`Curriculum edge P${from} -> P${to} references an unknown phase`);
    }
    if (from === to) throw new Error(`Curriculum phase P${from} cannot depend on itself`);
    const key = `${from}-${to}`;
    if (seenEdges.has(key)) throw new Error(`Duplicate curriculum edge P${from} -> P${to}`);
    seenEdges.add(key);
    prerequisites[to].push(from);
    children[from].push(to);
  }

  if (!seenEdges.size) throw new Error('The canonical curriculum Mermaid graph contains no edges');

  const roots = phaseIds.filter(id => prerequisites[id].length === 0);
  if (roots.length !== 1 || roots[0] !== 0) {
    throw new Error(`Curriculum graph must have Phase 0 as its only root; found ${roots.join(', ') || 'none'}`);
  }

  const reached = new Set([0]);
  const queue = [0];
  while (queue.length) {
    const id = queue.shift();
    for (const child of children[id]) {
      if (reached.has(child)) continue;
      reached.add(child);
      queue.push(child);
    }
  }
  const unreachable = phaseIds.filter(id => !reached.has(id));
  if (unreachable.length) {
    throw new Error(`Curriculum graph has unreachable phases: ${unreachable.join(', ')}`);
  }

  const visiting = new Set();
  const visited = new Set();
  function visit(id) {
    if (visiting.has(id)) throw new Error(`Curriculum graph contains a cycle through Phase ${id}`);
    if (visited.has(id)) return;
    visiting.add(id);
    for (const child of children[id]) visit(child);
    visiting.delete(id);
    visited.add(id);
  }
  visit(0);

  return prerequisites;
}

// ─── Extract lesson summary + keywords from docs/zh.md ───────────────
/**
 * Single-pass read of a lesson's docs/zh.md.
 *
 * Returns:
 *   summary  — first `> blockquote` line (the lesson's one-liner motto).
 *   keywords — all `### H3` heading texts joined by ' · '.
 *              H3 headings are the densest vocabulary in a lesson doc
 *              (e.g. "Scaled dot-product · Causal masking · KV cache"),
 *              so they extend search coverage without bloating data.js.
 *
 * Both fields are empty strings when the file is absent or has no
 * matching content — expected for planned lessons with no docs yet.
 */
function extractLessonMeta(relPath) {
  const docPath = safeRepoPath(path.join(relPath, 'docs', 'zh.md'));
  const result = { summary: '', keywords: '' };
  try {
    if (!docPath || fs.lstatSync(docPath).isSymbolicLink()) return result;
    const lines = fs.readFileSync(docPath, 'utf8').split(/\r?\n/);
    const h3s = [];
    for (const raw of lines) {
      const line = raw.trim();
      if (!result.summary && line.startsWith('> ') && line.length > 3) {
        const s = line.slice(2).trim();
        result.summary = s.length > 180 ? s.slice(0, 177) + '…' : s;
      }
      if (line.startsWith('### ')) {
        const heading = line.slice(4).trim();
        if (heading) h3s.push(heading);
      }
    }
    if (h3s.length) result.keywords = h3s.join(' · ');
  } catch (_) {
    // File absent or unreadable — expected for planned lessons.
  }
  return result;
}

const { normalizeWhitespace, plainMarkdown, truncateText, wordCount, truncateWords,
  seoTitleFor, descriptionFromParts, lessonDocumentSeo } = require('../lib/lesson-document');

function canonicalLessonUrl(lessonPathValue) {
  if (lessonPathValue.startsWith('phases/')) {
    return SITE_ORIGIN + lessonStaticHref(lessonPathValue);
  }
  return `${SITE_ORIGIN}/lesson?path=${encodeURIComponent(lessonPathValue)}`;
}

function lessonHref(lessonPathValue) {
  if (lessonPathValue.startsWith('phases/')) return lessonStaticHref(lessonPathValue);
  return `/lesson?path=${encodeURIComponent(lessonPathValue)}`;
}

function canonicalCertificationUrl(trackId) {
  return `${SITE_ORIGIN}/certification?id=${encodeURIComponent(trackId)}`;
}

function certificationHref(trackId) {
  return `certification?id=${encodeURIComponent(trackId)}`;
}

function lessonLink(entry) {
  return entry ? {
    path: entry.path,
    title: entry.title,
    canonicalUrl: entry.canonicalUrl,
  } : null;
}

// 考生按考试代码搜索（「AIP-C01 备考」）。只有带连字符的才是考试方公布的代码；
// Google Cloud 的 ACE、PCA 等是本站内部简称，GAI-L 同理，不放进标题。
function trackSeoTitle(track, title, program = {}) {
  const code = /-/.test(track.examCode || '') && !String(track.id).startsWith('google-') ? track.examCode : '';
  const mark = code ? `（${code}）` : '';
  // 官方英文全称太长时改用「厂商 + 中文简称」，不截断。
  const short = `${program.shortName || ''} ${track.shortName || ''}`.trim();
  const full = `${title}${mark || (/[A-Za-z0-9]$/.test(title) ? ' ' : '')}备考`;
  return seoTitleFor(full.length <= 48 || !short ? full : `${short}${mark}认证备考`);
}

// 认证课标题常是「架构决策」这类通用词，补上所属认证，搜索结果里才分得清。
function certificationLessonSeoTitle(title, program) {
  const name = String(program.name || '').replace(/课程$/, '');
  const branded = `${title} - ${name}备考`;
  if (!name) return seoTitleFor(title);
  // 标题太长时截短课名，保留所属认证。
  return branded.length <= 60 ? branded : `${truncateText(title, 60 - ` - ${name}备考`.length)} - ${name}备考`;
}

function disambiguateDuplicateSeoTitles(entries) {
  const entriesByTitle = new Map();
  for (const entry of entries) {
    const matches = entriesByTitle.get(entry.seoTitle) || [];
    matches.push(entry);
    entriesByTitle.set(entry.seoTitle, matches);
  }
  for (const matches of entriesByTitle.values()) {
    if (matches.length < 2) continue;
    for (const entry of matches) {
      const qualifier = entry.context.kind === 'course'
        ? entry.context.phaseName
        : entry.context.programName;
      entry.seoTitle = seoTitleFor(`${entry.title} - ${qualifier}`);
    }
    if (new Set(matches.map(entry => entry.seoTitle)).size !== matches.length) {
      throw new Error(`Could not disambiguate duplicate SEO title: ${matches[0].title}`);
    }
  }
}

function buildSeoManifests(phases, certifications, learningPaths = []) {
  const learningPathIdsByLesson = new Map();
  for (const learningPath of learningPaths) {
    for (const lesson of (learningPath.lessons || []).concat(learningPath.optionalLessons || [])) {
      if (!lesson || !lesson.path) continue;
      const ids = learningPathIdsByLesson.get(lesson.path) || [];
      if (!ids.includes(learningPath.id)) ids.push(learningPath.id);
      learningPathIdsByLesson.set(lesson.path, ids);
    }
  }
  const fromTrackIdsByLesson = new Map();
  for (const track of certifications.tracks || []) {
    const pathOf = ref => typeof ref === 'string' ? ref : ref && ref.path;
    const lessons = new Set((track.lessons || []).map(pathOf));
    // 只承认大纲和题目实际引用的补充课。所属认证课仍走 track，不能伪造来源。
    const candidates = new Set([...lessons, ...(track.deepDives || []).map(pathOf)]);
    for (const meta of track.assessments || []) {
      const assessment = (certifications.assessmentsById || {})[meta.id] || meta;
      for (const question of assessment.questions || []) {
        for (const ref of question.references || []) candidates.add(pathOf(ref));
      }
    }
    for (const candidate of candidates) {
      if (typeof candidate !== 'string' || !/^(?:phases|certifications)\//.test(candidate)) continue;
      if (candidate.startsWith('certifications/') && lessons.has(candidate)) continue;
      const ids = fromTrackIdsByLesson.get(candidate) || [];
      if (!ids.includes(track.id)) ids.push(track.id);
      fromTrackIdsByLesson.set(candidate, ids);
    }
  }

  const courseEntries = [];
  for (const phase of phases) {
    for (const lesson of phase.lessons) {
      const relPath = lessonPath(lesson.url);
      if (!relPath) continue;
      const docPath = path.join(REPO_ROOT, relPath, 'docs', 'zh.md');
      if (!fs.existsSync(docPath)) continue;
      const docSeoResult = lessonDocumentSeo(fs.readFileSync(docPath, 'utf8'), lesson.name);
      const { sourceWordCount, descriptionSourceLength, ...docSeo } = docSeoResult;
      if (sourceWordCount >= 180 && wordCount(docSeo.excerpt) < 180) {
        throw new Error(`SEO lesson ${relPath} has enough prose but an excerpt shorter than 180 words`);
      }
      if (descriptionSourceLength >= 120 && docSeo.description.length < 120) {
        throw new Error(`SEO lesson ${relPath} has enough prose but a description shorter than 120 characters`);
      }
      courseEntries.push({
        path: relPath,
        ...docSeo,
        context: {
          kind: 'course',
          phaseId: phase.id,
          phaseName: phase.name,
          type: lesson.type || '',
          languages: lesson.lang || '',
        },
        previous: null,
        next: null,
        learningPathIds: (learningPathIdsByLesson.get(relPath) || []).slice().sort(),
        fromTrackIds: (fromTrackIdsByLesson.get(relPath) || []).slice().sort(),
        sourceUrl: githubSourceUrl(relPath),
        canonicalUrl: canonicalLessonUrl(relPath),
      });
    }
  }
  for (let index = 0; index < courseEntries.length; index++) {
    courseEntries[index].previous = lessonLink(courseEntries[index - 1]);
    courseEntries[index].next = lessonLink(courseEntries[index + 1]);
  }

  const programsById = new Map((certifications.programs || []).map(program => [program.id, program]));
  const certificationEntries = [];
  const certificationEntryByPath = new Map();
  for (const lesson of Object.values(certifications.lessonsByPath || {}).sort((a, b) => a.path.localeCompare(b.path))) {
    const program = programsById.get(lesson.programId) || {};
    const docSeoResult = lessonDocumentSeo(lesson.markdown, lesson.name);
    const { sourceWordCount, descriptionSourceLength, ...docSeo } = docSeoResult;
    if (sourceWordCount >= 180 && wordCount(docSeo.excerpt) < 180) {
      throw new Error(`SEO lesson ${lesson.path} has enough prose but an excerpt shorter than 180 words`);
    }
    if (descriptionSourceLength >= 120 && docSeo.description.length < 120) {
      throw new Error(`SEO lesson ${lesson.path} has enough prose but a description shorter than 120 characters`);
    }
    const entry = {
      path: lesson.path,
      ...docSeo,
      seoTitle: certificationLessonSeoTitle(docSeo.title, program),
      context: {
        kind: 'certification',
        programId: program.id || '',
        programName: program.name || '',
        trackIds: Array.isArray(lesson.trackIds) ? lesson.trackIds.slice() : [],
        type: lesson.type || '',
        languages: lesson.languages || '',
      },
      previous: null,
      next: null,
      navigationByTrack: {},
      learningPathIds: [],
      fromTrackIds: (fromTrackIdsByLesson.get(lesson.path) || []).slice().sort(),
      sourceUrl: githubSourceUrl(lesson.path),
      canonicalUrl: canonicalLessonUrl(lesson.path),
    };
    certificationEntries.push(entry);
    certificationEntryByPath.set(entry.path, entry);
  }
  const certificationRouteAssigned = new Set();
  for (const program of programsById.values()) {
    const route = (Array.isArray(program.sharedLessons) ? program.sharedLessons : [])
      .map(lessonPath => certificationEntryByPath.get(lessonPath))
      .filter(entry => entry && entry.context.programId === program.id);
    for (let index = 0; index < route.length; index++) {
      const entry = route[index];
      entry.previous = lessonLink(route[index - 1]);
      entry.next = lessonLink(route[index + 1]);
      certificationRouteAssigned.add(entry.path);
    }
  }
  for (const track of certifications.tracks || []) {
    const route = (track.lessons || [])
      .map(ref => certificationEntryByPath.get(ref && ref.path))
      .filter(Boolean);
    for (let index = 0; index < route.length; index++) {
      const entry = route[index];
      const navigation = {
        previous: lessonLink(route[index - 1]),
        next: lessonLink(route[index + 1]),
      };
      entry.navigationByTrack[track.id] = navigation;
      if (!certificationRouteAssigned.has(entry.path)) {
        entry.previous = navigation.previous;
        entry.next = navigation.next;
        certificationRouteAssigned.add(entry.path);
      }
    }
  }

  for (const entry of certificationEntries) {
    const expectedTrackIds = [...new Set(entry.context.trackIds)].sort();
    const emittedTrackIds = Object.keys(entry.navigationByTrack).sort();
    if (JSON.stringify(expectedTrackIds) !== JSON.stringify(emittedTrackIds)) {
      throw new Error(`Certification navigation coverage mismatch for ${entry.path}`);
    }
  }

  const allEntries = courseEntries.concat(certificationEntries)
    .sort((a, b) => a.path.localeCompare(b.path));
  disambiguateDuplicateSeoTitles(allEntries);
  const lessons = Object.fromEntries(allEntries.map(entry => [entry.path, entry]));
  const certificationTrackIds = (certifications.tracks || [])
    .map(track => track && track.id)
    .filter(Boolean)
    .sort();
  const lessonManifest = { version: SEO_MANIFEST_VERSION, certificationTrackIds, lessons };

  const lessonByPath = new Map(allEntries.map(entry => [entry.path, entry]));
  const tracks = {};
  for (const track of certifications.tracks || []) {
    const title = normalizeWhitespace(track.credential || track.title || track.shortName || track.id);
    const audience = normalizeWhitespace(track.audience || '');
    const trackProse = [
      track.summary,
      audience,
      ...(track.recommendedExperience || []),
      ...(track.domains || []).flatMap(domain => [domain.name, ...(domain.objectives || [])]),
    ].filter(Boolean);
    const { description } = descriptionFromParts(title, [track.summary, audience]);
    const excerpt = truncateWords(trackProse.join(' '), 220);
    const trackLessons = (track.lessons || []).map(ref => {
      const lesson = lessonByPath.get(ref && ref.path);
      return lesson ? lessonLink(lesson) : null;
    }).filter(Boolean);
    tracks[track.id] = {
      id: track.id,
      title,
      seoTitle: trackSeoTitle(track, title, programsById.get(track.programId)),
      description,
      excerpt,
      // 页面正文不能使用会按元标签长度截断的 SEO 摘要，否则可能遗漏考试版本提醒。
      summary: normalizeWhitespace(track.summary || ''),
      canonicalUrl: canonicalCertificationUrl(track.id),
      sourceUrl: githubSourceUrl(track.sourcePath, 'blob'),
      lessons: trackLessons,
      // 领域权重、评估与学习计划由浏览器渲染；写进清单后，认证路线的 Markdown 版本才完整。
      domains: (track.domains || []).map(domain => ({
        id: domain.id,
        name: normalizeWhitespace(domain.name || domain.title || domain.id),
        weight: domain.weight == null ? null : domain.weight,
        objectives: (domain.objectives || []).map(normalizeWhitespace),
      })),
      assessments: (track.assessments || []).map(meta => {
        const assessment = (certifications.assessmentsById || {})[meta.id] || meta;
        return {
          id: meta.id,
          kind: meta.kind || assessment.kind || 'practice',
          title: normalizeWhitespace(meta.title || assessment.title || '练习测试'),
          summary: normalizeWhitespace(assessment.summary || assessment.description || ''),
          questionCount: meta.questionCount || 0,
          timeLimitMinutes: meta.timeLimitMinutes || 0,
        };
      }),
      studyPlans: (Array.isArray(track.studyPlans) ? track.studyPlans : []).map(plan => ({
        id: plan.id,
        label: normalizeWhitespace(plan.label || plan.title || plan.name || plan.id || '学习计划'),
        durationDays: plan.durationDays || 0,
        hoursPerWeek: plan.hoursPerWeek || 0,
        milestones: (plan.milestones || plan.steps || []).filter(step => typeof step === 'string').map(normalizeWhitespace),
      })),
    };
  }
  const certificationManifest = { version: SEO_MANIFEST_VERSION, tracks };

  const readableDocs = collectMarkdownFiles(path.join(REPO_ROOT, 'phases'), [])
    .concat(certificationProgramDirs().flatMap(dir => collectMarkdownFiles(path.join(dir, 'lessons'), [])))
    .filter(file => file.endsWith(`${path.sep}docs${path.sep}zh.md`))
    .map(file => path.relative(REPO_ROOT, path.dirname(path.dirname(file))).split(path.sep).join('/'))
    .sort();
  const emittedPaths = Object.keys(lessons).sort();
  if (JSON.stringify(readableDocs) !== JSON.stringify(emittedPaths)) {
    const emitted = new Set(emittedPaths);
    const readable = new Set(readableDocs);
    const missing = readableDocs.filter(value => !emitted.has(value));
    const extra = emittedPaths.filter(value => !readable.has(value));
    throw new Error(`SEO lesson coverage mismatch. Missing: ${missing.join(', ') || 'none'}. Extra: ${extra.join(', ') || 'none'}.`);
  }
  const canonicals = new Set();
  const seoTitles = new Set();
  for (const entry of Object.values(lessons)) {
    for (const field of ['path', 'title', 'seoTitle', 'description', 'excerpt', 'sourceUrl', 'canonicalUrl']) {
    if (!entry[field]) throw new Error(`SEO lesson ${entry.path || '(unknown)'} is missing ${field}`);
    }
    if (entry.seoTitle.length > 60) throw new Error(`SEO lesson ${entry.path} title exceeds 60 characters`);
    if (seoTitles.has(entry.seoTitle)) throw new Error(`Duplicate SEO lesson title: ${entry.seoTitle}`);
    seoTitles.add(entry.seoTitle);
    if (entry.description.length > 160) throw new Error(`SEO lesson ${entry.path} description exceeds 160 characters`);
    if (wordCount(entry.excerpt) > 220) throw new Error(`SEO lesson ${entry.path} excerpt exceeds 220 words`);
    if (canonicals.has(entry.canonicalUrl)) throw new Error(`Duplicate lesson canonical URL: ${entry.canonicalUrl}`);
    canonicals.add(entry.canonicalUrl);
  }
  const trackEntries = Object.values(tracks);
  const configuredTrackIds = (certifications.tracks || []).map(track => track.id);
  if (configuredTrackIds.length === 0) throw new Error('Expected at least one certification SEO track');
  if (new Set(configuredTrackIds).size !== configuredTrackIds.length) {
    throw new Error('Certification SEO track ids must be unique');
  }
  if (trackEntries.length !== configuredTrackIds.length) {
    throw new Error(`Expected ${configuredTrackIds.length} certification SEO tracks, found ${trackEntries.length}`);
  }
  for (const field of ['title', 'description', 'excerpt', 'canonicalUrl']) {
    if (new Set(trackEntries.map(entry => entry[field])).size !== trackEntries.length) {
      throw new Error(`Certification SEO tracks need unique ${field} values`);
    }
  }
  for (const entry of trackEntries) {
    if (entry.seoTitle.length > 60) throw new Error(`Certification SEO track ${entry.id} title exceeds 60 characters`);
    if (entry.description.length > 160) throw new Error(`Certification SEO track ${entry.id} description exceeds 160 characters`);
    if (wordCount(entry.excerpt) > 220) throw new Error(`Certification SEO track ${entry.id} excerpt exceeds 220 words`);
  }

  return { lessonManifest, certificationManifest };
}

function htmlEscape(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderCatalogDiscovery(phases, lessonManifest) {
  const rows = [];
  const { lessonNumber } = require('./catalog');
  for (const phase of phases) {
    let grouped = false;
    phase.lessons.forEach((lesson, index) => {
      const relPath = lessonPath(lesson.url);
      const seo = relPath && lessonManifest.lessons[relPath];
      if (!seo) return;
      if (!grouped) {
        grouped = true;
        rows.push(`<tr class="catalog-group-row" data-generated-discovery="phase"><th colspan="6" scope="rowgroup"><a href="${require('../lib/hub-routes').phaseHubPath(relPath)}">阶段 ${phase.id}：${htmlEscape(phase.name)}</a></th></tr>`);
      }
      rows.push(`<tr data-generated-discovery="lesson"><td></td><td>${htmlEscape(lessonNumber(phase.id, lesson.url, index + 1).label)}</td><td><a href="${htmlEscape(lessonHref(relPath))}">${htmlEscape(seo.title)}</a></td><td>${htmlEscape(({ Build: '构建', Learn: '学习', Capstone: '顶点项目', Reference: '参考' })[lesson.type] || lesson.type || '')}</td><td>${htmlEscape(lesson.lang || '')}</td><td>${htmlEscape(({ complete: '内容完整', 'in-progress': '翻译中', planned: '待翻译' })[lesson.status] || lesson.status || '')}</td></tr>`);
    });
  }
  return rows.join('\n');
}

// 静态目录链接到课程的规范地址（不带 track），与站点地图和 canonical 一致；
// 脚本运行后由 certifications.js 换成带路线上下文的链接。
function renderCertificationTrackDiscovery(track, certificationManifest) {
  const seo = certificationManifest.tracks[track.id];
  if (!seo) return '';
  const links = seo.lessons.map(lesson =>
    `                <li><a href="${htmlEscape(lessonHref(lesson.path))}">${htmlEscape(lesson.title)}</a></li>`
  ).join('\n');
  return `            <article class="cert-track-card" data-generated-discovery="certification">\n` +
    `              <h3><a href="${htmlEscape(certificationHref(track.id))}">${htmlEscape(seo.title)}</a></h3>\n` +
    `              <p>${htmlEscape(seo.description)}</p>\n` +
    `              <ul aria-label="${htmlEscape(seo.title)}课程">\n${links}\n              </ul>\n` +
    `            </article>`;
}

function renderCertificationProgramLinks(program) {
  const label = program.shortName || program.name || program.id;
  const links = [];
  if (program.learnerGuidePath) {
    const action = program.status === 'planned' ? '阅读入门指南' : '跟随 AI 导师学习';
    const accessLabel = `${action}：${label}（GitHub，新标签页）`;
    links.push(`<a class="cert-action secondary" href="${htmlEscape(GITHUB_BLOB_BASE + program.learnerGuidePath)}" target="_blank" rel="noopener" aria-label="${htmlEscape(accessLabel)}">${action}</a>`);
  }
  if (program.tutorSkillPath) {
    links.push(`<a class="cert-action secondary" href="${htmlEscape(GITHUB_BLOB_BASE + program.tutorSkillPath)}" target="_blank" rel="noopener" aria-label="${htmlEscape(`阅读导师 Skill：${label}（GitHub，新标签页）`)}">阅读导师 Skill</a>`);
  }
  return links.length ? `          <div class="cert-track-hero-actions cert-program-actions">${links.join('')}</div>\n` : '';
}

function renderCertificationDiscovery(certifications, certificationManifest) {
  return (certifications.programs || []).map(program => {
    const cards = (certifications.tracks || [])
      .filter(track => track.programId === program.id)
      .map(track => renderCertificationTrackDiscovery(track, certificationManifest))
      .filter(Boolean)
      .join('\n');
    if (!cards && program.status !== 'planned') return '';
    const headingId = `certProgram-${program.id}`;
    const sourceLinks = (program.status === 'planned' || Array.isArray(program.sharedLessons)) && Array.isArray(program.officialLinks)
      ? program.officialLinks.filter(link => link && link.url).map(link =>
        `<a href="${htmlEscape(link.url)}" target="_blank" rel="noopener">${htmlEscape(link.label || '官方资料')} ↗</a>`
      ).join('')
      : '';
    const sources = program.accessNotice && sourceLinks
      ? `          <aside class="cert-access-notice" aria-label="${htmlEscape((program.shortName || program.name || '认证') + ' 官方考试资格')}"><div><strong>${htmlEscape(program.accessNoticeTitle || '官方考试资格')}</strong><p>${htmlEscape(program.accessNotice)}</p></div><div class="cert-source-links" aria-label="官方认证来源">${sourceLinks}</div></aside>\n`
      : '';
    const foundationPaths = program.sharedLessons || (program.status === 'planned' ? program.plannedLessons : null);
    const foundations = Array.isArray(foundationPaths)
      ? foundationPaths.map(lessonPath => (certifications.lessonsByPath || {})[lessonPath])
        .filter(lesson => lesson && lesson.programId === program.id)
        .map(lesson => `<li><a href="${htmlEscape(lessonHref(lesson.path))}">${htmlEscape(lesson.name)}</a></li>`).join('')
      : '';
    return `        <section class="cert-container cert-section cert-program-section" data-generated-discovery="certification-program" aria-labelledby="${htmlEscape(headingId)}">\n` +
      `          <div class="cert-section-heading"><div><div class="cert-eyebrow">${htmlEscape(program.provider || '认证项目')}</div><h2 id="${htmlEscape(headingId)}">${htmlEscape(program.name || program.id)}</h2></div><p>${htmlEscape(program.summary || '')}</p></div>\n` +
      sources +
      renderCertificationProgramLinks(program) +
      (foundations ? `          <h3>共享基础课</h3><ol>${foundations}</ol>\n` : '') +
      (cards ? `          <div class="cert-track-grid">\n${cards}\n          </div>\n` : '') +
      `        </section>`;
  }).filter(Boolean).join('\n');
}

function certificationStats(certifications) {
  const assessments = Object.values(certifications.assessmentsById || {});
  return {
    programs: (certifications.programs || []).length,
    tracks: (certifications.tracks || []).length,
    lessons: Object.keys(certifications.lessonsByPath || {}).length,
    questions: assessments.reduce((sum, assessment) => sum + (Array.isArray(assessment.questions) ? assessment.questions.length : 0), 0),
  };
}

function syncCertificationStats(certifications) {
  const stats = certificationStats(certifications);
  const indexPath = path.join(__dirname, 'index.html');
  const before = fs.readFileSync(indexPath, 'utf8');
  const badges = certifications.programs.filter(program =>
    certifications.tracks.some(track => track.programId === program.id)
  ).map(program => {
    const key = program.id.replace(/-certifications?$/, '');
    const label = { aws: 'AWS', claude: 'Claude', google: 'Google Cloud', mcpa: 'MCPA' }[key];
    if (!label) return '';
    return `          <a class="cert-badge" href="certifications.html?program=${key}"><img src="logos/certifications/${key}.png" width="88" height="88" loading="lazy" decoding="async" alt="">${label}</a>`;
  }).filter(Boolean).join('\n');
  const after = before.replace(
    /(<nav class="cert-badges" aria-label="按认证项目查看路线">)[\s\S]*?(<\/nav>)/,
    (_, open, close) => `${open}\n${badges}\n        ${close}`
  ).replace(
    /(<strong data-cert-stat="(programs|tracks|lessons|questions)">)\d+(<\/strong>)/g,
    (match, open, name, close) => `${open}${stats[name]}${close}`
  );
  if (after !== before) {
    fs.writeFileSync(indexPath, after, 'utf8');
    console.log('   synced certification counts in index.html');
  }
  return stats;
}

function replaceGeneratedDiscovery(filePath, startMarker, endMarker, content) {
  const source = fs.readFileSync(filePath, 'utf8');
  const pattern = new RegExp(`${escapeRegExp(startMarker)}[\\s\\S]*?${escapeRegExp(endMarker)}`);
  if (!pattern.test(source)) throw new Error(`${path.basename(filePath)} is missing generated discovery markers`);
  const updated = source.replace(pattern, `${startMarker}\n${content}\n          ${endMarker}`);
  fs.writeFileSync(filePath, updated, 'utf8');
}

// 项目列表由 projects.js 渲染；这里写入静态链接，让不执行脚本的搜索与 AI 爬虫也能找到每个项目。
function writeProjectDiscovery(projects) {
  const items = projects.map(project =>
    `<li><a href="/project/${htmlEscape(project.id)}/">${htmlEscape(project.title)}</a>：${htmlEscape(project.summary)}</li>`
  ).join('\n');
  replaceGeneratedDiscovery(path.join(__dirname, 'projects.html'), '<!-- GENERATED:PROJECT-DISCOVERY:START -->', '<!-- GENERATED:PROJECT-DISCOVERY:END -->', `<ul data-generated-discovery="project">\n${items}\n</ul>`);
}

function annotateDates(lessonManifest, dates = lessonDates()) {
  for (const entry of Object.values(lessonManifest.lessons)) {
    if (dates.has(entry.path)) entry.dateModified = dates.get(entry.path);
  }
  return lessonManifest;
}

function writeSeoArtifacts(phases, certifications, learningPaths) {
  const manifests = buildSeoManifests(phases, certifications, learningPaths);
  annotateDates(manifests.lessonManifest);
  const { phaseHubPath } = require('../lib/hub-routes');
  for (const entry of Object.values(manifests.lessonManifest.lessons)) {
    const hub = phaseHubPath(entry.path);
    if (hub) entry.context.hub = hub;
  }
  fs.writeFileSync(LESSON_SEO_OUTPUT_PATH, JSON.stringify(manifests.lessonManifest, null, 2) + '\n', 'utf8');
  fs.writeFileSync(CERTIFICATION_SEO_OUTPUT_PATH, JSON.stringify(manifests.certificationManifest, null, 2) + '\n', 'utf8');
  replaceGeneratedDiscovery(
    path.join(__dirname, 'catalog.html'),
    CATALOG_DISCOVERY_START,
    CATALOG_DISCOVERY_END,
    renderCatalogDiscovery(phases, manifests.lessonManifest)
  );
  replaceGeneratedDiscovery(
    path.join(__dirname, 'certifications.html'),
    CERTIFICATION_DISCOVERY_START,
    CERTIFICATION_DISCOVERY_END,
    renderCertificationDiscovery(certifications, manifests.certificationManifest)
  );
  console.log(`   wrote lesson-seo.json (${Object.keys(manifests.lessonManifest.lessons).length} lessons)`);
  console.log(`   wrote certification-seo.json (${Object.keys(manifests.certificationManifest.tracks).length} tracks)`);
  console.log('   refreshed no-JavaScript catalog discovery links');
  return manifests;
}

// ─── Certification programs, tracks, lessons, and assessments ─────────
// Certifications are a curated overlay, not another curriculum phase. They
// deliberately live in their own generated data file so PHASES, README counts,
// the core catalog, and roadmap behavior cannot change when a track is added.
function readJson(filePath, label) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    throw new Error(`Could not read ${label || path.relative(REPO_ROOT, filePath)}: ${err.message}`);
  }
}

function safeRepoPath(relPath, baseDir) {
  if (!relPath || typeof relPath !== 'string') return null;
  const candidate = path.resolve(baseDir || REPO_ROOT, relPath);
  const rootWithSep = REPO_ROOT.endsWith(path.sep) ? REPO_ROOT : REPO_ROOT + path.sep;
  if (candidate !== REPO_ROOT && !candidate.startsWith(rootWithSep)) return null;
  if (fs.existsSync(candidate)) {
    const realRoot = fs.realpathSync(REPO_ROOT);
    const realCandidate = fs.realpathSync(candidate);
    const realRootWithSep = realRoot.endsWith(path.sep) ? realRoot : realRoot + path.sep;
    if (realCandidate !== realRoot && !realCandidate.startsWith(realRootWithSep)) return null;
  }
  return candidate;
}

function safeRepoFile(relPath, baseDir) {
  const candidate = safeRepoPath(relPath, baseDir);
  if (!candidate || !fs.existsSync(candidate)) return null;
  const stat = fs.lstatSync(candidate);
  return stat.isFile() && !stat.isSymbolicLink() ? candidate : null;
}

function safeRepoDirectory(relPath, baseDir) {
  const candidate = safeRepoPath(relPath, baseDir);
  if (!candidate || !fs.existsSync(candidate)) return null;
  const stat = fs.lstatSync(candidate);
  return stat.isDirectory() && !stat.isSymbolicLink() ? candidate : null;
}

// 课程 code/ 与 outputs/ 的顶层清单，形状与 GitHub contents API 一致
// （name/path/size/type），预渲染页据此渲染文件面板，不再逐课请求 GitHub API。
// 本地运行代码留下的缓存与隐藏文件不进清单，保证构建结果只取决于仓库内容。
function lessonDirectoryEntries(lessonRelPath, folderName) {
  const folderPath = safeRepoDirectory(path.join(lessonRelPath, folderName), REPO_ROOT);
  if (!folderPath) return [];
  return fs.readdirSync(folderPath, { withFileTypes: true })
    .filter(entry => !entry.name.startsWith('.') && entry.name !== '__pycache__' && !entry.name.endsWith('.pyc'))
    .filter(entry => entry.isFile() || entry.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(entry => {
      const isDir = entry.isDirectory();
      return {
        name: entry.name,
        path: `${lessonRelPath}/${folderName}/${entry.name}`,
        size: isDir ? 0 : fs.statSync(path.join(folderPath, entry.name)).size,
        type: isDir ? 'dir' : 'file',
      };
    });
}

function certificationDocMeta(markdown, fallbackName) {
  const result = {
    name: fallbackName || '',
    summary: '',
    keywords: '',
    type: 'Learn',
    languages: '',
    prerequisites: '',
    time: '',
  };
  const headings = [];
  for (const raw of String(markdown || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (line.startsWith('# ') && !result.name) result.name = line.slice(2).trim();
    if (line.startsWith('# ')) result.name = line.slice(2).trim();
    if (!result.summary && line.startsWith('> ')) result.summary = line.slice(2).trim();
    if (line.startsWith('### ')) headings.push(line.slice(4).trim());
    const field = line.match(/^\*\*(Type|Languages|Prerequisites|Time|类型|语言|前置要求|预计时间)[：:]\*\*\s*(.+)$/i);
    if (field) {
      const key = ({ '类型': 'type', '语言': 'languages', '前置要求': 'prerequisites', '预计时间': 'time' })[field[1]] || field[1].toLowerCase();
      if (key === 'type') result.type = field[2].trim();
      else result[key] = field[2].trim();
    }
  }
  result.keywords = headings.filter(Boolean).join(' · ');
  if (result.summary.length > 180) result.summary = result.summary.slice(0, 177) + '…';
  return result;
}

function normalizeLessonRef(ref) {
  if (typeof ref === 'string') return { path: ref };
  if (!ref || typeof ref !== 'object') return null;
  return { ...ref };
}

function quizContentVersion(quiz) {
  if (!quiz) return null;
  return crypto.createHash('sha256').update(JSON.stringify(quiz)).digest('hex');
}

function trackDeclarationValue(declaration) {
  if (typeof declaration === 'string') return declaration;
  if (!declaration || typeof declaration !== 'object') return '';
  return declaration.id || declaration.slug || declaration.path || declaration.file || '';
}

function trackDeclarationIndex(program, track, file) {
  if (!Array.isArray(program.tracks)) return -1;
  return program.tracks.findIndex(declaration => {
    const value = trackDeclarationValue(declaration);
    if (!value) return false;
    const declaredFile = path.basename(value);
    const declaredSlug = path.basename(value, path.extname(value));
    return value === track.id ||
      value === track.slug ||
      declaredFile === file ||
      declaredSlug === track.slug;
  });
}

function assertCertificationTrackOrder(program, tracks) {
  const declaredTrackIds = Array.isArray(program.tracks) ? program.tracks : [];
  const emittedTrackIds = tracks.map(track => track.id);
  const matches = declaredTrackIds.length === emittedTrackIds.length &&
    declaredTrackIds.every((id, index) => id === emittedTrackIds[index]);
  if (!matches) {
    throw new Error(
      'Certification track order mismatch: program.json declares ' +
      JSON.stringify(declaredTrackIds) + ' but track manifests emit ' +
      JSON.stringify(emittedTrackIds)
    );
  }
}

function resolveAssessmentFile(programDir, assessmentPath) {
  if (!assessmentPath) return null;
  const fromRoot = safeRepoPath(assessmentPath, REPO_ROOT);
  if (fromRoot && fs.existsSync(fromRoot)) return fromRoot;
  const fromProgram = safeRepoPath(assessmentPath, programDir);
  if (fromProgram && fs.existsSync(fromProgram)) return fromProgram;
  return fromRoot || fromProgram;
}

function certificationLessonFiles(lessonDir, lessonRelPath, folderName) {
  const folderPath = safeRepoDirectory(folderName, lessonDir);
  if (!folderPath) return [];

  const files = [];
  function collectFiles(currentDir, relativeDir) {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      const relativePath = relativeDir ? `${relativeDir}/${entry.name}` : entry.name;
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory() && folderName === 'outputs') {
        collectFiles(fullPath, relativePath);
      } else if (entry.isFile()) {
        files.push({ fullPath, relativePath });
      }
    }
  }
  collectFiles(folderPath, '');

  return files.map(file => {
    const { fullPath, relativePath } = file;
    let description = '';
    if (folderName === 'outputs' && relativePath.endsWith('.md')) {
      try {
        const content = fs.readFileSync(fullPath, 'utf8');
        const meta = parseFrontmatter(content) || {};
        description = String(meta.description || '').trim();
        if (!description) {
          description = content.split(/\r?\n/)
            .map(line => line.trim())
            .find(line => line && !line.startsWith('#') && line !== '---') || '';
        }
      } catch (_) {}
    }
    return {
      name: relativePath,
      path: `${lessonRelPath}/${folderName}/${relativePath}`,
      size: fs.statSync(fullPath).size,
      description,
    };
  });
}

function certificationProgramDirs() {
  if (!fs.existsSync(CERTIFICATIONS_PATH)) return [];
  return fs.readdirSync(CERTIFICATIONS_PATH, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => path.join(CERTIFICATIONS_PATH, entry.name))
    .filter(dir => safeRepoFile('program.json', dir))
    .sort();
}

function repoRelativePath(filePath) {
  return path.relative(REPO_ROOT, filePath).split(path.sep).join('/');
}

function existingRepoFile(relPath) {
  return safeRepoFile(relPath, REPO_ROOT) ? relPath : '';
}

function parseCertifications() {
  const merged = { programs: [], tracks: [], lessonsByPath: {}, assessmentsById: {} };
  for (const programDir of certificationProgramDirs()) {
    const parsed = parseCertificationProgram(programDir);
    if (merged.programs.some(program => program.id === parsed.program.id)) {
      throw new Error(`Duplicate certification program id: ${parsed.program.id}`);
    }
    for (const track of parsed.tracks) {
      if (merged.tracks.some(existing => existing.id === track.id)) {
        throw new Error(`Duplicate certification track id across programs: ${track.id}`);
      }
    }
    for (const lessonPathValue of Object.keys(parsed.lessonsByPath)) {
      if (merged.lessonsByPath[lessonPathValue]) {
        throw new Error(`Duplicate certification lesson path across programs: ${lessonPathValue}`);
      }
    }
    for (const id of Object.keys(parsed.assessmentsById)) {
      if (merged.assessmentsById[id]) throw new Error(`Duplicate certification assessment id across programs: ${id}`);
    }
    merged.programs.push(parsed.program);
    merged.tracks.push(...parsed.tracks);
    Object.assign(merged.lessonsByPath, parsed.lessonsByPath);
    Object.assign(merged.assessmentsById, parsed.assessmentsById);
  }
  return merged;
}

function parseCertificationProgram(programDir) {
  const programPath = safeRepoFile('program.json', programDir);
  if (!programPath) throw new Error('Unsafe certification program path');
  const program = readJson(programPath, 'certification program');
  const programSlug = program.slug || program.id || path.basename(programDir);
  const programKey = path.basename(programDir);
  program.directory = repoRelativePath(programDir);
  program.learnerGuidePath = existingRepoFile(`${program.directory}/GETTING_STARTED.md`);
  program.tutorSkillPath = existingRepoFile(`skills/${programKey}-certification/SKILL.md`);
  const tracksDir = safeRepoDirectory('tracks', programDir);
  const trackFiles = tracksDir
    ? fs.readdirSync(tracksDir).filter(file => file.endsWith('.json') && safeRepoFile(file, tracksDir)).sort()
    : [];
  const trackEntries = trackFiles.map(file => {
    const track = readJson(safeRepoFile(file, tracksDir), `certification track ${file}`);
    track.id = track.id || `${programSlug}-${track.slug || path.basename(file, '.json')}`;
    track.slug = track.slug || path.basename(file, '.json');
    track.programId = program.id;
    track.sourcePath = repoRelativePath(path.join(tracksDir, file));
    track.lessons = Array.isArray(track.lessons)
      ? track.lessons.map(normalizeLessonRef).filter(Boolean)
      : [];
    track.assessments = Array.isArray(track.assessments) ? track.assessments : [];
    return { file, track };
  });
  trackEntries.sort((a, b) => {
    const aIndex = trackDeclarationIndex(program, a.track, a.file);
    const bIndex = trackDeclarationIndex(program, b.track, b.file);
    if (aIndex !== -1 || bIndex !== -1) {
      if (aIndex === -1) return 1;
      if (bIndex === -1) return -1;
      if (aIndex !== bIndex) return aIndex - bIndex;
    }
    return a.file.localeCompare(b.file);
  });
  const tracks = trackEntries.map(entry => entry.track);
  assertCertificationTrackOrder(program, tracks);

  const lessonsByPath = {};
  const lessonsDir = safeRepoDirectory('lessons', programDir);
  if (lessonsDir) {
    for (const entry of fs.readdirSync(lessonsDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (!entry.isDirectory()) continue;
      const relPath = path.relative(REPO_ROOT, path.join(lessonsDir, entry.name)).split(path.sep).join('/');
      const lessonDir = path.join(lessonsDir, entry.name);
      const docPath = safeRepoFile('docs/zh.md', lessonDir);
      if (!docPath) continue;
      const markdown = fs.readFileSync(docPath, 'utf8');
      const declaredQuizPath = path.join(lessonDir, 'quiz.json');
      const quizPath = safeRepoFile('quiz.json', lessonDir);
      if (!quizPath && fs.existsSync(declaredQuizPath)) {
        throw new Error(`Unsafe certification quiz path: ${relPath}/quiz.json`);
      }
      const quiz = quizPath ? readJson(quizPath, `${relPath}/quiz.json`) : null;
      const meta = certificationDocMeta(markdown, entry.name.replace(/^\d+-/, '').replace(/-/g, ' '));
      lessonsByPath[relPath] = {
        path: relPath,
        slug: entry.name,
        programId: program.id,
        name: meta.name,
        summary: meta.summary,
        keywords: meta.keywords,
        type: meta.type,
        languages: meta.languages,
        prerequisites: meta.prerequisites,
        time: meta.time,
        markdown,
        quiz,
        quizVersion: quizContentVersion(quiz),
        files: {
          code: certificationLessonFiles(lessonDir, relPath, 'code'),
          outputs: certificationLessonFiles(lessonDir, relPath, 'outputs'),
        },
        trackIds: [],
        domainsByTrack: {},
        rolesByTrack: {},
      };
    }
  }

  for (const track of tracks) {
    for (const ref of track.lessons) {
      const lesson = lessonsByPath[ref.path];
      if (!lesson) continue;
      if (!lesson.trackIds.includes(track.id)) lesson.trackIds.push(track.id);
      lesson.domainsByTrack[track.id] = Array.isArray(ref.domains) ? ref.domains : [];
      lesson.rolesByTrack[track.id] = ref.role || '';
    }
  }

  const assessmentsById = {};
  for (const track of tracks) {
    track.assessments = track.assessments.map((meta, index) => {
      const normalized = typeof meta === 'string' ? { path: meta } : { ...(meta || {}) };
      const assessmentLabel = normalized.id || normalized.title || `assessment ${index + 1}`;
      if (!normalized.path) {
        throw new Error(`Certification assessment "${assessmentLabel}" in track "${track.id}" must declare a source path`);
      }
      const resolvedAssessmentFile = resolveAssessmentFile(programDir, normalized.path);
      const assessmentFile = resolvedAssessmentFile
        ? safeRepoFile(path.relative(REPO_ROOT, resolvedAssessmentFile), REPO_ROOT)
        : null;
      if (!assessmentFile) {
        throw new Error(`Missing certification assessment source for "${assessmentLabel}" in track "${track.id}": ${normalized.path}`);
      }
      const data = readJson(assessmentFile, normalized.path);
      const id = normalized.id || data.id || `${track.id}-${normalized.kind || data.kind || `assessment-${index + 1}`}`;
      const merged = {
        ...data,
        ...normalized,
        id,
        programId: program.id,
        track: normalized.track || data.track || track.id,
        kind: normalized.kind || data.kind || 'practice',
        title: normalized.title || data.title || 'Practice assessment',
        timeLimitMinutes: Number(normalized.timeLimitMinutes || data.timeLimitMinutes || 0),
      };
      assessmentsById[id] = merged;
      return {
        id,
        path: normalized.path || '',
        kind: merged.kind,
        title: merged.title,
        timeLimitMinutes: merged.timeLimitMinutes,
        questionCount: Array.isArray(merged.questions) ? merged.questions.length : 0,
      };
    });
  }

  return { program, tracks, lessonsByPath, assessmentsById };
}

function certificationCatalog({ programs, tracks, lessonsByPath, assessmentsById }, store) {
  const lessons = Object.entries(lessonsByPath).map(([path, lesson]) => {
    const { programId, name, summary, keywords, type, languages } = lesson;
    const meta = { path, programId, name, summary, keywords, type, languages };
    if (store) meta.chunk = store(lesson);
    return [path, meta];
  });
  // 路线卡和历史成绩只需要题量、时间、版本等元数据，不需要试题。
  const index = tracks.map(track => ({
    ...track,
    assessments: track.assessments.map(meta => {
      const bank = assessmentsById[meta.id];
      const { version, summary, description } = bank;
      const result = { ...meta, version, summary, description };
      if (store) result.chunk = store(bank);
      return result;
    }),
  }));
  return { programs, tracks: index, lessonsByPath: Object.fromEntries(lessons) };
}

function writeCertificationData(certifications) {
  // 旧版 HTML 仍可读取原来的全量文件；新页面不再引用它。
  const output = `// Auto-generated by build.js from certifications/ — do not edit manually.\n` +
    `// Last built: ${new Date().toISOString()}\n\n` +
    `const CERTIFICATIONS = ${JSON.stringify(certifications, null, 2)};\n`;
  fs.writeFileSync(CERTIFICATION_OUTPUT_PATH, output, 'utf8');
  const directory = path.join(__dirname, 'certification-content');
  fs.mkdirSync(directory, { recursive: true });
  const catalog = certificationCatalog(certifications, item => {
    const body = JSON.stringify(item);
    const key = crypto.createHash('sha256').update(body).digest('hex').slice(0, 24);
    fs.writeFileSync(path.join(directory, key + '.json'), body);
    return key;
  });
  const loader = fs.readFileSync(path.join(__dirname, 'certification-loader.js'), 'utf8');
  fs.writeFileSync(path.join(__dirname, 'certification-catalog.js'), `const CERTIFICATIONS = ${JSON.stringify(catalog)};\n` + loader);
  console.log(`   wrote certification-catalog.js (${certifications.tracks.length} tracks and individual lesson / assessment files)`);
}

// ─── Parse glossary/terms.md ──────────────────────────────────────────
const GLOSSARY_CATEGORY_ORDER = [
  '数学与训练',
  '模型与推理',
  '数据与表示',
  '检索与生成',
  'Prompt 与上下文',
  'Agent 与工具',
  '评估与安全',
  'AI-native 开发',
  '基础设施与服务',
  '可靠性与运维',
  '安全与治理',
  '多模态系统',
];

const GLOSSARY_CATEGORIES = new Set(GLOSSARY_CATEGORY_ORDER);

const GLOSSARY_CATEGORY_ALIASES = new Map([
  ['Math & training', '数学与训练'],
  ['Models & inference', '模型与推理'],
  ['Data & representations', '数据与表示'],
  ['Retrieval & generation', '检索与生成'],
  ['Prompting & context', 'Prompt 与上下文'],
  ['Agents & tools', 'Agent 与工具'],
  ['Evaluation & safety', '评估与安全'],
  ['AI-native development', 'AI-native 开发'],
  ['Infrastructure & serving', '基础设施与服务'],
  ['Reliability & operations', '可靠性与运维'],
  ['Security & governance', '安全与治理'],
  ['Multimodal systems', '多模态系统'],
]);

const GLOSSARY_FIELD_KEYS = new Map([
  ['Category', 'category'],
  ['分类', 'category'],
  ['What people say', 'says'],
  ['常见说法', 'says'],
  ['What it actually means', 'means'],
  ['实际含义', 'means'],
  ['Why it matters', 'whyItMatters'],
  ['为什么重要', 'whyItMatters'],
  ['In practice', 'example'],
  ['实际使用', 'example'],
  ['Common confusion', 'confusion'],
  ['常见混淆', 'confusion'],
  ['Aliases', 'aliases'],
  ['别名', 'aliases'],
  ['Related terms', 'related'],
  ['相关术语', 'related'],
  ['Learn it', 'lessons'],
  ['学习课程', 'lessons'],
  ['Sources', 'sources'],
  ['来源', 'sources'],
  ["Why it's called that", 'whyCalled'],
  ['名称由来', 'whyCalled'],
]);

function glossaryError(lineNumber, term, message) {
  const context = term ? ` (term "${term}")` : '';
  throw new Error(`glossary/terms.md:${lineNumber}${context}: ${message}`);
}

function glossarySlug(term) {
  return term
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function glossaryLookupKey(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('en-US')
    .trim()
    .replace(/\s+/g, ' ');
}

function glossaryList(value) {
  return value.split(/[,;]/).map(item => item.trim()).filter(Boolean);
}

function glossaryLinks(value, fieldLabel, lineNumber, term) {
  const links = [];
  let cursor = 0;

  while (cursor < value.length) {
    while (cursor < value.length && /[\s,;]/.test(value[cursor])) cursor++;
    if (cursor >= value.length) break;

    if (value[cursor] === '[') {
      const closeLabel = value.indexOf(']', cursor + 1);
      if (closeLabel === -1 || value[closeLabel + 1] !== '(') {
        glossaryError(lineNumber, term, `${fieldLabel} contains a malformed Markdown link`);
      }
      const label = value.slice(cursor + 1, closeLabel).trim();
      let depth = 1;
      let closeUrl = closeLabel + 2;
      for (; closeUrl < value.length && depth > 0; closeUrl++) {
        if (value[closeUrl] === '\\') {
          closeUrl++;
          continue;
        }
        if (value[closeUrl] === '(') depth++;
        if (value[closeUrl] === ')') depth--;
      }
      if (depth !== 0) {
        glossaryError(lineNumber, term, `${fieldLabel} contains a malformed Markdown link`);
      }
      const url = value.slice(closeLabel + 2, closeUrl - 1).trim();
      if (!label || !url) {
        glossaryError(lineNumber, term, `${fieldLabel} links need both a label and a URL`);
      }
      links.push({ label, url });
      cursor = closeUrl;
    } else {
      const nextSeparator = value.slice(cursor).search(/[,;]/);
      const end = nextSeparator === -1 ? value.length : cursor + nextSeparator;
      const item = value.slice(cursor, end).trim();
      if (/[\[\]]/.test(item)) {
        glossaryError(lineNumber, term, `${fieldLabel} contains a malformed Markdown link`);
      }
      if (item) {
        const isUrl = /^(?:https?:\/\/|\/|\.\.?\/)/.test(item);
        links.push({ label: item, url: isUrl ? item : '' });
      }
      cursor = end;
    }

    while (cursor < value.length && /\s/.test(value[cursor])) cursor++;
    if (cursor < value.length && value[cursor] !== ',' && value[cursor] !== ';') {
      glossaryError(lineNumber, term, `${fieldLabel} items must be separated by a comma or semicolon`);
    }
  }

  return links;
}

function parseGlossary(content) {
  const terms = [];
  let currentTerm = null;
  const seenTerms = new Map();
  const seenSlugs = new Map();
  const lines = content.split(/\r?\n/);

  function finishEntry() {
    if (!currentTerm) return;
    if (!currentTerm.category) {
      glossaryError(currentTerm.headerLine, currentTerm.term, 'missing required field "Category"');
    }
    if (!currentTerm.means) {
      glossaryError(currentTerm.headerLine, currentTerm.term, 'missing required field "What it actually means"');
    }
    const { headerLine, fields, ...entry } = currentTerm;
    terms.push(entry);
    currentTerm = null;
  }

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const lineNumber = index + 1;
    if (/^###\s*$/.test(line)) glossaryError(lineNumber, '', 'term heading cannot be empty');
    const termMatch = line.match(/^###\s+(.+?)\s*$/);
    if (termMatch) {
      finishEntry();
      const term = termMatch[1].trim();
      const normalizedTerm = term.toLocaleLowerCase('en-US');
      if (seenTerms.has(normalizedTerm)) {
        glossaryError(lineNumber, term, `duplicate term; first declared on line ${seenTerms.get(normalizedTerm)}`);
      }
      const slug = glossarySlug(term);
      if (!slug) glossaryError(lineNumber, term, 'term must contain at least one letter or number');
      if (seenSlugs.has(slug)) {
        const first = seenSlugs.get(slug);
        glossaryError(lineNumber, term, `duplicate slug "${slug}"; first used by "${first.term}" on line ${first.line}`);
      }
      seenTerms.set(normalizedTerm, lineNumber);
      seenSlugs.set(slug, { term, line: lineNumber });
      const firstCharacter = term.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').match(/[a-z0-9]/i);
      currentTerm = {
        term,
        slug,
        letter: firstCharacter ? firstCharacter[0].toUpperCase() : '#',
        category: '',
        says: '',
        means: '',
        whyItMatters: '',
        example: '',
        confusion: '',
        aliases: [],
        related: [],
        lessons: [],
        sources: [],
        whyCalled: '',
        headerLine: lineNumber,
        fields: new Set(),
      };
      continue;
    }

    // Alphabet headings end the previous entry but are not glossary terms.
    if (/^#{1,2}\s+/.test(line)) {
      finishEntry();
      continue;
    }

    const fieldMatch = line.match(/^\s*-\s+\*\*([^*]+):\*\*\s*(.*?)\s*$/);
    if (!currentTerm) {
      if (fieldMatch) glossaryError(lineNumber, '', `field "${fieldMatch[1].trim()}" appears before a term heading`);
      continue;
    }

    if (fieldMatch) {
      const label = fieldMatch[1].trim();
      const value = fieldMatch[2].trim();
      const key = GLOSSARY_FIELD_KEYS.get(label);
      if (!key) glossaryError(lineNumber, currentTerm.term, `unknown field "${label}"`);
      if (currentTerm.fields.has(label)) glossaryError(lineNumber, currentTerm.term, `duplicate field "${label}"`);
      if (!value) glossaryError(lineNumber, currentTerm.term, `field "${label}" cannot be empty`);
      currentTerm.fields.add(label);

      if (key === 'category') {
        const category = GLOSSARY_CATEGORY_ALIASES.get(value) || value;
        if (!GLOSSARY_CATEGORIES.has(category)) {
          glossaryError(lineNumber, currentTerm.term, `unknown category "${value}"`);
        }
        currentTerm.category = category;
      } else if (key === 'aliases' || key === 'related') {
        const items = glossaryList(value);
        if (!items.length) glossaryError(lineNumber, currentTerm.term, `field "${label}" needs at least one item`);
        currentTerm[key] = items;
      } else if (key === 'lessons' || key === 'sources') {
        const links = glossaryLinks(value, label, lineNumber, currentTerm.term);
        if (!links.length) glossaryError(lineNumber, currentTerm.term, `field "${label}" needs at least one item`);
        if (links.some(link => !link.url)) {
          glossaryError(lineNumber, currentTerm.term, `field "${label}" requires a URL for every item`);
        }
        currentTerm[key] = links;
      } else if (key === 'says') {
        currentTerm.says = value.replace(/^"/, '').replace(/"$/, '').trim();
      } else {
        currentTerm[key] = value;
      }
      continue;
    }

    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('<!--')) {
      glossaryError(lineNumber, currentTerm.term, 'expected a canonical bullet field or the next term heading');
    }
  }

  finishEntry();

  const lookupOwners = new Map();
  for (const entry of terms) {
    const key = glossaryLookupKey(entry.term);
    const existing = lookupOwners.get(key);
    if (existing) {
      const entryLine = seenTerms.get(entry.term.toLocaleLowerCase('en-US')) || 1;
      glossaryError(
        entryLine,
        entry.term,
        `normalized term collides with canonical term "${existing.label}" on term "${existing.entry.term}"`
      );
    }
    lookupOwners.set(key, { entry, label: entry.term, kind: 'term' });
  }
  for (const entry of terms) {
    const entryLine = seenTerms.get(entry.term.toLocaleLowerCase('en-US')) || 1;
    for (const alias of entry.aliases) {
      const key = glossaryLookupKey(alias);
      const existing = lookupOwners.get(key);
      if (existing) {
        const ownership = existing.entry === entry
          ? `duplicates its ${existing.kind} "${existing.label}"`
          : `collides with ${existing.kind} "${existing.label}" on term "${existing.entry.term}"`;
        glossaryError(entryLine, entry.term, `alias "${alias}" ${ownership}`);
      }
      lookupOwners.set(key, { entry, label: alias, kind: 'alias' });
    }
  }
  for (const entry of terms) {
    const entryLine = seenTerms.get(entry.term.toLocaleLowerCase('en-US')) || 1;
    for (const related of entry.related) {
      if (!lookupOwners.has(glossaryLookupKey(related))) {
        glossaryError(entryLine, entry.term, `related term "${related}" does not resolve to a glossary entry or alias`);
      }
    }
    for (const lesson of entry.lessons) {
      if (/^https?:\/\//i.test(lesson.url)) continue;
      const localPath = path.resolve(path.dirname(GLOSSARY_PATH), lesson.url.split(/[?#]/)[0]);
      const rootWithSep = REPO_ROOT.endsWith(path.sep) ? REPO_ROOT : REPO_ROOT + path.sep;
      if (!localPath.startsWith(rootWithSep) || !fs.existsSync(localPath)) {
        glossaryError(entryLine, entry.term, `Learn it target "${lesson.url}" does not exist in the repository`);
      }
      const stats = fs.statSync(localPath);
      if (stats.isDirectory() && !fs.existsSync(path.join(localPath, 'docs', 'zh.md'))) {
        glossaryError(entryLine, entry.term, `Learn it target "${lesson.url}" is not a lesson with docs/zh.md`);
      }
    }
  }

  return terms;
}

// ─── Discover outputs/ artifacts (skills / prompts / agents) ──────────
function parseFrontmatter(text) {
  if (!text.startsWith('---')) return null;
  const end = text.indexOf('\n---', 4);
  if (end === -1) return null;
  const block = text.slice(4, end);
  const result = {};
  for (const raw of block.split(/\r?\n/)) {
    const line = raw.trimEnd();
    if (!line || line.startsWith('#') || !line.includes(':')) continue;
    const idx = line.indexOf(':');
    const key = line.slice(0, idx).trim();
    let value = line.slice(idx + 1).trim();
    if (value.startsWith('[') && value.endsWith(']')) {
      const inner = value.slice(1, -1).trim();
      result[key] = inner
        ? inner.split(',').map(s => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean)
        : [];
    } else if ((value.startsWith('"') && value.endsWith('"')) ||
               (value.startsWith("'") && value.endsWith("'"))) {
      result[key] = value.slice(1, -1);
    } else {
      result[key] = value;
    }
  }
  return result;
}

function assertRepositoryContainment(targetDir, repoRoot, label) {
  const resolvedRepoRoot = fs.realpathSync(repoRoot);
  const resolvedTarget = fs.realpathSync(targetDir);
  const rootPrefix = resolvedRepoRoot.endsWith(path.sep)
    ? resolvedRepoRoot
    : resolvedRepoRoot + path.sep;
  if (resolvedTarget !== resolvedRepoRoot && !resolvedTarget.startsWith(rootPrefix)) {
    throw new Error(`${label} escapes the repository: ${targetDir}`);
  }
  const targetStat = fs.lstatSync(targetDir);
  if (targetStat.isSymbolicLink() || !targetStat.isDirectory()) {
    throw new Error(`${label} must be a regular directory: ${targetDir}`);
  }
}

function listSkillBundleFiles(bundleDir, repoRoot) {
  const rootStat = fs.lstatSync(bundleDir);
  if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) {
    throw new Error(`Skill bundle must be a regular directory: ${bundleDir}`);
  }
  assertRepositoryContainment(bundleDir, repoRoot, 'Skill bundle');
  const files = [];
  function visit(currentDir, relativeDir) {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true })
      .sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      const relativePath = relativeDir ? `${relativeDir}/${entry.name}` : entry.name;
      if (entry.isSymbolicLink()) {
        throw new Error(`Skill bundle contains a symlink: ${fullPath}`);
      }
      if (entry.isDirectory()) {
        visit(fullPath, relativePath);
      } else if (entry.isFile()) {
        files.push(relativePath);
      } else {
        throw new Error(`Skill bundle contains a non-regular file: ${fullPath}`);
      }
    }
  }
  visit(bundleDir, '');
  return files.sort();
}

function discoverArtifacts(repoRoot = REPO_ROOT) {
  const artifacts = [];
  const phasesDir = path.join(repoRoot, 'phases');
  if (!fs.existsSync(phasesDir)) return artifacts;
  const VALID_TYPES = ['skill', 'prompt', 'agent'];
  for (const phaseDirName of fs.readdirSync(phasesDir).sort()) {
    const phaseMatch = phaseDirName.match(/^([0-9]{2})-([a-z0-9-]+)$/);
    if (!phaseMatch) continue;
    const phaseId = parseInt(phaseMatch[1], 10);
    const phaseDir = path.join(phasesDir, phaseDirName);
    for (const lessonDirName of fs.readdirSync(phaseDir).sort()) {
      const lessonMatch = lessonDirName.match(/^([0-9]{2})-([a-z0-9-]+)$/);
      if (!lessonMatch) continue;
      const lessonId = parseInt(lessonMatch[1], 10);
      const lessonRel = `phases/${phaseDirName}/${lessonDirName}`;
      const outputsDir = path.join(phaseDir, lessonDirName, 'outputs');
      if (fs.existsSync(outputsDir)) {
        assertRepositoryContainment(outputsDir, repoRoot, 'Lesson outputs');
        const entries = fs.readdirSync(outputsDir, { withFileTypes: true })
          .sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
        for (const entry of entries) {
          if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
          const file = entry.name;
          const stem = file.replace(/\.md$/, '');
          const type = VALID_TYPES.find(t => stem.startsWith(`${t}-`));
          if (!type) continue;
          let meta = {};
          try {
            meta = parseFrontmatter(fs.readFileSync(path.join(outputsDir, file), 'utf8')) || {};
          } catch (_) {}
          artifacts.push({
            kind: type,
            name: (meta.name || stem).trim(),
            description: (meta.description || '').trim(),
            tags: Array.isArray(meta.tags) ? meta.tags : [],
            phase: phaseId,
            lesson: lessonId,
            lessonPath: lessonRel,
            file: `${lessonRel}/outputs/${file}`,
          });
        }
        for (const entry of entries) {
          if (!entry.isDirectory()) continue;
          const bundleDir = path.join(outputsDir, entry.name);
          const skillPath = path.join(bundleDir, 'SKILL.md');
          if (!fs.existsSync(skillPath)) continue;
          const files = listSkillBundleFiles(bundleDir, repoRoot);
          if (!files.includes('SKILL.md')) continue;
          let meta = {};
          try {
            meta = parseFrontmatter(fs.readFileSync(skillPath, 'utf8')) || {};
          } catch (_) {}
          artifacts.push({
            kind: 'skill',
            name: (meta.name || entry.name).trim(),
            description: (meta.description || '').trim(),
            tags: Array.isArray(meta.tags) ? meta.tags : [],
            version: (meta.version || '').trim(),
            ...(meta.license && { license: String(meta.license).trim() }),
            ...(meta.compatibility && { compatibility: String(meta.compatibility).trim() }),
            ...(meta['allowed-tools'] && { allowedTools: String(meta['allowed-tools']).trim() }),
            phase: phaseId,
            lesson: lessonId,
            lessonPath: lessonRel,
            file: `${lessonRel}/outputs/${entry.name}/SKILL.md`,
            bundle: true,
            bundlePath: `${lessonRel}/outputs/${entry.name}`,
            files,
          });
        }
      }
      const missionPath = path.join(phaseDir, lessonDirName, 'mission.md');
      if (fs.existsSync(missionPath)) {
        let firstLine = '';
        try {
          firstLine = fs.readFileSync(missionPath, 'utf8').split(/\r?\n/)[0].replace(/^#\s+/, '').trim();
        } catch (_) {}
        artifacts.push({
          kind: 'mission',
          name: firstLine || `${lessonDirName} mission`,
          description: '',
          tags: [],
          phase: phaseId,
          lesson: lessonId,
          lessonPath: lessonRel,
          file: `${lessonRel}/mission.md`,
        });
      }
    }
  }
  return artifacts;
}

// ─── Main build ──────────────────────────────────────────────────────
// Write the git ref this deploy was built from, so lesson.html fetches docs
// from the right branch (PR previews render their own edits, not main).
function resolveRef() {
  let ref = process.env.VERCEL_GIT_COMMIT_REF || '';
  if (!ref) {
    try {
      ref = require('child_process')
        .execSync('git rev-parse --abbrev-ref HEAD', { encoding: 'utf8' })
        .trim();
    } catch (e) { ref = ''; }
  }
  if (!ref || ref === 'HEAD') ref = 'main';
  return ref;
}

function sourceRevision() {
  if (process.env.VERCEL_ENV === 'production') return 'main';
  if (process.env.VERCEL_ENV === 'preview') {
    const sha = String(process.env.VERCEL_GIT_COMMIT_SHA || '').trim();
    return /^[0-9a-f]{7,40}$/i.test(sha) ? sha : resolveRef();
  }
  return 'main';
}

function sourceRepository() {
  const ownerValue = String(process.env.VERCEL_GIT_REPO_OWNER || '').trim();
  const repoValue = String(process.env.VERCEL_GIT_REPO_SLUG || '').trim();
  return {
    owner: /^[A-Za-z0-9-]+$/.test(ownerValue) ? ownerValue : 'fancyboi999',
    repo: /^[A-Za-z0-9_.-]+$/.test(repoValue) ? repoValue : 'ai-engineering-from-scratch-zh',
  };
}

function githubSourceUrl(relativePath, view = 'tree') {
  const { owner, repo } = sourceRepository();
  const revision = sourceRevision().split('/').map(encodeURIComponent).join('/');
  const cleanPath = String(relativePath || '')
    .replace(/^\/+|\/+$/g, '')
    .split('/')
    .map(encodeURIComponent)
    .join('/');
  const sourceView = view === 'blob' ? 'blob' : 'tree';
  return `https://github.com/${owner}/${repo}/${sourceView}/${revision}/${cleanPath}`;
}

function writeBuildMeta() {
  const ref = sourceRevision();
  const repository = sourceRepository();
  const js = '// Auto-generated by build.js on each deploy — do not edit.\n'
    + 'window.__AIFS_REF = ' + JSON.stringify(ref) + ';\n'
    + 'window.__AIFS_SOURCE = ' + JSON.stringify({ ...repository, revision: ref }) + ';\n';
  fs.writeFileSync(path.join(__dirname, 'build-meta.js'), js, 'utf8');
  console.log('   wrote build-meta.js (ref: ' + ref + ')');
}

function writeLangs() {
  const langs = [{ code: 'zh', native: '简体中文' }];
  const js = '// Auto-generated by build.js — do not edit.\n'
    + 'window.AIFS_LANGS = ' + JSON.stringify(langs) + ';\n';
  fs.writeFileSync(path.join(__dirname, 'langs.js'), js, 'utf8');
  console.log('   wrote langs.js (1 language)');
}

function lessonMinutes(rel) {
  if (!rel) return 0;
  const text = fs.readFileSync(path.join(REPO_ROOT, rel, 'docs/zh.md'), 'utf8');
  const match = /\*\*预计时间：\*\*\s*(?:约|~)?\s*([\d.]+)\s*(小时|分钟|min|hour)/i.exec(text);
  return match ? Math.round(Number(match[1]) * (/小时|hour/i.test(match[2]) ? 60 : 1)) : 0;
}

function withCard(html, type, id, spec) {
  const { cardTags, cardUrl } = require('../lib/og-cards');
  const cleaned = html.replace(/\s*<meta (?:property="og:image(?::[^"]*)?"|name="twitter:(?:image(?::[^"]*)?|card)")[^>]*>/g, '');
  return cleaned.replace('</head>', cardTags(cardUrl(type, id, spec), spec).join('\n') + '\n</head>');
}

// 页面样式表一族的缓存键。样式表在浏览器缓存一天、HTML 只缓存五分钟，族内任一样式表内容变化都要升级此键。
const SHARED_STYLE_VERSION = '20261224a';

// 共享脚本按各自内容取缓存键：data.js 随每次课程内容变动重建，手工升级的键会漏掉。
// 构建时间戳与 projects-data.js 顶层生成日期不参与计算，内容不变时键保持稳定，HTML 不会因跨日重建而产生差异。
const sharedScriptVersionCache = new Map();
function sharedScriptVersion(name, siteDir = __dirname) {
  const filename = path.join(siteDir, name);
  const stat = fs.statSync(filename);
  const key = `${filename}:${stat.mtimeMs}:${stat.size}`;
  if (!sharedScriptVersionCache.has(key)) {
    const source = fs.readFileSync(filename, 'utf8')
      .replace(/^\/\/ Last built: .*$/m, '')
      .replace(/^(window\.AIFS_PROJECTS = \{\n  )"generated": "\d{4}-\d{2}-\d{2}",\n/, '$1');
    sharedScriptVersionCache.set(key, assetVersion(source));
  }
  return sharedScriptVersionCache.get(key);
}

// src 允许等号两侧有空格，使 lesson.html 里按需加载的 `script.src = 'certification-data.js'` 与标签共用同一缓存键。
function versionSharedAssets(html, siteDir = __dirname) {
  return normalizeHeaderNavigation(html).replace(/(\bsrc\s*=\s*["']\/?((?:app|search-terms|cmdpalette|certifications|certification-progress|projects|project-markdown|projects-data|data|certification-data|certification-catalog|content-source|langs|md-render|skills-demo|progress|catalog|lesson-walkthrough|playground-loader|practice|practice-store|practice-worker|highlights|highlights-store|highlights-anchor|landscape-data|landscape-rules|landscape|start-guide|next-step|placement|learning-paths)\.js))(?:\?[^"']*)?(["'])/g,
    (_, prefix, name, quote) => `${prefix}?v=${sharedScriptVersion(name, siteDir)}${quote}`)
    .replace(/(\bsrc=["']\/?header\.js)(?:\?[^"']*)?(["'])/g, '$1?v=' + HEADER_ASSET_VERSION + '$2')
    .replace(/((?<![\w-])href=["']\/?style\.css)(?:\?[^"']*)?(["'])/g, '$1?v=' + HEADER_ASSET_VERSION + '$2')
    // 起步路径的三张样式表按内容取缓存键，改动后无需手工升级 SHARED_STYLE_VERSION。
    .replace(/((?<![\w-])href=["']\/?((?:learning-paths|next-step|placement)\.css))(?:\?[^"']*)?(["'])/g,
      (_, prefix, name, quote) => `${prefix}?v=${sharedScriptVersion(name, siteDir)}${quote}`)
    .replace(/((?<![\w-])href=["']\/?(?:roadmap|intelligence-check|certifications|certification-badges|projects|hubs|skills|landscape)\.css)(?:\?[^"']*)?(["'])/g, '$1?v=' + SHARED_STYLE_VERSION + '$2')
    .replace(/(\bsrc=["']\/?roadmap\.js)(?:\?[^"']*)?(["'])/g, '$1?v=20261215a$2');
}

// 在 data.js 与 certification-data.js 写出之后运行：站点根页面与 manual/ 下的手册小节页都按最终内容取缓存键。
function versionBuiltPages(siteDir = __dirname) {
  const sectionRoot = path.join(siteDir, 'manual');
  const sections = fs.existsSync(sectionRoot)
    ? fs.readdirSync(sectionRoot, { recursive: true }).filter(name => name.endsWith('.html')).map(name => path.join('manual', name))
    : [];
  const pages = fs.readdirSync(siteDir).filter(name => name.endsWith('.html')).concat(sections);
  for (const page of pages) {
    const target = path.join(siteDir, page);
    const source = fs.readFileSync(target, 'utf8');
    const output = versionSharedAssets(source, siteDir);
    if (output !== source) fs.writeFileSync(target, output);
  }
}

function stampSiteCards(cards) {
  const pages = { home: 'index', prereqs: 'prereqs', projects: 'projects', manuals: 'manuals' };
  for (const [key, spec] of Object.entries(cards)) {
    const [type, id] = key.split('/');
    let file;
    if (type === 'page') file = (pages[id] || id) + '.html';
    if (type === 'manual') file = 'manual-' + id + '.html';
    if (type === 'term') file = 'hubs/glossary/' + id + '.html';
    if (type === 'phase') file = 'hubs/phase/' + id + '.html';
    if (!file || !fs.existsSync(path.join(__dirname, file))) continue;
    const target = path.join(__dirname, file);
    fs.writeFileSync(target, withCard(fs.readFileSync(target, 'utf8'), type, id, spec));
  }
}

function build() {
  syncMenuTotal();
  console.log('📖 Reading source files...');
  writeBuildMeta();
  writeLangs();
  writeFigureManifest();

  const readme = fs.readFileSync(README_PATH, 'utf8');
  const roadmap = fs.readFileSync(ROADMAP_PATH, 'utf8');
  const glossary = fs.readFileSync(GLOSSARY_PATH, 'utf8');

  console.log('🔍 Parsing ROADMAP.md...');
  const roadmapStatuses = parseRoadmap(roadmap);

  console.log('🔍 Parsing README.md...');
  const phases = parseReadme(readme, roadmapStatuses);
  const roadmapPrereqs = parseCurriculumPrereqs(readme, phases);

  console.log('Parsing focused learning paths...');
  const learningPaths = parseLearningPaths(REPO_ROOT, phases);

  console.log('🔍 Parsing glossary/terms.md...');
  const glossaryTerms = parseGlossary(glossary);

  console.log('🔍 Discovering outputs + Phase 14 missions...');
  const artifacts = discoverArtifacts();

  console.log('🎓 Parsing certification programs...');
  const certifications = parseCertifications();
  writeCertificationData(certifications);

  console.log('📚 Extracting lesson summaries + keywords from docs/zh.md...');
  let summarized = 0, withKeywords = 0;
  for (const phase of phases) {
    for (const lesson of phase.lessons) {
      if (lesson.url) {
        const relPath = lesson.url.replace(GITHUB_BASE, '').replace(/\/+$/, '');
        const meta = extractLessonMeta(relPath);
        if (meta.summary)  { lesson.summary  = meta.summary;  summarized++;   }
        if (meta.keywords) { lesson.keywords = meta.keywords; withKeywords++; }
      }
    }
  }

  console.log('🔎 Generating lesson and certification SEO manifests...');
  const seoManifests = writeSeoArtifacts(phases, certifications, learningPaths);

  const projects = require('./build-projects').buildData({ strict: true });
  require('./build-projects').bundleContent(projects, REPO_ROOT, __dirname);
  fs.writeFileSync(path.join(__dirname, 'projects-data.js'), `window.AIFS_PROJECTS = ${JSON.stringify(projects, null, 2)};\n`);
  const manualBuilder = require('./build-manuals');
  const allManuals = manualBuilder.loadAll();
  const manuals = allManuals.filter(manual => manual.status === 'ready');
  // 草稿可按明确URL阅读，保留draft/noindex；目录与就绪统计仅列ready。
  manualBuilder.writeWeb(allManuals);
  require('./build-skills').build();
  require('node:child_process').execFileSync(process.execPath, [path.join(REPO_ROOT, 'scripts/agent-machine/build.mjs')], { cwd: REPO_ROOT, stdio: 'inherit' });
  for (const machine of ['decompiler-machine', 'gpu-machine']) {
    require('node:child_process').execFileSync(process.execPath, [path.join(REPO_ROOT, 'scripts', machine, 'build.mjs')], { cwd: REPO_ROOT, stdio: 'inherit' });
  }
  const sheetBuilder = require('./build-cheatsheets');
  const sheets = sheetBuilder.writeCheatsheets({ siteDir: __dirname, versionHtml: versionSharedAssets });
  const sheetCoverage = sheetBuilder.coverage(sheets.topics);
  console.log('Writing comparison and how-to pages...');
  const comparisons = writeCompare({ siteDir: __dirname, terms: glossaryTerms });
  console.log(`   wrote ${comparisons.pages.filter(page => page.type === 'comparison').length} comparisons and ${comparisons.pages.filter(page => page.type === 'guide').length} how-to guides`);
  const hubs = require('./build-hubs').writeHubs({
    cheatsheets: sheetCoverage.phases,
    phases, prerequisites: roadmapPrereqs, glossary: glossaryTerms,
    categories: GLOSSARY_CATEGORY_ORDER, lessonManifest: seoManifests.lessonManifest,
    versionHtml: versionSharedAssets,
    minutes: Object.fromEntries(phases.flatMap(phase => phase.lessons.map(lesson => {
      const rel = lessonPath(lesson.url);
      return [rel, Number(lesson.time) || lessonMinutes(rel)];
    }))),
    comparisons: comparisons.map.terms,
    dates: pathDates(),
    termDates: headingDates('glossary/terms.md', glossarySlug),
  });
  hubs.cheatsheetPages = sheets.pages;
  hubs.cheatsheetTopics = sheets.topics;
  const practice = require('./build-practice').writePractice({ siteDir: __dirname, versionHtml: versionSharedAssets, dates: pathDates() });
  hubs.practicePages = practice.pages;
  hubs.practice = practice;
  console.log(`   wrote ${practice.problems.length} practice problems in ${practice.tracks.length} tracks`);
  console.log('Writing the playground map and bundle...');
  hubs.playground = require('./build-playground').writePlayground({ siteDir: __dirname, practice: practice.map.lessons, optional: true, log: line => console.log(`   ${line}`) });
  console.log('Writing pre-rendered lesson code...');
  const lessonCode = require('./build-lessons').writeLessonCode({ siteDir: __dirname });
  console.log(lessonCode.skipped ? '   skipped: Shiki is not installed' : `   wrote ${lessonCode.blocks} code blocks for ${lessonCode.files.size} lessons`);
  console.log('Writing interview pages...');
  const interviews = require('./build-interviews').writeInterviews({ siteDir: __dirname });
  hubs.interviewPages = interviews.pages;
  hubs.interviews = interviews;
  hubs.comparePages = comparisons.pages;
  const credits = writeCredits({ siteDir: __dirname });
  hubs.credits = credits.page;
  console.log(`   wrote the free credits page with ${hubs.credits.count} programs`);
  // 课程页的“相关术语 / 面试题 / 对比”链接都从这一份映射读取。
  fs.writeFileSync(path.join(__dirname, 'lesson-terms.json'), JSON.stringify({ lessons: hubs.lessonTerms, interviews: interviews.map.lessons, comparisons: comparisons.map.lessons }) + '\n', 'utf8');
  console.log(`   wrote ${interviews.questions.length} interview questions and ${interviews.scenarios.length} scenarios`);
  fs.writeFileSync(path.join(__dirname, 'hub-pages.json'), JSON.stringify({ pages: Object.fromEntries(
    [...hubs.phasePages, ...hubs.termPages].map(page => [page.href, {
      html: 'hubs' + page.href + '.html', markdown: 'agent-pages' + page.href + '.md',
    }])
  ) }, null, 2) + '\n');
  for (const hub of hubs.phaseModels) phases.find(phase => phase.id === hub.id).hub = hub.href;
  replaceGeneratedDiscovery(path.join(__dirname, 'index.html'),
    '<!-- GENERATED:INTEGRATED-DISCOVERY:START -->', '<!-- GENERATED:INTEGRATED-DISCOVERY:END -->',
    `<section class="course-paths-section container" aria-labelledby="practiceDiscoveryTitle">
    <h2 id="practiceDiscoveryTitle">在课程之外动手实践</h2>
    <ul class="course-resource-list">
      <li><a href="projects.html">实战项目 <span>${projects.projects.length} 项</span></a></li>
      <li><a href="manuals.html">技术手册 <span>${manuals.length} 本</span></a></li>
      <li><a href="glossary.html">术语表 <span>${glossaryTerms.length} 个术语</span></a></li>
      <li><a href="/practice">编程练习 <span>${practice.problems.length} 道</span></a></li>
    </ul>
    <details class="course-phase-discovery">
      <summary>按阶段浏览</summary>
      <ul class="course-phase-list">${hubs.phaseModels.map(phase => `<li><a href="${phase.href}">阶段 ${phase.id}：${htmlEscape(phase.name)}</a></li>`).join('\n')}</ul>
    </details>
  </section>`);
  replaceGeneratedDiscovery(path.join(__dirname, 'glossary.html'),
    '<!-- GENERATED:GLOSSARY-INDEX:START -->', '<!-- GENERATED:GLOSSARY-INDEX:END -->', hubs.glossaryIndex);
  replaceGeneratedDiscovery(path.join(__dirname, 'glossary.html'),
    '<!-- GENERATED:GLOSSARY-JSONLD:START -->', '<!-- GENERATED:GLOSSARY-JSONLD:END -->', hubs.glossaryJsonLd);

  // Stats
  let totalLessons = 0;
  let completeLessons = 0;
  phases.forEach(p => {
    totalLessons += p.lessons.length;
    completeLessons += p.lessons.filter(l => l.status === 'complete').length;
  });

  console.log(`\n📊 Stats:`);
  console.log(`   Phases: ${phases.length}`);
  console.log(`   Lessons: ${totalLessons}`);
  console.log(`   Complete: ${completeLessons}`);
  console.log(`   Summaries: ${summarized}, Keywords: ${withKeywords}`);
  console.log(`   Glossary terms: ${glossaryTerms.length}`);
  console.log(`   Artifacts: ${artifacts.length}`);
  console.log(`   Curriculum edges: ${Object.values(roadmapPrereqs).reduce((sum, ids) => sum + ids.length, 0)}`);
  console.log(`   Focused learning paths: ${learningPaths.length}`);
  console.log(`   Certification tracks: ${certifications.tracks.length}`);
  console.log(`   Certification lessons: ${Object.keys(certifications.lessonsByPath).length}`);
  console.log(`   Practice assessments: ${Object.keys(certifications.assessmentsById).length}`);

  // Generate data.js
const output = `// Auto-generated by build.js — do not edit manually.
// Last built: ${new Date().toISOString()}

const ROADMAP_PREREQS = ${JSON.stringify(roadmapPrereqs, null, 2)};

const PHASES = ${JSON.stringify(phases, null, 2)};

const LEARNING_PATHS = ${JSON.stringify(learningPaths, null, 2)};

const GLOSSARY_CATEGORY_ORDER = ${JSON.stringify(GLOSSARY_CATEGORY_ORDER, null, 2)};

const GLOSSARY = ${JSON.stringify(glossaryTerms, null, 2)};

const ARTIFACTS = ${JSON.stringify(artifacts, null, 2)};
`;

  fs.writeFileSync(OUTPUT_PATH, output, 'utf8');
  console.log(`\n✅ Generated ${OUTPUT_PATH}`);

  const ogCards = require('./og-cards').buildOgCards({
    stats: { lessons: totalLessons, phases: phases.length, terms: glossaryTerms.length,
      skills: artifacts.filter(item => item.kind === 'skill').length,
      prompts: artifacts.filter(item => item.kind === 'prompt').length, tracks: certifications.tracks.length },
    projects: projects.projects, manuals,
    terms: hubs.termModels.filter(model => model.page).map(model => model.term),
    phases: hubs.phaseModels.map(phase => ({ id: phase.id, name: phase.name, slug: phase.slug,
      lessons: phase.lessons.length, description: phase.lede })),
  });
  fs.writeFileSync(path.join(__dirname, 'og-cards.json'), JSON.stringify(ogCards, null, 2) + '\n');
  writeLandscape();
  stampSiteCards(ogCards.cards);
  versionBuiltPages();
  syncCounts(totalLessons, artifacts.length);
  const facts = courseFacts({
    lessons: totalLessons,
    phases: phases.length,
    updated: Object.values(seoManifests.lessonManifest.lessons).map(entry => entry.dateModified || '').sort().pop() || '',
  });
  syncCourseFacts({
    ...facts,
    'glossary-terms': String(glossaryTerms.length),
    'glossary-categories': String(new Set(glossaryTerms.map(term => term.category)).size),
  });
  syncCertificationStats(certifications);
  writeHubSitemaps(hubs, __dirname, pathDates());
  writeSitemap(phases, glossaryTerms.length, certifications, learningPaths, { projects, manuals, hubs }, seoManifests.lessonManifest);
  writeLlms(phases, glossaryTerms.length, artifacts.length, certifications, learningPaths, { projects, manuals, hubs }, facts);
  const feedBuilder = require('./build-feed');
  feedBuilder.writeFeed({
    phases, hubs, lessonManifest: seoManifests.lessonManifest,
    origin: SITE_ORIGIN, lessonPath, lessonHref: lessonStaticHref,
  });
  feedBuilder.writeIndexNowKey();
  writeLessonPages(phases, seoManifests.lessonManifest);
  writeProjectPages(projects, ogCards.cards);
  writeProjectDiscovery(projects.projects);
  require('./build-agents').build({ phases, glossaryTerms, roadmapPrereqs });
}

function urlsetXml(urls) {
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(url => `  <url>\n    <loc>${SITE_ORIGIN}${url.loc.replace(/&/g, '&amp;')}</loc>\n${url.lastmod ? `    <lastmod>${url.lastmod}</lastmod>\n` : ''}    <changefreq>${url.freq}</changefreq>\n    <priority>${url.priority}</priority>\n  </url>`).join('\n') +
    '\n</urlset>\n';
}

// 每个专题页由哪些源文件生成；站点地图的 lastmod 取这些文件在 git 里最近一次提交的日期。
function hubPageSources(kind, page, hubs) {
  const file = String(page.file || '');
  const id = file.replace(/\.html$/, '');
  if (kind === 'phase') {
    const model = (hubs.phaseModels || []).find(phase => phase.href === page.href);
    return model && model.lessons.length ? [model.lessons[0].path.split('/').slice(0, 2).join('/')] : [];
  }
  if (kind === 'glossary') return ['glossary/terms.md'];
  if (kind === 'cheatsheets') return id === 'index' ? ['cheatsheets'] : [`cheatsheets/${id}.md`, `cheatsheets/evidence/${id}.md`];
  if (kind === 'practice') {
    if (id === 'index') return ['practice'];
    if (!id.startsWith('tracks/')) return [`practice/${id}`];
    const track = ((hubs.practice && hubs.practice.tracks) || []).find(item => `tracks/${item.id}` === id);
    return Array.from(new Set(['practice/collections.json'].concat(track ? track.problems.flatMap(problem => problem.sources) : [])));
  }
  if (kind === 'interviews') {
    if (id === 'index') return ['interviews'];
    const source = item => (item.kind === 'scenario' ? path.posix.dirname(item.file) : item.file);
    const items = (hubs.interviews && hubs.interviews.items) || [];
    return id.includes('/') ? items.filter(item => `${item.card}/${item.id}` === id).map(source) : items.filter(item => item.card === id).map(source);
  }
  return [];
}

function writeHubSitemaps(hubs, siteDir = __dirname, latest = () => '') {
  const entries = (kind, pages, priority) => (pages || []).map(page => ({ loc: page.href, priority, freq: 'monthly', lastmod: page.updated || latest(hubPageSources(kind, page, hubs)) }));
  return [
    ['sitemap-phases.xml', entries('phase', hubs.phasePages, '0.8')],
    ['sitemap-glossary.xml', entries('glossary', hubs.termPages, '0.5')],
    ['sitemap-cheatsheets.xml', entries('cheatsheets', hubs.cheatsheetPages, '0.5')],
    ['sitemap-practice.xml', entries('practice', hubs.practicePages, '0.6')],
    ['sitemap-interviews.xml', entries('interviews', hubs.interviewPages, '0.6')],
    ['sitemap-compare.xml', (hubs.comparePages || []).map(page => ({ loc: page.href, priority: '0.7', freq: 'monthly', lastmod: page.lastmod }))],
    ['sitemap-credits.xml', hubs.credits ? [{ loc: hubs.credits.href, priority: '0.6', freq: 'weekly', lastmod: hubs.credits.lastmod }] : []],
  ].filter(([, urls]) => urls.length).map(([name, urls]) => {
    fs.writeFileSync(path.join(siteDir, name), urlsetXml(urls), 'utf8');
    return name;
  });
}

function hubLlms(hubs) {
  let out = `## Phase overviews\n`;
  out += `Each phase has an overview page with its lessons, prerequisites, glossary terms, and a short FAQ. Request any overview or term page with Accept: text/markdown to get Markdown.\n\n`;
  for (const phase of hubs.phaseModels || []) out += `- [${phase.headline}](${SITE_ORIGIN}${phase.href}): ${phase.label}\n`;
  out += `\n## Glossary term pages\n`;
  out += `${(hubs.termPages || []).length} glossary terms have their own page at ${SITE_ORIGIN}/glossary/<term slug>. [Glossary term sitemap](${SITE_ORIGIN}/sitemap-glossary.xml)\n\n`;
  if (hubs.practice && hubs.practice.problems.length) {
    const labels = { implement: 'Implement', research: 'Research', train: 'Train', lab: 'Lab' };
    out += `## Practice tasks\n`;
    out += `${hubs.practice.problems.length} practice tasks ask the learner to implement code from a lesson, implement a method from a research paper, train a tiny model to a target, or run an experiment and answer with numbers. Python with numpy runs the checks in the browser. Each page holds the statement only, and each task page returns Markdown with Accept: text/markdown. [Practice index in Markdown](${SITE_ORIGIN}/agent-pages/practice/index.md) \`python3 scripts/practice/run.py <id> <file>\` runs the checks offline. [Practice sitemap](${SITE_ORIGIN}/sitemap-practice.xml)\n\n`;
    for (const kind of Object.keys(labels)) {
      const list = hubs.practice.problems.filter(problem => problem.meta.kind === kind);
      if (!list.length) continue;
      out += `### ${labels[kind]}\n\n`;
      for (const problem of list) out += `- [${problem.meta.title}](${SITE_ORIGIN}${problem.href}) (${problem.meta.difficulty}): ${problem.meta.summary} From [${problem.lessonTitle}](${canonicalLessonUrl(problem.meta.lesson)})\n`;
      out += `\n`;
    }
  }
  if (hubs.interviews && hubs.interviews.items.length) {
    const built = hubs.interviews;
    out += `## 面试题与排障场景\n`;
    out += `${built.cards.length} 个主题包含 ${built.questions.length} 道面试题与 ${built.scenarios.length} 个排障场景。题目页展示题干，并折叠简短答案、完整答案、追问和常见错误答案。场景页按顺序展示证据。答案中的数值来自仓库课程、手册章节或捕获文件。请求头发送 Accept: text/markdown 时，详情页返回 Markdown。[题库 Markdown 索引](${SITE_ORIGIN}/agent-pages/interviews/index.md) [题库 JSON](${SITE_ORIGIN}/api/interviews.json) [题库站点地图](${SITE_ORIGIN}/sitemap-interviews.xml)\n\n`;
    for (const card of built.cards) {
      const items = built.byCard.get(card.id);
      if (!items.length) continue;
      out += `### ${card.title}\n\n`;
      for (const item of items) out += `- [${item.data.title}](${SITE_ORIGIN}/interviews/${item.card}/${item.id}) (level ${item.data.level}, ${item.kind === 'scenario' ? 'scenario' : item.data.kind})\n`;
      out += `\n`;
    }
  }
  return out;
}

// ─── sitemap.xml from the same PHASES the site renders ───────────────────
// 只列各页面的 canonical 网址；lastmod 取生成该页的源文件在 git 历史里的最后提交日期
// （见 build-lastmod.js）。拿不到历史时不写 lastmod——写构建日只会让搜索引擎学会忽略这个字段。
function writeSitemap(phases, glossaryCount, certifications, learningPaths, additions, lessonManifest) {
  const dateOf = lessonPath => ((lessonManifest && lessonManifest.lessons[lessonPath]) || {}).dateModified;
  const canonicalOf = lessonPath => ((lessonManifest && lessonManifest.lessons[lessonPath]) || {}).canonicalUrl;
  const urls = [
    { loc: '/', priority: '1.0', freq: 'weekly' },
    { loc: '/catalog.html', priority: '0.8', freq: 'weekly' },
    { loc: '/prereqs.html', priority: '0.7', freq: 'monthly' },
    { loc: '/skills.html', priority: '0.7', freq: 'monthly' },
    { loc: '/inside-an-ai-agent.html', priority: '0.7', freq: 'monthly' },
    { loc: '/inside-a-decompiler.html', priority: '0.7', freq: 'monthly' },
    { loc: '/inside-an-llm-serving-gpu.html', priority: '0.7', freq: 'monthly' },
    { loc: '/how-to-learn.html', priority: '0.7', freq: 'monthly' },
    { loc: '/about.html', priority: '0.5', freq: 'monthly' },
    { loc: '/learning-paths.html', priority: '0.8', freq: 'weekly' },
    { loc: '/developer.html', priority: '0.5', freq: 'monthly' },
    { loc: '/contact.html', priority: '0.4', freq: 'monthly' },
    { loc: '/privacy.html', priority: '0.3', freq: 'yearly' },
    { loc: '/landscape.html', priority: '0.7', freq: 'weekly' },
    { loc: '/openapi.json', priority: '0.3', freq: 'monthly' },
  ];
  if (glossaryCount > 0) urls.push({ loc: '/glossary.html', priority: '0.6', freq: 'monthly' });
  if (certifications && certifications.programs && certifications.programs.length) {
    urls.push({ loc: '/certifications.html', priority: '0.9', freq: 'weekly' });
    for (const track of certifications.tracks) {
      urls.push({ loc: '/certification?id=' + encodeURIComponent(track.id), priority: '0.8', freq: 'monthly' });
    }
    for (const lesson of Object.values(certifications.lessonsByPath)) {
      // 与课程页 rel=canonical 一致：不带 track 参数。
      const canonical = canonicalOf(lesson.path);
      const loc = canonical ? new URL(canonical).pathname + new URL(canonical).search : '/lesson?path=' + encodeURIComponent(lesson.path);
      urls.push({ loc, priority: '0.7', freq: 'monthly', lastmod: dateOf(lesson.path) });
    }
  }
  for (const phase of phases) {
    for (const l of phase.lessons) {
      const p = lessonPath(l.url);
      if (p) urls.push({ loc: lessonStaticHref(p), priority: '0.6', freq: 'monthly', lastmod: dateOf(p) });
    }
  }
  if (additions) {
    urls.push({ loc: '/projects.html', priority: '0.8', freq: 'weekly' }, { loc: '/manuals.html', priority: '0.8', freq: 'monthly' });
    for (const project of additions.projects.projects) {
      urls.push({ loc: '/project/' + project.id + '/', priority: '0.7', freq: 'monthly' });
      // 第 1 阶段页的 canonical 是项目总览页（见 writeProjectPages），sitemap 只列 canonical。
      for (const stage of project.stages.slice(1)) urls.push({ loc: '/project/' + project.id + '/' + stage.id + '/', priority: '0.6', freq: 'monthly' });
    }
    for (const manual of additions.manuals) {
      urls.push({ loc: '/manual-' + manual.id + '.html', priority: '0.7', freq: 'monthly' });
      for (const section of require('./build-manuals').manualSectionPages(manual)) urls.push({ loc: section.href, priority: '0.6', freq: 'monthly', lastmod: section.lastmod });
    }
    const hubs = additions.hubs;
    for (const [kind, pages] of [['phase', hubs.phasePages], ['glossary', hubs.termPages], ['cheatsheets', hubs.cheatsheetPages], ['practice', hubs.practicePages || []]]) {
      for (const page of pages) urls.push({ loc: page.href, priority: '0.6', freq: 'monthly', lastmod: page.updated || undefined });
    }
    for (const page of hubs.comparePages || []) urls.push({ loc: page.href, priority: '0.7', freq: 'monthly', lastmod: page.lastmod });
  }
  const { repoDates, latest, pageSources } = require('./build-lastmod');
  const dates = repoDates();
  const seen = new Set();
  const unique = [];
  for (const u of urls) {
    if (seen.has(u.loc)) continue;
    seen.add(u.loc);
    unique.push({ ...u, lastmod: u.lastmod || latest(dates, pageSources(u.loc)) });
  }
  const undated = unique.filter(u => !u.lastmod);
  if (undated.length) {
    console.warn(`   ⚠️  sitemap: ${undated.length} URLs have no lastmod (${dates.size ? 'no source file with git history: ' + undated.slice(0, 5).map(u => u.loc).join(', ') : 'git history unavailable'})`);
  }
  const body = unique.map(u =>
    `  <url>\n    <loc>${SITE_ORIGIN}${u.loc.replace(/&/g, '&amp;')}</loc>\n` +
    (u.lastmod ? `    <lastmod>${u.lastmod}</lastmod>\n` : '') + `    <changefreq>${u.freq}</changefreq>\n` +
    `    <priority>${u.priority}</priority>\n  </url>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
  fs.writeFileSync(path.join(__dirname, 'sitemap.xml'), xml, 'utf8');
  console.log(`   wrote sitemap.xml (${unique.length} URLs, ${unique.filter(u => u.lastmod).length} with lastmod)`);
}

// ─── llms.txt: a link-rich map of the curriculum for AI agents ───────────
function writeLlms(phases, glossaryCount, artifactCount, certifications, learningPaths, additions, facts = courseFacts({ lessons: 0, phases: phases.length })) {
  const rawOrigin = 'https://raw.githubusercontent.com/fancyboi999/ai-engineering-from-scratch-zh/' + resolveRef();
  let total = 0;
  phases.forEach(p => { total += p.lessons.filter(l => lessonPath(l.url)).length; });
  let out = `# AI Engineering from Scratch · 简体中文版\n\n`;
  out += `> 一套免费、开源的 AI 工程课程，从零亲手实现核心算法——${total} 节课，横跨 ${phases.length} 个阶段，从线性代数到自主 agent。代码使用 ${facts['languages-and']}。\n\n`;
  out += `Canonical site: ${SITE_ORIGIN}\n`;
  out += `Source: https://github.com/fancyboi999/ai-engineering-from-scratch-zh\n`;
  out += `Upstream: https://github.com/rohitg00/ai-engineering-from-scratch\n`;
  out += `License: ${facts.license} (https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/LICENSE) · 免费，无需注册\n`;
  out += `Programming languages: ${facts.languages}${facts.updatedIso ? ` · Lessons last updated: ${facts.updatedIso}` : ''}\n`;
  out += `Glossary terms: ${glossaryCount} · Reusable outputs (prompts/skills/agents): ${artifactCount}\n`;
  out += `Markdown：本文件链接的本站页面在请求头发送 Accept: text/markdown 时返回 Markdown，也可以在路径后、查询串前加 .md 访问（例如 ${SITE_ORIGIN}/glossary/attention.md，课程页为 ${SITE_ORIGIN}/lessons/<阶段>/<课程>.md）。默认返回 HTML。\n`;
  out += `Agent 技能：${SITE_ORIGIN}/skill.md 说明如何搜索和阅读本站。\n\n`;
  out += `主课程页面在构建时预渲染；课程目录还可能包含可运行的 code/ 和 quiz.json。\n\n`;
  for (const phase of phases) {
    out += `## 阶段 ${phase.id}：${phase.name}\n`;
    if (phase.desc) out += `${phase.desc}\n`;
    out += `\n`;
    for (const l of phase.lessons) {
      const p = lessonPath(l.url);
      if (!p) continue;
      const note = l.summary ? ` — ${l.summary}` : '';
      out += `- [${l.name}](${SITE_ORIGIN}${lessonStaticHref(p)}) · [raw](${rawOrigin}/${p}/docs/zh.md)${note}\n`;
    }
    out += `\n`;
  }
  out += `## 其它\n`;
  out += `- [AI Engineering from Scratch 中文版首页](${SITE_ORIGIN}/) — 课程覆盖的内容和起步入口\n`;
  out += `- [课程表](${SITE_ORIGIN}/catalog.html) — 可搜索的完整课程索引\n`;
  out += `- [路线图](${SITE_ORIGIN}/prereqs.html) — 跨阶段的前置依赖顺序\n`;
  if (learningPaths && learningPaths.length) out += `- [AI 工程学习路径](${SITE_ORIGIN}/learning-paths.html) — ${learningPaths.length} 条按目标组织的学习路线\n`;
  if (glossaryCount > 0) out += `- [术语表](${SITE_ORIGIN}/glossary.html) — ${glossaryCount} 个术语的通俗定义\n`;
  out += `- [AI 工程工具全景](${SITE_ORIGIN}/landscape.html) — 按用途分类的开源与闭源 AI 工程工具图谱，数据位于 landscape/entries\n`;
  if (additions.hubs && additions.hubs.credits) out += `- [免费额度](${SITE_ORIGIN}${additions.hubs.credits.href}) — ${additions.hubs.credits.count} 个面向创业团队、开源维护者与研究者的免费额度与权益项目，逐项对照服务商页面核对，数据位于 credits/programs.json\n`;
  out += `- [开发者资源](${SITE_ORIGIN}/developer.html) — 机器可读入口和内容协商说明\n`;
  out += `- [站点更新 feed](${SITE_ORIGIN}/feed.xml) — Atom 订阅：最近更新的课程、对比与实操指南、免费额度目录\n`;
  out += `- [OpenAPI 描述](${SITE_ORIGIN}/openapi.json) — 公开只读资源接口\n`;
  if (certifications && certifications.programs && certifications.programs.length) {
    out += `\n## 认证备考\n`;
    out += `这是独立、开源的练习材料，不隶属于任何认证提供方，练习得分不是官方考试分数，完成课程也不保证通过认证。\n\n`;
    for (const program of certifications.programs) {
      if (program.learnerGuidePath) out += `- [${program.name} 学习指南](${rawOrigin}/${program.learnerGuidePath})\n`;
      if (program.tutorSkillPath) out += `- [${program.name} 导师契约](${rawOrigin}/${program.tutorSkillPath})\n`;
    }
    out += `- [认证课程表](${SITE_ORIGIN}/certifications.html)\n`;
    for (const track of certifications.tracks) {
      out += `- [${track.credential || track.shortName || track.id}](${SITE_ORIGIN}/certification?id=${encodeURIComponent(track.id)})`;
      if (track.summary) out += ` — ${track.summary}`;
      out += `\n`;
    }
    for (const lesson of Object.values(certifications.lessonsByPath)) {
      // 一课可能被多条路线引用；索引和站点地图都使用不含 track 的规范地址。
      out += `- [${lesson.name}](${SITE_ORIGIN}/lesson?path=${encodeURIComponent(lesson.path)}) · [raw](${rawOrigin}/${lesson.path}/docs/zh.md)`;
      if (lesson.summary) out += ` — ${lesson.summary}`;
      out += `\n`;
    }
  }
  if (additions) {
    out += '\n## 实战项目与技术手册\n';
    out += `- [实战项目](${SITE_ORIGIN}/projects.html) — ${additions.projects.projects.length} 项，${additions.projects.projects.reduce((sum, project) => sum + project.stages.length, 0)} 个阶段\n`;
    for (const project of additions.projects.projects) {
      out += `- [${project.title}](${SITE_ORIGIN}/project/${project.id}/) — ${project.summary}\n`;
      for (const stage of project.stages) out += `  - [${stage.number}. ${stage.title}](${SITE_ORIGIN}/project/${project.id}/${stage.id}/)\n`;
    }
    out += `- [技术手册](${SITE_ORIGIN}/manuals.html)\n`;
    const manualBuilder = require('./build-manuals');
    for (const manual of additions.manuals) {
      out += `- [${manual.title}](${SITE_ORIGIN}/manual-${manual.id}.html) — ${manual.summary}\n`;
      for (const line of manualBuilder.manualSectionLinks(manual)) out += `  ${line}\n`;
    }
    out += '\n## 速查表与学习工具\n';
    const sheetTitles = new Map((additions.hubs.cheatsheetTopics || []).map(topic => [topic.href, topic.title]));
    for (const page of additions.hubs.cheatsheetPages) out += `- [${sheetTitles.get(page.href) || (page.href === '/cheatsheets' ? '速查表索引' : page.href)}](${SITE_ORIGIN}${page.href})\n`;
    out += `- [学习方法](${SITE_ORIGIN}/how-to-learn.html)\n- [Agent 技能](${SITE_ORIGIN}/skills.html)\n- [AI Agent 内部机制](${SITE_ORIGIN}/inside-an-ai-agent.html)\n`;
    if (additions.hubs.practice) {
      out += '\n## 编程练习\n';
      out += `- [编程练习](${SITE_ORIGIN}/practice) — ${additions.hubs.practice.problems.length} 道题，在浏览器中实现算法、复现论文方法、训练小模型或运行实验。Python 与 NumPy 在 Web Worker 中运行；也可用 \`python3 scripts/practice/run.py <id> <file>\` 在本机检查。\n`;
      for (const problem of additions.hubs.practice.problems) out += `- [${problem.meta.title}](${SITE_ORIGIN}${problem.href}) — ${problem.meta.summary}\n`;
      for (const track of additions.hubs.practice.tracks || []) out += `- [练习路径：${track.title}](${SITE_ORIGIN}${track.href}) — ${track.summary} 按顺序包含 ${track.problems.length} 道题。\n`;
    }
    if (additions.hubs.interviews && additions.hubs.interviews.items.length) {
      const built = additions.hubs.interviews;
      out += '\n## 面试题与排障场景\n';
      out += `${built.cards.length} 个主题包含 ${built.questions.length} 道面试题与 ${built.scenarios.length} 个排障场景。[题库索引](${SITE_ORIGIN}/interviews) [题库 JSON](${SITE_ORIGIN}/api/interviews.json) 站点地图：\`${SITE_ORIGIN}/sitemap-interviews.xml\`\n\n`;
      for (const card of built.cards) {
        const items = built.byCard.get(card.id) || [];
        if (!items.length) continue;
        out += `### [${card.title}](${SITE_ORIGIN}/interviews/${card.id})\n\n`;
        for (const item of items) out += `- [${item.data.title}](${SITE_ORIGIN}/interviews/${item.card}/${item.id})（${item.kind === 'scenario' ? '排障场景' : '面试题'}，难度 ${item.data.level}）\n`;
        out += '\n';
      }
    }
    if (additions.hubs.playground && !additions.hubs.playground.skipped) {
      out += '\n## 浏览器内运行课程代码\n';
      out += `- 在 ${additions.hubs.playground.lessons} 节带代码的课程中，有 ${additions.hubs.playground.browser} 节可以用 Pyodide 直接在浏览器里运行 Python：课程页的「在浏览器中运行」按钮会打开编辑器并运行课程代码。[可运行课程清单](${SITE_ORIGIN}/playground-map.json) 列出每节课的代码文件，以及它能否在浏览器中运行。\n`;
    }
    out += `- [反编译器内部机制](${SITE_ORIGIN}/inside-a-decompiler.html)\n- [LLM 推理 GPU 内部机制](${SITE_ORIGIN}/inside-an-llm-serving-gpu.html)\n`;
    const entryPages = (additions.hubs.comparePages || []).filter(page => page.entry);
    for (const [type, heading, summary, base] of [
      ['comparison', '对比', '篇 AI 工具、技术与课程的对比。每页先给出简短结论，再给对比表、常见问题和相关课程', 'compare'],
      ['guide', '实操指南', '篇分步实操指南。每页先给出简短结论，每一步都标出对应的课程', 'how-to'],
    ]) {
      const pages = entryPages.filter(page => page.type === type);
      if (!pages.length) continue;
      out += `\n## ${heading}\n`;
      out += `${pages.length} ${summary}。[${heading}索引](${SITE_ORIGIN}/${base}) 站点地图：\`${SITE_ORIGIN}/sitemap-compare.xml\`\n\n`;
      for (const page of pages) out += `- [${page.entry.data.title}](${SITE_ORIGIN}${page.href})：${page.entry.data.description} 更新于 ${page.lastmod}。\n`;
    }
    out += '\n## 阶段与术语发现\n';
    for (const page of [...additions.hubs.phasePages, ...additions.hubs.termPages]) out += `- [${page.href.startsWith('/phase/') ? additions.hubs.phaseModels.find(model => model.href === page.href).name : additions.hubs.termModels.find(model => model.href === page.href).term.term}](${SITE_ORIGIN}${page.href})\n`;
  }
  fs.writeFileSync(path.join(__dirname, 'llms.txt'), out, 'utf8');
  console.log(`   wrote llms.txt`);
}

// ─── 预渲染静态课程页：site/lessons/<phase>/<lesson>/index.html ──────
// 旧 lesson.html?path= 入口的正文靠浏览器运行时 fetch 渲染，爬虫拿到的是
// 每课都是字节级相同的空壳（百度不执行跨域 fetch，Google 渲染预算对新站极少）。
// 这里用与浏览器同一份渲染器（md-render.js）在构建时把正文烤进 HTML：
// 每课独立 URL + 独立 title/description/canonical/JSON-LD。产物 gitignore，
// 与 sitemap/llms 同款策略——Vercel buildCommand 部署时生成。
// 旧 ?path= URL 保持可用（兼容外部旧链接），其 canonical 指向这些静态页。
function bottomNavHtml(flat, idx) {
  // 与 lesson.html 客户端 addBottomNav 同构：跳过不可读课程找前后邻居
  let prev = null, next = null;
  for (let pi = idx - 1; pi >= 0; pi--) {
    if (flat[pi].isReadable) { prev = flat[pi]; break; }
  }
  for (let ni = idx + 1; ni < flat.length; ni++) {
    if (flat[ni].isReadable) { next = flat[ni]; break; }
  }
  let nav = '<div class="lesson-nav-bottom">';
  if (prev) {
    nav += '<a class="lesson-nav-btn prev" href="' + lessonStaticHref(prev.rel) + '">';
    nav += '<span class="nav-label">&larr; 上一节</span>';
    nav += '<span class="nav-title">' + mdRender.escapeHtml(prev.name) + '</span>';
    nav += '</a>';
  } else {
    nav += '<div></div>';
  }
  if (next) {
    nav += '<a class="lesson-nav-btn next" href="' + lessonStaticHref(next.rel) + '">';
    nav += '<span class="nav-label">下一节 &rarr;</span>';
    nav += '<span class="nav-title">' + mdRender.escapeHtml(next.name) + '</span>';
    nav += '</a>';
  }
  nav += '</div>';
  return nav;
}

function lessonJsonLd(title, desc, url, entry) {
  // 与 lesson.html 客户端 updateLessonSeo 的 JSON-LD 同构
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'LearningResource', name: title, description: desc, url: url,
        inLanguage: 'zh-CN', isAccessibleForFree: true,
        ...(entry ? require('../api/lesson').lessonResourceFacts(entry) : {}),
        isPartOf: { '@type': 'Course', name: 'AI Engineering from Scratch 简体中文版', url: SITE_ORIGIN } },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: '首页', item: SITE_ORIGIN },
        { '@type': 'ListItem', position: 2, name: '课程表', item: SITE_ORIGIN + '/catalog.html' },
        { '@type': 'ListItem', position: 3, name: title, item: url }
      ] }
    ]
  };
  // < 防止 title/desc 含 </script> 提前闭合标签
  return JSON.stringify(ld).replace(/</g, '\\u003c');
}

function writeLessonPages(phases, lessonManifest) {
  const template = fs.readFileSync(path.join(__dirname, 'lesson.html'), 'utf8');
  const lessonsRoot = path.join(__dirname, 'lessons');
  fs.rmSync(lessonsRoot, { recursive: true, force: true });  // 清掉改名课程的孤儿页

  // 模板相对路径 → 根绝对路径（生成页在两级子目录下，相对引用会断）。
  // 只改写以字母/数字开头的相对地址；协议地址、/、#、data: 和 JS 拼接串不动。
  // 后顾用 (?<![\w-]) 而非 \b：\b 在 data-src 的 '-'→'s' 处也算词边界，会把
  // data-src="r2"（视频源标识，非 URL）误改成 data-src="/r2" 破坏源切换按钮；
  // 排除连字符前缀，确保只命中独立的 href=/src= 属性。
  const absolutized = template.replace(
    /(?<![\w-])(href|src)="(?!(?:[a-z][a-z0-9+.-]*:|\/\/|\/|#))([A-Za-z0-9_][^"]*)"/g,
    '$1="/$2"'
  );

  const LOADING_BLOCK =
    '      <div class="lesson-content" id="lessonContent">\n' +
    '        <!-- AIFS:LESSON-FALLBACK:START -->\n' +
    '        <div class="lesson-loading" id="lessonLoading">\n' +
    '          <div class="spinner"></div>\n' +
    '          <div class="lesson-loading-text">课程加载中...</div>\n' +
    '        </div>\n' +
    '        <!-- AIFS:LESSON-FALLBACK:END -->\n' +
    '      </div>';
  // __PRERENDERED__ 注入锚点。注入丢失的后果不是降级而是更糟：boot 读不到
  // path 会 showError 把烤好的正文覆盖成错误页——所以锚点必须 fail-fast。
  const SCRIPT_ANCHOR = '  <script src="/md-render.js';
  // 模板锚点前置校验：任何一个没命中都中止构建，绝不静默生成坏页（审查发现：
  // string.replace 匹配不到时原样返回不报错，503 页会齐刷刷坏掉且无感知）
  const anchorErrors = [];
  if (absolutized.indexOf(LOADING_BLOCK) === -1) anchorErrors.push('加载占位块（lessonContent/spinner）');
  if (absolutized.indexOf(SCRIPT_ANCHOR) === -1) anchorErrors.push('md-render.js script 标签（__PRERENDERED__ 注入点）');
  if (absolutized.split('</head>').length - 1 !== 1) anchorErrors.push('</head> 不是恰好 1 处（JSON-LD 注入点）');
  if (anchorErrors.length) {
    console.error('❌ writeLessonPages：lesson.html 模板锚点失配（模板结构变了？），预渲染中止：');
    anchorErrors.forEach(e => console.error('   - ' + e));
    process.exit(1);
  }

  // 与 lesson.html 客户端 flatLessons 同序的扁平课表（prev/next 导航用）。
  // isReadable 比客户端（status complete || url）更严：只认「zh.md 真实存在 =
  // 静态页真的会生成」的课。登记了 README 但还没翻译的课如果进了导航，
  // 烤出来的链接就是 /lessons/ 404（审查发现）。
  const flat = [];
  for (const phase of phases) {
    for (const l of phase.lessons) {
      const rel = lessonPath(l.url);
      const hasDoc = !!rel && !!safeRepoFile(path.join(rel, 'docs', 'zh.md'), REPO_ROOT);
      flat.push({ name: l.name, rel, isReadable: hasDoc, phase });
    }
  }

  const videos = readJson(path.join(__dirname, 'videos.json'), 'site/videos.json');
  const titleCounts = new Map();
  for (const entry of Object.values((lessonManifest && lessonManifest.lessons) || {})) titleCounts.set(entry.title, (titleCounts.get(entry.title) || 0) + 1);
  const repeatedTitles = new Set([...titleCounts].filter(([, count]) => count > 1).map(([title]) => title));
  let written = 0;
  const skipped = [];
  for (let i = 0; i < flat.length; i++) {
    const f = flat[i];
    if (!f.rel) continue;
    let md;
    let quiz = null;
    try {
      const docPath = safeRepoFile(path.join(f.rel, 'docs', 'zh.md'), REPO_ROOT);
      if (!docPath) throw new Error('unsafe lesson document path');
      md = fs.readFileSync(docPath, 'utf8');
      const quizPath = safeRepoFile(path.join(f.rel, 'quiz.json'), REPO_ROOT);
      if (quizPath) {
        quiz = readJson(quizPath, `${f.rel}/quiz.json`);
      }
    } catch (_) {
      skipped.push(f.rel);  // 登记了 README 但还没有 zh.md 的课
      continue;
    }

    const title = mdRender.extractTitle(md);
    const seoEntry = (lessonManifest && lessonManifest.lessons[f.rel]) || {};
    // 课程开头的一句话常常很短或很长，单独作搜索摘要时信息不够或被截断；
    // 这时改用清单里由标题、学习目标和正文组成的摘要。
    const tagline = mdRender.lessonDescription(md);
    const desc = seoEntry.description && (tagline.length < 60 || tagline.length > 160) ? seoEntry.description : tagline;
    const url = SITE_ORIGIN + lessonStaticHref(f.rel);
    // 两节课同名时（如两节「视觉 Transformer」），清单标题带阶段名以便区分。
    const docTitle = repeatedTitles.has(title) && seoEntry.seoTitle ? seoEntry.seoTitle : title + ' - AI 工程从零开始';
    const ogTitle = title + ' · AI 工程从零开始';

    // 正文结构与客户端 renderLesson 完全同构：parseMd + AI 面板占位 + 上下课导航
    const parsed = mdRender.parseMd(md, { renderCode: code.render });
    let body = mdRender.withLessonActionPanel(parsed);
    body += '<div class="ai-panels" id="aiPanels"></div>';
    body += bottomNavHtml(flat, i);
    const article =
      '      <div class="lesson-content" id="lessonContent">' +
      mdRender.lessonLocationHtml(f.phase, /<h[2-4][\s>]/.test(parsed)) + mdRender.lessonVideoHtml(videos[f.rel]) +
      '<article class="lesson-article">' +
      body + '</article></div>';

    let page = absolutized;
    page = page.replace('<html lang="en"', '<html lang="zh-CN"');
    page = page.replace(/<title>[^<]*<\/title>/, () => '<title>' + mdRender.escapeHtml(docTitle) + '</title>');
    const setMeta = (attr, name, value) => {
      const re = new RegExp('(<meta ' + attr + '="' + name + '" content=")[^"]*(")');
      page = page.replace(re, (m, p1, p2) => p1 + mdRender.escapeAttr(value) + p2);
    };
    setMeta('name', 'description', desc);
    setMeta('property', 'og:title', ogTitle);
    setMeta('property', 'og:description', desc);
    setMeta('name', 'twitter:title', ogTitle);
    setMeta('name', 'twitter:description', desc);
    // 社交卡图跟随 SITE_ORIGIN(模板里写死的 aieng 默认值会被覆盖),fork 部署即指向自己的图
    setMeta('property', 'og:image', SITE_ORIGIN + '/og-image.png?v=2');
    setMeta('name', 'twitter:image', SITE_ORIGIN + '/og-image.png?v=2');
    page = page.replace(
      /<link rel="canonical" href="[^"]*">/,
      () => '<link rel="canonical" href="' + url + '">\n  <meta property="og:url" content="' + url + '">'
    );
    page = page.replace('</head>', () =>
      '  <script type="application/ld+json" id="lessonJsonLd">' + lessonJsonLd(title, desc, url, lessonManifest && lessonManifest.lessons[f.rel]) + '</script>\n</head>');
    page = page.replace(LOADING_BLOCK, () => article);
    if (lessonManifest) {
      const entry = lessonManifest.lessons[f.rel];
      const og = require('../lib/og-cards');
      page = withCard(page, 'lesson', entry.id || f.rel, og.lessonCard(entry));
      const lessonLinkMaps = require('../api/lesson').lessonLinkMaps(path.join(__dirname, 'lesson-terms.json'));
      page = page.replace(/<!-- AIFS:LESSON-HUBS:START -->[\s\S]*?<!-- AIFS:LESSON-HUBS:END -->/,
        () => '<!-- AIFS:LESSON-HUBS:START -->' + require('../api/lesson').lessonHubLinks(entry, title, {
          hubRoutes: require('../lib/hub-routes'),
          ...lessonLinkMaps,
          cheatsheets: JSON.parse(fs.readFileSync(path.join(__dirname, 'cheatsheet-map.json'), 'utf8')).lessons,
          practice: JSON.parse(fs.readFileSync(path.join(__dirname, 'practice-map.json'), 'utf8')).lessons,
        }) + '<!-- AIFS:LESSON-HUBS:END -->');
    }
    // 注入预渲染标记：boot 据此跳过运行时 fetch，直接走 enhanceLesson + fetchQuiz
    const prerenderedPayload = {
      path: f.rel,
      quiz,
      video: videos[f.rel] || null,
      files: {
        code: lessonDirectoryEntries(f.rel, 'code'),
        outputs: lessonDirectoryEntries(f.rel, 'outputs'),
      },
    };
    page = page.replace(
      SCRIPT_ANCHOR,
      '  <script>window.__PRERENDERED__ = ' + JSON.stringify(prerenderedPayload).replace(/</g, '\\u003c') + ';</script>\n' + SCRIPT_ANCHOR
    );
    // 注意：不能只查 '__PRERENDERED__'——内联 boot 脚本本身就含这个标识符
    if (page.indexOf('<script>window.__PRERENDERED__ = ') === -1) {
      console.error('❌ writeLessonPages：' + f.rel + ' 的 __PRERENDERED__ 注入失败，中止');
      process.exit(1);
    }

    const outDir = path.join(lessonsRoot, f.rel.replace(/^phases\//, ''));
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'index.html'), page, 'utf8');
    written++;
  }

  console.log(`   wrote ${written} prerendered lesson pages under site/lessons/`);
  if (skipped.length) {
    console.warn(`⚠️  ${skipped.length} 课登记了但没有 docs/zh.md，未生成静态页：`);
    skipped.forEach(s => console.warn('   - ' + s));
  }
}

// ─── 预渲染项目页：site/project/<id>/index.html 和 site/project/<id>/<stage>/index.html ──
// 与课程页同理：正文、阶段链接及元数据一起生成，不依赖爬虫运行脚本和二次 fetch。
function projectPageContent(template, project, stage) {
  const esc = mdRender.escapeHtml;
  const attr = mdRender.escapeAttr;
  const href = item => `/project/${project.id}/${item.id}/`;
  const hero = `<div class="pj-hero-grid"><div><h1>${esc(project.title)}</h1>` +
    `<p class="pj-lede">${esc(project.summary || project.tagline)}</p>` +
    `<div class="pj-meta-row"><span>${project.stages.length} 阶段</span> <span>~${project.hours} 小时</span> ` +
    `<span>${esc(project.languages.join(', '))}</span></div></div>` +
    `<div class="pj-hero-side">${project.youWillBuild ? `<h2>最终产物</h2><p>${esc(project.youWillBuild)}</p>` : ''}</div></div>`;
  const rail = project.stages.map(item => `<li><a class="pj-stage-link${stage === item ? ' is-current' : ''}" href="${href(item)}"` +
    `${stage === item ? ' aria-current="step"' : ''}><span class="pj-stage-n" data-markdown-ignore>${item.number}</span>` +
    `<span class="pj-stage-text"><span class="pj-stage-title">${esc(item.title)}</span></span></a></li>`).join('');
  let article;
  if (stage) {
    const source = safeRepoFile(stage.doc, REPO_ROOT);
    if (!source) throw new Error(`Missing project stage source: ${stage.doc}`);
    const markdown = fs.readFileSync(source, 'utf8');
    const rendered = require('./project-markdown').render(markdown, path.posix.dirname(stage.doc), mdRender,
      target => githubSourceUrl(target, 'blob'));
    const index = project.stages.indexOf(stage);
    const neighbors = [project.stages[index - 1], project.stages[index + 1]].filter(Boolean);
    article = `<header class="pj-stage-head"><h2>${esc(stage.title)}</h2><p class="pj-lede">${esc(stage.summary)}</p></header>` +
      `<div class="pj-doc" id="pjDoc" data-prerendered-stage="${stage.id}">${rendered.html}</div>` +
      `<footer class="pj-stage-foot"><nav class="pj-stage-nav" aria-label="相邻阶段">` +
      neighbors.map(item => `<a class="pj-action secondary" href="${href(item)}">${esc(item.title)}</a>`).join('') +
      `</nav><a class="pj-source-link" href="${attr(githubSourceUrl(stage.doc, 'blob'))}">在 GitHub 查看本课</a></footer>`;
  } else {
    article = `<h2>项目阶段</h2>` + project.stages.map(item => `<section><h3><a href="${href(item)}">` +
      `${esc(item.title)}</a></h3><p>${esc(item.summary)}</p></section>`).join('');
  }
  const replacements = [
    ['<span id="pjCrumb">项目</span>', `<span id="pjCrumb">${esc(project.title)}</span>`],
    ['<p>正在加载项目…</p>', hero],
    ['id="pjWorkspace" hidden', 'id="pjWorkspace"'],
    ['<ol class="pj-stage-list" id="pjStageList"></ol>', `<ol class="pj-stage-list" id="pjStageList">${rail}</ol>`],
    ['<article class="pj-stage" id="pjStage" aria-live="polite"></article>',
      `<article class="pj-stage" id="pjStage" aria-live="polite">${article}</article>`],
  ];
  for (const [anchor, replacement] of replacements) {
    if (template.split(anchor).length !== 2) throw new Error(`Project template anchor mismatch: ${anchor}`);
    template = template.replace(anchor, () => replacement);
  }
  return template;
}

function writeProjectPages(projects, ogCards) {
  const template = fs.readFileSync(path.join(__dirname, 'project.html'), 'utf8');
  const projectRoot = path.join(__dirname, 'project');
  fs.rmSync(projectRoot, { recursive: true, force: true });

  const absolutized = template.replace(
    /(?<![\w-])(href|src)="(?!(?:[a-z][a-z0-9+.-]*:|\/\/|\/|#))([A-Za-z0-9_][^"]*)"/g,
    '$1="/$2"'
  );

  const og = require('../lib/og-cards');
  const { documentMarkdown } = require('../lib/html-markdown');
  const markdownRoot = path.join(__dirname, 'agent-pages', 'project');
  fs.rmSync(markdownRoot, { recursive: true, force: true });
  let projectCount = 0;
  let stageCount = 0;

  for (const project of projects.projects) {
    const projectUrl = `${SITE_ORIGIN}/project/${project.id}/`;
    const projectTitle = `${project.title} - 项目 - AI 工程从零开始`;
    const projectDesc = project.summary || project.tagline;
    const stagesLabel = `${project.stages.length} 个阶段`;
    const hoursLabel = `${project.hours} 小时`;
    const levelNames = { 1: '入门', 2: '构建', 3: '工程', 4: '系统', 5: '前沿' };
    const levelName = levelNames[project.level] || '';

    const projectJsonLd = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'LearningResource',
          name: project.title,
          description: projectDesc,
          url: projectUrl,
          inLanguage: 'zh-CN',
          isAccessibleForFree: true,
          educationalLevel: levelName,
          timeRequired: `PT${project.hours}H`,
          isPartOf: { '@type': 'Course', name: 'AI Engineering from Scratch 简体中文版', url: SITE_ORIGIN },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: '首页', item: SITE_ORIGIN },
            { '@type': 'ListItem', position: 2, name: '项目', item: `${SITE_ORIGIN}/projects.html` },
            { '@type': 'ListItem', position: 3, name: project.title, item: projectUrl },
          ],
        },
      ],
    }).replace(/</g, '\\u003c');

    let projectPage = absolutized;
    projectPage = projectPage.replace(/<title>[^<]*<\/title>/, `<title>${mdRender.escapeHtml(projectTitle)}</title>`);
    projectPage = projectPage.replace(
      /<meta name="description" content="[^"]*">/,
      `<meta name="description" content="${mdRender.escapeAttr(projectDesc)}">`
    );
    projectPage = projectPage.replace(
      /<meta property="og:title" content="[^"]*">/,
      `<meta property="og:title" content="${mdRender.escapeAttr(projectTitle)}">`
    );
    projectPage = projectPage.replace(
      /<meta property="og:description" content="[^"]*">/,
      `<meta property="og:description" content="${mdRender.escapeAttr(projectDesc)}">`
    );
    const projectCardSpec = ogCards && ogCards[`project/${project.id}`];
    if (projectCardSpec) {
      const cardUrl = og.cardUrl('project', project.id, projectCardSpec);
      const cardTagsHtml = og.cardTags(cardUrl, projectCardSpec).join('\n  ');
      projectPage = projectPage.replace(
        /<meta property="og:image" content="[^"]*">[\s\S]*?<meta name="twitter:image:alt" content="[^"]*">/,
        cardTagsHtml
      );
    }
    projectPage = projectPage.replace('</head>',
      `  <link rel="canonical" href="${projectUrl}">\n` +
      `  <meta property="og:url" content="${projectUrl}">\n` +
      `  <script type="application/ld+json" data-project-seo>${projectJsonLd}</script>\n</head>`);
    projectPage = projectPageContent(projectPage, project, null);

    const projectOutDir = path.join(projectRoot, project.id);
    fs.mkdirSync(projectOutDir, { recursive: true });
    fs.writeFileSync(path.join(projectOutDir, 'index.html'), projectPage, 'utf8');
    const markdownDir = path.join(markdownRoot, project.id);
    fs.mkdirSync(markdownDir, { recursive: true });
    const note = `项目文件：${projects.repo}/tree/main/projects/${project.id}。完整项目说明的 Markdown：GET ${SITE_ORIGIN}/api/v1/resource?path=projects/${project.id}`;
    fs.writeFileSync(path.join(markdownRoot, `${project.id}.md`), documentMarkdown(projectPage, projectUrl, { note }), 'utf8');
    projectCount++;

    for (const stage of project.stages) {
      const stageUrl = `${SITE_ORIGIN}/project/${project.id}/${stage.id}/`;
      // 总览页是默认打开第 1 阶段的工作区，渲染后与第 1 阶段页正文相同；
      // 第 1 阶段页把 canonical 交给总览页，避免 Google 判为重复页后自行改选。
      // projects.js 的 updateProjectSeo 在运行时按同一规则改写 canonical。
      const stageCanonical = stage === project.stages[0] ? projectUrl : stageUrl;
      const stageTitle = `${stage.title} - ${project.title} - 项目 - AI 工程从零开始`;
      const stageDesc = stage.summary || `${project.title} 的第 ${stage.number} 阶段：${stage.title}`;
      const difficultyLabels = { starter: '入门', builder: '构建', engineer: '工程', systems: '系统', frontier: '前沿', core: '核心' };
      const difficultyLabel = difficultyLabels[stage.difficulty] || stage.difficulty || '';

      const stageJsonLd = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'LearningResource',
            name: stage.title,
            description: stageDesc,
            url: stageCanonical,
            inLanguage: 'zh-CN',
            isAccessibleForFree: true,
            educationalLevel: difficultyLabel,
            timeRequired: stage.hours ? `PT${stage.hours}H` : undefined,
            isPartOf: { '@type': 'LearningResource', name: project.title, url: projectUrl },
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: '首页', item: SITE_ORIGIN },
              { '@type': 'ListItem', position: 2, name: '项目', item: `${SITE_ORIGIN}/projects.html` },
              { '@type': 'ListItem', position: 3, name: project.title, item: projectUrl },
              { '@type': 'ListItem', position: 4, name: stage.title, item: stageUrl },
            ],
          },
        ],
      }).replace(/</g, '\\u003c');

      let stagePage = absolutized;
      stagePage = stagePage.replace(/<title>[^<]*<\/title>/, `<title>${mdRender.escapeHtml(stageTitle)}</title>`);
      stagePage = stagePage.replace(
        /<meta name="description" content="[^"]*">/,
        `<meta name="description" content="${mdRender.escapeAttr(stageDesc)}">`
      );
      stagePage = stagePage.replace(
        /<meta property="og:title" content="[^"]*">/,
        `<meta property="og:title" content="${mdRender.escapeAttr(stageTitle)}">`
      );
      stagePage = stagePage.replace(
        /<meta property="og:description" content="[^"]*">/,
        `<meta property="og:description" content="${mdRender.escapeAttr(stageDesc)}">`
      );
      if (projectCardSpec) {
        const cardUrl = og.cardUrl('project', project.id, projectCardSpec);
        const cardTagsHtml = og.cardTags(cardUrl, projectCardSpec).join('\n  ');
        stagePage = stagePage.replace(
          /<meta property="og:image" content="[^"]*">[\s\S]*?<meta name="twitter:image:alt" content="[^"]*">/,
          cardTagsHtml
        );
      }
      stagePage = stagePage.replace('</head>',
        `  <link rel="canonical" href="${stageCanonical}">\n` +
        `  <meta property="og:url" content="${stageCanonical}">\n` +
        `  <script type="application/ld+json" data-project-seo>${stageJsonLd}</script>\n</head>`);
      stagePage = projectPageContent(stagePage, project, stage);

      const stageOutDir = path.join(projectOutDir, stage.id);
      fs.mkdirSync(stageOutDir, { recursive: true });
      fs.writeFileSync(path.join(stageOutDir, 'index.html'), stagePage, 'utf8');
      fs.writeFileSync(path.join(markdownDir, `${stage.id}.md`), documentMarkdown(stagePage, stageUrl, { title: `${stage.title}（${project.title}）` }), 'utf8');
      stageCount++;
    }
  }

  fs.writeFileSync(path.join(__dirname, 'agent-pages', 'projects.md'), projectsMarkdown(projects), 'utf8');
  console.log(`   wrote ${projectCount} project pages and ${stageCount} stage pages under site/project/`);
}

// 项目目录页由浏览器按 projects-data.js 渲染；Markdown 版本直接从同一份项目数据列出每个项目和阶段。
function projectsMarkdown(projects) {
  const lines = ['# 实战项目', '', `规范页面：${SITE_ORIGIN}/projects.html`, '',
    `${projects.projects.length} 个分阶段实战项目。每个项目最后交付一个能运行的工具，每个阶段都有在本机运行的评分脚本。`, ''];
  for (const level of projects.levels || []) {
    const list = projects.projects.filter(project => project.level === level.level);
    if (!list.length) continue;
    lines.push(`## ${level.name || `等级 ${level.level}`}`, '');
    for (const project of list) {
      lines.push(`### [${project.title}](${SITE_ORIGIN}/project/${project.id}/)`, '', project.summary || project.tagline || '', '',
        `${project.stages.length} 个阶段 · 约 ${project.hours} 小时 · ${project.languages.join('、')}`, '');
      for (const stage of project.stages) lines.push(`${stage.number}. [${stage.title}](${SITE_ORIGIN}/project/${project.id}/${stage.id}/)${stage.summary ? `：${stage.summary}` : ''}`);
      lines.push('');
    }
  }
  lines.push(`[课程索引](${SITE_ORIGIN}/llms.txt)`, '');
  return lines.join('\n');
}

// ─── 自动同步站点文案里的课程数 / 产出数 ─────
// 课程事实（语言、许可证、最后更新日期）写回首页、关于页和课程目录里带 data-fact 的元素。
function syncCourseFacts(facts, siteDir = __dirname) {
  for (const name of ['index.html', 'about.html', 'catalog.html', 'glossary.html']) {
    const file = path.join(siteDir, name);
    if (!fs.existsSync(file)) continue;
    const before = fs.readFileSync(file, 'utf8');
    const after = syncFacts(before, facts);
    if (after === before) continue;
    fs.writeFileSync(file, after, 'utf8');
    console.log(`   synced course facts in ${name}`);
  }
}

function syncCounts(lessons, outputs) {
  const targets = ['index.html', 'about.html', 'catalog.html', 'prereqs.html', 'lesson.html', 'cmdpalette.js'];
  for (const f of targets) {
    const p = path.join(__dirname, f);
    if (!fs.existsSync(p)) continue;
    const before = fs.readFileSync(p, 'utf8');
    const after = before
      .replace(/\d+( 节课程)/g, lessons + '$1')
      .replace(/\d+ 节课(?!程)/g, lessons + ' 节课')
      .replace(/\d+( 节 AI 工程)/g, lessons + '$1')
      .replace(/\d+( lessons)\b/g, lessons + '$1')
      .replace(/\d+( 项产出)/g, outputs + '$1');
    if (after !== before) {
      fs.writeFileSync(p, after, 'utf8');
      console.log(`   synced counts in ${f}`);
    }
  }
}
// ─── 课程数一致性校验（node site/build.js --check）──────────────────
// 以文件系统课程目录数核对 README/ROADMAP 的课数与中文文案。
// scripts/audit_lessons.py 负责 docs/zh.md、课程结构、测验和相对链接。
function countLessonDirs() {
  const phasesDir = path.join(REPO_ROOT, 'phases');
  const DIR_RE = /^[0-9]{2}-[a-z0-9][a-z0-9-]*[a-z0-9]$/;  // NN-slug，与 audit_lessons.py 一致
  const result = { count: 0, skipped: [] };  // skipped：不符 NN-slug 的目录，fail-loud 暴露
  if (!fs.existsSync(phasesDir)) return result;
  for (const phaseDir of fs.readdirSync(phasesDir).sort()) {
    const pDir = path.join(phasesDir, phaseDir);
    if (!fs.statSync(pDir).isDirectory()) continue;
    if (!DIR_RE.test(phaseDir)) { result.skipped.push(`${phaseDir}/ (phase 目录名不规范)`); continue; }
    for (const lessonDir of fs.readdirSync(pDir)) {
      const full = path.join(pDir, lessonDir);
      if (!fs.statSync(full).isDirectory()) continue;
      if (!DIR_RE.test(lessonDir)) { result.skipped.push(`${phaseDir}/${lessonDir}`); continue; }
      result.count++;
    }
  }
  return result;
}

function verifySiteCss() {
  const cssFiles = fs.readdirSync(__dirname)
    .filter(file => file.endsWith('.css'))
    .sort();
  const errors = [];

  for (const file of cssFiles) {
    const source = fs.readFileSync(path.join(__dirname, file), 'utf8');
    let depth = 0;
    let line = 1;
    let quote = '';
    let inComment = false;
    let escaped = false;

    for (let i = 0; i < source.length; i++) {
      const char = source[i];
      const next = source[i + 1];
      if (char === '\n') line++;

      if (inComment) {
        if (char === '*' && next === '/') {
          inComment = false;
          i++;
        }
        continue;
      }

      if (quote) {
        if (escaped) escaped = false;
        else if (char === '\\') escaped = true;
        else if (char === quote) quote = '';
        continue;
      }

      if (char === '/' && next === '*') {
        inComment = true;
        i++;
      } else if (char === '"' || char === "'") {
        quote = char;
      } else if (char === '{') {
        depth++;
      } else if (char === '}') {
        depth--;
        if (depth < 0) {
          errors.push(`${file}:${line}: 多余的 }`);
          depth = 0;
        }
      }
    }

    if (inComment) errors.push(`${file}:${line}: 注释未闭合`);
    if (quote) errors.push(`${file}:${line}: 字符串未闭合`);
    if (depth > 0) errors.push(`${file}: 缺少 ${depth} 个 }`);
  }

  if (errors.length) {
    console.error('\n❌ 站点 CSS 结构校验失败\n');
    errors.forEach(error => console.error('  ✗ ' + error));
    process.exit(1);
  }
  console.log(`✅ 站点 CSS 结构校验通过：${cssFiles.length} 个文件的括号、注释和字符串均已闭合`);
}

function verifyCurriculum() {
  const readme = fs.readFileSync(README_PATH, 'utf8');
  const roadmap = fs.readFileSync(ROADMAP_PATH, 'utf8');
  const phases = parseReadme(readme, parseRoadmap(roadmap));
  const tableLessons = phases.reduce((s, p) => s + p.lessons.length, 0);
  const fsResult = countLessonDirs();
  const fsLessons = fsResult.count;
  const phaseCount = phases.length;

  const errors = [];
  const grab = (text, re) => { const m = text.match(re); return m ? parseInt(m[1]) : null; };
  const check = (label, found, expected) => {
    if (found === null) errors.push(`${label}: 文案没匹配到 —— README/ROADMAP 结构可能变了，需同步更新 verifyCurriculum 的正则`);
    else if (found !== expected) errors.push(`${label}: 文案写 ${found}，实际应为 ${expected}`);
  };

  // ① README 表格解析数 == 文件系统课程目录数（防漏登记/多登记，498 vs 503 那类）
  if (tableLessons !== fsLessons)
    errors.push(`README 表格课数 ${tableLessons} ≠ 文件系统课程目录数 ${fsLessons}（README 漏登记或多登记了课程行）`);

  // ② README lessons badge + 散文 == 文件系统数
  check('README lessons badge URL',  grab(readme, /lessons-(\d+)-3553ff/),     fsLessons);
  check('README lessons badge alt',  grab(readme, /alt="(\d+) lessons"/),       fsLessons);
  check('README hero 散文课数',       grab(readme, /^> (\d+) 节课，/m),          fsLessons);

  // ③ README phases badge + 散文 == 实际 phase 数
  check('README phases badge URL',   grab(readme, /phases-(\d+)-3553ff/),       phaseCount);
  check('README phases badge alt',   grab(readme, /alt="(\d+) phases"/),         phaseCount);
  check('README hero 阶段数',         grab(readme, /^> \d+ 节课，(\d+) 个阶段/m), phaseCount);

  // ④ ROADMAP 总计 == 文件系统数 / phase 数
  check('ROADMAP 总计课数',           grab(roadmap, /\*\*总计：\d+ 个阶段，(\d+) 节课/), fsLessons);
  check('ROADMAP 总计阶段数',         grab(roadmap, /\*\*总计：(\d+) 个阶段/),           phaseCount);

  // ⑤ 每个 phase 标题声称的课数 == 该 phase 表格行数（防单 phase 标题漂移——
  //    syncCounts 故意不碰这些单 phase 数，所以它们最容易在补课时漏改）。
  //    标题两种格式：### Phase 0: ... `12 lessons` ／ <summary>…<code>22 lessons</code>
  const declaredByPhase = {};
  for (const line of readme.split(/\r?\n/)) {
    const m = line.match(/Phase\s+(\d+)[:\s—-].*?`(\d+)\s+lessons?`/)
           || line.match(/Phase\s+(\d+)\b.*?<code>(\d+)\s+(?:lessons?|projects?)<\/code>/);
    if (m && declaredByPhase[parseInt(m[1])] === undefined) declaredByPhase[parseInt(m[1])] = parseInt(m[2]);
  }
  for (const p of phases) {
    const declared = declaredByPhase[p.id];
    if (declared === undefined)
      errors.push(`Phase ${p.id} 标题课数: 没在 README 标题里匹配到声称课数（标题格式可能变了）`);
    else if (declared !== p.lessons.length)
      errors.push(`Phase ${p.id} 标题课数: 标题写 ${declared}，该 phase 表格实际 ${p.lessons.length} 课`);
  }

  // skipped 目录 fail-loud：不符 NN-slug、未计入课数的目录，提示出来（不直接判错）
  if (fsResult.skipped.length) {
    console.warn(`⚠️  phases/ 下有 ${fsResult.skipped.length} 个不符 NN-slug 的目录被跳过、未计入课数：`);
    fsResult.skipped.forEach(s => console.warn('   - ' + s));
  }

  if (errors.length) {
    console.error(`\n❌ 课程数一致性校验失败（真相：文件系统 ${fsLessons} 课 / ${phaseCount} 阶段）\n`);
    errors.forEach(e => console.error('  ✗ ' + e));
    console.error(`\n修法：把上述文案改成与文件系统一致；新课记得在 README + ROADMAP 表格补行、并更新该 phase 标题的课数。`);
    console.error(`（站点模板里的课数由 build 时 syncCounts 自动同步，无需手改；README/ROADMAP 是手动维护、本校验把守。）`);
    process.exit(1);
  }
  console.log(`✅ 课程数一致性校验通过：${fsLessons} 课 / ${phaseCount} 阶段（文件系统 = README 表格 = badge/散文 = ROADMAP 总计 = 各 phase 标题课数）`);
}


module.exports = {
  FIGURE_PROVIDER_ORDER,
  sharedScriptVersion,
  versionBuiltPages,
  buildFigureProviderManifest,
  discoverFigureProviderOrder,
  discoverArtifacts,
  parseGlossary,
  discoverUsedFigureIds,
  buildSeoManifests,
  annotateDates,
  urlsetXml,
  canonicalCertificationUrl,
  canonicalLessonUrl,
  certificationCatalog,
  certificationStats,
  githubSourceUrl,
  lessonDirectoryEntries,
  lessonDocumentSeo,
  parseReadme,
  parseRoadmap,
  parseLearningPaths,
  parseCertifications,
  parseFrontmatter,
  renderCatalogDiscovery,
  renderCertificationDiscovery,
  serializeFigureProviderManifest,
  writeFigureManifest,
  verifyCurriculum,
  verifySiteCss,
  writeLessonPages,
  withCard,
  writeHubSitemaps,
  hubPageSources,
  syncCourseFacts,
  hubLlms,
};

if (require.main === module) {
  verifySiteCss();
  if (process.argv.includes('--check')) verifyCurriculum();
  else {
    code.init().then(build).then(() => require('./build-search').main()).catch(error => {
      console.error(error);
      process.exitCode = 1;
    });
  }
}

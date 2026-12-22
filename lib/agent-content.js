const fs = require('node:fs');
const path = require('node:path');

const ORIGIN = 'https://aieng-zh.cn';
const { PAGES } = require('./agent-pages');
const { CJK, topics } = require('../site/search-terms');

const HAS_CJK = new RegExp(`[${CJK}]`);

let resources;
function loadResources() {
  if (!resources) resources = JSON.parse(fs.readFileSync(path.join(__dirname, '../generated/agent-content.json'), 'utf8'));
  return resources;
}

class InputError extends Error {}
function validateSearch(args = {}) {
  if (!args || typeof args !== 'object' || Array.isArray(args)) throw new InputError('Search arguments must be an object.');
  if (Object.keys(args).some(key => !['q', 'kind', 'limit', 'offset'].includes(key))) throw new InputError('Supported search arguments are q, kind, limit, and offset.');
  const { q = '', kind = 'all', limit = 10, offset = 0 } = args;
  if (typeof q !== 'string' || q.length > 200) throw new InputError('q must be a string of at most 200 characters.');
  if (!['all', 'lesson', 'project'].includes(kind)) throw new InputError('kind must be all, lesson, or project.');
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new InputError('limit must be an integer from 1 to 50.');
  if (!Number.isInteger(offset) || offset < 0 || offset > 10000) throw new InputError('offset must be an integer from 0 to 10000.');
  return { q, kind, limit, offset };
}

function metadata({ markdown, ...entry }) { return entry; }
function matchAll(entries, words) {
  return entries.filter(entry => {
    const text = `${entry.title} ${entry.description} ${entry.path}`.toLowerCase();
    return words.every(spellings => spellings.some(word => text.includes(word)));
  });
}

function search(args, entries = loadResources()) {
  const { q, kind, limit, offset } = validateSearch(args);
  const words = q.toLowerCase().trim().split(/\s+/).filter(Boolean).map(word => [word]);
  const scope = kind === 'all' ? entries : entries.filter(entry => entry.kind === kind);
  let matches = matchAll(scope, words);
  // 中文整句没有空格，原样匹配不到时去掉疑问词、按主题词再匹配；仍要求每个词都命中。
  if (!matches.length && HAS_CJK.test(q)) {
    const subjects = topics(q);
    if (subjects.length) matches = matchAll(scope, subjects);
  }
  const items = matches.slice(offset, offset + limit).map(metadata);
  return { items, total: matches.length, offset, limit, nextOffset: offset + items.length < matches.length ? offset + items.length : null };
}

function readResource(resourcePath, entries = loadResources()) {
  if (typeof resourcePath !== 'string' || !resourcePath || resourcePath.length > 240) throw new InputError('path must be a nonempty resource path of at most 240 characters, returned by search.');
  return entries.find(entry => entry.path === resourcePath) || null;
}

const staleResources = new WeakSet();
function isStaleResource(entry) { return staleResources.has(entry); }

// 本站只发布 main 分支的中文源，不从上游翻译分支请求其他语言。
async function readTranslatedResource(resourcePath, lang = 'zh', { read = readResource } = {}) {
  if (lang !== 'zh') throw new InputError('lang must be zh; this site publishes Simplified Chinese resources.');
  return read(resourcePath);
}

module.exports = { ORIGIN, PAGES, InputError, validateSearch, search, readResource, readTranslatedResource, isStaleResource, staleResources };

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const ROOT = path.join(__dirname, '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
const declarations = block => Object.fromEntries([...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(match => [match[1], match[2].trim()]));

// 技能文档会被直接抄进新页面和图表，取值必须与线上样式一致。
test('the documented design tokens match site/style.css in both themes', () => {
  const css = read('site/style.css');
  const light = declarations(/:root\s*\{([^}]*)\}/.exec(css)[1]);
  const dark = { ...light, ...declarations(/\[data-theme="dark"\]\s*\{([^}]*)\}/.exec(css)[1]) };
  for (const file of ['skills/course-style/references/tokens.md', 'skills/motion-figure/references/tokens.md']) {
    const rows = [...read(file).matchAll(/^\| `(--(?!m-)[\w-]+)` \| `([^`]+)` \| `([^`]+)` \|/gm)];
    assert.ok(rows.length >= 10, `${file} lists the site tokens`);
    for (const [, token, documentedLight, documentedDark] of rows) {
      assert.deepEqual([documentedLight, documentedDark], [light[token], dark[token]], `${file} ${token}`);
    }
  }
  for (const name of ['frame', 'practice', 'shell']) {
    const template = read(`skills/lesson-screen/templates/${name}.html`);
    const root = declarations(/:root\s*\{([^}]*)\}/.exec(template)[1]);
    const themed = { ...root, ...declarations(/\[data-theme="dark"\]\s*\{([^}]*)\}/.exec(template)[1]) };
    for (const token of ['--ink-mute', '--warn', '--blueprint']) {
      assert.deepEqual([root[token], themed[token]], [light[token], dark[token]], `${name}.html ${token}`);
    }
  }
});

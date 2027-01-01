// Adds a finished exhibit everywhere it must be listed: the museum's front page, the README table,
// the npm "sb3" and "check" scripts, and the page checker's list of exhibits. Safe to run twice.
//   node tools/register.mjs <name> "<title>" "<one-line idea for the README>" "<card blurb>" Sprite1 Sprite2 ...
import { readFileSync, writeFileSync } from 'node:fs';

const [name, title, idea, blurb, ...sprites] = process.argv.slice(2);
if (!name || !title || !sprites.length) { console.error('usage: register.mjs name "title" "idea" "blurb" Sprite...'); process.exit(1); }
const edit = (file, change) => { const before = readFileSync(file, 'utf8'); const after = change(before); if (after !== before) writeFileSync(file, after); return after !== before; };
const done = [];

if (edit('index.html', (t) => t.includes(`href="${name}/index.html"`) ? t : t.replace(/(\n\s*)<\/div>\s*\n\s*<\/main>/,
  `$1  <a class="card" href="${name}/index.html"><h3>${name} · ${title}</h3><p>${blurb}</p></a>$1</div>\n    </main>`))) done.push('card');
if (edit('README.md', (t) => t.includes(`[\`${name}/\`]`) ? t : t.replace(/(\| \[`[a-z]+\/`\][^\n]*\| done \|)(?![\s\S]*\| done \|)/,
  `$1\n| [\`${name}/\`](./${name}/) | ${title} (${idea}) | done |`))) done.push('README');
if (edit('package.json', (t) => {
  const pkg = JSON.parse(t);
  if (!pkg.scripts.sb3.includes(`${name}/make-sb3.mjs`)) pkg.scripts.sb3 += ` && node ${name}/make-sb3.mjs`;
  if (!pkg.scripts.check.includes(`check-${name}.mjs`)) pkg.scripts.check += ` && node tools/check-${name}.mjs ${name}/${name}.sb3`;
  return `${JSON.stringify(pkg, null, 2)}\n`;
})) done.push('package.json');
if (edit('tools/check-pages.mjs', (t) => t.includes(` ${name}: [`) ? t : t.replace(/ };(\s*\n)/, `, ${name}: [${sprites.map((s) => `'${s}'`).join(', ')}] };$1`))) done.push('check-pages');
console.log(`${name}: ${done.length ? `added to ${done.join(', ')}` : 'already listed everywhere'}`);

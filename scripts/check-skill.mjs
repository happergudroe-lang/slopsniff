import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { audit } from '../src/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const exists = (file) => fs.existsSync(path.join(root, file));

const skill = read('SKILL.md');
const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(skill);
assert.ok(frontmatter, 'SKILL.md must start with YAML frontmatter');
assert.match(frontmatter[1], /^name:\s*slopsniff\s*$/m, 'skill name must be slopsniff');
assert.match(frontmatter[1], /^agent_created:\s*true\s*$/m, 'agent_created must be true');
const description = /^description:\s*(.+)$/m.exec(frontmatter[1])?.[1] ?? '';
assert.ok(description.length >= 80, 'description must explain what the skill does and when to use it');
assert.match(description, /AI-generated|AI-made|slop/, 'description must name the target problem');
assert.match(skill, /npx -y skills@latest add happergudroe-lang\/slopsniff/, 'skill must document installation');
assert.match(skill, /assets\/visual-regression\//, 'skill must reference the visual fixtures');

for (const file of [
  'bin/slopsniff.mjs',
  'src/index.mjs',
  'references/fix-recipes.md',
  'references/directions.md',
  'docs/RULES.md',
  'examples/slop/index.html',
  'examples/slopsniff/index.html',
]) {
  assert.ok(exists(file), `required skill resource missing: ${file}`);
}

const links = [...skill.matchAll(/\]\(([^)]+)\)/g)].map((match) => match[1]);
for (const link of links) {
  if (/^(?:https?:|#|mailto:)/.test(link)) continue;
  const target = link.split('#')[0];
  assert.ok(exists(target), `broken local link in SKILL.md: ${link}`);
}

const pngs = [
  'assets/visual-regression/slop-desktop.png',
  'assets/visual-regression/slop-mobile.png',
  'assets/visual-regression/clean-desktop.png',
  'assets/visual-regression/clean-mobile.png',
];
for (const file of pngs) {
  assert.ok(exists(file), `visual fixture missing: ${file}`);
  const bytes = fs.readFileSync(path.join(root, file));
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${file} is not a PNG`);
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  const mobile = file.endsWith('-mobile.png');
  const expectedWidth = mobile ? 390 : 1366;
  const expectedHeight = mobile ? 844 : 900;
  assert.equal(width, expectedWidth, `${file} has width ${width}, expected ${expectedWidth}`);
  assert.equal(height, expectedHeight, `${file} has height ${height}, expected ${expectedHeight}`);
}

const pkg = JSON.parse(read('package.json'));
assert.equal(pkg.name, 'slopsniff');
for (const entry of ['SKILL.md', 'assets/', 'scripts/']) {
  assert.ok(pkg.files.includes(entry), `package.json files must include ${entry}`);
}

const [slop, clean] = await Promise.all([
  audit({ targets: ['examples/slop'], cwd: root }),
  audit({ targets: ['examples/slopsniff'], cwd: root }),
]);
assert.equal(slop.score, 86, 'slop fixture must score 86');
assert.equal(slop.grade, 'F', 'slop fixture must grade F');
assert.equal(clean.score, 0, 'clean fixture must score 0');
assert.equal(clean.grade, 'A', 'clean fixture must grade A');

console.log('Skill check passed: metadata, resources, links, 4 PNG fixtures, package files, and 86/F -> 0/A audits.');

/**
 * Runtime check: exported HTML must not leak plain-text answer keys.
 * Run: npm run verify:export
 */
import { writeFileSync, unlinkSync } from 'fs';
import { pathToFileURL } from 'url';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

const { generateHTML } = await import(
  pathToFileURL(join(root, 'src/utils/htmlGenerator.js')).href
);

const sampleTest = {
  title: 'Verify Test',
  questions: [
    {
      type: 'MCQ',
      text: 'Capital of France?',
      points: '5',
      options: ['London', 'Paris', 'Berlin'],
      correctIndex: 1,
    },
    {
      type: 'Fill',
      text: 'Chemical formula of water',
      points: '3',
      correctAnswer: 'H2O',
    },
  ],
};

const html = generateHTML(sampleTest);

const forbiddenKeys = ['correctIndex', 'correctAnswer', 'correctValue'];
let failed = false;

for (const term of forbiddenKeys) {
  if (html.includes(term)) {
    console.error(`FAIL: HTML contains "${term}"`);
    failed = true;
  }
}

const atobMatch = html.match(/atob\('([^']+)'\)/);
if (!atobMatch) {
  console.error('FAIL: encoded answer key not found');
  failed = true;
} else {
  const decoded = Buffer.from(atobMatch[1], 'base64').toString('utf8');
  const key = JSON.parse(decoded);
  if (!Array.isArray(key) || !key.every((entry) => 'h' in entry && !('a' in entry) && !('i' in entry))) {
    console.error('FAIL: answer key is not hash-only format', decoded);
    failed = true;
  } else {
    console.log('PASS: Answer key uses hashes only:', decoded);
  }
}

if (failed) {
  const outfile = join(root, 'scripts', '_verify-sample.html');
  writeFileSync(outfile, html, 'utf8');
  console.error('Wrote sample to', outfile);
  process.exit(1);
}

console.log('PASS: No plain answer keys in exported HTML');
process.exit(0);

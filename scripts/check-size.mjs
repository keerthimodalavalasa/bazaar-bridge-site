// Adds up the JS and CSS a phone downloads for the first screen (gzip) and fails if it is over budget.
// Files loaded later with lazy() are listed but not counted. Run it with: npm run check
import {readdirSync, readFileSync} from 'node:fs';
import {join, extname} from 'node:path';
import {gzipSync} from 'node:zlib';

const BUDGET_KB = {'.js': 230, '.css': 75};
const html = readFileSync('dist/index.html', 'utf8');
const gzipKb = (name) => gzipSync(readFileSync(join('dist/assets', name))).length / 1024;
const total = {'.js': 0, '.css': 0};
let later = 0;

for (const name of readdirSync('dist/assets')) {
  const ext = extname(name);
  if (!(ext in BUDGET_KB)) continue;
  if (html.includes(name)) total[ext] += gzipKb(name);
  else later += gzipKb(name);
}

let failed = false;
for (const [ext, limit] of Object.entries(BUDGET_KB)) {
  const ok = total[ext] <= limit;
  failed ||= !ok;
  console.log(`${ok ? 'OK  ' : 'OVER'} ${ext} ${total[ext].toFixed(0)} KB of ${limit} KB (gzip, first screen)`);
}
console.log(`     loaded later: ${later.toFixed(0)} KB`);
process.exit(failed ? 1 : 0);

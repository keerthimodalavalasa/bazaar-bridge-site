// Looks through every commit for things that must not go to GitHub. Run it with: npm run check:push
import {execFileSync} from 'node:child_process';

const git = (...args) => execFileSync('git', args, {encoding: 'utf8', maxBuffer: 512 * 1024 * 1024});
const problems = [];

if (git('status', '--porcelain').trim()) problems.push('Some changes are not committed yet');

const badFile = /(^|\/)(node_modules|dist)\/|(^|\/)\.env($|\.)|(^|\/)BAZAAR-BRIDGE-GUIDE|\.(pem|p12|key)$/;
const files = new Set(git('log', '--all', '--name-only', '--pretty=format:').split('\n').filter(Boolean));
for (const file of files) if (badFile.test(file)) problems.push(`This file is in a commit: ${file}`);

const secret =
  /-----BEGIN [A-Z ]*PRIVATE KEY|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{30}|gh[pousr]_[A-Za-z0-9]{30}|github_pat_\w{30}|xox[abp]-[\w-]{10}|\bsk[-_][A-Za-z0-9_-]{16}|(api[-_]?(subscription[-_]?)?key|secret|token|password)["']?\s*[:=]\s*["'][^"'\s]{12,}["']/i;
let commit = '';
let file = '';
for (const line of git('log', '--all', '-p', '--no-color', '--pretty=format:commit %h').split('\n')) {
  if (line.startsWith('commit ')) commit = line.slice(7);
  else if (line.startsWith('+++ ')) file = line.slice(6);
  else if (line.startsWith('+') && file !== 'package-lock.json' && secret.test(line)) {
    problems.push(`This may be a key: ${file}, commit ${commit}`);
  }
}

for (const problem of new Set(problems)) console.log(`STOP ${problem}`);
if (problems.length === 0) console.log(`OK   ${files.size} files checked in every commit. Nothing that must stay private was found`);
process.exit(problems.length ? 1 : 0);

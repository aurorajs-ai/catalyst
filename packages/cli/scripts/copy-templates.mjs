// Copies src/templates into dist/templates, skipping every git-ignored file.
// `package.json#files` publishes all of dist/ and overrides .gitignore, so a blind
// `cp -r` shipped a developer's local, ignored `.env` (with live credentials) to npm.
// Asking git for the file list makes .gitignore the single source of what may ship.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const source = 'src/templates';
const target = 'dist/templates';

const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', source], {
  encoding: 'utf8',
  maxBuffer: 64 * 1024 * 1024,
})
  .split('\0')
  .filter(Boolean)
  // A tracked file deleted in the working tree is still listed by --cached.
  .filter((file) => existsSync(file));

for (const file of files) {
  cpSync(file, join(target, relative(source, file)));
}

console.log(`copy-templates: ${files.length} files copied to ${target}`);

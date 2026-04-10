import { execSync } from 'node:child_process';

export function cleanSourceDirectory() {
  execSync('find . -name ".DS_Store" -delete');
  console.log('✓ Cleaned .DS_Store files');
}

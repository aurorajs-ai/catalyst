import fs from 'node:fs';

export function cleanPublish(publishPath) {
  fs.rmSync(publishPath, { recursive: true, force: true });
  console.log(`✓ Cleaned publish directory: ${publishPath}`);
}

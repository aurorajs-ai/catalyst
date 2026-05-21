import fse from 'fs-extra';
import fs from 'node:fs';

export async function copyToCLI(publish, cliDest) {
  fs.rmSync(cliDest, { recursive: true, force: true });
  await fse.copy(publish, cliDest);
  console.log(`✓ Copied to ${cliDest}`);
}

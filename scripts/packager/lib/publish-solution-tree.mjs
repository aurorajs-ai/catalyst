import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { publishPackage } from './package-pipeline.mjs';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');

/**
 * Publishes one `framework-solution` of this monorepo into a fresh temporary tree and returns its
 * root: the layout a solution repository holds, built by the same `publishPackage` a release uses.
 * Tests read it instead of the CLI mirror, which never carries a solution. The scratch directory is
 * private to the call, so test files running in parallel do not share `publish/`.
 */
export async function publishSolutionTree(name) {
  const solutionRoot = fs.mkdtempSync(path.join(os.tmpdir(), `solution-${name}-`));
  const publishDir = fs.mkdtempSync(path.join(os.tmpdir(), `solution-scratch-${name}-`));
  const log = console.log;

  console.log = () => {};
  try {
    await publishPackage({ name, publishDir, root: REPO_ROOT, solutionRoot });
  } finally {
    console.log = log;
    fs.rmSync(publishDir, { force: true, recursive: true });
  }

  return solutionRoot;
}

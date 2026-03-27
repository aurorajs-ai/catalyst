/**
 * Lightweight loader for the consumer project's aurora.yaml.
 * Only reads the `project` section to determine project type.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

export type ProjectType = 'lite' | 'standard';

interface RawProjectConfig {
  project?: {
    type?: string;
  };
}

/**
 * Read `project.type` from `aurora.yaml` in the given directory (defaults to cwd).
 * Returns `'standard'` when the file is missing, the field is absent, or the value is unrecognised.
 */
export function loadProjectType(dir: string = process.cwd()): ProjectType {
  const configPath = join(dir, 'aurora.yaml');

  if (!existsSync(configPath)) return 'standard';

  const raw: RawProjectConfig = parse(readFileSync(configPath, 'utf8'));
  const type = raw?.project?.type?.toLowerCase();

  if (type === 'lite') return 'lite';
  return 'standard';
}

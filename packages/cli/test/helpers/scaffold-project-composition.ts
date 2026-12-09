/** The developer-owned composition files exactly as the scaffold ships them. */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TEMPLATES = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  'src',
  'templates',
);

export const SCAFFOLD_BACKEND_PROJECT_COMPOSITION = fs.readFileSync(
  path.join(TEMPLATES, 'backend', 'application', 'src', 'project.composition.ts'),
  'utf8',
);

export const SCAFFOLD_FRONTEND_PROJECT_COMPOSITION = fs.readFileSync(
  path.join(TEMPLATES, 'frontend', 'application', 'src', 'app', 'project.composition.ts'),
  'utf8',
);

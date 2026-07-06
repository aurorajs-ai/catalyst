import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

/**
 * Structural pin (design D1, hard rule): `engine/domain/` must have ZERO imports of NestJS, the
 * database layer, or HTTP — the engine core is pure TypeScript, callable without a running
 * NestJS application. This test greps every `.ts` file (excluding specs) for forbidden import
 * sources so a future accidental `@nestjs/*` or Drizzle import fails CI immediately.
 */
function listTsFiles(dir: string): string[] {
  const entries = readdirSync(dir);
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = join(dir, entry);
    const stats = statSync(fullPath);

    if (stats.isDirectory()) {
      files.push(...listTsFiles(fullPath));
      continue;
    }

    if (fullPath.endsWith('.ts') && !fullPath.endsWith('.spec.ts')) {
      files.push(fullPath);
    }
  }

  return files;
}

const FORBIDDEN_IMPORT_PATTERNS = [/@nestjs\//, /drizzle-orm/, /\bpg\b/, /@app\/.*infrastructure/];

describe('engine/domain purity', () => {
  const domainDir = __dirname;
  const files = listTsFiles(domainDir);

  it('found at least one domain source file to check', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(files)('%s has zero NestJS/database/HTTP imports', (file) => {
    const content = readFileSync(file, 'utf-8');
    const importLines = content
      .split('\n')
      .filter((line) => line.trim().startsWith('import') || line.includes('require('));

    for (const line of importLines) {
      for (const pattern of FORBIDDEN_IMPORT_PATTERNS) {
        expect(pattern.test(line)).toBe(false);
      }
    }
  });
});

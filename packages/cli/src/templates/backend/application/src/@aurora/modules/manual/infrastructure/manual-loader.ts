import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type {
  ManualCatalog,
  ManualIndexRecord,
  ManualLanguage,
  ManualSectionRecord,
} from '../domain/index.js';

const INDEX_FILE = /^manual-index\.(.+)\.json$/;

/**
 * Reads every `manual-index.<lang>.json` / `manual.<lang>.json` pair of `dir`. A missing directory
 * or one without files is the normal state of a project that has no manual: the catalog is empty.
 * A malformed or half-present pair is a broken build output and throws, so the boot fails loudly.
 */
export function loadManualCatalog(dir: string): ManualCatalog {
  const catalog = new Map<string, ManualLanguage>();
  if (!existsSync(dir)) return catalog;

  for (const file of readdirSync(dir)) {
    const lang = INDEX_FILE.exec(file)?.[1];
    if (!lang) continue;
    catalog.set(lang, {
      index: readJson<ManualIndexRecord[]>(join(dir, file)),
      sections: readJson<ManualSectionRecord[]>(join(dir, `manual.${lang}.json`)),
    });
  }
  return catalog;
}

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

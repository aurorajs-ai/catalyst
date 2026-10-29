import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { join } from 'node:path';
import type { ManualCatalog, ManualLanguage } from '../domain/index.js';
import { loadManualCatalog } from './manual-loader.js';

/** Injection token for the directory holding the compiled manual JSON. */
export const MANUAL_ASSETS_DIR = Symbol('MANUAL_ASSETS_DIR');

// `nest-cli.json`'s `assets/**/*` copy mirrors `src/` one-to-one into `dist/src/`, so this resolves
// the same from `src/` (start:dev, Vitest) and from `dist/src/` (start:prod). This file sits at
// `@aurora/modules/manual/infrastructure/`, four levels below `src/`.
export const DEFAULT_MANUAL_ASSETS_DIR = join(
  import.meta.dirname,
  '..',
  '..',
  '..',
  '..',
  'assets',
  'manual',
);

const EMPTY_LANGUAGE: ManualLanguage = { index: [], sections: [] };

/** Holds the compiled manual, read once at boot. */
@Injectable()
export class ManualCatalogService implements OnModuleInit {
  private catalog: ManualCatalog = new Map();

  constructor(@Inject(MANUAL_ASSETS_DIR) private readonly assetsDir: string) {}

  onModuleInit(): void {
    this.catalog = loadManualCatalog(this.assetsDir);
  }

  languages(): string[] {
    return [...this.catalog.keys()];
  }

  /** The manual of `lang`; empty when that language has no manual. */
  get(lang: string): ManualLanguage {
    return this.catalog.get(lang) ?? EMPTY_LANGUAGE;
  }
}

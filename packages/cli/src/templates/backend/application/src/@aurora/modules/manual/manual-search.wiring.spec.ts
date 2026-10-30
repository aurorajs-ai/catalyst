import { manualProviderBindings } from '@config/manual/index.js';
import { Test, type TestingModule } from '@nestjs/testing';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ManualSearchHandler } from './application/index.js';
import { MANUAL_ASSETS_DIR, ManualCatalogService } from './infrastructure/index.js';

// Proves the real wiring: the catalog loads at `onModuleInit`, the handler indexes it at
// `onApplicationBootstrap`, and the port resolves to the adapter bound in `@config/manual`.
describe('manual search wiring', () => {
  let dir: string;
  let moduleRef: TestingModule;

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'manual-search-'));
    writeFileSync(
      join(dir, 'manual-index.es.json'),
      JSON.stringify([
        {
          id: 'accounts',
          title: 'Cuentas',
          route: '/accounts',
          permission: 'iam.account.get',
          sectionIds: ['accounts#a'],
          tour: null,
        },
      ]),
    );
    writeFileSync(
      join(dir, 'manual.es.json'),
      JSON.stringify([
        {
          id: 'accounts#a',
          chapterId: 'accounts',
          route: '/accounts',
          permission: 'iam.account.get',
          title: 'Bloqueo',
          html: '<p>x</p>',
          text: 'Tras varios intentos fallidos se bloquean las cuentas del usuario.',
        },
      ]),
    );

    moduleRef = await Test.createTestingModule({
      providers: [
        { provide: MANUAL_ASSETS_DIR, useValue: dir },
        ManualCatalogService,
        ...manualProviderBindings,
        ManualSearchHandler,
      ],
    }).compile();
    await moduleRef.init();
  });

  afterAll(async () => {
    await moduleRef.close();
    rmSync(dir, { recursive: true, force: true });
  });

  it('finds an inflected word through the real adapter for a principal with the permission', async () => {
    const result = await moduleRef
      .get(ManualSearchHandler)
      .main({ lang: 'es', query: 'bloquear cuenta', permissions: ['iam.account.get'] });

    expect(result.map((hit) => hit.id)).toEqual(['accounts#a']);
  });

  it('returns nothing for a principal without the screen permission', async () => {
    const result = await moduleRef
      .get(ManualSearchHandler)
      .main({ lang: 'es', query: 'bloquear cuenta', permissions: [] });

    expect(result).toEqual([]);
  });
});

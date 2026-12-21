import {
  BusinessPartnerPortalCreateExtractionFieldsHandler,
  BusinessPartnerPortalDeleteExtractionFieldsHandler,
  BusinessPartnerPortalGetExtractionFieldsHandler,
} from '@app/business-partner-portal/extraction-field/index.js';
import { BusinessPartnerPortalDeleteExtractionTemplateFieldsHandler } from '@app/business-partner-portal/extraction-template-field/index.js';
import { BusinessPartnerPortalDeleteLegalEntityExtractionFieldsHandler } from '@app/business-partner-portal/legal-entity-extraction-field/index.js';
import { BusinessPartnerPortalDeletePartnerExtractionFieldsHandler } from '@app/business-partner-portal/partner-extraction-field/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { TOOLS_CUSTOM_FIELD_DEFINITION_READER } from '@bridges/tools/custom-field/index.js';
import { Test } from '@nestjs/testing';
import { StringChunk } from 'drizzle-orm';

import { BusinessPartnerPortalExtractionFieldCustomReconcilerService } from './business-partner-portal-extraction-field-custom-reconciler.service.js';

const HEADER_ENTITY_TYPE = 'BusinessPartnerPortalPurchaseInvoiceHeader';
const POSITION_ENTITY_TYPE = 'BusinessPartnerPortalPurchaseInvoicePosition';

interface StoredRow {
  id: string;
  scope: 'HEADER' | 'LINE';
  code: string;
  origin: 'FIXED' | 'CUSTOM';
  context: string | null;
}

const row = (
  id: string,
  scope: StoredRow['scope'],
  code: string,
  origin: StoredRow['origin'] = 'CUSTOM',
  context: string | null = null,
): StoredRow => ({ id, scope, code, origin, context });

const definition = (key: string) => ({ key });

/** A fake `DRIZZLE_CONNECTION`: `transaction()` hands a marker standing in for the Drizzle `tx`. */
function createDbConnection() {
  const tx = {
    marker: 'FAKE_TX_HANDLE',
    execute: vi.fn(async (..._args: any[]) => ({ rows: [] })),
  };
  const db = {
    transaction: vi.fn(async (callback: (t: unknown) => Promise<void>) => callback(tx)),
  };
  return { db, tx };
}

/**
 * `definitions` maps each entity type to its active definitions; `stored` is the whole table,
 * and the fake `get` honours the `origin` filter so a FIXED row is only visible when asked for.
 */
async function build(definitions: Record<string, { key: string }[]>, stored: StoredRow[]) {
  const reader = {
    listActiveDefinitions: vi.fn(
      async (entityType: string, _repositoryOptions?: unknown) => definitions[entityType] ?? [],
    ),
  };
  const get = {
    main: vi.fn(async (query: { where?: { origin?: { eq?: string } } }) =>
      stored.filter((candidate) => candidate.origin === query.where?.origin?.eq),
    ),
  };
  const create = { main: vi.fn().mockResolvedValue(true) };
  const callOrder: string[] = [];
  const recordedDelete = (name: string) => ({
    // Untyped arguments, like the `vi.fn()` doubles above: the specs read `mock.calls[n][i]`.
    main: vi.fn(async (..._args: any[]) => {
      callOrder.push(name);
      return [];
    }),
  });
  const remove = recordedDelete('dictionary');
  const removeTemplateRows = recordedDelete('template');
  const removeLegalEntityRows = recordedDelete('legalEntity');
  const removePartnerRows = recordedDelete('partner');
  const { db, tx } = createDbConnection();

  const moduleRef = await Test.createTestingModule({
    providers: [
      BusinessPartnerPortalExtractionFieldCustomReconcilerService,
      { provide: TOOLS_CUSTOM_FIELD_DEFINITION_READER, useValue: reader },
      { provide: DRIZZLE_CONNECTION, useValue: db },
      { provide: BusinessPartnerPortalGetExtractionFieldsHandler, useValue: get },
      { provide: BusinessPartnerPortalCreateExtractionFieldsHandler, useValue: create },
      { provide: BusinessPartnerPortalDeleteExtractionFieldsHandler, useValue: remove },
      {
        provide: BusinessPartnerPortalDeleteExtractionTemplateFieldsHandler,
        useValue: removeTemplateRows,
      },
      {
        provide: BusinessPartnerPortalDeleteLegalEntityExtractionFieldsHandler,
        useValue: removeLegalEntityRows,
      },
      {
        provide: BusinessPartnerPortalDeletePartnerExtractionFieldsHandler,
        useValue: removePartnerRows,
      },
    ],
  }).compile();

  return {
    service: moduleRef.get(BusinessPartnerPortalExtractionFieldCustomReconcilerService),
    reader,
    get,
    create,
    remove,
    removeTemplateRows,
    removeLegalEntityRows,
    removePartnerRows,
    callOrder,
    db,
    tx,
  };
}

const sqlText = (query: unknown): string =>
  ((query as { queryChunks: unknown[] }).queryChunks ?? [])
    .map((chunk) => (chunk instanceof StringChunk ? chunk.value : '?'))
    .join(' ');

describe('BusinessPartnerPortalExtractionFieldCustomReconcilerService', () => {
  describe('concurrent runs', () => {
    it('takes a blocking advisory lock on the tx BEFORE reading the existing rows', async () => {
      const { service, get, tx } = await build({}, []);
      const order: string[] = [];
      tx.execute.mockImplementation(async (query: unknown) => {
        order.push(sqlText(query).includes('pg_advisory_xact_lock') ? 'lock' : 'other');
        return { rows: [] };
      });
      get.main.mockImplementation(async () => {
        order.push('read');
        return [];
      });

      await service.main();

      expect(order).toEqual(['lock', 'read']);
      expect(sqlText(tx.execute.mock.calls[0][0])).not.toContain('pg_try_');
    });

    it('reads the active definitions AFTER the lock, on the transaction connection', async () => {
      const { service, reader, get, tx } = await build({}, []);
      const order: string[] = [];
      tx.execute.mockImplementation(async () => {
        order.push('lock');
        return { rows: [] };
      });
      reader.listActiveDefinitions.mockImplementation(async () => {
        order.push('definitions');
        return [];
      });
      get.main.mockImplementation(async () => {
        order.push('rows');
        return [];
      });

      await service.main();

      expect(order).toEqual(['lock', 'definitions', 'definitions', 'rows']);
      for (const [entityType, repositoryOptions] of reader.listActiveDefinitions.mock.calls) {
        expect([HEADER_ENTITY_TYPE, POSITION_ENTITY_TYPE]).toContain(entityType);
        expect(repositoryOptions).toEqual({ transaction: tx });
      }
    });

    it('reads the existing rows on the transaction connection, after the lock', async () => {
      const { service, get, tx } = await build({}, []);

      await service.main();

      const [, , handlerMeta] = get.main.mock.calls[0] as unknown[] as [
        unknown,
        unknown,
        { repositoryOptions?: { transaction?: unknown } },
      ];
      expect(handlerMeta?.repositoryOptions?.transaction).toBe(tx);
    });

    it('opens a transaction (and so takes the lock) even when nothing needs writing, and writes nothing', async () => {
      const { service, create, remove, db, tx } = await build(
        { [HEADER_ENTITY_TYPE]: [definition('costCenter')] },
        [row('1', 'HEADER', 'costCenter')],
      );

      await service.main();

      expect(db.transaction).toHaveBeenCalledTimes(1);
      expect(tx.execute).toHaveBeenCalledTimes(1);
      expect(create.main).not.toHaveBeenCalled();
      expect(remove.main).not.toHaveBeenCalled();
    });
  });

  it('creates a missing header definition as a HEADER / CUSTOM row with a null context, inside the transaction', async () => {
    const { service, create, db, tx } = await build(
      { [HEADER_ENTITY_TYPE]: [definition('costCenter')] },
      [],
    );

    await service.main();

    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(create.main).toHaveBeenCalledTimes(1);
    const [payload, handlerMeta] = create.main.mock.calls[0];
    expect(payload).toEqual([
      {
        id: expect.stringMatching(/^[0-9a-f-]{36}$/),
        scope: 'HEADER',
        code: 'costCenter',
        origin: 'CUSTOM',
        context: null,
      },
    ]);
    expect(handlerMeta?.repositoryOptions?.transaction).toBe(tx);
  });

  it('maps a POSITION definition to the LINE scope', async () => {
    const { service, create } = await build({ [POSITION_ENTITY_TYPE]: [definition('batch')] }, []);

    await service.main();

    expect(create.main.mock.calls[0][0]).toEqual([
      expect.objectContaining({ scope: 'LINE', code: 'batch' }),
    ]);
  });

  it('creates two rows, one per scope, for a key defined on both entity types', async () => {
    const { service, create } = await build(
      {
        [HEADER_ENTITY_TYPE]: [definition('project')],
        [POSITION_ENTITY_TYPE]: [definition('project')],
      },
      [],
    );

    await service.main();

    const payload = create.main.mock.calls[0][0] as StoredRow[];
    expect(payload.map(({ scope, code }) => `${scope}:${code}`).sort()).toEqual([
      'HEADER:project',
      'LINE:project',
    ]);
    expect(new Set(payload.map(({ id }) => id)).size).toBe(2);
  });

  it('creates only the rows that are missing', async () => {
    const { service, create } = await build(
      { [HEADER_ENTITY_TYPE]: [definition('costCenter'), definition('project')] },
      [row('1', 'HEADER', 'costCenter')],
    );

    await service.main();

    expect(create.main.mock.calls[0][0]).toEqual([
      expect.objectContaining({ scope: 'HEADER', code: 'project' }),
    ]);
  });

  it('deletes a stale CUSTOM row by id, inside the transaction, and creates nothing', async () => {
    const { service, create, remove, tx } = await build({}, [row('stale-id', 'HEADER', 'gone')]);

    await service.main();

    expect(create.main).not.toHaveBeenCalled();
    expect(remove.main).toHaveBeenCalledTimes(1);
    const [query, constraint, handlerMeta] = remove.main.mock.calls[0];
    expect(query).toEqual({ where: { id: { in: ['stale-id'] } } });
    expect(constraint).toBeUndefined();
    expect(handlerMeta?.repositoryOptions?.transaction).toBe(tx);
  });

  it('treats the same code under another scope as a different row', async () => {
    const { service, create, remove } = await build(
      { [HEADER_ENTITY_TYPE]: [definition('project')] },
      [row('line-row', 'LINE', 'project')],
    );

    await service.main();

    expect(create.main.mock.calls[0][0]).toEqual([
      expect.objectContaining({ scope: 'HEADER', code: 'project' }),
    ]);
    expect(remove.main.mock.calls[0][0]).toEqual({ where: { id: { in: ['line-row'] } } });
  });

  it('creates and deletes in the SAME transaction', async () => {
    const { service, create, remove, db, tx } = await build(
      { [HEADER_ENTITY_TYPE]: [definition('fresh')] },
      [row('stale-id', 'LINE', 'gone')],
    );

    await service.main();

    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(create.main.mock.calls[0][1]?.repositoryOptions?.transaction).toBe(tx);
    expect(remove.main.mock.calls[0][2]?.repositoryOptions?.transaction).toBe(tx);
  });

  it('reads only CUSTOM rows, so a FIXED row is never deleted even when its code has no definition', async () => {
    const { service, get, remove } = await build({}, [
      row('fixed-id', 'HEADER', 'supplierTin', 'FIXED'),
      row('stale-id', 'HEADER', 'gone'),
    ]);

    await service.main();

    expect(get.main.mock.calls[0][0]).toEqual({ where: { origin: { eq: 'CUSTOM' } } });
    expect(remove.main.mock.calls[0][0]).toEqual({ where: { id: { in: ['stale-id'] } } });
  });

  it('creates a CUSTOM row whose key equals a FIXED code of the same scope and leaves the FIXED row alone', async () => {
    const { service, create, remove } = await build(
      { [HEADER_ENTITY_TYPE]: [definition('invoiceDate')] },
      [row('fixed-1', 'HEADER', 'invoiceDate', 'FIXED', 'fixed context')],
    );

    await service.main();

    expect(create.main.mock.calls[0][0]).toEqual([
      expect.objectContaining({ scope: 'HEADER', code: 'invoiceDate', origin: 'CUSTOM' }),
    ]);
    expect(remove.main).not.toHaveBeenCalled();
  });

  it('writes nothing when the rows already match, keeping any context', async () => {
    const { service, create, remove, db } = await build(
      {
        [HEADER_ENTITY_TYPE]: [definition('costCenter')],
        [POSITION_ENTITY_TYPE]: [definition('batch')],
      },
      [
        row('1', 'HEADER', 'costCenter', 'CUSTOM', 'Cost center printed top right'),
        row('2', 'LINE', 'batch'),
      ],
    );

    await service.main();

    expect(create.main).not.toHaveBeenCalled();
    expect(remove.main).not.toHaveBeenCalled();
  });

  it('deletes the configuration rows of the stale fields before the dictionary row, in the same transaction', async () => {
    const {
      service,
      remove,
      removeTemplateRows,
      removeLegalEntityRows,
      removePartnerRows,
      callOrder,
      db,
      tx,
    } = await build({}, [row('stale-1', 'HEADER', 'gone'), row('stale-2', 'LINE', 'gone-too')]);

    await service.main();

    expect(db.transaction).toHaveBeenCalledTimes(1);
    for (const configurationDelete of [
      removeTemplateRows,
      removeLegalEntityRows,
      removePartnerRows,
    ]) {
      expect(configurationDelete.main).toHaveBeenCalledTimes(1);
      const [query, constraint, handlerMeta] = configurationDelete.main.mock.calls[0];
      expect(query).toEqual({ where: { extractionFieldId: { in: ['stale-1', 'stale-2'] } } });
      expect(constraint).toBeUndefined();
      expect(handlerMeta?.repositoryOptions?.transaction).toBe(tx);
    }
    expect(remove.main).toHaveBeenCalledTimes(1);
    expect(callOrder.at(-1)).toBe('dictionary');
    expect(callOrder.slice(0, 3).sort()).toEqual(['legalEntity', 'partner', 'template']);
  });

  it('does not touch the configuration rows of fields that stay in the dictionary', async () => {
    const { service, removeTemplateRows, removeLegalEntityRows, removePartnerRows } = await build(
      { [HEADER_ENTITY_TYPE]: [definition('kept')] },
      [row('kept-id', 'HEADER', 'kept'), row('stale-id', 'HEADER', 'gone')],
    );

    await service.main();

    for (const configurationDelete of [
      removeTemplateRows,
      removeLegalEntityRows,
      removePartnerRows,
    ]) {
      expect(configurationDelete.main.mock.calls[0][0]).toEqual({
        where: { extractionFieldId: { in: ['stale-id'] } },
      });
    }
  });

  it('deletes no configuration row when nothing is stale, even if it creates rows', async () => {
    const { service, removeTemplateRows, removeLegalEntityRows, removePartnerRows } = await build(
      { [HEADER_ENTITY_TYPE]: [definition('fresh')] },
      [],
    );

    await service.main();

    expect(removeTemplateRows.main).not.toHaveBeenCalled();
    expect(removeLegalEntityRows.main).not.toHaveBeenCalled();
    expect(removePartnerRows.main).not.toHaveBeenCalled();
  });

  it('deletes no configuration row when the rows already match', async () => {
    const { service, removeTemplateRows, removeLegalEntityRows, removePartnerRows } = await build(
      { [HEADER_ENTITY_TYPE]: [definition('costCenter')] },
      [row('1', 'HEADER', 'costCenter')],
    );

    await service.main();

    expect(removeTemplateRows.main).not.toHaveBeenCalled();
    expect(removeLegalEntityRows.main).not.toHaveBeenCalled();
    expect(removePartnerRows.main).not.toHaveBeenCalled();
  });

  it('keeps the dictionary row when a configuration delete fails, by letting the error roll the transaction back', async () => {
    const { service, remove, removePartnerRows } = await build({}, [
      row('stale-id', 'HEADER', 'gone'),
    ]);
    removePartnerRows.main.mockRejectedValue(new Error('delete failed'));

    await expect(service.main()).rejects.toThrow('delete failed');

    expect(remove.main).not.toHaveBeenCalled();
  });

  it('lets a reader failure escape main()', async () => {
    const { service, reader } = await build({}, []);
    reader.listActiveDefinitions.mockRejectedValue(new Error('tools unavailable'));

    await expect(service.main()).rejects.toThrow('tools unavailable');
  });

  it('reconciles at application bootstrap', async () => {
    const { service, create } = await build(
      { [HEADER_ENTITY_TYPE]: [definition('costCenter')] },
      [],
    );

    await service.onApplicationBootstrap();

    expect(create.main).toHaveBeenCalledTimes(1);
  });
});

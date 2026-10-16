import {
  BusinessPartnerPortalCreateExtractionFieldsHandler,
  BusinessPartnerPortalDeleteExtractionFieldsHandler,
  BusinessPartnerPortalGetExtractionFieldsHandler,
} from '@app/business-partner-portal/extraction-field/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { TOOLS_CUSTOM_FIELD_DEFINITION_READER } from '@bridges/tools/custom-field/index.js';
import { Test } from '@nestjs/testing';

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
  const tx = { marker: 'FAKE_TX_HANDLE' };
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
    listActiveDefinitions: vi.fn(async (entityType: string) => definitions[entityType] ?? []),
  };
  const get = {
    main: vi.fn(async (query: { where?: { origin?: { eq?: string } } }) =>
      stored.filter((candidate) => candidate.origin === query.where?.origin?.eq),
    ),
  };
  const create = { main: vi.fn().mockResolvedValue(true) };
  const remove = { main: vi.fn().mockResolvedValue([]) };
  const { db, tx } = createDbConnection();

  const moduleRef = await Test.createTestingModule({
    providers: [
      BusinessPartnerPortalExtractionFieldCustomReconcilerService,
      { provide: TOOLS_CUSTOM_FIELD_DEFINITION_READER, useValue: reader },
      { provide: DRIZZLE_CONNECTION, useValue: db },
      { provide: BusinessPartnerPortalGetExtractionFieldsHandler, useValue: get },
      { provide: BusinessPartnerPortalCreateExtractionFieldsHandler, useValue: create },
      { provide: BusinessPartnerPortalDeleteExtractionFieldsHandler, useValue: remove },
    ],
  }).compile();

  return {
    service: moduleRef.get(BusinessPartnerPortalExtractionFieldCustomReconcilerService),
    reader,
    get,
    create,
    remove,
    db,
    tx,
  };
}

describe('BusinessPartnerPortalExtractionFieldCustomReconcilerService', () => {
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

    expect(get.main).toHaveBeenCalledWith({ where: { origin: { eq: 'CUSTOM' } } });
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

  it('writes nothing and opens no transaction when the rows already match, keeping any context', async () => {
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

    expect(db.transaction).not.toHaveBeenCalled();
    expect(create.main).not.toHaveBeenCalled();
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

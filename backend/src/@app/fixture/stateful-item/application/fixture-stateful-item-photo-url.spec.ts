import { STORAGE_ACCOUNT_SIGNED_URL } from '@bridges/storage-account/signed-url/index.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { FixtureDeleteStatefulItemByIdHandler } from './delete/fixture-delete-stateful-item-by-id.handler.js';
import { FixtureDeleteStatefulItemByIdService } from './delete/fixture-delete-stateful-item-by-id.service.js';
import { FixtureFindStatefulItemByIdHandler } from './find/fixture-find-stateful-item-by-id.handler.js';
import { FixtureFindStatefulItemByIdService } from './find/fixture-find-stateful-item-by-id.service.js';
import { FixtureFindStatefulItemHandler } from './find/fixture-find-stateful-item.handler.js';
import { FixtureFindStatefulItemService } from './find/fixture-find-stateful-item.service.js';
import { FixtureGetStatefulItemsHandler } from './get/fixture-get-stateful-items.handler.js';
import { FixtureGetStatefulItemsService } from './get/fixture-get-stateful-items.service.js';
import { FixturePaginateStatefulItemsHandler } from './paginate/fixture-paginate-stateful-items.handler.js';
import { FixturePaginateStatefulItemsService } from './paginate/fixture-paginate-stateful-items.service.js';
import { FixtureUpdateStatefulItemByIdHandler } from './update/fixture-update-stateful-item-by-id.handler.js';
import { FixtureUpdateStatefulItemByIdService } from './update/fixture-update-stateful-item-by-id.service.js';

/**
 * Every path that returns a fixture item must return its photo with a signed url, never the
 * persisted unsigned reference. The transition and resolve operations are covered in their own
 * specs; `create` cannot return a photo (the column is readOnly and starts empty).
 */
describe('fixture stateful item photo url on every read path', () => {
  const ITEM_UUID = '11111111-1111-4111-8111-111111111111';
  const UNSIGNED = '/storage/private/fixture/photo-1.jpg';
  const SIGNED = `${UNSIGNED}?signature=abc`;
  const itemWithPhoto = (id: string) => ({
    id,
    code: 'A',
    stateId: 'state-1',
    photo: { id: 'file-1', visibility: 'private', url: UNSIGNED },
  });

  const findService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const getService = { main: vi.fn() };
  const paginateService = { main: vi.fn() };
  const updateByIdService = { main: vi.fn() };
  const deleteByIdService = { main: vi.fn() };
  const signedUrl = { signReadUrl: vi.fn() };

  let moduleRef: Awaited<ReturnType<ReturnType<typeof Test.createTestingModule>['compile']>>;

  beforeEach(async () => {
    vi.clearAllMocks();
    signedUrl.signReadUrl.mockImplementation((url: string) => `${url}?signature=abc`);
    findService.main.mockResolvedValue(itemWithPhoto('item-1'));
    findByIdService.main.mockResolvedValue(itemWithPhoto('item-1'));
    getService.main.mockResolvedValue([itemWithPhoto('item-1'), itemWithPhoto('item-2')]);
    paginateService.main.mockResolvedValue({
      total: 2,
      count: 2,
      rows: [itemWithPhoto('item-1'), itemWithPhoto('item-2')],
    });
    updateByIdService.main.mockResolvedValue(undefined);
    deleteByIdService.main.mockResolvedValue(undefined);

    moduleRef = await Test.createTestingModule({
      providers: [
        FixtureFindStatefulItemHandler,
        FixtureFindStatefulItemByIdHandler,
        FixtureGetStatefulItemsHandler,
        FixturePaginateStatefulItemsHandler,
        FixtureUpdateStatefulItemByIdHandler,
        FixtureDeleteStatefulItemByIdHandler,
        { provide: EventEmitter2, useValue: { emit: vi.fn() } },
        { provide: FixtureFindStatefulItemService, useValue: findService },
        { provide: FixtureFindStatefulItemByIdService, useValue: findByIdService },
        { provide: FixtureGetStatefulItemsService, useValue: getService },
        { provide: FixturePaginateStatefulItemsService, useValue: paginateService },
        { provide: FixtureUpdateStatefulItemByIdService, useValue: updateByIdService },
        { provide: FixtureDeleteStatefulItemByIdService, useValue: deleteByIdService },
        { provide: STORAGE_ACCOUNT_SIGNED_URL, useValue: signedUrl },
      ],
    }).compile();
  });

  it('find', async () => {
    const item = await moduleRef.get(FixtureFindStatefulItemHandler).main({});

    expect(item.photo.url).toBe(SIGNED);
  });

  it('find by id', async () => {
    const item = await moduleRef.get(FixtureFindStatefulItemByIdHandler).main('item-1');

    expect(item.photo.url).toBe(SIGNED);
  });

  it('get', async () => {
    const items = await moduleRef.get(FixtureGetStatefulItemsHandler).main({});

    expect(items.map((item) => item.photo.url)).toEqual([SIGNED, SIGNED]);
  });

  it('paginate', async () => {
    const page = await moduleRef.get(FixturePaginateStatefulItemsHandler).main({});

    expect(page.rows.map((row) => row.photo.url)).toEqual([SIGNED, SIGNED]);
  });

  it('update by id (the generic update returns the whole item)', async () => {
    const item = await moduleRef
      .get(FixtureUpdateStatefulItemByIdHandler)
      .main({ id: ITEM_UUID, code: 'B' });

    expect(item.photo.url).toBe(SIGNED);
  });

  it('delete by id (returns the deleted item)', async () => {
    const item = await moduleRef.get(FixtureDeleteStatefulItemByIdHandler).main('item-1');

    expect(item.photo.url).toBe(SIGNED);
  });

  it('an item without a photo is returned as it is', async () => {
    findByIdService.main.mockResolvedValue({ id: 'item-1', code: 'A', photo: null });

    const item = await moduleRef.get(FixtureFindStatefulItemByIdHandler).main('item-1');

    expect(item.photo).toBeNull();
    expect(signedUrl.signReadUrl).not.toHaveBeenCalled();
  });

  it('a signing failure propagates: the unsigned reference is never returned', async () => {
    signedUrl.signReadUrl.mockImplementation(() => {
      throw new Error('signing unavailable');
    });

    await expect(moduleRef.get(FixtureFindStatefulItemByIdHandler).main('item-1')).rejects.toThrow(
      'signing unavailable',
    );
    await expect(moduleRef.get(FixturePaginateStatefulItemsHandler).main({})).rejects.toThrow(
      'signing unavailable',
    );
  });

  it('no path returns the unsigned reference', async () => {
    const results = [
      await moduleRef.get(FixtureFindStatefulItemHandler).main({}),
      await moduleRef.get(FixtureFindStatefulItemByIdHandler).main('item-1'),
      await moduleRef.get(FixtureGetStatefulItemsHandler).main({}),
      await moduleRef.get(FixturePaginateStatefulItemsHandler).main({}),
      await moduleRef.get(FixtureUpdateStatefulItemByIdHandler).main({ id: ITEM_UUID, code: 'B' }),
      await moduleRef.get(FixtureDeleteStatefulItemByIdHandler).main('item-1'),
    ];

    expect(JSON.stringify(results)).not.toContain(`"url":"${UNSIGNED}"`);
  });
});

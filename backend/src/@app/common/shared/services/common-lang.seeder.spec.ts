import { CommonLangDirEnum } from '@api/graphql.js';
import { CommonCreateLangHandler, CommonFindLangByIdHandler } from '@app/common/lang/index.js';
import { coreLangs } from '@aurora/modules/lang/index.js';
import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { CommonLangSeeder } from './common-lang.seeder.js';

describe('CommonLangSeeder', () => {
  let seeder: CommonLangSeeder;
  const findByIdHandler = { main: vi.fn() };
  const createHandler = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        CommonLangSeeder,
        { provide: CommonFindLangByIdHandler, useValue: findByIdHandler },
        { provide: CommonCreateLangHandler, useValue: createHandler },
      ],
    }).compile();

    seeder = moduleRef.get(CommonLangSeeder);
  });

  it('creates all 5 coreLangs rows with the exact ids and metadata from core-langs.ts when the table is empty', async () => {
    findByIdHandler.main.mockRejectedValue(new NotFoundException('not found'));
    createHandler.main.mockResolvedValue({});

    await seeder.onApplicationBootstrap();

    expect(createHandler.main).toHaveBeenCalledTimes(coreLangs.length);

    for (const lang of coreLangs) {
      expect(createHandler.main).toHaveBeenCalledWith({
        id: lang.id,
        name: lang.name,
        image: lang.image,
        iso6392: lang.iso6392,
        iso6393: lang.iso6393,
        ietf: lang.ietf,
        customCode: lang.customCode,
        dir: CommonLangDirEnum[lang.dir],
        sort: lang.sort,
        isActive: lang.isActive,
      });
    }
  });

  it('is idempotent: a second run does not create rows that already exist (no duplicates, no new ids)', async () => {
    findByIdHandler.main.mockImplementation((id: string) => Promise.resolve({ id }));

    await seeder.onApplicationBootstrap();

    expect(findByIdHandler.main).toHaveBeenCalledTimes(coreLangs.length);
    expect(createHandler.main).not.toHaveBeenCalled();
  });

  it('only creates the missing rows, leaving already-seeded languages untouched (partial state)', async () => {
    const [alreadySeeded, ...missing] = coreLangs;
    findByIdHandler.main.mockImplementation((id: string) => {
      if (id === alreadySeeded.id) return Promise.resolve({ id });
      return Promise.reject(new NotFoundException('not found'));
    });
    createHandler.main.mockResolvedValue({});

    await seeder.onApplicationBootstrap();

    expect(createHandler.main).toHaveBeenCalledTimes(missing.length);
    expect(createHandler.main).not.toHaveBeenCalledWith(
      expect.objectContaining({ id: alreadySeeded.id }),
    );
  });

  it('never crashes boot: an unexpected error verifying a row is logged and swallowed, the rest still seed', async () => {
    findByIdHandler.main.mockImplementation((id: string) => {
      if (id === coreLangs[0].id) return Promise.reject(new Error('db not ready'));
      return Promise.reject(new NotFoundException('not found'));
    });
    createHandler.main.mockResolvedValue({});

    await expect(seeder.onApplicationBootstrap()).resolves.toBeUndefined();

    expect(createHandler.main).toHaveBeenCalledTimes(coreLangs.length - 1);
  });
});

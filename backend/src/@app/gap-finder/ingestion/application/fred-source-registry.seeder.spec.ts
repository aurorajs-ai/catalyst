import {
  GapFinderCreateSourceRegistryHandler,
  GapFinderFindSourceRegistryHandler,
} from '@app/gap-finder/source-registry';
import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { FredSourceRegistrySeeder } from './fred-source-registry.seeder';

describe('FredSourceRegistrySeeder', () => {
  let seeder: FredSourceRegistrySeeder;
  const findHandler = { main: jest.fn() };
  const createHandler = { main: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        FredSourceRegistrySeeder,
        { provide: GapFinderFindSourceRegistryHandler, useValue: findHandler },
        { provide: GapFinderCreateSourceRegistryHandler, useValue: createHandler },
      ],
    }).compile();

    seeder = moduleRef.get(FredSourceRegistrySeeder);
  });

  it('creates the fred row (capabilities, isActive, health UNKNOWN) when it does not exist yet', async () => {
    findHandler.main.mockRejectedValue(new NotFoundException('not found'));
    createHandler.main.mockResolvedValue({});

    await seeder.onApplicationBootstrap();

    expect(findHandler.main).toHaveBeenCalledWith({ where: { code: { eq: 'fred' } } });
    expect(createHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({
        id: expect.any(String),
        code: 'fred',
        capabilities: ['macro-series'],
        isActive: true,
        health: 'UNKNOWN',
      }),
    );
  });

  it('leaves an existing fred row untouched (admin state is never clobbered)', async () => {
    findHandler.main.mockResolvedValue({ id: 'existing', code: 'fred', isActive: false });

    await seeder.onApplicationBootstrap();

    expect(createHandler.main).not.toHaveBeenCalled();
  });

  it('never crashes boot: unexpected errors are logged and swallowed', async () => {
    findHandler.main.mockRejectedValue(new Error('db not ready'));

    await expect(seeder.onApplicationBootstrap()).resolves.toBeUndefined();
    expect(createHandler.main).not.toHaveBeenCalled();
  });
});

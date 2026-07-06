import {
  GapFinderCreateSourceRegistryHandler,
  GapFinderFindSourceRegistryHandler,
} from '@app/gap-finder/source-registry';
import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { FmpSourceRegistrySeeder } from './fmp-source-registry.seeder';

describe('FmpSourceRegistrySeeder', () => {
  let seeder: FmpSourceRegistrySeeder;
  const findHandler = { main: jest.fn() };
  const createHandler = { main: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        FmpSourceRegistrySeeder,
        { provide: GapFinderFindSourceRegistryHandler, useValue: findHandler },
        { provide: GapFinderCreateSourceRegistryHandler, useValue: createHandler },
      ],
    }).compile();

    seeder = moduleRef.get(FmpSourceRegistrySeeder);
  });

  it('creates the fmp row (capabilities, isActive, health UNKNOWN) when it does not exist yet — includes "quotes" (add-gap-finder-historical-price)', async () => {
    findHandler.main.mockRejectedValue(new NotFoundException('not found'));
    createHandler.main.mockResolvedValue({});

    await seeder.onApplicationBootstrap();

    expect(findHandler.main).toHaveBeenCalledWith({ where: { code: { eq: 'fmp' } } });
    expect(createHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({
        id: expect.any(String),
        code: 'fmp',
        capabilities: ['fundamentals', 'estimates', 'peers', 'profile', 'quotes'],
        isActive: true,
        health: 'UNKNOWN',
      }),
    );
  });

  it('leaves an existing fmp row untouched (admin state like isActive=false is never clobbered)', async () => {
    findHandler.main.mockResolvedValue({ id: 'existing', code: 'fmp', isActive: false });

    await seeder.onApplicationBootstrap();

    expect(createHandler.main).not.toHaveBeenCalled();
  });

  it('never crashes boot: unexpected errors are logged and swallowed', async () => {
    findHandler.main.mockRejectedValue(new Error('db not ready'));

    await expect(seeder.onApplicationBootstrap()).resolves.toBeUndefined();
    expect(createHandler.main).not.toHaveBeenCalled();
  });
});

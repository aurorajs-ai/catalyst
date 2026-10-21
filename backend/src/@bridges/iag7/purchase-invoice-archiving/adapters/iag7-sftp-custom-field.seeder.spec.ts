import {
  IAG7_SFTP_CUSTOM_FIELD_DEFINITIONS,
  IAG7_SFTP_CUSTOM_FIELD_GROUP,
} from '@app/iag7/sftp/index.js';
import { TOOLS_CUSTOM_FIELD_SEEDER } from '@bridges/tools/custom-field/index.js';
import { Test } from '@nestjs/testing';
import { Iag7SftpCustomFieldSeeder } from './iag7-sftp-custom-field.seeder.js';

describe('Iag7SftpCustomFieldSeeder', () => {
  const seeder = { seedGroup: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    seeder.seedGroup.mockResolvedValue(true);
  });

  const build = async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        Iag7SftpCustomFieldSeeder,
        { provide: TOOLS_CUSTOM_FIELD_SEEDER, useValue: seeder },
      ],
    }).compile();

    return moduleRef.get(Iag7SftpCustomFieldSeeder);
  };

  it('seeds the SFTP group and its five definitions through the seeder port when the application boots', async () => {
    const seedOnBoot = await build();

    await seedOnBoot.onApplicationBootstrap();

    expect(seeder.seedGroup).toHaveBeenCalledTimes(1);
    expect(seeder.seedGroup).toHaveBeenCalledWith(
      IAG7_SFTP_CUSTOM_FIELD_GROUP,
      IAG7_SFTP_CUSTOM_FIELD_DEFINITIONS,
    );
    expect(IAG7_SFTP_CUSTOM_FIELD_DEFINITIONS).toHaveLength(5);
  });

  it('is fine when the group already exists: the port wrote nothing and says so', async () => {
    seeder.seedGroup.mockResolvedValue(false);
    const seedOnBoot = await build();

    await expect(seedOnBoot.onApplicationBootstrap()).resolves.toBeUndefined();
  });

  it('lets a failure of the seeding abort the boot: an archive without its fields cannot work', async () => {
    seeder.seedGroup.mockRejectedValue(new Error('database down'));
    const seedOnBoot = await build();

    await expect(seedOnBoot.onApplicationBootstrap()).rejects.toThrow('database down');
  });
});

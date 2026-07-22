import { TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR } from '@bridges/tools/custom-field-entity';
import { Test, TestingModule } from '@nestjs/testing';
import { IamTagCustomFieldEntitySeeder } from './iam-tag-custom-field-entity.seeder';

describe('IamTagCustomFieldEntitySeeder', () => {
  let seeder: IamTagCustomFieldEntitySeeder;
  let registrar: { register: jest.Mock };

  beforeEach(async () => {
    registrar = { register: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamTagCustomFieldEntitySeeder,
        { provide: TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR, useValue: registrar },
      ],
    }).compile();

    seeder = module.get(IamTagCustomFieldEntitySeeder);
  });

  it('registers IamTag with label "Tags" through the cross-BC port on boot', async () => {
    await seeder.onApplicationBootstrap();

    expect(registrar.register).toHaveBeenCalledTimes(1);
    expect(registrar.register).toHaveBeenCalledWith('IamTag', 'Tags');
  });

  it('does not throw and does not crash boot when the port rejects (non-fatal seeding)', async () => {
    registrar.register.mockRejectedValue(new Error('boom'));

    await expect(seeder.onApplicationBootstrap()).resolves.not.toThrow();
  });
});

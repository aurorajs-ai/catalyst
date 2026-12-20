import { IamDrizzleUserRepository } from '@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.js';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamDeleteUserByIdService } from './iam-delete-user-by-id.service.js';

const REQUESTED_ID = 'a1111111-a111-4111-8111-111111111111';
const OTHER_ID = 'b2222222-b222-4222-8222-222222222222';

describe('IamDeleteUserByIdService', () => {
  let service: IamDeleteUserByIdService;
  let repository: { findById: Mock; deleteById: Mock };

  beforeEach(async () => {
    repository = { findById: vi.fn(), deleteById: vi.fn().mockResolvedValue(undefined) };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamDeleteUserByIdService,
        { provide: IamDrizzleUserRepository, useValue: repository },
      ],
    }).compile();
    service = module.get(IamDeleteUserByIdService);
  });

  it('deletes the requested id after the scoped read finds the row', async () => {
    repository.findById.mockResolvedValue({ id: REQUESTED_ID });

    await service.main(REQUESTED_ID, { where: { id: { eq: REQUESTED_ID } } });

    expect(repository.deleteById).toHaveBeenCalledWith(REQUESTED_ID, expect.anything());
  });

  it('deletes the requested id even if the row read carries a different id', async () => {
    repository.findById.mockResolvedValue({ id: OTHER_ID });

    await service.main(REQUESTED_ID);

    expect(repository.deleteById).toHaveBeenCalledTimes(1);
    expect(repository.deleteById.mock.calls[0][0]).toBe(REQUESTED_ID);
  });

  it('deletes nothing when the scoped read finds no row', async () => {
    repository.findById.mockResolvedValue(null);

    await service.main(REQUESTED_ID);

    expect(repository.deleteById).not.toHaveBeenCalled();
  });
});

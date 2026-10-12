import { IamGetAccountsService } from '@app/iam/account/index.js';
import { Test } from '@nestjs/testing';
import { IamOperatorAccountReaderAdapter } from './iam-operator-account-reader.adapter.js';

describe('IamOperatorAccountReaderAdapter', () => {
  let adapter: IamOperatorAccountReaderAdapter;
  const getAccountsService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        IamOperatorAccountReaderAdapter,
        { provide: IamGetAccountsService, useValue: getAccountsService },
      ],
    }).compile();

    adapter = moduleRef.get(IamOperatorAccountReaderAdapter);
  });

  it('queries iam accounts filtered by role and eager-loads the user relation', async () => {
    getAccountsService.main.mockResolvedValue([]);

    await adapter.findByRoleId('role-uuid-1');

    expect(getAccountsService.main).toHaveBeenCalledWith({
      where: { roles: { id: { eq: 'role-uuid-1' } } },
      relations: { user: true },
    });
  });

  it('projects each account to the minimal ProductionPlanningOperatorAccount shape', async () => {
    getAccountsService.main.mockResolvedValue([
      {
        id: 'account-1',
        username: 'jdoe',
        email: 'jdoe@example.com',
        user: { name: 'John', surname: 'Doe' },
      },
      {
        id: 'account-2',
        username: 'asmith',
        email: null,
        user: null,
      },
    ]);

    const result = await adapter.findByRoleId('role-uuid-1');

    expect(result).toEqual([
      {
        id: 'account-1',
        username: 'jdoe',
        email: 'jdoe@example.com',
        name: 'John',
        surname: 'Doe',
      },
      { id: 'account-2', username: 'asmith', email: null, name: null, surname: null },
    ]);
  });

  it('returns an empty array when no account holds the role', async () => {
    getAccountsService.main.mockResolvedValue([]);

    const result = await adapter.findByRoleId('role-uuid-missing');

    expect(result).toEqual([]);
  });
});

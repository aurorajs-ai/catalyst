import { ToolsDrizzleTableViewRepository } from '@app/tools/table-view/infrastructure/drizzle/tools-drizzle-table-view.repository.js';
import { Test } from '@nestjs/testing';
import { ToolsTableViewAccountDeletedListener } from './tools-table-view-account-deleted.listener.js';

const ACCOUNT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';

describe('ToolsTableViewAccountDeletedListener', () => {
  let listener: ToolsTableViewAccountDeletedListener;
  const repository = { delete: vi.fn(), update: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    repository.delete.mockResolvedValue(undefined);
    repository.update.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsTableViewAccountDeletedListener,
        { provide: ToolsDrizzleTableViewRepository, useValue: repository },
      ],
    }).compile();

    listener = moduleRef.get(ToolsTableViewAccountDeletedListener);
  });

  it('deletes the non-shared views of the account, personal and default alike', async () => {
    await listener.main({ payload: { id: ACCOUNT_ID }, meta: {} });

    expect(repository.delete).toHaveBeenCalledOnce();
    expect(repository.delete).toHaveBeenCalledWith({
      queryStatement: {
        where: { and: [{ ownerAccountId: { eq: ACCOUNT_ID } }, { isShared: { eq: false } }] },
      },
    });
  });

  it('keeps the shared views of the account and clears their owner', async () => {
    await listener.main({ payload: { id: ACCOUNT_ID }, meta: {} });

    expect(repository.update).toHaveBeenCalledOnce();
    expect(repository.update).toHaveBeenCalledWith(
      { ownerAccountId: null },
      {
        queryStatement: {
          where: { and: [{ ownerAccountId: { eq: ACCOUNT_ID } }, { isShared: { eq: true } }] },
        },
      },
    );
  });

  it('scopes every statement to the deleted account, so no other account is touched', async () => {
    await listener.main({ payload: { id: ACCOUNT_ID }, meta: {} });

    const statements = [
      JSON.stringify(repository.delete.mock.calls[0][0]),
      JSON.stringify(repository.update.mock.calls[0][1]),
    ];

    for (const statement of statements) {
      expect(statement).toContain(`"ownerAccountId":{"eq":"${ACCOUNT_ID}"}`);
    }
  });

  it('never deletes a shared view, whatever the order of the two writes', async () => {
    await listener.main({ payload: { id: ACCOUNT_ID }, meta: {} });

    const deleted = repository.delete.mock.calls[0][0].queryStatement.where.and;

    expect(deleted).toContainEqual({ isShared: { eq: false } });
    expect(deleted).not.toContainEqual({ isShared: { eq: true } });
  });
});

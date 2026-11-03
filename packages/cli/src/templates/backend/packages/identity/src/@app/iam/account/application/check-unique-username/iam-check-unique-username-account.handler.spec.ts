/**
 * TDD spec for IamCheckUniqueUsernameAccountHandler.
 *
 * ITEM 1 (F3 security review, S1 MEDIUM): the handler builds a `where` clause against
 * IamGetAccountsService. QueryDslValidator's default-deny whitelist rejects a bare
 * Sequelize-style shorthand `{ username: 'x' }` — every comparison must be an operator object
 * (`{ eq: 'x' }`). Because getService is mocked below, that runtime failure is invisible
 * unless the exact `where` shape emitted by the handler is fed through the REAL validator.
 */
import { IamGetAccountsService } from '@app/iam/account/index.js';
import { QueryDslValidator } from '@aurorajs.dev/core-back';
import { Test, TestingModule } from '@nestjs/testing';
import { IamCheckUniqueUsernameAccountHandler } from './iam-check-unique-username-account.handler.js';

describe('IamCheckUniqueUsernameAccountHandler', () => {
  let handler: IamCheckUniqueUsernameAccountHandler;
  const getService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamCheckUniqueUsernameAccountHandler,
        { provide: IamGetAccountsService, useValue: getService },
      ],
    }).compile();

    handler = module.get(IamCheckUniqueUsernameAccountHandler);
  });

  it('builds a where clause the real QueryDslValidator accepts (ITEM 1)', async () => {
    getService.main.mockResolvedValue([]);

    await handler.main('ada');

    const [calledWith] = getService.main.mock.calls[0];
    expect(() => QueryDslValidator.validate(calledWith)).not.toThrow();
  });

  it('normalizes the username to lowercase before querying', async () => {
    getService.main.mockResolvedValue([]);

    await handler.main('Ada');

    expect(getService.main).toHaveBeenCalledWith(
      { where: { username: { eq: 'ada' } } },
      undefined,
      undefined,
    );
  });

  it('returns true when no account matches the username', async () => {
    getService.main.mockResolvedValue([]);

    const result = await handler.main('unique');

    expect(result).toBe(true);
  });

  it('returns false when an account matches and is not in the avoid list', async () => {
    getService.main.mockResolvedValue([{ username: 'taken' }]);

    const result = await handler.main('taken');

    expect(result).toBe(false);
  });

  it('returns true when the only match is the account being excluded (avoidUsernames)', async () => {
    getService.main.mockResolvedValue([{ username: 'self' }]);

    const result = await handler.main('self', ['self']);

    expect(result).toBe(true);
  });
});

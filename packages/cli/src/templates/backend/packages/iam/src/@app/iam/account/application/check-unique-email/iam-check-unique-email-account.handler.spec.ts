/**
 * TDD spec for IamCheckUniqueEmailAccountHandler.
 *
 * ITEM 1 (F3 security review, S1 MEDIUM): the handler builds a `where` clause against
 * IamGetAccountsService. QueryDslValidator's default-deny whitelist rejects a bare
 * Sequelize-style shorthand `{ email: 'x' }` — every comparison must be an operator object
 * (`{ eq: 'x' }`). Because getService is mocked below, that runtime failure is invisible
 * unless the exact `where` shape emitted by the handler is fed through the REAL validator.
 */
import { IamGetAccountsService } from '@app/iam/account/index.js';
import { QueryDslValidator } from '@aurorajs.dev/core-back';
import { Test, TestingModule } from '@nestjs/testing';
import { IamCheckUniqueEmailAccountHandler } from './iam-check-unique-email-account.handler.js';

describe('IamCheckUniqueEmailAccountHandler', () => {
  let handler: IamCheckUniqueEmailAccountHandler;
  const getService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamCheckUniqueEmailAccountHandler,
        { provide: IamGetAccountsService, useValue: getService },
      ],
    }).compile();

    handler = module.get(IamCheckUniqueEmailAccountHandler);
  });

  it('builds a where clause the real QueryDslValidator accepts (ITEM 1)', async () => {
    getService.main.mockResolvedValue([]);

    await handler.main('ada@aurora.dev');

    const [calledWith] = getService.main.mock.calls[0];
    expect(() => QueryDslValidator.validate(calledWith)).not.toThrow();
  });

  it('normalizes the email to lowercase before querying', async () => {
    getService.main.mockResolvedValue([]);

    await handler.main('Ada@Aurora.Dev');

    expect(getService.main).toHaveBeenCalledWith(
      { where: { email: { eq: 'ada@aurora.dev' } } },
      undefined,
      undefined,
    );
  });

  it('returns true when no account matches the email', async () => {
    getService.main.mockResolvedValue([]);

    const result = await handler.main('unique@aurora.dev');

    expect(result).toBe(true);
  });

  it('returns false when an account matches and is not in the avoid list', async () => {
    getService.main.mockResolvedValue([{ email: 'taken@aurora.dev' }]);

    const result = await handler.main('taken@aurora.dev');

    expect(result).toBe(false);
  });

  it('returns true when the only match is the account being excluded (avoidEmails)', async () => {
    getService.main.mockResolvedValue([{ email: 'self@aurora.dev' }]);

    const result = await handler.main('self@aurora.dev', ['self@aurora.dev']);

    expect(result).toBe(true);
  });
});

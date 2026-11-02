import { IamPaginateAccountsService } from '@app/iam/account/application/paginate/iam-paginate-accounts.service.js';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamPaginateAccountsHandler } from './iam-paginate-accounts.handler.js';

const AVATAR = 'data:image/webp;base64,UklGRg==';

describe('IamPaginateAccountsHandler', () => {
  let handler: IamPaginateAccountsHandler;
  let paginateService: { main: Mock };

  beforeEach(async () => {
    paginateService = { main: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamPaginateAccountsHandler,
        { provide: IamPaginateAccountsService, useValue: paginateService },
      ],
    }).compile();

    handler = module.get(IamPaginateAccountsHandler);
  });

  it('returns rows whose user has no avatar and keeps the other fields and the page counters', async () => {
    paginateService.main.mockResolvedValue({
      total: 2,
      count: 2,
      rows: [
        { id: 'a1', username: 'ada', user: { id: 'u1', name: 'Ada', avatar: AVATAR } },
        { id: 'a2', username: 'service', user: null },
      ],
    });

    const result = await handler.main({ relations: { user: true } });

    expect(result.total).toBe(2);
    expect(result.count).toBe(2);
    const rows = result.rows as {
      id: string;
      username: string;
      user: Record<string, unknown> | null;
    }[];
    expect(rows.map((row) => row.username)).toEqual(['ada', 'service']);
    expect(rows[0].user).toMatchObject({ id: 'u1', name: 'Ada' });
    expect('avatar' in (rows[0].user as object)).toBe(false);
    expect(rows[1].user).toBeNull();
  });
});

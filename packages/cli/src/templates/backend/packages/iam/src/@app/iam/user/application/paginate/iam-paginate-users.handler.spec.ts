import { IamPaginateUsersService } from '@app/iam/user/application/paginate/iam-paginate-users.service.js';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamPaginateUsersHandler } from './iam-paginate-users.handler.js';

const AVATAR = 'data:image/webp;base64,UklGRg==';

describe('IamPaginateUsersHandler', () => {
  let handler: IamPaginateUsersHandler;
  let paginateService: { main: Mock };

  beforeEach(async () => {
    paginateService = { main: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamPaginateUsersHandler,
        { provide: IamPaginateUsersService, useValue: paginateService },
      ],
    }).compile();

    handler = module.get(IamPaginateUsersHandler);
  });

  it('returns rows without avatar and keeps the other fields and the page counters', async () => {
    paginateService.main.mockResolvedValue({
      total: 2,
      count: 2,
      rows: [
        { id: 'u1', name: 'Ada', surname: 'Lovelace', avatar: AVATAR },
        { id: 'u2', name: 'Grace', surname: null, avatar: null },
      ],
    });

    const result = await handler.main({ limit: 2 });

    expect(result.total).toBe(2);
    expect(result.count).toBe(2);
    const rows = result.rows as Record<string, unknown>[];
    expect(rows.map((row) => row.id)).toEqual(['u1', 'u2']);
    expect(rows.map((row) => row.name)).toEqual(['Ada', 'Grace']);
    expect(rows.every((row) => !('avatar' in row))).toBe(true);
  });
});

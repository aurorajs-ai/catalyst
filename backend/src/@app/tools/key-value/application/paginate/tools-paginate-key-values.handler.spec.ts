import { ToolsKeyValueTypeEnum } from '@api/graphql.js';
import { ToolsPaginateKeyValuesService } from '@app/tools/key-value/application/paginate/tools-paginate-key-values.service.js';
import { Test } from '@nestjs/testing';
import { ToolsPaginateKeyValuesHandler } from './tools-paginate-key-values.handler.js';

const secret = { id: '1', key: 'a', type: ToolsKeyValueTypeEnum.SECRET, value: 'cipher' };
const plain = { id: '2', key: 'b', type: ToolsKeyValueTypeEnum.STRING, value: 'plain' };

describe('ToolsPaginateKeyValuesHandler — SECRET masking', () => {
  let handler: ToolsPaginateKeyValuesHandler;
  const service = { main: vi.fn() };

  beforeEach(async () => {
    service.main.mockReset();
    const module = await Test.createTestingModule({
      providers: [
        ToolsPaginateKeyValuesHandler,
        { provide: ToolsPaginateKeyValuesService, useValue: service },
      ],
    }).compile();
    handler = module.get(ToolsPaginateKeyValuesHandler);
  });

  it('masks only the SECRET rows of the page and keeps the counters', async () => {
    service.main.mockResolvedValue({ total: 2, count: 2, rows: [secret, plain] });

    const page = await handler.main();

    expect(page.total).toBe(2);
    expect(page.rows.map((r: { value: string }) => r.value)).toEqual([null, 'plain']);
  });
});

import { ToolsKeyValueTypeEnum } from '@api/graphql.js';
import { ToolsGetKeyValuesService } from '@app/tools/key-value/application/get/tools-get-key-values.service.js';
import { Test } from '@nestjs/testing';
import { ToolsGetKeyValuesHandler } from './tools-get-key-values.handler.js';

const secret = { id: '1', key: 'a', type: ToolsKeyValueTypeEnum.SECRET, value: 'cipher' };
const plain = { id: '2', key: 'b', type: ToolsKeyValueTypeEnum.STRING, value: 'plain' };

describe('ToolsGetKeyValuesHandler — SECRET masking', () => {
  let handler: ToolsGetKeyValuesHandler;
  const service = { main: vi.fn() };

  beforeEach(async () => {
    service.main.mockReset();
    const module = await Test.createTestingModule({
      providers: [
        ToolsGetKeyValuesHandler,
        { provide: ToolsGetKeyValuesService, useValue: service },
      ],
    }).compile();
    handler = module.get(ToolsGetKeyValuesHandler);
  });

  it('masks only the SECRET rows of the list', async () => {
    service.main.mockResolvedValue([secret, plain]);

    const rows = await handler.main();

    expect(rows.map((r) => r.value)).toEqual([null, 'plain']);
  });
});

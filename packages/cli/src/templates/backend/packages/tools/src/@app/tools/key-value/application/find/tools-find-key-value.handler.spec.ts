import { ToolsKeyValueTypeEnum } from '@api/graphql.js';
import { ToolsFindKeyValueService } from '@app/tools/key-value/application/find/tools-find-key-value.service.js';
import { Test } from '@nestjs/testing';
import { ToolsFindKeyValueHandler } from './tools-find-key-value.handler.js';

const secret = { id: '1', key: 'a', type: ToolsKeyValueTypeEnum.SECRET, value: 'cipher' };
const plain = { id: '2', key: 'b', type: ToolsKeyValueTypeEnum.STRING, value: 'plain' };

describe('ToolsFindKeyValueHandler — SECRET masking', () => {
  let handler: ToolsFindKeyValueHandler;
  const service = { main: vi.fn() };

  beforeEach(async () => {
    service.main.mockReset();
    const module = await Test.createTestingModule({
      providers: [
        ToolsFindKeyValueHandler,
        { provide: ToolsFindKeyValueService, useValue: service },
      ],
    }).compile();
    handler = module.get(ToolsFindKeyValueHandler);
  });

  it('returns a SECRET row with a null value and a plain row untouched', async () => {
    service.main.mockResolvedValueOnce(secret).mockResolvedValueOnce(plain);

    expect((await handler.main()).value).toBeNull();
    expect((await handler.main()).value).toBe('plain');
  });
});

import { ToolsKeyValueTypeEnum } from '@api/graphql.js';
import { ToolsFindKeyValueByIdService } from '@app/tools/key-value/application/find/tools-find-key-value-by-id.service.js';
import { Test } from '@nestjs/testing';
import { ToolsFindKeyValueByIdHandler } from './tools-find-key-value-by-id.handler.js';

const secret = { id: '1', key: 'a', type: ToolsKeyValueTypeEnum.SECRET, value: 'cipher' };
const plain = { id: '2', key: 'b', type: ToolsKeyValueTypeEnum.STRING, value: 'plain' };

describe('ToolsFindKeyValueByIdHandler — SECRET masking', () => {
  let handler: ToolsFindKeyValueByIdHandler;
  const service = { main: vi.fn() };

  beforeEach(async () => {
    service.main.mockReset();
    const module = await Test.createTestingModule({
      providers: [
        ToolsFindKeyValueByIdHandler,
        { provide: ToolsFindKeyValueByIdService, useValue: service },
      ],
    }).compile();
    handler = module.get(ToolsFindKeyValueByIdHandler);
  });

  it('returns a SECRET row with a null value and a plain row untouched', async () => {
    service.main.mockResolvedValueOnce(secret).mockResolvedValueOnce(plain);

    expect((await handler.main('1')).value).toBeNull();
    expect((await handler.main('2')).value).toBe('plain');
  });
});

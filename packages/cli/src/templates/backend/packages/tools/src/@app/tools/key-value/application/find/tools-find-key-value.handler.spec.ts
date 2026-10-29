import { ToolsKeyValueTypeEnum } from '@api/graphql.js';
import { ToolsFindKeyValueService } from '@app/tools/key-value/application/find/tools-find-key-value.service.js';
import { BadRequestException } from '@nestjs/common';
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

  it('rejects a secret-column aggregation without calling the service', async () => {
    const aggregation = { fields: [{ fn: 'max', field: 'value', as: 'x' }], groupBy: ['key'] };

    await expect(handler.main({ aggregation } as never)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(handler.main(undefined, { aggregation } as never)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(service.main).not.toHaveBeenCalled();
  });
});

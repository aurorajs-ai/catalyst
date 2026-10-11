import { ToolsCustomFieldDefinitionResolverService } from '@app/tools/custom-field-definition/shared/services/index.js';
import { Test } from '@nestjs/testing';
import { ToolsCustomFieldDefinitionReaderAdapter } from './tools-custom-field-definition-reader.adapter.js';

describe('ToolsCustomFieldDefinitionReaderAdapter', () => {
  const resolver = {
    resolveDefinition: vi.fn().mockResolvedValue({ id: 'definition' }),
    listRequiredDefinitions: vi.fn().mockResolvedValue([]),
    listActiveOptionIds: vi.fn().mockResolvedValue(['option']),
    listActiveDefinitions: vi.fn().mockResolvedValue([{ id: 'listed' }]),
    listActiveOptions: vi.fn().mockResolvedValue([{ id: 'option', code: 'A', labelI18n: null }]),
  };
  const repositoryOptions = { transaction: { name: 'caller-tx' } };
  let adapter: ToolsCustomFieldDefinitionReaderAdapter;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        ToolsCustomFieldDefinitionReaderAdapter,
        { provide: ToolsCustomFieldDefinitionResolverService, useValue: resolver },
      ],
    }).compile();
    adapter = module.get(ToolsCustomFieldDefinitionReaderAdapter);
  });

  it('delegates every port method to the resolver, repository options included', async () => {
    expect(await adapter.resolveDefinition('id', 'Entity', repositoryOptions)).toEqual({
      id: 'definition',
    });
    expect(await adapter.listActiveOptionIds('id', repositoryOptions)).toEqual(['option']);
    await adapter.listRequiredDefinitions('Entity', repositoryOptions);
    expect(await adapter.listActiveDefinitions('Entity', repositoryOptions)).toEqual([
      { id: 'listed' },
    ]);
    expect(await adapter.listActiveOptions('id', repositoryOptions)).toEqual([
      { id: 'option', code: 'A', labelI18n: null },
    ]);

    expect(resolver.resolveDefinition).toHaveBeenCalledWith('id', 'Entity', repositoryOptions);
    expect(resolver.listRequiredDefinitions).toHaveBeenCalledWith('Entity', repositoryOptions);
    expect(resolver.listActiveOptionIds).toHaveBeenCalledWith('id', repositoryOptions);
    expect(resolver.listActiveDefinitions).toHaveBeenCalledWith('Entity', repositoryOptions);
    expect(resolver.listActiveOptions).toHaveBeenCalledWith('id', repositoryOptions);
  });
});

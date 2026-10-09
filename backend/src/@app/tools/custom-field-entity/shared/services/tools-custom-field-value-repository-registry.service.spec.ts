import type { IToolsCustomFieldValueRepository } from '@bridges/tools/custom-field/index.js';
import { ToolsCustomFieldValueRepositoryRegistryService } from './tools-custom-field-value-repository-registry.service.js';

const valueRepository: IToolsCustomFieldValueRepository = {
  findByItemId: vi.fn(),
  upsert: vi.fn(),
  deleteByDefinitionId: vi.fn(),
};

describe('ToolsCustomFieldValueRepositoryRegistryService', () => {
  it('returns the value repository registered for the entityType', () => {
    const registry = new ToolsCustomFieldValueRepositoryRegistryService();

    registry.register('FixtureCustomFieldChild', valueRepository);

    expect(registry.valueRepositoryFor('FixtureCustomFieldChild')).toBe(valueRepository);
  });

  it('rejects an entityType that never registered a value repository — no silent no-op', () => {
    const registry = new ToolsCustomFieldValueRepositoryRegistryService();
    registry.register('FixtureCustomFieldChild', valueRepository);

    expect(() => registry.valueRepositoryFor('NeverRegistered')).toThrow(/NeverRegistered/);
  });
});

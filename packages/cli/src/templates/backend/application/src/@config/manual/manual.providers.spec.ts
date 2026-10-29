import { ManualSearchEngine } from '@aurora/modules/manual/domain/index.js';
import { ManualOramaSearchEngine } from '@aurora/modules/manual/orama/index.js';
import type { ClassProvider, Provider } from '@nestjs/common';
import { manualProviderBindings } from './manual.providers.js';

const isClassProvider = (provider: Provider): provider is ClassProvider =>
  typeof provider === 'object' && 'useClass' in provider;

describe('manualProviderBindings', () => {
  it('binds the search engine port to the Orama adapter', () => {
    const binding = manualProviderBindings.find(
      (provider) => isClassProvider(provider) && provider.provide === ManualSearchEngine,
    );

    expect(binding && isClassProvider(binding) && binding.useClass).toBe(ManualOramaSearchEngine);
  });
});

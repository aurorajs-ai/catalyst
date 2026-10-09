/**
 * In-memory map from a custom-field `entityType` to the value repository its module registered
 * at boot (through `IToolsCustomFieldEntityRegistrar.register`). It is the only way `tools`
 * reaches a consumer's satellite table; the value store dispatches through it. Boot providers run
 * before the app serves any request, so the map is complete by the first write.
 */
import type { IToolsCustomFieldValueRepository } from '@bridges/tools/custom-field/index.js';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsCustomFieldValueRepositoryRegistryService {
  private readonly valueRepositories = new Map<string, IToolsCustomFieldValueRepository>();

  register(entityType: string, valueRepository: IToolsCustomFieldValueRepository): void {
    this.valueRepositories.set(entityType, valueRepository);
  }

  /** Throws when `entityType` never registered one, so a write never silently goes nowhere. */
  valueRepositoryFor(entityType: string): IToolsCustomFieldValueRepository {
    const valueRepository = this.valueRepositories.get(entityType);
    if (!valueRepository) {
      throw new Error(
        `No custom-field value repository registered for entityType "${entityType}" — only a module generated with hasCustomFields registers one at boot`,
      );
    }
    return valueRepository;
  }
}

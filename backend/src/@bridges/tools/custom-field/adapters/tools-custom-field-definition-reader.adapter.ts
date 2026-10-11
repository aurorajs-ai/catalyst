/**
 * Supplier-side adapter for the open-host `IToolsCustomFieldDefinitionReader` port. Pure
 * pass-through: the resolution rules (fail-closed lifecycle and array-contains association
 * checks) live in `ToolsCustomFieldDefinitionResolverService`, like `ToolsKeyValueConfigAdapter`
 * delegates to `ToolsKeyValueConfigService`.
 *
 * Zero-leak variant: registered and exported in `ToolsModule`; `BridgesModule` maps
 * `TOOLS_CUSTOM_FIELD_DEFINITION_READER` to it with `useExisting`.
 */
import { ToolsCustomFieldDefinitionResolverService } from '@app/tools/custom-field-definition/shared/services/index.js';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import type {
  IToolsCustomFieldDefinitionReader,
  ToolsCustomFieldDefinitionSnapshot,
  ToolsCustomFieldOptionSnapshot,
} from '../ports/index.js';

@Injectable()
export class ToolsCustomFieldDefinitionReaderAdapter implements IToolsCustomFieldDefinitionReader {
  constructor(private readonly resolver: ToolsCustomFieldDefinitionResolverService) {}

  resolveDefinition(
    definitionId: string,
    entityType: string,
    repositoryOptions?: RepositoryOptions,
  ): Promise<ToolsCustomFieldDefinitionSnapshot> {
    return this.resolver.resolveDefinition(definitionId, entityType, repositoryOptions);
  }

  listRequiredDefinitions(
    entityType: string,
    repositoryOptions?: RepositoryOptions,
  ): Promise<ToolsCustomFieldDefinitionSnapshot[]> {
    return this.resolver.listRequiredDefinitions(entityType, repositoryOptions);
  }

  listActiveOptionIds(
    definitionId: string,
    repositoryOptions?: RepositoryOptions,
  ): Promise<string[]> {
    return this.resolver.listActiveOptionIds(definitionId, repositoryOptions);
  }

  listActiveDefinitions(
    entityType: string,
    repositoryOptions?: RepositoryOptions,
  ): Promise<ToolsCustomFieldDefinitionSnapshot[]> {
    return this.resolver.listActiveDefinitions(entityType, repositoryOptions);
  }

  listActiveOptions(
    definitionId: string,
    repositoryOptions?: RepositoryOptions,
  ): Promise<ToolsCustomFieldOptionSnapshot[]> {
    return this.resolver.listActiveOptions(definitionId, repositoryOptions);
  }
}

import { ToolsAgentRegistryService } from '@app/tools/agent/shared/services/index.js';
import { Injectable } from '@nestjs/common';
import type {
  IToolsAgentRegistrar,
  ToolsAgentDefinition,
  ToolsAgentRegistrationOptions,
} from '../ports/index.js';

@Injectable()
export class ToolsAgentRegistrarAdapter implements IToolsAgentRegistrar {
  constructor(private readonly registry: ToolsAgentRegistryService) {}

  register<TInput, TOutput>(
    definition: ToolsAgentDefinition<TInput, TOutput>,
    options?: ToolsAgentRegistrationOptions<TInput, TOutput>,
  ): void {
    this.registry.register(definition, options);
  }
}

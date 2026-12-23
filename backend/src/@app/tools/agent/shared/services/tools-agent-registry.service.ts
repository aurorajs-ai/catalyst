import type { ToolsAgentDefinition, ToolsAgentRegistration } from '@bridges/tools/agent/index.js';
import { Injectable } from '@nestjs/common';

/** The agents the code of this installation declares, with their optional functions. */
@Injectable()
export class ToolsAgentRegistryService {
  private readonly agents = new Map<string, ToolsAgentRegistration>();

  register(
    definition: ToolsAgentDefinition<unknown, unknown>,
    options: Omit<ToolsAgentRegistration, 'definition'> = {},
  ): void {
    const { boundedContext, code, major } = definition;
    const key = `${boundedContext}/${code}@${major}`;

    if (this.agents.has(key)) {
      throw new Error(`The agent ${boundedContext}/${code} registers major ${major} twice`);
    }
    this.agents.set(key, { definition, ...options });
  }

  find(boundedContext: string, code: string, major: number): ToolsAgentRegistration | undefined {
    return this.agents.get(`${boundedContext}/${code}@${major}`);
  }

  registrations(): ToolsAgentRegistration[] {
    return [...this.agents.values()];
  }
}

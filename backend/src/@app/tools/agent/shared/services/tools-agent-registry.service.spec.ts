import type { ToolsAgentDefinition } from '@bridges/tools/agent/index.js';
import { ToolsAgentRegistryService } from './tools-agent-registry.service.js';

const definition = (major: number) =>
  ({ code: 'ticket-triage', boundedContext: 'support', major }) as ToolsAgentDefinition<
    unknown,
    unknown
  >;

describe('ToolsAgentRegistryService', () => {
  it('keeps the functions of each agent and major', () => {
    const registry = new ToolsAgentRegistryService();
    const prepareInput = async () => ({});
    registry.register(definition(1), { prepareInput });
    registry.register(definition(2));

    expect(registry.find('support', 'ticket-triage', 1)?.prepareInput).toBe(prepareInput);
    expect(registry.find('support', 'ticket-triage', 2)?.prepareInput).toBeUndefined();
    expect(registry.find('support', 'ticket-triage', 3)).toBeUndefined();
    expect(registry.registrations().map((r) => r.definition.major)).toEqual([1, 2]);
  });

  it('refuses the same agent and major twice', () => {
    const registry = new ToolsAgentRegistryService();
    registry.register(definition(1));

    expect(() => registry.register(definition(1))).toThrow('support/ticket-triage');
  });
});

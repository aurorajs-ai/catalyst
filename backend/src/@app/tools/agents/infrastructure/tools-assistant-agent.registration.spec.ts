import { toolsCheckAgentInput } from '@app/tools/agent/shared/functions/tools-check-agent-input.function.js';
import { TOOLS_ASSISTANT_AGENT } from '@app/tools/agents/assistant.agent.js';
import { ManualCatalogSectionReader } from '@aurora/modules/manual/application/index.js';
import { ToolsAssistantAgentRegistration } from './tools-assistant-agent.registration.js';

const section = (id: string, title: string, permission: string, route: string) => ({
  id,
  chapterId: `chapter-${id}`,
  title,
  route,
  permission,
  navPath: ['Sales'],
  html: '',
  text: `text of ${id}`,
  actions: [{ id: `open-${id}`, route, kind: 'open', label: 'Open', permission, prefill: [] }],
  links: [],
});

const catalog = {
  get: () => ({
    index: [
      { id: 'chapter-orders', title: 'Orders', route: '/sales/order', sectionIds: ['orders'] },
    ],
    sections: [section('orders', 'Orders', 'sales.order.get', '/sales/order')],
  }),
};

describe('ToolsAssistantAgentRegistration', () => {
  const registry = { register: vi.fn() };
  const search = { main: vi.fn() };

  const prepareInput = () => {
    new ToolsAssistantAgentRegistration(
      registry as never,
      search as never,
      new ManualCatalogSectionReader(catalog as never),
    ).onModuleInit();

    return registry.register.mock.calls[0]![1].prepareInput as (data: unknown) => Promise<any>;
  };

  beforeEach(() => {
    search.main.mockReset().mockResolvedValue([{ id: 'orders' }]);
    registry.register.mockReset();
  });

  it('declares the assistant agent', () => {
    prepareInput();

    expect(registry.register).toHaveBeenCalledWith(TOOLS_ASSISTANT_AGENT, {
      prepareInput: expect.any(Function),
    });
  });

  it('builds the input of a typed question from the manual, with no account', async () => {
    const input = await prepareInput()({
      question: 'How do I create one?',
      lang: 'es',
      route: '/sales/order',
      group: 'ignored',
    });

    expect(search.main).toHaveBeenCalledWith({
      lang: 'es',
      query: 'How do I create one?',
      permissions: ['sales.order.get'],
      isFailureLogged: false,
      route: '/sales/order',
    });
    expect(input).toMatchObject({
      question: 'How do I create one?',
      lang: 'es',
      channel: 'text',
      sections: [{ id: 'orders', screen: 'Orders', text: 'text of orders' }],
      actions: [{ id: 'open-orders', kind: 'open' }],
      openScreen: { route: '/sales/order', title: 'Orders' },
      form: null,
      screen: null,
      previousTurns: [],
    });
    expect(() => toolsCheckAgentInput(input, TOOLS_ASSISTANT_AGENT.input as never)).not.toThrow();
  });
});

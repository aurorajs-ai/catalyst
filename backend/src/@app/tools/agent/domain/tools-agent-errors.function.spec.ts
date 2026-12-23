import {
  toolsAgentActivationRegression,
  toolsAgentCaseInvalid,
  toolsAgentVersionExists,
} from './tools-agent-errors.function.js';

describe('tools agent errors', () => {
  it('sends the values of the message as `params`, which the translator of the frontend reads', () => {
    expect(toolsAgentVersionExists('2.4').getResponse()).toMatchObject({
      translation: 'tools.error.agentVersionExists',
      params: { version: '2.4' },
    });
    expect(toolsAgentCaseInvalid('case 1 "intro"', 'no such field').getResponse()).toMatchObject({
      translation: 'tools.error.agentCaseInvalid',
      params: { name: 'case 1 "intro"', detail: 'no such field' },
    });
    expect(toolsAgentActivationRegression(['cif', 'total']).getResponse()).toMatchObject({
      params: { fields: 'cif, total' },
      fields: ['cif', 'total'],
    });
  });
});

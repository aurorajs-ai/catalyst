import { toolsToAssistantAgentInput } from './tools-to-assistant-agent-input.function.js';

const input = {
  question: 'q',
  lang: 'en',
  channel: 'text' as const,
  sections: [],
  actions: [],
  form: {
    formId: 'iam.account',
    mode: 'edit',
    fields: [
      {
        name: 'password',
        label: 'Password',
        kind: 'password',
        options: [{ value: 'LEAKED-OPTION', label: 'Leaked option' }],
        value: 'LEAKED-VALUE',
        isMasked: true,
        isDisabled: false,
        isRequired: true,
        isEmpty: false,
        errors: ['LEAKED-ERROR'],
        extra: 'LEAKED-EXTRA',
      },
    ],
  },
  screen: null,
  openScreen: null,
  previousTurns: [],
};

describe('toolsToAssistantAgentInput', () => {
  // A version can edit its template, so what a masked field holds must not enter the input at all.
  it('keeps the value, the options, the errors and the undeclared keys of a masked field out', () => {
    expect(JSON.stringify(toolsToAssistantAgentInput(input))).not.toContain('LEAKED');
  });
});

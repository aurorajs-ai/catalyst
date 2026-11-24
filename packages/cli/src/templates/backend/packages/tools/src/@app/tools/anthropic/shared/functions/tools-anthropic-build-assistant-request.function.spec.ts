import type { ToolsAssistantModelInput } from '@app/tools/assistant-usage/domain/index.js';
import {
  TOOLS_ASSISTANT_ANSWER_JSON_SCHEMA,
  toolsAssistantBuildModelMessages,
} from '@app/tools/assistant-usage/shared/index.js';
import { toolsAnthropicBuildAssistantRequest } from './tools-anthropic-build-assistant-request.function.js';

const input: ToolsAssistantModelInput = {
  question: 'How do I create an invoice?',
  lang: 'es',
  channel: 'text',
  sections: [],
  actions: [],
  form: null,
  screen: null,
  openScreen: null,
  previousTurns: [{ question: 'Earlier?', answer: 'Earlier answer.' }],
};

describe('toolsAnthropicBuildAssistantRequest', () => {
  const request = toolsAnthropicBuildAssistantRequest(input, 'model-x');

  it('adds only the model, the token limit and the structured output', () => {
    expect(request).toEqual({
      model: 'model-x',
      max_tokens: 2000,
      system: expect.any(String),
      messages: expect.any(Array),
      output_config: {
        format: { type: 'json_schema', schema: TOOLS_ASSISTANT_ANSWER_JSON_SCHEMA },
        effort: 'low',
      },
    });
  });

  it('takes the system prompt and the messages from the neutral builder', () => {
    const { system, messages } = toolsAssistantBuildModelMessages(input);

    expect(request.system).toBe(system);
    expect(request.messages).toEqual(messages);
  });
});

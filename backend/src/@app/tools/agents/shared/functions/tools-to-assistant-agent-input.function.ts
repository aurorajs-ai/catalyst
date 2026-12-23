import type { ToolsAssistantModelInput } from '@app/tools/assistant-usage/domain/index.js';
import type { ToolsAssistantAgentInput } from '../../assistant.agent.js';

/**
 * The input of the assistant agent for a question. It copies field by field, because the agent
 * refuses an undeclared key and the form snapshot comes from the client.
 *
 * @rule BR-TOOLS-ASSISTANT-USAGE-006
 */
export function toolsToAssistantAgentInput(
  input: ToolsAssistantModelInput,
): ToolsAssistantAgentInput {
  const { question, lang, channel, sections, actions, screen, openScreen } = input;

  return {
    question,
    lang,
    channel,
    previousTurns: input.previousTurns.flatMap((turn) => [
      { role: 'user' as const, content: turn.question },
      { role: 'assistant' as const, content: turn.answer },
    ]),
    openScreen,
    sections,
    actions,
    form: input.form && {
      formId: input.form.formId,
      mode: input.form.mode,
      // A version of the agent can edit its template, so a masked value never enters the input.
      fields: input.form.fields.map((field) => ({
        name: field.name,
        label: field.label,
        kind: field.kind,
        isRequired: field.isRequired,
        isEmpty: field.isEmpty,
        isDisabled: field.isDisabled,
        isMasked: field.isMasked,
        ...(field.isMasked || field.isEmpty
          ? {}
          : { valueJson: String(JSON.stringify(field.value)) }),
        options: field.isMasked ? [] : field.options.map(({ value, label }) => ({ value, label })),
        errors: field.isMasked ? [] : field.errors,
      })),
    },
    screen,
  };
}

import { toolsCheckAgentInput } from './tools-check-agent-input.function.js';
import type { ToolsAgentInputFields } from './tools-check-agent-template.function.js';

const fields: ToolsAgentInputFields = {
  subject: { type: 'text' },
  priority: { type: 'text', enum: ['LOW', 'HIGH'], required: false },
  openedOn: { type: 'date', nullable: true },
  hours: { type: 'number', required: false },
  isUrgent: { type: 'boolean', required: false },
  header: { type: 'object', required: false, fields: { total: { type: 'number' } } },
  labels: {
    type: 'list',
    required: false,
    items: { type: 'object', fields: { code: { type: 'text' } } },
  },
  file: { type: 'document', required: false },
  turns: { type: 'conversation', required: false },
};

const base = { subject: 'secret-value', openedOn: null };

describe('toolsCheckAgentInput', () => {
  it('accepts an input that follows the definition', () => {
    expect(() =>
      toolsCheckAgentInput(
        {
          ...base,
          priority: 'LOW',
          hours: 1.5,
          isUrgent: false,
          header: { total: 3 },
          labels: [{ code: 'a' }],
          file: { mediaType: 'application/pdf', content: Buffer.from('x') },
          turns: [{ role: 'user', content: 'hi' }],
        },
        fields,
      ),
    ).not.toThrow();
    expect(() => toolsCheckAgentInput({ ...base, priority: undefined }, fields)).not.toThrow();
  });

  it.each([
    ['subject', { openedOn: null }],
    ['subject', { subject: null, openedOn: null }],
    ['subject', { subject: 3, openedOn: null }],
    ['openedOn', { subject: 'a', openedOn: '2026-02-30' }],
    ['openedOn', { subject: 'a', openedOn: '31/01/2026' }],
    ['priority', { ...base, priority: 'secret-value' }],
    ['hours', { ...base, hours: Number.NaN }],
    ['isUrgent', { ...base, isUrgent: 'true' }],
    ['header.total', { ...base, header: { total: 'secret-value' } }],
    ['labels[1].code', { ...base, labels: [{ code: 'a' }, {}] }],
    ['labels', { ...base, labels: 'secret-value' }],
    ['file', { ...base, file: { mediaType: 'application/pdf', content: 'secret-value' } }],
    ['turns', { ...base, turns: [{ role: 'system', content: 'secret-value' }] }],
    ['header.extra', { ...base, header: { total: 1, extra: 'secret-value' } }],
  ])('names the path %s and never a value', (path, input) => {
    let message = '';
    try {
      toolsCheckAgentInput(input, fields);
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).toContain(`"${path}"`);
    expect(message).not.toContain('secret-value');
  });
});

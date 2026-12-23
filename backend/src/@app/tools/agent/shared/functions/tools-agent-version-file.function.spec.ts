import {
  TOOLS_AGENT_VERSION_FILE_MAX_BYTES,
  toolsParseAgentVersionFile,
  toolsSerializeAgentVersionFile,
  type ToolsAgentVersionFile,
} from './tools-agent-version-file.function.js';

const file: ToolsAgentVersionFile = {
  code: 'ticket-triage',
  boundedContext: 'support',
  major: 1,
  minor: 10,
  shapeHash: 'a'.repeat(64),
  content: {
    provider: 'anthropic',
    model: 'claude-sonnet-5-5',
    effort: 'low',
    maxTokens: 2000,
    systemPrompt: 'Line one\n  indented\n\ntrailing newlines\n\n\n',
    messageTemplate: '{{subject}} \t\r\nkey: value # not a comment\n- {{body}}',
    descriptions: { category: 'null', 'matches[].value': ' leading and trailing ' },
  },
};

const parseError = (content: string): string => {
  try {
    toolsParseAgentVersionFile(content);
  } catch (error) {
    return (error as Error).message;
  }
  throw new Error('the file was accepted');
};

describe('agent version file', () => {
  it('round-trips exactly, version 1.10 included', () => {
    expect(toolsParseAgentVersionFile(toolsSerializeAgentVersionFile(file))).toEqual(file);
  });

  it('round-trips a prompt that ends in one newline or in none', () => {
    for (const systemPrompt of ['one\ntwo', 'one\ntwo\n', '  starts indented\nand goes on\n']) {
      const source = { ...file, content: { ...file.content, systemPrompt } };

      expect(toolsParseAgentVersionFile(toolsSerializeAgentVersionFile(source))).toEqual(source);
    }
  });

  const source = toolsSerializeAgentVersionFile(file);

  it.each([
    ['an oversized file', 'a'.repeat(TOOLS_AGENT_VERSION_FILE_MAX_BYTES + 1), 'larger than'],
    ['an unknown key', `${source}extra: 1\n`, 'unknown key "extra"'],
    [
      'an unknown key of the content',
      source.replace('  provider:', '  secret: x\n  provider:'),
      'unknown key "content.secret"',
    ],
    ['a missing key', source.replace(/^shapeHash:.*\n/m, ''), '"shapeHash"'],
    ['a version written as a number', source.replace('"1.10"', '1.10'), '"version"'],
    ['a custom tag', source.replace('code: ', 'code: !mine '), 'line'],
    ['an alias', source.replace('code: ', 'code: &a ').replace('support', '*a'), 'alias'],
    ['a text where a number goes', source.replace('2000', '"2000"'), '"content.maxTokens"'],
    ['broken YAML', 'code: [', 'line 1'],
    ['a list instead of a map', '- a\n', 'map'],
  ])('refuses %s', (_name, content, expected) => {
    expect(parseError(content)).toContain(expected);
  });

  it('never repeats the content of the file in an error', () => {
    const broken = `${source}oops: [secret-prompt-text\n`;

    expect(parseError(broken)).not.toContain('secret-prompt-text');
  });
});

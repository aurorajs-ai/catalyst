import { toolsParseAgentCaseFile } from './tools-parse-agent-case-file.function.js';

const header = 'code: triage\nboundedContext: e2e\nmajor: 1\n';

describe('toolsParseAgentCaseFile', () => {
  it('reads the cases, with an input or with starting data', () => {
    const file = toolsParseAgentCaseFile(
      `${header}cases:\n  - name: a\n    input: { subject: S }\n    expectedValues: { total: 1 }\n  - name: b\n    startingData: { q: why }\n    expectedValues: {}\n`,
    );

    expect(file).toEqual({
      code: 'triage',
      boundedContext: 'e2e',
      major: 1,
      cases: [
        { name: 'a', input: { subject: 'S' }, expectedValues: { total: 1 } },
        { name: 'b', startingData: { q: 'why' }, expectedValues: {} },
      ],
    });
  });

  it.each([
    ['no case', `${header}cases: []\n`, 'cases'],
    ['a major that is not a number', 'code: a\nboundedContext: b\nmajor: x\ncases: []\n', 'major'],
    ['an unknown key', `${header}cases:\n  - name: a\n    expect: {}\n`, '"cases[1].expect"'],
    ['a case without name', `${header}cases:\n  - expectedValues: {}\n`, '"cases[1].name"'],
    ['a custom tag', `${header}cases: !secret x\n`, 'YAML'],
  ])('refuses %s', (_name, source, message) => {
    expect(() => toolsParseAgentCaseFile(source)).toThrow(message);
  });
});

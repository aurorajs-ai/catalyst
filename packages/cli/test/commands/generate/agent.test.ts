import { runCommand } from '@oclif/test';
import { expect } from 'chai';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Project, ts } from 'ts-morph';

const AGENT = `
code: ledger-reader
major: 2
input:
  document: { type: document }
  note: { type: text, required: false, stored: false }
  scope: { type: text, enum: [ALL, SOME] }
  history: { type: conversation }
  rows:
    type: list
    items:
      type: object
      fields:
        since: { type: date, nullable: true }
        count: { type: number }
        flag: { type: boolean }
output:
  header:
    type: object
    fields:
      total: { type: number, nullable: true, compare: number, tolerance: 0.01, description: "The total, with ' and \\" quotes" }
      kind: { type: text, enum: [A, B], compare: exact }
  lines:
    type: list
    key: [code]
    items:
      type: object
      fields:
        code: { type: integer, compare: exact }
        value:
          anyOf:
            - { type: text }
            - { type: list, items: { type: text } }
            - { type: 'null' }
          compare: exact
  tags: { type: list, items: { type: text, nullable: true }, compare: containsAll }
  supplier:
    type: object
    nullable: true
    fields:
      name: { type: text, compare: text }
content:
  provider: anthropic
  model: some-model
  effort: low
  maxTokens: 100
  systemPrompt: |
    You read ledgers.
    Answer in JSON.
  messageTemplate: '{{#each rows}}{{count}}{{/each}} {{scope}}'
`;

const FILE = 'backend/src/@app/iam/agents/ledger-reader.agent.ts';
const BARREL = 'backend/src/@app/iam/agents/index.ts';
const LOCK = 'blueprint/iam/.locks/back/ledger-reader.agent.lock.json';
const COMMAND = 'generate back agent --name=iam/ledger-reader';

describe('generate back agent', () => {
  let cwd: string;
  let previousCwd: string;

  const at = (file: string) => path.join(cwd, file);
  const read = (file: string) => readFileSync(at(file), 'utf8');
  const writeAgent = (source: string, code = 'ledger-reader') => {
    mkdirSync(at('blueprint/iam/agents'), { recursive: true });
    writeFileSync(at(`blueprint/iam/agents/${code}.agent`), source, 'utf8');
  };
  const generate = async (command = COMMAND) => {
    const result = await runCommand(command);
    if (result.error) throw result.error;
    return result;
  };

  beforeEach(() => {
    cwd = mkdtempSync(path.join(tmpdir(), 'generate-agent-'));
    previousCwd = process.cwd();
    process.chdir(cwd);
    writeAgent(AGENT);
  });

  afterEach(() => {
    process.chdir(previousCwd);
    rmSync(cwd, { force: true, recursive: true });
  });

  it('emits the types, the definition, the barrel and the lock', async () => {
    const { stdout } = await generate();

    const source = read(FILE);
    expect(source).to.contain('@aurora-catalyst-generated');
    expect(source).to.contain(
      '@source blueprint/iam/agents/ledger-reader.agent',
    );
    expect(source).to.contain('export interface IamLedgerReaderAgentInput {');
    expect(source).to.contain('export interface IamLedgerReaderAgentOutput {');
    expect(read(BARREL)).to.contain(
      "export * from './ledger-reader.agent.js';",
    );
    expect(
      JSON.parse(read(LOCK)).files.map((entry: { path: string }) => entry.path),
    ).to.deep.equal([FILE]);
    expect(stdout).to.not.contain('GraphQL');
  });

  it('emits the values the backend registers', async () => {
    await generate();

    const module = await import(pathToFileURL(at(FILE)).href);
    const definition = module.IAM_LEDGER_READER_AGENT;

    expect(definition).to.include({
      boundedContext: 'iam',
      code: 'ledger-reader',
      major: 2,
    });
    expect(definition.shapeHash).to.match(/^[\da-f]{64}$/);
    expect(definition.input.note).to.deep.equal({
      required: false,
      stored: false,
      type: 'text',
    });
    expect(
      Object.keys(JSON.parse(definition.outputSchema).properties),
    ).to.deep.equal(['header', 'lines', 'tags', 'supplier']);
    expect(definition.comparators.listKeys).to.deep.equal({ lines: ['code'] });
    expect(definition.comparators.fields['header.total']).to.deep.equal({
      compare: 'number',
      tolerance: 0.01,
    });
    expect(definition.notStored).to.deep.equal({ input: ['note'], output: [] });
    expect(definition.content).to.include({
      maxTokens: 100,
      systemPrompt: 'You read ledgers.\nAnswer in JSON.\n',
    });
    expect(definition.content.descriptions).to.deep.equal({
      'header.total': 'The total, with \' and " quotes',
    });
  });

  it('emits code that types the input and the output', async () => {
    await generate();

    const diagnostics = typecheck(
      at(FILE),
      `
import { IAM_LEDGER_READER_AGENT, type IamLedgerReaderAgentOutput } from './ledger-reader.agent.js';
import type { ToolsAgentDefinition } from '@bridges/tools/agent/index.js';

declare function run<I, O>(definition: ToolsAgentDefinition<I, O>, input: I): O;

const output = run(IAM_LEDGER_READER_AGENT, {
  document: { mediaType: 'application/pdf', content: Buffer.from('') },
  scope: 'ALL',
  history: [{ role: 'user', content: 'hello' }],
  rows: [{ since: null, count: 1, flag: true }],
});
export const total: number | null = output.header.total;
export const kind: 'A' | 'B' = output.header.kind;
export const value: string | string[] | null = output.lines[0].value;
export const tags: (string | null)[] = output.tags;
export const name: string | undefined = output.supplier?.name;
export const wrongType: string = output.header.total;
run(IAM_LEDGER_READER_AGENT, { scope: 'NONE' });
export type Output = IamLedgerReaderAgentOutput;
`,
    );

    const lines = diagnostics.map((diagnostic) => diagnostic.split(':')[0]);
    expect(diagnostics.join('\n')).to.contain(
      "Type 'number | null' is not assignable to type 'string'",
    );
    expect(lines, diagnostics.join('\n')).to.deep.equal([
      'consumer.ts(17)',
      'consumer.ts(18)',
    ]);
  });

  it('adds each agent once to the barrel', async () => {
    writeAgent(AGENT.replace('code: ledger-reader', 'code: other'), 'other');
    await generate();
    await generate();
    await generate('generate back agent --name=iam/other');

    expect(read(BARREL).match(/export \*/g)).to.have.length(2);
  });

  it('leaves an existing file alone without --force', async () => {
    await generate();
    writeAgent(AGENT.replace('major: 2', 'major: 3'));
    await generate();

    expect(read(FILE)).to.match(/"?major"?: 2/);
  });

  it('updates an unmodified file with --force, also after a run without it', async () => {
    await generate();
    writeAgent(AGENT.replace('major: 2', 'major: 3'));
    await generate();
    await generate(`${COMMAND} --force`);

    expect(read(FILE)).to.match(/"?major"?: 3/);
    expect(
      existsSync(at(FILE.replace('.agent.ts', '.agent.origin.ts'))),
    ).to.equal(false);
  });

  it('keeps a hand edit and writes an .origin file', async () => {
    await generate();
    writeFileSync(at(FILE), `${read(FILE)}\n// mine\n`, 'utf8');
    const { stdout } = await generate(`${COMMAND} --force --no-review`);

    expect(read(FILE)).to.contain('// mine');
    expect(read(FILE.replace('.agent.ts', '.agent.origin.ts'))).to.match(
      /"?major"?: 2/,
    );
    expect(stdout).to.contain('1 origin file pending review');
  });

  it('reports every problem with the file and writes nothing', async () => {
    writeAgent(
      AGENT.replace('major: 2', 'major: 0').replace('{{scope}}', '{{nope}}'),
    );

    const { error } = await runCommand(COMMAND);

    expect(error?.message).to.contain(
      'blueprint/iam/agents/ledger-reader.agent',
    );
    expect(error?.message)
      .to.contain('major:')
      .and.contain('unknown field "nope"');
    expect(existsSync(at('backend'))).to.equal(false);
    expect(existsSync(at('blueprint/iam/.locks'))).to.equal(false);
  });

  const refused: [string, string, string][] = [
    [
      'a missing file',
      'generate back agent --name=iam/ghost',
      'Agent file not found',
    ],
    [
      'a name without bounded context',
      'generate back agent --name=ghost',
      'bounded-context/agent',
    ],
    [
      'the front scope',
      'generate front agent --name=iam/ledger-reader',
      'generate back agent',
    ],
  ];

  for (const [name, command, expected] of refused) {
    it(`refuses ${name}`, async () => {
      const { error } = await runCommand(command);

      expect(error?.message).to.contain(expected);
      expect(existsSync(at('backend'))).to.equal(false);
      expect(existsSync(at('frontend'))).to.equal(false);
    });
  }
});

describe('the example of the .agent format reference', () => {
  it('generates as written', async () => {
    const reference = readFileSync(
      new URL(
        '../../../../../.claude/skills/catalyst-cli/references/agent-file.md',
        import.meta.url,
      ),
      'utf8',
    );
    const example = /```yaml\n([\s\S]*?)```/.exec(reference)![1];
    const previousCwd = process.cwd();
    const cwd = mkdtempSync(path.join(tmpdir(), 'generate-agent-docs-'));
    process.chdir(cwd);
    try {
      mkdirSync(path.join(cwd, 'blueprint/support/agents'), {
        recursive: true,
      });
      writeFileSync(
        path.join(cwd, 'blueprint/support/agents/ticket-triage.agent'),
        example,
        'utf8',
      );

      const { error } = await runCommand(
        'generate back agent --name=support/ticket-triage',
      );

      expect(error?.message).to.equal(undefined);
      expect(
        existsSync(
          path.join(
            cwd,
            'backend/src/@app/support/agents/ticket-triage.agent.ts',
          ),
        ),
      ).to.equal(true);
    } finally {
      process.chdir(previousCwd);
      rmSync(cwd, { force: true, recursive: true });
    }
  });
});

/** Compiles a consumer of the emitted file against the real types of the backend. */
function typecheck(emitted: string, consumer: string): string[] {
  const repository = fileURLToPath(new URL('../../../../../', import.meta.url));
  const project = new Project({
    compilerOptions: {
      module: ts.ModuleKind.NodeNext,
      moduleResolution: ts.ModuleResolutionKind.NodeNext,
      noEmit: true,
      paths: {
        '@app/*': [`${repository}backend/src/@app/*`],
        '@bridges/*': [`${repository}backend/src/@bridges/*`],
        handlebars: [`${repository}packages/cli/node_modules/handlebars`],
      },
      skipLibCheck: true,
      // As the backend compiles.
      strict: false,
      strictNullChecks: true,
      target: ts.ScriptTarget.ES2023,
      typeRoots: [`${repository}packages/cli/node_modules/@types`],
      types: ['node'],
    },
    skipAddingFilesFromTsConfig: true,
  });
  project.addSourceFileAtPath(emitted);
  project.createSourceFile(
    path.join(path.dirname(emitted), 'consumer.ts'),
    consumer.trimStart(),
  );

  return project.getPreEmitDiagnostics().map((diagnostic) => {
    const file = path.basename(
      diagnostic.getSourceFile()?.getFilePath() ?? '?',
    );
    const message = ts.flattenDiagnosticMessageText(
      diagnostic.compilerObject.messageText,
      '\n',
    );
    return `${file}(${diagnostic.getLineNumber()}): ${message}`;
  });
}

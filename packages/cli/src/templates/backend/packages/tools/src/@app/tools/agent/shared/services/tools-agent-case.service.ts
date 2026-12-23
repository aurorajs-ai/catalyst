import { ToolsAgentMajor, ToolsAgentRun } from '@api/graphql.js';
// The files and not the module barrels: see the runner.
import { ToolsDrizzleAgentCaseRepository } from '@app/tools/agent-case/infrastructure/drizzle/tools-drizzle-agent-case.repository.js';
import { ToolsDrizzleAgentMajorRepository } from '@app/tools/agent-major/infrastructure/drizzle/tools-drizzle-agent-major.repository.js';
import { ToolsDrizzleAgentRepository } from '@app/tools/agent/infrastructure/drizzle/tools-drizzle-agent.repository.js';
import { uuid } from '@aurorajs.dev/core-back';
import {
  ToolsAgentRunError,
  type ToolsAgentDefinition,
  type ToolsAgentRegistration,
} from '@bridges/tools/agent/index.js';
import { Injectable } from '@nestjs/common';
import { isDeepStrictEqual } from 'node:util';
import { toolsCheckAgentInput } from '../functions/tools-check-agent-input.function.js';
import type { ToolsAgentInputFields } from '../functions/tools-check-agent-template.function.js';
import { toolsCheckAgentValues } from '../functions/tools-check-agent-values.function.js';
import { toolsRemoveAgentSecrets } from '../functions/tools-remove-agent-secrets.function.js';
import { toolsStripAgentNotStored } from '../functions/tools-strip-agent-not-stored.function.js';
import { ToolsAgentRegistryService } from './tools-agent-registry.service.js';

/** The columns of a case that depend on what it holds. */
export interface ToolsAgentCaseRow {
  name: string;
  input: unknown;
  startingData: unknown;
  expectedValues: unknown;
}

const MAX_NAME_LENGTH = 255;

/** The one place a test case is checked and written, whatever asks for it. */
@Injectable()
export class ToolsAgentCaseService {
  constructor(
    private readonly repository: ToolsDrizzleAgentCaseRepository,
    private readonly agentRepository: ToolsDrizzleAgentRepository,
    private readonly majorRepository: ToolsDrizzleAgentMajorRepository,
    private readonly registry: ToolsAgentRegistryService,
  ) {}

  async create(
    definition: ToolsAgentDefinition<any, any>,
    testCase: {
      name: string;
      input?: unknown;
      startingData?: unknown;
      expectedValues: unknown;
    },
  ): Promise<string> {
    const { boundedContext, code, major: number } = definition;
    const agent = await this.agentRepository.find({
      queryStatement: { where: { code: { eq: code }, boundedContext: { eq: boundedContext } } },
    });
    const major =
      agent &&
      (await this.majorRepository.find({
        queryStatement: { where: { agentId: { eq: agent.id }, number: { eq: number } } },
      }));
    if (!major) {
      throw new ToolsAgentRunError(
        'VERSION_NOT_FOUND',
        `The agent ${boundedContext}/${code} has no major version ${number}`,
      );
    }

    const registration = this.registry.find(boundedContext, code, number);

    return this.insert(major.id, await this.prepare(major, registration, testCase));
  }

  /** Checks a case against its major version and drops what is never written. */
  async prepare(
    major: ToolsAgentMajor,
    registration: ToolsAgentRegistration | undefined,
    testCase: { name: string; input?: unknown; startingData?: unknown; expectedValues: unknown },
  ): Promise<ToolsAgentCaseRow> {
    const { name, input, startingData } = testCase;
    if (typeof name !== 'string' || !name.trim() || name.length > MAX_NAME_LENGTH) {
      throw invalid(`A case needs a name of at most ${MAX_NAME_LENGTH} characters`);
    }
    if (
      (input === undefined || input === null) ===
      (startingData === undefined || startingData === null)
    ) {
      throw invalid('A case has an input or starting data, and only one of them');
    }
    const notStored = major.notStored as { input: string[]; output: string[] };

    const expected = JSON.parse(JSON.stringify(testCase.expectedValues ?? null)) as unknown;
    toolsCheckAgentValues(expected, major);
    const expectedValues = toolsStripAgentNotStored(
      await toolsRemoveAgentSecrets(expected, registration),
      notStored.output,
    ) as object;
    if (Object.keys(expectedValues).length === 0) {
      throw invalid('The expected values check no field that can be stored');
    }

    if (input === undefined || input === null) {
      if (!registration?.prepareInput) {
        throw invalid('The agent registers no prepareInput, so it cannot use starting data');
      }
      return { name, input: null, startingData, expectedValues };
    }

    return {
      name,
      input: this.storedInput(input, major, notStored.input),
      startingData: null,
      expectedValues,
    };
  }

  /**
   * The case of a reviewed run, or null when the run cannot be one: its input has a field that is
   * not stored, or a document that cannot be read again.
   *
   * @rule BR-TOOLS-AGENT-006
   */
  async createFromRun(
    run: ToolsAgentRun,
    major: ToolsAgentMajor,
    expectedValues: unknown,
    transaction: unknown,
  ): Promise<string | null> {
    const { input: notStored } = major.notStored as { input: string[] };
    const fields = major.inputDefinition as ToolsAgentInputFields;
    const values = run.input as Record<string, any> | null;
    const isUnreadable = Object.entries(fields).some(
      ([name, field]) => field.type === 'document' && values?.[name] && !values[name].reference,
    );
    if (notStored.length > 0 || !values || isUnreadable) return null;

    return this.insert(
      major.id,
      {
        name: `Corrections of run ${run.id}`,
        input: values,
        startingData: null,
        expectedValues,
      },
      { runId: run.id, transaction },
    );
  }

  async insert(
    majorId: string,
    row: ToolsAgentCaseRow,
    { runId = null, transaction }: { runId?: string | null; transaction?: unknown } = {},
  ): Promise<string> {
    const id = uuid();
    await this.repository.create(
      { id, majorId, runId, ...row },
      { createOptions: { transaction } },
    );

    return id;
  }

  /** A complete input, with every document as its reference. */
  private storedInput(input: unknown, major: ToolsAgentMajor, notStored: string[]): unknown {
    const secret = notStored.find(
      (path) => !isDeepStrictEqual(toolsStripAgentNotStored(input, [path]), input),
    );
    if (secret) {
      throw invalid(`The input "${secret}" is never stored: give the case starting data instead`);
    }

    const fields = major.inputDefinition as ToolsAgentInputFields;
    const checked = { ...(input as Record<string, any>) };
    const stored = { ...checked };
    for (const [name, field] of Object.entries(fields)) {
      const document = checked[name];
      if (field.type !== 'document' || !document) continue;
      if (typeof document.reference !== 'string' || !document.reference) {
        throw invalid(`The document "${name}" needs a reference, its content is never stored`);
      }
      const { mediaType, reference } = document;
      checked[name] = { mediaType, content: Buffer.alloc(0) };
      stored[name] = { mediaType, reference };
    }
    // The check first: it refuses what is not a map before it is spread into one.
    toolsCheckAgentInput(
      typeof input === 'object' && !Array.isArray(input) ? checked : input,
      fields,
    );

    return stored;
  }
}

function invalid(message: string): ToolsAgentRunError {
  return new ToolsAgentRunError('INVALID_VALUES', message);
}

import {
  ToolsAgentCaseService,
  ToolsAgentFinalValuesService,
  ToolsAgentRunnerService,
} from '@app/tools/agent/shared/services/index.js';
import { Injectable } from '@nestjs/common';
import type {
  IToolsAgentRunner,
  ToolsAgentCollectResult,
  ToolsAgentDeferredRun,
  ToolsAgentDefinition,
  ToolsAgentNewCase,
  ToolsAgentRunOptions,
  ToolsAgentRunResult,
  ToolsAgentStreamEvent,
  ToolsAgentValues,
} from '../ports/index.js';

@Injectable()
export class ToolsAgentRunnerAdapter implements IToolsAgentRunner {
  constructor(
    private readonly runner: ToolsAgentRunnerService,
    private readonly finalValuesService: ToolsAgentFinalValuesService,
    private readonly caseService: ToolsAgentCaseService,
  ) {}

  run<TInput, TOutput>(
    definition: ToolsAgentDefinition<TInput, TOutput>,
    input: NoInfer<TInput>,
    options?: ToolsAgentRunOptions,
  ): Promise<ToolsAgentRunResult<TOutput>> {
    return this.runner.run(definition, input, options);
  }

  stream<TInput, TOutput>(
    definition: ToolsAgentDefinition<TInput, TOutput>,
    input: NoInfer<TInput>,
    options?: ToolsAgentRunOptions,
  ): AsyncIterable<ToolsAgentStreamEvent<TOutput>> {
    return this.runner.stream(definition, input, options);
  }

  submit<TInput, TOutput>(
    definition: ToolsAgentDefinition<TInput, TOutput>,
    input: NoInfer<TInput>,
    options?: ToolsAgentRunOptions,
  ): Promise<ToolsAgentDeferredRun> {
    return this.runner.submit(definition, input, options);
  }

  collect<TInput, TOutput>(
    definition: ToolsAgentDefinition<TInput, TOutput>,
    reference: string,
  ): Promise<ToolsAgentCollectResult<TOutput>> {
    return this.runner.collect(definition, reference);
  }

  recordFinal<TInput, TOutput>(
    definition: ToolsAgentDefinition<TInput, TOutput>,
    runId: string,
    finalValues: ToolsAgentValues<NoInfer<TOutput>>,
  ): Promise<void> {
    return this.finalValuesService.record(definition, runId, finalValues);
  }

  createCase<TInput, TOutput>(
    definition: ToolsAgentDefinition<TInput, TOutput>,
    testCase: ToolsAgentNewCase<NoInfer<TInput>, NoInfer<TOutput>>,
  ): Promise<string> {
    return this.caseService.create(definition, testCase);
  }

  eraseRuns(documentReference: string, options: { transaction: unknown }): Promise<void> {
    return this.runner.eraseRuns(documentReference, options);
  }
}

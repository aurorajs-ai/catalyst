import { ToolsAgentRegistryService } from '@app/tools/agent/shared/services/tools-agent-registry.service.js';
import { TOOLS_ASSISTANT_AGENT } from '@app/tools/agents/assistant.agent.js';
import { MAX_ASSISTANT_SECTIONS } from '@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.js';
import { toolsAssistantBuildModelContext } from '@app/tools/assistant-usage/shared/index.js';
import { ManualSearchHandler } from '@aurora/modules/manual/application/index.js';
import { ManualSectionReader } from '@aurora/modules/manual/domain/index.js';
import { Injectable, OnModuleInit } from '@nestjs/common';
import { toolsToAssistantAgentInput } from '../shared/index.js';

/** What a test case of the assistant starts from. */
export interface ToolsAssistantCaseStartingData {
  question: string;
  lang: string;
  /** Path of the screen the question is asked from. */
  route?: string;
}

@Injectable()
export class ToolsAssistantAgentRegistration implements OnModuleInit {
  constructor(
    private readonly registry: ToolsAgentRegistryService,
    private readonly search: ManualSearchHandler,
    private readonly sectionReader: ManualSectionReader,
  ) {}

  onModuleInit(): void {
    this.registry.register(TOOLS_ASSISTANT_AGENT, {
      prepareInput: (startingData) =>
        this.prepareInput(startingData as ToolsAssistantCaseStartingData),
    });
  }

  /**
   * The input of a typed question with no account: the manual is searched and read with every
   * permission it declares, and there is no form, screen context or previous turn.
   */
  private async prepareInput({ question, lang, route }: ToolsAssistantCaseStartingData) {
    const permissions = this.sectionReader.permissions(lang);
    const hits = await this.search.main({
      lang,
      query: question,
      permissions,
      isFailureLogged: false,
      route,
    });
    const sections = await this.sectionReader.read({
      lang,
      sectionIds: hits.slice(0, MAX_ASSISTANT_SECTIONS).map(({ id }) => id),
      permissions,
    });

    return toolsToAssistantAgentInput({
      question,
      lang,
      channel: 'text',
      ...toolsAssistantBuildModelContext(sections, route),
      form: null,
      screen: null,
      previousTurns: [],
    });
  }
}

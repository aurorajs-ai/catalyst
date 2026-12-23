/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import { ToolsCreateAssistantCaseInput } from '@api/graphql.js';
import { ToolsCreateAssistantCaseDto } from '@api/tools/assistant-conversation/index.js';
import { ToolsFindAssistantConversationByIdService } from '@app/tools/assistant-conversation/application/find/tools-find-assistant-conversation-by-id.service.js';
// The files and not the barrels: see the runner.
import { ToolsAgentCaseService } from '@app/tools/agent/shared/services/tools-agent-case.service.js';
import { TOOLS_ASSISTANT_AGENT } from '@app/tools/agents/assistant.agent.js';
import type { ToolsAssistantCaseStartingData } from '@app/tools/agents/infrastructure/tools-assistant-agent.registration.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { ToolsAgentRunError } from '@bridges/tools/agent/index.js';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

// `@Auth` grants on any one of its permissions, so the second one is checked here.
const LOAD_CASES_PERMISSION = 'tools.agentCase.load';

@Injectable()
export class ToolsCreateAssistantCaseAssistantConversationHandler {
  constructor(
    private readonly findByIdService: ToolsFindAssistantConversationByIdService,
    private readonly caseService: ToolsAgentCaseService,
  ) {}

  /**
   * Makes a test case of the assistant agent from a stored turn and returns its id. The case keeps
   * no reference to the turn, so deleting the turn leaves it as it is.
   *
   * @rule BR-TOOLS-ASSISTANT-CONVERSATION-001 — the turns are read behind their own permission, and
   *   the case copies no answer and no account out of them.
   */
  async main(
    payload: ToolsCreateAssistantCaseInput | ToolsCreateAssistantCaseDto,
    grantedPermissions: string[],
    handlerMeta?: HandlerMeta,
  ): Promise<string> {
    if (!grantedPermissions.includes(LOAD_CASES_PERMISSION)) {
      throw new ForbiddenException({
        statusCode: 403,
        message: `Forbidden resource, requires the following permissions ${LOAD_CASES_PERMISSION}`,
        error: 'Forbidden',
      });
    }

    const { turnId, name, route, coverage, citedSectionIds } = payload;
    if (!route?.trim() || !coverage || !Array.isArray(citedSectionIds)) {
      throw new BadRequestException('route, coverage and citedSectionIds are required');
    }

    const turn = await this.findByIdService.main(turnId, undefined, handlerMeta);
    if (!turn) {
      throw new NotFoundException(`ToolsAssistantConversation with id: ${turnId}, not found`);
    }

    const question = payload.question ?? turn.question;
    if (!question.trim()) throw new BadRequestException('question cannot be blank');

    const startingData: ToolsAssistantCaseStartingData = { question, lang: turn.lang, route };
    try {
      return await this.caseService.create(TOOLS_ASSISTANT_AGENT, {
        name,
        startingData,
        expectedValues: { coverage, citedSectionIds },
      });
    } catch (error) {
      if (error instanceof ToolsAgentRunError && error.code === 'INVALID_VALUES') {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }
}

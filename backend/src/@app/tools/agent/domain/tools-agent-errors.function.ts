import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  type HttpException,
} from '@nestjs/common';

// `statusCode` in each body is what lets @nestjs/apollo surface the error as its GraphQL status
// instead of masking it as a 500. Messages never carry a secret nor the content of a file.

function body(
  statusCode: number,
  translation: string,
  message: string,
  params: Record<string, string> = {},
) {
  return { statusCode, message, translation: `tools.error.${translation}`, params };
}

export function toolsAgentVersionNotFound(id: string): HttpException {
  return new NotFoundException(
    body(404, 'agentVersionNotFound', `ToolsAgentVersion with id: ${id}, not found`, { id }),
  );
}

export function toolsAgentMajorNotFound(id: string): HttpException {
  return new NotFoundException(
    body(404, 'agentMajorNotFound', `ToolsAgentMajor with id: ${id}, not found`, { id }),
  );
}

export function toolsAgentNotFound(id: string): HttpException {
  return new NotFoundException(
    body(404, 'agentNotFound', `ToolsAgent with id: ${id}, not found`, { id }),
  );
}

export function toolsAgentSettingsNegative(): HttpException {
  return new BadRequestException(
    body(
      400,
      'agentSettingsNegative',
      'The threshold and the monthly token limit cannot be negative',
    ),
  );
}

export function toolsAgentUsagePeriodInvalid(): HttpException {
  return new BadRequestException(
    body(400, 'agentUsagePeriodInvalid', 'The period needs a valid "from" and a later "to"'),
  );
}

export function toolsAgentVersionNotDraft(): HttpException {
  return new ConflictException(
    body(409, 'agentVersionNotDraft', 'Only a draft can be edited or deleted'),
  );
}

export function toolsAgentVersionAlreadyActive(): HttpException {
  return new ConflictException(
    body(409, 'agentVersionAlreadyActive', 'The version is already active'),
  );
}

export function toolsAgentVersionChanged(): HttpException {
  return new ConflictException(
    body(
      409,
      'agentVersionChanged',
      'The version changed while it was being checked. Activate it again',
    ),
  );
}

export function toolsAgentContentInvalid(detail: string): HttpException {
  return new BadRequestException(
    body(400, 'agentContentInvalid', `The content of the version is not valid: ${detail}`, {
      detail,
    }),
  );
}

export function toolsAgentProviderUnavailable(provider: string): HttpException {
  return new BadRequestException(
    body(
      400,
      'agentProviderUnavailable',
      `The provider "${provider}" has no adapter in this installation`,
      { provider },
    ),
  );
}

export function toolsAgentProviderCheckFailed(detail: string): HttpException {
  return new BadRequestException(
    body(400, 'agentProviderCheckFailed', `The version cannot be activated: ${detail}`, {
      detail,
    }),
  );
}

export function toolsAgentActivationReasonRequired(): HttpException {
  return new BadRequestException(
    body(
      400,
      'agentActivationReasonRequired',
      'No battery without errors compared this version with the active one: write a reason',
    ),
  );
}

export function toolsAgentActivationRegression(fields: string[]): HttpException {
  const list = fields.join(', ');

  return new BadRequestException({
    ...body(
      400,
      'agentActivationRegression',
      `These fields got worse than the threshold: ${list}. Write a reason to activate anyway`,
      { fields: list },
    ),
    fields,
  });
}

export function toolsAgentImportInvalidFile(detail: string): HttpException {
  return new BadRequestException(
    body(400, 'agentImportInvalidFile', `The file cannot be imported: ${detail}`, { detail }),
  );
}

export function toolsAgentImportUnknownAgent(agent: string): HttpException {
  return new BadRequestException(
    body(400, 'agentImportUnknownAgent', `This installation has no agent "${agent}"`, { agent }),
  );
}

export function toolsAgentImportUnknownMajor(agent: string, major: string): HttpException {
  return new BadRequestException(
    body(400, 'agentImportUnknownMajor', `The agent "${agent}" has no major version ${major}`, {
      agent,
      major,
    }),
  );
}

export function toolsAgentImportShapeMismatch(fileHash: string, hash: string): HttpException {
  return new BadRequestException(
    body(
      400,
      'agentImportShapeMismatch',
      `The shape of the file (${fileHash}) differs from the shape of this installation (${hash})`,
      { fileHash, hash },
    ),
  );
}

export function toolsAgentVersionExists(version: string): HttpException {
  return new ConflictException(
    body(
      409,
      'agentVersionExists',
      `Version ${version} already exists: change the version in the file`,
      { version },
    ),
  );
}

export function toolsAgentCorrectionNotFound(id: string): HttpException {
  return new NotFoundException(
    body(404, 'agentCorrectionNotFound', `ToolsAgentCorrection with id: ${id}, not found`, { id }),
  );
}

export function toolsAgentCorrectionStatusInvalid(): HttpException {
  return new BadRequestException(
    body(
      400,
      'agentCorrectionStatusInvalid',
      'A difference is classified as an agent error or discarded',
    ),
  );
}

export function toolsAgentCorrectionCaseCreated(): HttpException {
  return new ConflictException(
    body(
      409,
      'agentCorrectionCaseCreated',
      'The differences of this run already made a test case and cannot change',
    ),
  );
}

export function toolsAgentCaseLoadInvalidFile(detail: string): HttpException {
  return new BadRequestException(
    body(400, 'agentCaseLoadInvalidFile', `The file cannot be loaded: ${detail}`, { detail }),
  );
}

export function toolsAgentCaseInvalid(name: string, detail: string): HttpException {
  return new BadRequestException(
    body(400, 'agentCaseInvalid', `Nothing was loaded. ${name}: ${detail}`, { name, detail }),
  );
}

export function toolsAgentBatteryRepetitionsInvalid(): HttpException {
  return new BadRequestException(
    body(400, 'agentBatteryRepetitionsInvalid', 'A battery repeats each case 1, 3 or 5 times'),
  );
}

export function toolsAgentBatteryNoCases(): HttpException {
  return new BadRequestException(
    body(
      400,
      'agentBatteryNoCases',
      'This major version has no test case: create or load one first',
    ),
  );
}

export function toolsAgentBatteryCandidateActive(): HttpException {
  return new BadRequestException(
    body(400, 'agentBatteryCandidateActive', 'The active version cannot be its own candidate'),
  );
}

export function toolsAgentBatteryRunNotFound(id: string): HttpException {
  return new NotFoundException(
    body(404, 'agentBatteryRunNotFound', `ToolsAgentBatteryRun with id: ${id}, not found`, { id }),
  );
}

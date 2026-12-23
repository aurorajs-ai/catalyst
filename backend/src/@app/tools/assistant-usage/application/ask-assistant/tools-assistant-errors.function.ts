import {
  BadGatewayException,
  BadRequestException,
  HttpException,
  HttpStatus,
  InternalServerErrorException,
  ServiceUnavailableException,
} from '@nestjs/common';

// `statusCode` in each body is what lets @nestjs/apollo surface the error as its GraphQL status
// instead of masking it as a 500. Messages never carry a question, an answer or a key.

export const toolsAssistantDisabled = (): ServiceUnavailableException =>
  new ServiceUnavailableException({
    statusCode: 503,
    message: 'The assistant is not available',
    translation: 'tools.error.assistantDisabled',
  });

export const toolsAssistantGlobalCap = (): HttpException =>
  new HttpException(
    {
      statusCode: 429,
      message: 'The monthly token cap of the assistant has been reached',
      translation: 'tools.error.assistantGlobalCap',
    },
    HttpStatus.TOO_MANY_REQUESTS,
  );

export const toolsAssistantAccountLimit = (): HttpException =>
  new HttpException(
    {
      statusCode: 429,
      message: 'The monthly token limit of the account has been reached',
      translation: 'tools.error.assistantAccountLimit',
    },
    HttpStatus.TOO_MANY_REQUESTS,
  );

export const toolsAssistantAgentLimit = (): HttpException =>
  new HttpException(
    {
      statusCode: 429,
      message: 'The monthly token limit of the assistant agent has been reached',
      translation: 'tools.error.assistantAgentLimit',
    },
    HttpStatus.TOO_MANY_REQUESTS,
  );

export const toolsAssistantProvider = (): BadGatewayException =>
  new BadGatewayException({
    statusCode: 502,
    message: 'The assistant could not answer the question',
    translation: 'tools.error.assistantProvider',
  });

export const toolsAssistantQuestionTooLong = (maxLength: number): BadRequestException =>
  new BadRequestException({
    statusCode: 400,
    message: `The question is longer than ${maxLength} characters`,
    translation: 'tools.error.assistantQuestionTooLong',
    placeholders: { maxLength: String(maxLength) },
  });

export const toolsAssistantInvalidInput = (): BadRequestException =>
  new BadRequestException({
    statusCode: 400,
    message: 'The conversation id, the language, the form or the route is not valid',
    translation: 'tools.error.assistantInvalidInput',
  });

export const toolsAssistantInvalidScreen = (section: string): BadRequestException =>
  new BadRequestException({
    statusCode: 400,
    message: `The screen context is not valid: ${section}`,
    translation: 'tools.error.assistantInvalidScreen',
    placeholders: { section },
  });

export const toolsAssistantTurnNotStored = (): InternalServerErrorException =>
  new InternalServerErrorException({
    statusCode: 500,
    message: 'The answer could not be stored',
    translation: 'tools.error.assistantTurnNotStored',
  });

/** One code per refusal of the ask, for the transports that cannot send an HTTP error (the socket). */
export type ToolsAssistantErrorCode =
  | 'ASSISTANT_DISABLED'
  | 'GLOBAL_CAP'
  | 'ACCOUNT_LIMIT'
  | 'AGENT_LIMIT'
  | 'QUESTION_TOO_LONG'
  | 'INVALID_INPUT'
  | 'INVALID_SCREEN'
  | 'PROVIDER_FAILED'
  | 'TURN_NOT_STORED';

const CODE_BY_TRANSLATION = new Map<string, ToolsAssistantErrorCode>([
  ['tools.error.assistantDisabled', 'ASSISTANT_DISABLED'],
  ['tools.error.assistantGlobalCap', 'GLOBAL_CAP'],
  ['tools.error.assistantAccountLimit', 'ACCOUNT_LIMIT'],
  ['tools.error.assistantAgentLimit', 'AGENT_LIMIT'],
  ['tools.error.assistantQuestionTooLong', 'QUESTION_TOO_LONG'],
  ['tools.error.assistantInvalidInput', 'INVALID_INPUT'],
  ['tools.error.assistantInvalidScreen', 'INVALID_SCREEN'],
  ['tools.error.assistantProvider', 'PROVIDER_FAILED'],
  ['tools.error.assistantTurnNotStored', 'TURN_NOT_STORED'],
]);

/** The code of an error the factories above produced; `null` for any other error. */
export function toolsAssistantErrorCode(error: unknown): ToolsAssistantErrorCode | null {
  if (!(error instanceof HttpException)) return null;

  const body = error.getResponse();
  const translation =
    typeof body === 'object' && 'translation' in body ? body.translation : undefined;

  return typeof translation === 'string' ? (CODE_BY_TRANSLATION.get(translation) ?? null) : null;
}

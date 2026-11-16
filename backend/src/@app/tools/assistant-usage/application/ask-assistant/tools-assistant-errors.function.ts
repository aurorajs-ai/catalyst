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
    message: 'The conversation id or the language is not valid',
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

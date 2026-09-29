import { BadRequestException } from '@nestjs/common';
import { toolsStateMachineBadRequest } from './tools-state-machine-bad-request.function.js';

describe('toolsStateMachineBadRequest', () => {
  it('builds a BadRequestException whose body carries statusCode, message, translation and params', () => {
    const error = toolsStateMachineBadRequest(
      'stateMachineMinimumNotDeletable',
      'The minimum state "ERROR" cannot be deleted',
      { code: 'ERROR' },
    );

    // `statusCode` in the body is what lets @nestjs/apollo publish `extensions.originalError`;
    // without it the frontend drops the error and no toast appears.
    expect(error).toBeInstanceOf(BadRequestException);
    expect(error.getResponse()).toEqual({
      statusCode: 400,
      message: 'The minimum state "ERROR" cannot be deleted',
      translation: 'tools.error.stateMachineMinimumNotDeletable',
      params: { code: 'ERROR' },
    });
  });

  it('prefixes the key with the tools.error namespace exactly once', () => {
    const error = toolsStateMachineBadRequest('stateMachineNotRegistered', 'x', {});

    expect((error.getResponse() as { translation: string }).translation).toBe(
      'tools.error.stateMachineNotRegistered',
    );
  });
});

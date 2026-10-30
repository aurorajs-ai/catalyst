import { BadRequestException } from '@nestjs/common';
import { automationStateMachineBadRequest } from './automation-state-machine-bad-request.function.js';

describe('automationStateMachineBadRequest', () => {
  it('builds a BadRequestException whose body carries statusCode, message, translation and params', () => {
    const error = automationStateMachineBadRequest(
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
      translation: 'automation.error.stateMachineMinimumNotDeletable',
      params: { code: 'ERROR' },
    });
  });

  it('prefixes the key with the automation.error namespace exactly once', () => {
    const error = automationStateMachineBadRequest('stateMachineNotRegistered', 'x', {});

    expect((error.getResponse() as { translation: string }).translation).toBe(
      'automation.error.stateMachineNotRegistered',
    );
  });
});

import {
  joinAutomationRulesEngineStateCode,
  splitAutomationRulesEngineStateCode,
} from './automation-rules-engine-state-code.function.js';

describe('splitAutomationRulesEngineStateCode', () => {
  it('splits field and code on the colon', () => {
    expect(splitAutomationRulesEngineStateCode('stateId:READY')).toEqual({
      field: 'stateId',
      code: 'READY',
    });
  });

  it('splits on the FIRST colon only, so the code keeps the rest', () => {
    expect(splitAutomationRulesEngineStateCode('stateId:A:B')).toEqual({
      field: 'stateId',
      code: 'A:B',
    });
  });

  it.each(['READY', ':READY', 'stateId:', ''])('returns null for %j', (value) => {
    expect(splitAutomationRulesEngineStateCode(value)).toBeNull();
  });
});

describe('joinAutomationRulesEngineStateCode', () => {
  it('is the inverse of split', () => {
    const value = joinAutomationRulesEngineStateCode('reviewStateId', 'A:B');

    expect(value).toBe('reviewStateId:A:B');
    expect(splitAutomationRulesEngineStateCode(value)).toEqual({
      field: 'reviewStateId',
      code: 'A:B',
    });
  });
});

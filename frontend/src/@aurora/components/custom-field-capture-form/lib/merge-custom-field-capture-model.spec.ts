import { mergeCustomFieldCaptureModel } from './merge-custom-field-capture-model';

describe('mergeCustomFieldCaptureModel', () => {
  it('keeps the previous value for a key that survives in the new seed', () => {
    const previous = { 'd1': 'Alice' };
    const seed = { 'd1': 'SeedValue' };

    expect(mergeCustomFieldCaptureModel(previous, seed)).toEqual({ 'd1': 'Alice' });
  });

  it('takes the SEED value (including a persisted value) for a key new to the model', () => {
    const previous = { 'd1': 'Alice' };
    const seed = { 'd1': 'SeedValue', 'd2': 'PersistedLateValue' };

    expect(mergeCustomFieldCaptureModel(previous, seed)).toEqual({
      'd1': 'Alice',
      'd2': 'PersistedLateValue',
    });
  });

  it('drops a key that vanished from the new seed', () => {
    const previous = { 'd1': 'Alice', 'd2': 'Bob' };
    const seed = { 'd1': 'SeedValue' };

    expect(mergeCustomFieldCaptureModel(previous, seed)).toEqual({ 'd1': 'Alice' });
  });
});

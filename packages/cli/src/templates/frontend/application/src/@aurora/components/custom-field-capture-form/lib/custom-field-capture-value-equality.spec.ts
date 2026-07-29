import { areCustomFieldCaptureValuesEqual } from './custom-field-capture-value-equality';

describe('areCustomFieldCaptureValuesEqual', () => {
  it('compares scalars by value', () => {
    expect(areCustomFieldCaptureValuesEqual('Alice', 'Alice')).toBe(true);
    expect(areCustomFieldCaptureValuesEqual('Alice', 'Bob')).toBe(false);
    expect(areCustomFieldCaptureValuesEqual(1, 1)).toBe(true);
    expect(areCustomFieldCaptureValuesEqual(true, false)).toBe(false);
    expect(areCustomFieldCaptureValuesEqual(null, null)).toBe(true);
  });

  it('compares arrays by content, not reference — a re-picked multiselect with the same ids is NOT dirty', () => {
    const a = ['opt-1', 'opt-2'];
    const b = ['opt-1', 'opt-2']; // different reference, same content
    expect(a).not.toBe(b);
    expect(areCustomFieldCaptureValuesEqual(a, b)).toBe(true);
  });

  it('detects arrays that differ in content or length', () => {
    expect(areCustomFieldCaptureValuesEqual(['opt-1'], ['opt-2'])).toBe(false);
    expect(areCustomFieldCaptureValuesEqual(['opt-1'], ['opt-1', 'opt-2'])).toBe(false);
  });

  it('treats an array and a non-array as unequal unless both are effectively empty', () => {
    expect(areCustomFieldCaptureValuesEqual([], null)).toBe(true);
    expect(areCustomFieldCaptureValuesEqual(['opt-1'], null)).toBe(false);
  });
});

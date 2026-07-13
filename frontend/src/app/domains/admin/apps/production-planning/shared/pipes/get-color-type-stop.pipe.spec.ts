import { getTypeStopColor } from './get-color-type-stop.pipe';

describe('getTypeStopColor', () => {
  it('should map each known typeStop to its color', () => {
    expect(getTypeStopColor('PROCESS_COMPLETED')).toBe('green');
    expect(getTypeStopColor('WORK_STOP')).toBe('orange');
    expect(getTypeStopColor('ISSUE')).toBe('red');
    expect(getTypeStopColor('OTHER')).toBe('gray');
  });

  it('should fall back to gray for an unknown typeStop', () => {
    expect(getTypeStopColor('SOMETHING_UNEXPECTED')).toBe('gray');
  });
});

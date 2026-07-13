import { getStatusColor } from './get-color-status.pipe';

describe('getStatusColor', () => {
  it('should map each known ProductionOrderHeader/Position status to its color', () => {
    expect(getStatusColor('PENDING')).toBe('gray');
    expect(getStatusColor('PROVISIONED')).toBe('orange');
    expect(getStatusColor('CANCELLED')).toBe('red');
    expect(getStatusColor('IN_PROGRESS')).toBe('purple');
    expect(getStatusColor('ON_HOLD')).toBe('brown');
    expect(getStatusColor('DONE')).toBe('blue');
  });

  it('should fall back to gray for an unknown status', () => {
    expect(getStatusColor('SOMETHING_UNEXPECTED')).toBe('gray');
  });
});

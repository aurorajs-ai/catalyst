import config from '../capacitor.config';

describe('capacitor.config', () => {
  it('keeps plugin calls and results out of the native log, where the session tokens pass', () => {
    expect(config.loggingBehavior).toBe('none');
  });
});

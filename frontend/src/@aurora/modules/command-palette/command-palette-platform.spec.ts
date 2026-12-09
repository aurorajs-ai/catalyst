import { isMacPlatform } from './command-palette-platform';

describe('isMacPlatform', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('reads the user-agent data platform first', () => {
    vi.stubGlobal('navigator', { userAgentData: { platform: 'macOS' }, platform: 'Win32' });

    expect(isMacPlatform()).toBe(true);
  });

  it('falls back to navigator.platform', () => {
    vi.stubGlobal('navigator', { platform: 'MacIntel' });

    expect(isMacPlatform()).toBe(true);
  });

  it('is false on other systems', () => {
    vi.stubGlobal('navigator', { userAgentData: { platform: 'Windows' }, platform: 'Win32' });

    expect(isMacPlatform()).toBe(false);
  });
});

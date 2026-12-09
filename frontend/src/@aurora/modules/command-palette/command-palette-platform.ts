/**
 * Whether the user's system uses `Cmd` as its shortcut modifier. `userAgentData` is the modern
 * source but is absent in Firefox and Safari, hence the `navigator.platform` fallback.
 */
export function isMacPlatform(): boolean {
  const { userAgentData, platform } = navigator as Navigator & {
    userAgentData?: { platform?: string };
  };

  return /mac/i.test(userAgentData?.platform ?? platform ?? '');
}

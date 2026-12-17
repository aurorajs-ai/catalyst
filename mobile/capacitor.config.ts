import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'dev.aurorajs.mobile',
  appName: 'Aurora Mobile',
  webDir: 'dist/mobile/browser',
  // The debug default logs each plugin call and result, and the secure-storage plugin carries the session tokens
  loggingBehavior: 'none',
};

export default config;

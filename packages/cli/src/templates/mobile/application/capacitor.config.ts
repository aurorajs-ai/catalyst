import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: '__MOBILE_APP_ID__',
  appName: '__MOBILE_APP_NAME__',
  webDir: 'dist/mobile/browser',
  // The debug default logs each plugin call and result, and the secure-storage plugin carries the session tokens
  loggingBehavior: 'none',
};

export default config;

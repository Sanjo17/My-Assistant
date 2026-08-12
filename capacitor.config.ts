import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.myassistant.app',
  appName: 'my-assistant',
  webDir: 'out',
  server: {
  url: process.env.CAPACITOR_SERVER_URL,
  cleartext: true,
},
};

export default config;

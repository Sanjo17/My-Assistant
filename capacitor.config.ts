import type { CapacitorConfig } from '@capacitor/cli';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const config: CapacitorConfig = {
  appId: 'com.myassistant.app',
  appName: 'My Assistant',
  webDir: 'out',
  server: {
  url: process.env.CAPACITOR_SERVER_URL,
  cleartext: true,
},
};  

export default config;

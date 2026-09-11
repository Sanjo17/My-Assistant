import type { CapacitorConfig } from '@capacitor/cli';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const config: CapacitorConfig = {
  appId: 'com.myassistant.app',
  appName: 'My Assistant',
  webDir: 'out',
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_notify',
      iconColor: '#6366f1',
    },
  },
};

export default config;

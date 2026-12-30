import type { CapacitorConfig } from '@capacitor/cli';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const config: CapacitorConfig = {
  appId: 'com.myassistant.app',
  appName: 'Memora',
  webDir: 'out',
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_notify',
      // Matches --accent in globals.css (Android tints the white star with it).
      iconColor: '#7cc0ae',
    },
  },
};

export default config;

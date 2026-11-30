import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.cios.app',
  appName: 'Cios',
  webDir: 'public',
  server: {
    // Trỏ về Next.js server đang chạy trên máy bạn (đổi IP nếu cần)
    url: 'http://192.168.1.14:3000',
    cleartext: true,
  },
};

export default config;

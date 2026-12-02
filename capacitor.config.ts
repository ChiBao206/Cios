import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.cios.app',
  appName: 'Cios',
  webDir: 'public',
  server: {
    // Trỏ về website production trên Vercel qua HTTPS
    url: 'https://cios-vert.vercel.app',
    // Ẩn URL khi mất kết nối bằng trang lỗi cục bộ trong gói APK
    errorPath: 'offline.html',
  },
};

export default config;

import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "@fortawesome/fontawesome-free/css/all.min.css";
import "./globals.css";
import { CartProvider } from "./context/CartContext";
import PWARegister from "./components/PWARegister";
import SourceProtection from "./components/SourceProtection";
import OfflineBanner from "./components/OfflineBanner";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin", "vietnamese"],
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "CIOs Camera - Thiết Bị An Ninh & Nhà Thông Minh Cao Cấp",
  description: "Cung cấp giải pháp an ninh, camera quan sát AI 4.0, thiết bị mạng router switch toàn diện",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "CIOs Camera",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: "#0369a1",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <head>
        {/* PWA: Apple Touch Icon */}
        <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
        {/* PWA: Splash screen cho iPhone */}
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="CIOs Camera" />
      </head>
      <body className={plusJakartaSans.className}>
        {/* Bọc toàn bộ trang web bằng CartProvider */}
        <CartProvider>
          <PWARegister />
          <SourceProtection />
          <OfflineBanner />
          {children}
        </CartProvider>
      </body>
    </html>
  );
}
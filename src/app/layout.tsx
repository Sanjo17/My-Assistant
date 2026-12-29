import type { Metadata, Viewport } from "next";
import "./globals.css";
import { FinanceProvider } from "@/context/financeContext";
import { PwaRegister } from "@/components/Pwa/PwaRegister";
import { InstallPopup } from "@/components/Pwa/InstallPopup";

export const metadata: Metadata = {
  title: "Memora",
  applicationName: "Memora",
  description:
    "Your money, reminders, meals and vehicles in one calm, offline-first app.",
  // Installed on an iPhone home screen: open full screen, dark status bar.
  appleWebApp: {
    capable: true,
    title: "Memora",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#121417",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  // Lets content run under the notch/gesture bar - the safe-area padding
  // in the nav bars (env(safe-area-inset-*)) only takes effect with this.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <FinanceProvider>{children}</FinanceProvider>
        <PwaRegister />
        <InstallPopup />
      </body>
    </html>
  );
}

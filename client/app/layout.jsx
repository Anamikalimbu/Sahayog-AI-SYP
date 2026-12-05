import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import { I18nProvider } from "@/lib/i18n";
import { ThemeProvider } from "@/lib/theme";
import { ToastProvider } from "@/lib/toast";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import ChatbotWidget from "@/components/ChatbotWidget";

export const metadata = {
  title: "Sahayog AI — Community Crisis Intelligence Platform",
  description: "AI-assisted community disaster reporting, priority coordination, and response dispatch for Nepal.",
  appleWebApp: {
    capable: true,
    title: "Sahayog AI",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#006ec5" },
    { media: "(prefers-color-scheme: dark)", color: "#0f172a" },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 min-h-screen">
        <ThemeProvider>
          <ToastProvider>
            <I18nProvider>
              <AuthProvider>
                <ServiceWorkerRegister />
                {children}
                <ChatbotWidget />
              </AuthProvider>
            </I18nProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

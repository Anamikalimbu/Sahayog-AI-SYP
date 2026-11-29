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
  manifest: "/manifest.json",
  icons: {
    icon: "/favicon.ico",
  },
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

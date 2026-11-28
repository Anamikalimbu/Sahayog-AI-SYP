import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import { I18nProvider } from "@/lib/i18n";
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
    <html lang="en">
      <body className="antialiased">
        <I18nProvider>
          <AuthProvider>
            <ServiceWorkerRegister />
            {children}
            <ChatbotWidget />
          </AuthProvider>
        </I18nProvider>
      </body>
    </html>
  );
}

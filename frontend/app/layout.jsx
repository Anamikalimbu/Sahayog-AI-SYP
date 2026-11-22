import "@/app/globals.css";
import { I18nProvider } from "@/lib/i18n";
import { AuthProvider } from "@/lib/auth";
import ServiceWorkerRegister from "@/components/layout/ServiceWorkerRegister";

export const metadata = {
  title: "Sahayog AI - AI Assisted Community Crisis Intelligence",
  description:
    "Transforming scattered crisis reports into verified, prioritised, resource-linked humanitarian action across Nepal.",
  manifest: "/manifest.json",
};

export const viewport = {
  themeColor: "#0B2545",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/icons/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icons/icon.svg" />
      </head>
      <body className="antialiased min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 z-50 px-4 py-2 bg-brand-900 text-white rounded-md shadow-lg outline-none font-medium"
        >
          Skip to content
        </a>
        <I18nProvider>
          <AuthProvider>
            <ServiceWorkerRegister />
            {children}
          </AuthProvider>
        </I18nProvider>
      </body>
    </html>
  );
}

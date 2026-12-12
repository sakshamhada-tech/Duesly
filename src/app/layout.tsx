import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { headers } from "next/headers";
import { Geist, Geist_Mono, Noto_Sans_Devanagari, Noto_Sans_Kannada } from "next/font/google";
import "./globals.css";
import { APP_NAME } from "@/lib/brand";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { THEME_COLORS, THEME_INIT_SCRIPT } from "@/lib/theme";
import { getT } from "@/i18n/server";
import { MESSAGES } from "@/i18n/messages";
import { I18nProvider } from "@/i18n/client";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Hindi and Kannada script. Browsers fetch each only when the page has text in that script.
const notoDevanagari = Noto_Sans_Devanagari({ variable: "--font-devanagari", subsets: ["devanagari"], preload: false });
const notoKannada = Noto_Sans_Kannada({ variable: "--font-kannada", subsets: ["kannada"], preload: false });

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return {
    title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
    description: t("signin.metaDescription"),
  // Listed explicitly: setting `icons` here replaces the automatic src/app/icon.png link.
    icons: { icon: { url: "/icon.png", type: "image/png" }, apple: "/icons/apple-touch-icon.png" },
    appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "default" },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
  ],
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Every page renders per request so it carries that request's CSP nonce (see src/proxy.ts).
  await connection();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const { locale } = await getT();
  return (
    // The theme script sets the class and colour-scheme on <html> before React hydrates.
    <html
      lang={locale}
      className={`${geistSans.variable} ${geistMono.variable} ${notoDevanagari.variable} ${notoKannada.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <I18nProvider locale={locale} messages={MESSAGES[locale]}>
          {children}
          <ServiceWorkerRegister />
        </I18nProvider>
      </body>
    </html>
  );
}

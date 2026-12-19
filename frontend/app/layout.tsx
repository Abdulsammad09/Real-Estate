import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  title: {
    default: "Real Estate SaaS",
    template: "%s | Real Estate SaaS",
  },
  description: "Agency websites, listing panels, and subscriptions for real estate teams.",
  applicationName: "Real Estate SaaS",
  robots: { index: true, follow: true },
  openGraph: {
    title: "Real Estate SaaS",
    description: "Agency websites, listing panels, and subscriptions for real estate teams.",
    type: "website",
    locale: "en_PK",
    siteName: "Real Estate SaaS",
  },
  twitter: {
    card: "summary",
    title: "Real Estate SaaS",
    description: "Agency websites, listing panels, and subscriptions for real estate teams.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

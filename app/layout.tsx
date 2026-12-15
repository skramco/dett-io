import type { Metadata, Viewport } from "next";
import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter';
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeRegistry } from "@/components/ThemeRegistry";
import { GoogleTagManager, GoogleTagManagerNoScript } from "@/components/GoogleTagManager";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: {
    default: "Dett - Free Mortgage Calculators & Decision Tools",
    template: "%s",
  },
  description: "Make smarter mortgage decisions with crystal-clear calculators. No hidden fees. No email required. Just honest math to help you decide.",
  keywords: [
    'mortgage calculator',
    'mortgage payment calculator',
    'home affordability calculator',
    'refinance calculator',
    'free mortgage calculator',
    'how much house can I afford',
  ],
  metadataBase: new URL('https://dett.io'),
  authors: [{ name: 'Knowe LLC', url: 'https://knowe.one' }],
  creator: 'Knowe LLC',
  publisher: 'Knowe LLC',
  alternates: {
    canonical: 'https://dett.io',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: 'Dett',
    title: 'Dett - Free Mortgage Calculators & Decision Tools',
    description: 'Make smarter mortgage decisions with crystal-clear calculators. No hidden fees. No email required. Just honest math to help you decide.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Dett - Free Mortgage Calculators & Decision Tools',
    description: 'Make smarter mortgage decisions with crystal-clear calculators. No hidden fees. No email required.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <GoogleTagManager />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        <GoogleTagManagerNoScript />
        <AppRouterCacheProvider options={{ key: 'css' }}>
          <ThemeRegistry>
            {children}
          </ThemeRegistry>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}

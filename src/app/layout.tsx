import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { PreloaderProvider } from "@/context/PreloaderContext";
import { ColorPaletteProvider } from "@/context/ColorPaletteContext";
import { LanguageProvider } from "@/context/LanguageContext";
import Preloader from "@/components/Preloader";
import PageTransitionOverlay from "@/components/PageTransitionOverlay";
import Header from "@/components/Header";
import ScrollResetOnReload from "@/components/ScrollResetOnReload";

const dmSans = localFont({
  variable: "--font-dm-sans",
  display: "swap",
  src: [
    {
      path: "./fonts/dm-sans/DMSans-Regular.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/dm-sans/DMSans-Italic.ttf",
      weight: "400",
      style: "italic",
    },
    {
      path: "./fonts/dm-sans/DMSans-Medium.ttf",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/dm-sans/DMSans-MediumItalic.ttf",
      weight: "500",
      style: "italic",
    },
    {
      path: "./fonts/dm-sans/DMSans-Bold.ttf",
      weight: "700",
      style: "normal",
    },
    {
      path: "./fonts/dm-sans/DMSans-BoldItalic.ttf",
      weight: "700",
      style: "italic",
    },
  ],
});

const dmMono = localFont({
  variable: "--font-dm-mono",
  display: "swap",
  src: [
    {
      path: "./fonts/dm-mono/DMMono-Light.ttf",
      weight: "300",
      style: "normal",
    },
    {
      path: "./fonts/dm-mono/DMMono-LightItalic.ttf",
      weight: "300",
      style: "italic",
    },
    {
      path: "./fonts/dm-mono/DMMono-Regular.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/dm-mono/DMMono-Italic.ttf",
      weight: "400",
      style: "italic",
    },
    {
      path: "./fonts/dm-mono/DMMono-Medium.ttf",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/dm-mono/DMMono-MediumItalic.ttf",
      weight: "500",
      style: "italic",
    },
  ],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#141314",
};

export const metadata: Metadata = {
  title: "D-CREATIVO | Estudio Creativo Digital",
  description:
    "Experiencias digitales a medida, tecnología creativa y arte computacional ASCII.",
  icons: {
    icon: [
      { url: "/favicon-dark.png?v=5", type: "image/png", sizes: "192x192" },
    ],
    shortcut: "/favicon-dark.png?v=5",
    apple: "/apple-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      data-scroll-behavior="smooth"
      className={`${dmSans.variable} ${dmMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-[#141314] text-[#ffffff] relative selection:bg-[#e6d4be] selection:text-black">
        <LanguageProvider>
          <ColorPaletteProvider>
            <PreloaderProvider>
              {/* Reset scroll to top on page reload */}
              <ScrollResetOnReload />

              {/* Initial Loading Screen */}
              <Preloader />

              {/* 12-Column Grid Wipe Page Transition */}
              <PageTransitionOverlay />

              {/* Global Header */}
              <Header />

              {/* Accessibility: Skip to main content for keyboard & screen-reader users */}
              <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:bg-[#141314] focus:text-[#e6d4be] focus:px-4 focus:py-2 focus:font-mono focus:text-xs focus:uppercase focus:tracking-widest focus:border focus:border-[#e6d4be]"
              >
                Saltar al contenido principal
              </a>

              {/* Page Content */}
              <main id="main-content" className="flex-1 w-full relative z-10">{children}</main>
            </PreloaderProvider>
          </ColorPaletteProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}

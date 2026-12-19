import type { Metadata, Viewport } from "next";
import { DM_Sans, DM_Serif_Display, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { PreloaderProvider } from "@/context/PreloaderContext";
import { ColorPaletteProvider } from "@/context/ColorPaletteContext";
import { LanguageProvider } from "@/context/LanguageContext";
import Preloader from "@/components/Preloader";
import PageTransitionOverlay from "@/components/PageTransitionOverlay";
import Header from "@/components/Header";
import ScrollResetOnReload from "@/components/ScrollResetOnReload";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const dmSerifDisplay = DM_Serif_Display({
  variable: "--font-dm-serif-display",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: "400",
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
      className={`${geistSans.variable} ${geistMono.variable} ${dmSerifDisplay.variable} ${dmSans.variable} h-full antialiased dark`}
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

              {/* Page Content */}
              <main className="flex-1 w-full relative z-10">{children}</main>
            </PreloaderProvider>
          </ColorPaletteProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}

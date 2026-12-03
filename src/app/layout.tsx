import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { Providers } from "@/components/krishimitra/providers";

export const metadata: Metadata = {
  title: "KrishiMitra AI – Your Intelligent Farming Partner",
  description:
    "From choosing the right crop to finding the right market, KrishiMitra AI helps Indian farmers make smarter farming decisions. AI crop advice, disease detection, weather alerts, mandi prices and a voice assistant in Kannada, Hindi and English.",
  keywords: ["KrishiMitra", "agriculture", "farming", "Kannada", "AI farming assistant", "mandi prices", "crop disease"],
  applicationName: "KrishiMitra AI",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/icon-96.png", sizes: "96x96", type: "image/png" }, { url: "/favicon-32.png", sizes: "32x32" }],
    apple: [{ url: "/icon-192.png", sizes: "192x192" }],
  },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "KrishiMitra AI" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#1e6b3a" },
    { media: "(prefers-color-scheme: dark)", color: "#122b1d" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="kn" suppressHydrationWarning>
      <body className="antialiased bg-background text-foreground min-h-screen">
        <Providers>{children}</Providers>
        <Toaster />
        {/* Sonner toaster: used by assistant / weather / profile feedback toasts */}
        <SonnerToaster position="top-center" richColors closeButton />
      </body>
    </html>
  );
}

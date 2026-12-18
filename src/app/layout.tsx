import "./globals.css";
import type { Metadata, Viewport } from "next";
export const metadata: Metadata = { title: "Tap card", description: "NFC digital business card platform" };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body className="min-h-dvh antialiased">{children}</body></html>);
}

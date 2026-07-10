import type { Metadata } from "next";
import { Martian_Mono } from "next/font/google";
import "./globals.css";
import { ScrollToTop } from "@/components/ScrollToTop";

const martianMono = Martian_Mono({
  variable: "--font-martian-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Maverick PDF Toolkit",
  description: "Merge, split, compress, convert, sign, and edit PDFs directly in your browser. Your files never leave your device. Zero uploads. Complete security and privacy.",
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${martianMono.variable} h-full dark`}>
      <body className="min-h-full bg-background text-text-primary antialiased selection:bg-accent/30 selection:text-white flex flex-col font-mono">
        {children}
        <ScrollToTop />
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { Fraunces, Inter, JetBrains_Mono } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  axes: ["opsz"],
});
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Lumora — Premium Marketplace", template: "%s · Lumora" },
  description:
    "Lumora is a premium multi-vendor marketplace — curated products from independent sellers, presented with a quiet-luxury experience.",
  applicationName: "Lumora",
  authors: [{ name: "Juwantara Digital Studio" }],
  openGraph: {
    title: "Lumora — Premium Marketplace",
    description: "Curated products from independent sellers, in a quiet-luxury experience.",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className={`${inter.variable} ${fraunces.variable} ${mono.variable} antialiased`}>
        {children}
        <Toaster richColors position="top-right" theme="dark" />
      </body>
    </html>
  );
}

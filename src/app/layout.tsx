import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Manrope } from "next/font/google";
import { Offline } from "@/components/offline";
import { product } from "@/config/product";
import "./globals.css";

const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"] });
const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: "italic",
});

export const metadata: Metadata = {
  title: { default: product.name, template: `%s | ${product.name}` },
  description: product.description,
  // Case pages must never show up in a search engine.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#f8f8f8",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${manrope.variable} ${instrumentSerif.variable} antialiased`}>
      <body className="relative min-h-dvh"><Offline />{children}</body>
    </html>
  );
}

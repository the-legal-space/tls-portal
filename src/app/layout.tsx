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
  // A page with no title of its own may be seen by a client, so it does not name us.
  title: { default: "Client Portal", template: `%s | ${product.name}` },
  description: product.description,
  // The Legal Space shield. Client pages replace it with their firm (`firmTab`).
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/shield.png", sizes: "180x180", type: "image/png" }], apple: "/shield.png" },
  // Case pages must never show up in a search engine.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#f8f8f8",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${manrope.variable} ${instrumentSerif.variable} antialiased`}>
      <body className="relative min-h-dvh"><Offline />{children}</body>
    </html>
  );
}

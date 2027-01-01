import type { Metadata } from "next";
import { product } from "@/config/product";

/**
 * The preview when someone shares a link to us on WhatsApp, LinkedIn or X.
 * Only for the pages lawyers see before they log in. Never put it in the layout or on a client page,
 * because a client must see their firm and not us.
 */
export function shareCard(title: string, description: string, path: string): Metadata {
  const image = { url: `${product.address}/share.jpg`, width: 1200, height: 630, alt: `${product.name} by ${product.company}. Fewer calls. Calmer clients.` };
  return {
    description,
    openGraph: { title, description, url: `${product.address}${path}`, siteName: product.name, type: "website", locale: "en_NG", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

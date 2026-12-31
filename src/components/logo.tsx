import { product } from "@/config/product";

/** The logo of the company behind the portal. `white` is for black backgrounds. */
export function Logo({ white = false, className = "" }: { white?: boolean; className?: string }) {
  // A small SVG that never changes, so Next.js image resizing would add nothing.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo.svg" alt={product.company} width={3819} height={510} className={`h-auto ${white ? "invert" : ""} ${className}`} />;
}

/** Only the shield, in white, for the folded menu. */
export function LogoMark({ className = "" }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo-mark.svg" alt={product.company} width={439} height={510} className={`h-auto invert ${className}`} />;
}

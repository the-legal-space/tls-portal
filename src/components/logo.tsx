import { product } from "@/config/product";

/**
 * The logo of the product: our shield, then the name with its first word in the italic serif.
 * Its size follows the text size. `white` is for black backgrounds. Clients of a firm never see it.
 */
export function Logo({ white = false, className = "" }: { white?: boolean; className?: string }) {
  const [first, ...rest] = product.name.split(" ");
  return (
    <span className={`flex items-center gap-[0.4em] leading-none font-semibold tracking-tight whitespace-nowrap ${className}`}>
      {/* A small SVG that never changes, so Next.js image resizing would add nothing. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-mark.svg" alt="" width={439} height={510} className={`h-[1.5em] w-auto shrink-0 ${white ? "invert" : ""}`} />
      <span><span className="font-serif text-[1.2em] font-normal italic">{first}</span> {rest.join(" ")}</span>
    </span>
  );
}

/** Only the shield, in white, for the folded menu. */
export function LogoMark({ className = "" }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo-mark.svg" alt={product.name} width={439} height={510} className={`h-auto invert ${className}`} />;
}

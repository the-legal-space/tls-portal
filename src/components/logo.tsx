import { product } from "@/config/product";

/**
 * The logo of the product: only its name, with the first word in the italic serif. There is no symbol.
 * Its size follows the text size. `short` shows only the first word, for the folded menu.
 * Clients of a firm never see it.
 */
export function Logo({ short = false, className = "" }: { short?: boolean; className?: string }) {
  const [first, ...rest] = product.name.split(" ");
  return (
    <span className={`leading-none font-semibold tracking-tight whitespace-nowrap ${className}`}>
      <span className="font-serif text-[1.2em] font-normal italic">{first}</span>
      {short ? <span className="sr-only"> {rest.join(" ")}</span> : ` ${rest.join(" ")}`}
    </span>
  );
}

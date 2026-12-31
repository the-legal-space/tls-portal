import { textOn } from "@/lib/colour";
import type { Firm } from "@/lib/types";

/** The firm's colour across the top of the page. The parent must be `relative`. */
export function FirmStripe({ colour }: { colour: string }) {
  return <div className="absolute inset-x-0 top-0 h-1.5" style={{ background: colour }} aria-hidden="true" />;
}

export function FirmBadge({ firm }: { firm: Firm }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      {firm.logo ? (
        // Any shape of logo fits here without being cut or stretched.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={firm.logo} alt="" className="h-10 max-w-32 shrink-0 object-contain object-left" />
      ) : (
      <span
        className="grid size-10 shrink-0 place-items-center rounded-xl text-sm font-bold"
        style={{ background: firm.colour, color: textOn(firm.colour) }}
        aria-hidden="true"
      >
        {firm.initials}
      </span>
      )}
      <span className="truncate font-semibold">{firm.name}</span>
    </div>
  );
}

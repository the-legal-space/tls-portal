import { textOn } from "./colour";
import { SLUG } from "./slug";

/**
 * The one line a firm pastes into its website. A plain link and no script, so it works
 * on any website and cannot slow it down or break it. It goes to the firm's own login page. It opens a new tab, because
 * browsers such as Safari block a login inside another website.
 */
export function loginButtonCode(address: string, slug: string, colour: string) {
  if (!/^https?:\/\/[a-z0-9.:[\]-]+$/i.test(address) || !SLUG.test(slug) || !/^#[0-9a-f]{6}$/i.test(colour)) throw new Error("Bad address, firm or colour");
  const style = [
    "display:inline-block", "padding:14px 28px", "border-radius:999px", `background:${colour}`, `color:${textOn(colour)}`,
    "font:600 16px/1.25 system-ui,sans-serif", "text-decoration:none",
  ].join(";");
  return `<a href="${address}/f/${slug}" target="_blank" rel="noopener" style="${style}">Client Login</a>`;
}

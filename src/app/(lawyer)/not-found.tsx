import Link from "next/link";
import { darkPill, Notice } from "@/components/ui";

export default function CaseNotFound() {
  return (
    <Notice title="We could not find this case" action={<Link href="/cases" className={darkPill}>Back to cases</Link>}>
      Go back to your case list and pick it again.
    </Notice>
  );
}

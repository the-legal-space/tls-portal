import Link from "next/link";
import { darkPill, Notice } from "@/components/ui";

export default function ClientNotFound() {
  return (
    <Notice title="We could not find this client" action={<Link href="/clients" className={darkPill}>Back to clients</Link>}>
      Go back to your client list and pick them again.
    </Notice>
  );
}

import { Notice } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-6 pt-16">
      <Notice title="We could not find this page">
        Check the link and try again. If it still does not work, contact your law firm.
      </Notice>
    </main>
  );
}

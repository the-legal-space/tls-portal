import { ArrowUpRight, FileLock2, KeyRound, MessageSquareLock, UsersRound } from "lucide-react";
import type { Metadata } from "next";
import { darkPill, FolderCard, PageTitle } from "@/components/ui";
import { product } from "@/config/product";

export const metadata: Metadata = { title: "Privacy" };

// Only say what the portal really does. Check this page whenever the security rules change.
const sections = [
  {
    icon: UsersRound, tone: "rose", title: "Who can see a case",
    points: [
      "Your firm sees only its own clients and cases. Other firms cannot see them.",
      "Only people your firm's admin invites can join. When the admin removes someone, they lose access at once.",
      "We check every firm and lawyer before they can use the portal.",
      "A client sees only the cases linked to them.",
    ],
  },
  {
    icon: MessageSquareLock, tone: "sky", title: "What is in a message",
    points: [
      "Messages carry your firm's name only. They can say there is a court date, but never the date or any case details.",
      "The link in a message does not open the case by itself. The client must log in first.",
    ],
  },
  {
    icon: KeyRound, tone: "lilac", title: "How clients log in",
    points: [
      "Clients use a code sent to their phone. There is no password to lose.",
      "A code stops working after 5 minutes. Too many wrong tries block it.",
      "The login page never says whether a phone number is registered.",
    ],
  },
  {
    icon: FileLock2, tone: "mint", title: "Documents and records",
    points: [
      "Documents and voice notes are private. Only your firm and the client on that case can open them.",
      "We keep a record each time a case, document or voice note is opened.",
    ],
  },
] as const;

export default function PrivacyPage() {
  return (
    <div className="max-w-4xl">
      <PageTitle first="Privacy," note={`How ${product.name} looks after your clients' information.`}>in plain words</PageTitle>
      <div className="grid gap-6 md:grid-cols-2">
        {sections.map(({ icon: Icon, tone, title, points }) => (
          <FolderCard key={title} fill tone={tone} title={title} side={<Icon className="size-4" aria-hidden="true" />}>
            <ul className="-my-5 divide-y divide-line text-sm leading-relaxed">
              {points.map((p) => <li key={p} className="py-5">{p}</li>)}
            </ul>
          </FolderCard>
        ))}
      </div>
      {product.website && (
        <a href={product.website} target="_blank" rel="noreferrer" className={`${darkPill} mt-6`}>
          Read more on our website <ArrowUpRight className="size-4" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}

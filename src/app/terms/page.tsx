import type { Metadata } from "next";
import { Big, SitePage } from "@/components/site";
import { LATE_DAYS, UPDATE_CREDITS, VOICE_UPDATE_CREDITS } from "@/config/plans";
import { product } from "@/config/product";
import { formatDate } from "@/lib/dates";
import { shareCard } from "@/lib/share-card";

export const metadata: Metadata = {
  title: "Terms",
  ...shareCard(`Terms | ${product.name}`, `The terms for law firms that use ${product.name}.`, "/terms"),
  robots: { index: !product.testPayments, follow: !product.testPayments },
};

const TERMS: [string, string[]][] = [
  ["Who this is between", [
    `${product.company} runs ${product.name}. In these terms, "we" means ${product.company} and "you" means your firm, or you if you work alone.`,
    "The person who signs up must have the right to agree for the firm.",
  ]],
  ["Your account", [
    "We check every firm and lawyer before they can start. We can say no.",
    "Give us true details, and tell us when they change.",
    "Keep your password to yourself. Remove a lawyer from your team as soon as they leave.",
    "You are responsible for what your lawyers do in the portal.",
  ]],
  ["Your clients", [
    "Add a client only if they agreed to get messages about their case by WhatsApp or SMS.",
    "Check the phone number. Messages go to the number you enter.",
    "You are responsible for what you post, and for telling your client what they need to know. A message can be late or fail, so do not rely on the portal alone for a court date or anything urgent.",
  ]],
  ["Client information", [
    "What you post about a case belongs to you and your client, not to us.",
    "Under the Nigeria Data Protection Act 2023, you decide what client information goes in. We keep it and show it only to run the portal for you.",
    "We do not sell it. Our staff do not look at your clients or cases.",
    "We use other companies to store data and send messages. They get only what they need to do that.",
    "If client information is lost or seen by someone who should not see it, we tell you as soon as we know.",
    "You can ask us for a copy of your information, or to delete it. We do so unless the law says we must keep it.",
  ]],
  ["Plans and credits", [
    `You pay before you post. An update uses ${UPDATE_CREDITS} credits, or ${VOICE_UPDATE_CREDITS} with a voice note.`,
    "The price is the one you see when you pay. A new price never changes a plan you already paid for.",
    `Credits you do not use expire when your plan ends. If you renew within ${LATE_DAYS} days after that, they roll over to the next month, once.`,
    "We do not give money back for credits that were used or that expired. If we charge you by mistake, we give it back.",
    "Credits stay used when you remove an update.",
  ]],
  ["What you must not do", [
    "Do not use the portal to break the law, to harass anyone, or to send adverts.",
    "Do not try to see another firm's cases or to break the portal.",
  ]],
  ["Stopping", [
    "You can stop at any time. Your clients can still see what you posted before.",
    "We can pause or close an account that breaks these terms. We tell you why, unless the law stops us.",
  ]],
  ["Our part", [
    "We work to keep the portal open and safe. We cannot promise that it will never stop or have a fault.",
    "We do not give legal advice, and we are not part of your work for your client.",
  ]],
  ["Changes and the law", [
    "If we change these terms in a way that matters, we tell your admin before it starts.",
    "The law of Nigeria applies to these terms.",
  ]],
];

export default function TermsPage() {
  return (
    <SitePage>
      <main className="rounded-[2rem] bg-white px-6 py-10 sm:p-12 lg:p-16">
        <Big as="h1" first="Our">terms</Big>
        <p className="mt-4 text-sm text-muted">For law firms and lawyers. From {formatDate(product.termsFrom)}.</p>
        <div className="mt-12 divide-y divide-line border-t border-line">
          {TERMS.map(([title, lines], i) => (
            <section key={title} className="grid gap-4 py-8 lg:grid-cols-[18rem_1fr] lg:gap-12">
              <h2 className="text-lg font-semibold">{i + 1}. {title}</h2>
              <div className="grid max-w-2xl gap-3 leading-relaxed text-neutral-700">{lines.map((line) => <p key={line}>{line}</p>)}</div>
            </section>
          ))}
        </div>
      </main>
    </SitePage>
  );
}

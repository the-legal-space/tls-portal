import { ArrowRight, CalendarDays, Check, ChevronDown, Eye, FileText, Lock, Mic, Play, ShieldCheck, UserRoundCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Big, SitePage } from "@/components/site";
import { darkPill, lightPill } from "@/components/ui";
import { count, LATE_DAYS, naira, PLANS, UPDATE_CREDITS, updatesIn, VOICE_UPDATE_CREDITS, YEAR_PRICE_MONTHS } from "@/config/plans";
import { READY_LINES } from "@/config/ready-lines";
import { product } from "@/config/product";
import { messageText } from "@/lib/message";

const description = "Post a case update in under a minute. Your client gets a message and sees it on their phone.";

export const metadata: Metadata = {
  title: { absolute: `${product.name} by ${product.company}` },
  description,
  openGraph: { title: "Fewer calls. Calmer clients.", description, siteName: product.name, type: "website" },
  // Search engines may list this page only once real firms can use the portal.
  robots: { index: !product.testPayments, follow: !product.testPayments },
};

const tile = "min-w-0 overflow-hidden rounded-[2rem]";
const white = `${tile} bg-white`;
const FIRM = "ABC Chambers";

export default function HomePage() {
  return (
    <SitePage>
      <main>
        <Hero />
        <Steps />
        <Features />
        <Security />
        <Prices />
        <Questions />
        <section className={`${tile} wave wave-quiet mt-6 px-6 py-16 text-center text-white sm:px-12 sm:py-24`}>
          <Big first="Start" className="text-4xl leading-[1.08] sm:text-6xl">with one case</Big>
          <p className="mx-auto mt-5 max-w-md leading-relaxed text-neutral-300">Sign up, add a client and post an update. We check every firm before it can start.</p>
          <Link href="/signup" className={`${lightPill} mt-8 min-h-13 border-white px-7 text-base text-ink`}>
            Sign up your firm <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </section>
      </main>
    </SitePage>
  );
}

function Hero() {
  return (
    <section className="grid gap-6 md:grid-cols-2 lg:grid-cols-12">
      <div className={`${white} flex flex-col justify-between gap-12 p-6 sm:p-10 md:col-span-2 lg:col-span-8 lg:min-h-[27rem]`}>
        <Big as="h1" first="Fewer" className="text-5xl leading-[1.02] sm:text-7xl xl:text-8xl">calls.<br />Calmer clients.</Big>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <p className="max-w-sm text-lg leading-relaxed text-muted">{description}</p>
          <Link href="/signup" className={`${darkPill} min-h-13 shrink-0 px-7 text-base`}>
            Sign up your firm <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className={`${tile} wave wave-tall relative flex min-h-[30rem] justify-center px-6 pt-10 md:col-span-2 lg:col-span-4 lg:row-span-2`}>
        <Phone />
      </div>

      <div className={`${tile} bg-sky p-6 sm:p-8 md:col-span-2 lg:col-span-4`}>
        <p className="text-sm font-semibold">Tap a line. Send.</p>
        <div aria-hidden="true" className="mt-6 flex flex-wrap gap-2">
          {[0, 1, 9, 2, 4, 12].map((i) => (
            <span key={i} className={`rounded-full px-4 py-2.5 text-sm font-medium ${i === 9 ? "bg-ink text-white" : "bg-white"}`}>{READY_LINES[i].label}</span>
          ))}
        </div>
      </div>
      <Number tone="bg-butter" big={naira(UPDATE_CREDITS)}>for each update</Number>
      <Number tone="bg-mint" big="0">apps for your client to install</Number>
    </section>
  );
}

const Number = ({ tone, big, children }: { tone: string; big: string; children: ReactNode }) => (
  <div className={`${tile} ${tone} flex min-h-44 flex-col justify-between gap-8 p-6 lg:col-span-2`}>
    <p className="text-5xl font-semibold tracking-tight">{big}</p>
    <p className="text-sm leading-snug font-medium">{children}</p>
  </div>
);

/** What a client sees: the message, then the case. Drawn here, so it is always sharp and never out of date. */
function Phone() {
  return (
    <div aria-hidden="true" className="flex w-full max-w-72 flex-col rounded-t-[2.75rem] border-x-8 border-t-8 border-neutral-800 bg-canvas px-4 pt-3 text-ink">
      <span className="mx-auto h-5 w-20 rounded-full bg-neutral-800" />
      <div className="mt-5 rounded-2xl bg-mint p-4 text-[0.8125rem] leading-relaxed">
        {messageText(FIRM, true)}
        <span className="mt-1 block text-right text-[0.6875rem] text-muted">10:42</span>
      </div>
      <div className="mt-5 flex items-center gap-3">
        <span className="grid size-9 place-items-center rounded-full bg-[#1a56db] text-xs font-bold text-white">AC</span>
        <span className="text-sm font-semibold">{FIRM}</span>
      </div>
      <div className="mt-4 rounded-2xl bg-rose">
        <p className="px-4 py-2 text-xs font-semibold">Latest update</p>
        <div className="rounded-2xl bg-white p-4">
          <p className="text-sm leading-snug font-semibold">{READY_LINES[9].text}</p>
          <p className="mt-2 text-xs text-muted">Today, 10:41</p>
        </div>
      </div>
      <div className="mt-4 rounded-t-2xl bg-sky">
        <p className="px-4 py-2 text-xs font-semibold">Next court date</p>
        <div className="rounded-t-2xl bg-white p-4 pb-8">
          <p className="text-sm font-semibold">Thursday 21 January</p>
        </div>
      </div>
    </div>
  );
}

const STEPS = [
  ["Add your client", "Their name, phone number and case."],
  ["Post an update", "Tap a ready line, type your own or record a voice note."],
  ["They get a message", "It says there is an update from your firm. No case details."],
  ["They see the case", "They tap the link, enter a code and read it."],
];

function Steps() {
  return (
    <section id="how" className="scroll-mt-6 pt-20 sm:pt-28">
      <Big first="How">it works</Big>
      <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(([title, text], i) => (
          <li key={title} className={`${white} flex min-h-52 flex-col justify-between gap-10 p-6 lg:min-h-72 lg:justify-start lg:gap-24`}>
            <span aria-hidden="true" className="font-serif text-4xl text-muted italic">{i + 1}</span>
            <div>
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Feature({ tone, title, text, className = "", children }: { tone: string; title: string; text: string; className?: string; children: ReactNode }) {
  return (
    <div className={`${tile} ${tone} flex flex-col justify-between gap-10 p-6 sm:p-8 ${className}`}>
      <div>
        <h3 className="text-2xl leading-tight font-semibold tracking-tight">{title}</h3>
        <p className="mt-3 max-w-sm leading-relaxed text-neutral-700">{text}</p>
      </div>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

const BARS = [30, 55, 80, 45, 95, 60, 35, 70, 100, 50, 75, 40, 65, 90, 45, 25, 60, 85, 50, 35, 70, 45, 30, 55];

function Features() {
  return (
    <section className="pt-20 sm:pt-28">
      <Big first="Everything">your client asks for</Big>
      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Feature tone="bg-lilac" className="lg:row-span-2" title="Your firm's name, not ours" text="Put a Client Login button on your own website. Clients see your logo and your colour.">
          <div className="-mb-6 overflow-hidden rounded-t-2xl bg-white sm:-mb-8">
            <div className="flex gap-1.5 border-b border-line px-4 py-3"><i className="size-2.5 rounded-full bg-tab" /><i className="size-2.5 rounded-full bg-tab" /><i className="size-2.5 rounded-full bg-tab" /></div>
            <div className="p-5 pb-10">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold">{FIRM}</span>
                <span className="rounded-full bg-[#1a56db] px-4 py-2 text-xs font-semibold text-white">Client Login</span>
              </div>
              <div className="mt-8 h-3 w-4/5 rounded-full bg-head" /><div className="mt-3 h-3 w-3/5 rounded-full bg-head" />
              <div className="mt-8 h-28 rounded-2xl bg-head" />
            </div>
          </div>
        </Feature>
        <Feature tone="bg-rose" className="lg:col-span-2" title="Say it, if that is faster" text={`Record a voice note of up to ${product.voiceMinutes} minutes. Your client plays it inside the portal.`}>
          <div className="flex items-center gap-4 rounded-full bg-white p-2 pr-6">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-white"><Play className="size-4" /></span>
            <span className="flex h-9 min-w-0 flex-1 items-center gap-1 overflow-hidden">
              {BARS.map((h, i) => <i key={i} className={`w-1 shrink-0 grow rounded-full ${i < 9 ? "bg-ink" : "bg-tab"}`} style={{ height: `${h}%`, maxWidth: 6 }} />)}
            </span>
            <span className="text-sm font-semibold">1:24</span><Mic className="size-4 shrink-0 text-muted" />
          </div>
        </Feature>
        <Feature tone="bg-sky" title="Files and court dates" text="The next date and every document, in one place.">
          <div className="grid gap-2 text-sm font-semibold">
            <span className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3.5"><CalendarDays className="size-4 shrink-0" /> Court, 21 January</span>
            <span className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3.5"><FileText className="size-4 shrink-0" /> Hearing notice.pdf</span>
          </div>
        </Feature>
        <Feature tone="bg-mint" title="Know it arrived" text="See if the message was delivered. Try again if it was not.">
          <div className="grid gap-2 text-sm font-semibold">
            <span className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3.5">Delivered <Check className="size-4 shrink-0" /></span>
            <span className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-2">Not delivered <span className="rounded-full bg-ink px-4 py-2 text-xs text-white">Try again</span></span>
          </div>
        </Feature>
      </div>
    </section>
  );
}

const SAFE = [
  { icon: Lock, title: "A code comes first", text: "The link in a message does not open a case by itself. A new phone needs a code." },
  { icon: UserRoundCheck, title: "We check every firm", text: "Our staff approve each firm by hand. They never see your clients or cases." },
  { icon: ShieldCheck, title: "Your cases stay yours", text: "Another firm cannot see them. A client sees only their own." },
  { icon: Eye, title: "Every view is logged", text: "We record who opened a case or file, and when." },
];

function Security() {
  return (
    <section id="security" className="scroll-mt-6 pt-20 sm:pt-28">
      <div className={`${white} grid gap-3 p-3 lg:grid-cols-2`}>
        <div className="wave wave-tall flex min-h-72 flex-col justify-end rounded-3xl p-6 text-white sm:p-10">
          <p className="max-w-xs text-xl leading-snug font-semibold">{messageText(FIRM)}</p>
          <p className="mt-3 text-sm text-neutral-300">This is all a message says.</p>
        </div>
        <div className="p-3 pt-8 sm:p-8">
          <Big first="Private">by design</Big>
          <p className="mt-5 max-w-md leading-relaxed text-muted">What you tell a client stays between you and them.</p>
          <ul className="mt-10 grid gap-3 sm:grid-cols-2">
            {SAFE.map(({ icon: Icon, title, text }) => (
              <li key={title} className="rounded-3xl bg-canvas p-6">
                <Icon className="size-5" aria-hidden="true" />
                <h3 className="mt-8 font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Prices() {
  return (
    <section id="prices" className="scroll-mt-6 pt-20 sm:pt-28">
      <Big first="Simple">prices</Big>
      <p className="mt-5 max-w-lg leading-relaxed text-muted">1 credit is ₦1. An update uses {UPDATE_CREDITS} credits, or {VOICE_UPDATE_CREDITS} with a voice note. Every plan has everything.</p>
      <ul className="mt-10 grid gap-6 lg:grid-cols-3">
        {PLANS.map((p) => {
          const dark = p.id === "firm";
          return (
            <li key={p.id} className={`${tile} flex flex-col p-6 sm:p-8 ${dark ? "bg-ink text-white" : "bg-white"}`}>
              <h3 className="font-semibold">{p.name}</h3>
              <p className="mt-10 text-5xl font-semibold tracking-tight">{naira(p.price)}</p>
              <p className={`mt-2 text-sm ${dark ? "text-neutral-300" : "text-muted"}`}>a month</p>
              <p className={`mt-8 mb-8 border-t pt-6 text-sm leading-relaxed ${dark ? "border-neutral-700" : "border-line"}`}>{count(p.credits)} credits, about {updatesIn(p.credits)} updates</p>
              <Link href="/signup" className={`${dark ? `${lightPill} border-white text-ink` : darkPill} mt-auto w-full`}>Sign up</Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-6 max-w-2xl text-sm leading-relaxed text-muted">
        Pay for a year and get {12 - YEAR_PRICE_MONTHS} months free. Credits you do not use expire when your plan ends. Renew within {LATE_DAYS} days and they roll over to the next month, once.
      </p>
    </section>
  );
}

const QUESTIONS = [
  ["Does my client need an app or a password?", "No. They tap the link, or the button on your website, and enter a code sent to their phone. The phone stays signed in for 30 days."],
  ["Do I need a website?", "No. Every firm gets its own login page. Put the link in your WhatsApp profile, your emails or on your letterhead."],
  ["I work alone. Can I use it?", "Yes. Sign up as a lawyer who works alone."],
  ["What if I post on the wrong case?", "Remove the update. Your client stops seeing it at once. The credits stay used."],
  ["What happens if I stop paying?", "You cannot post new updates. Your clients can still see their cases."],
];

function Questions() {
  return (
    <section className="grid gap-10 pt-20 pb-14 sm:pt-28 sm:pb-22 lg:grid-cols-[1fr_2fr]">
      <Big first="Good">questions</Big>
      <div className={`${white} divide-y divide-line px-6 sm:px-8`}>
        {QUESTIONS.map(([question, answer]) => (
          <details key={question} className="group">
            <summary className="flex min-h-16 list-none items-center justify-between gap-4 py-5 font-semibold [&::-webkit-details-marker]:hidden">
              {question} <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <p className="max-w-xl pb-6 leading-relaxed text-muted">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

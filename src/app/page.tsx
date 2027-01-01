import { ArrowRight, Check, ChevronDown, Eye, Lock, Play, ShieldCheck, UserRoundCheck } from "lucide-react";
import type { Metadata } from "next";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { DemoVideo } from "@/components/demo-video";
import { Big, SitePage } from "@/components/site";
import { darkPill, lightPill } from "@/components/ui";
import { LATE_DAYS, naira, PLANS, UPDATE_CREDITS, updatesIn, VOICE_UPDATE_CREDITS, YEAR_PRICE_MONTHS } from "@/config/plans";
import { READY_LINES } from "@/config/ready-lines";
import { product } from "@/config/product";
import photo from "@/images/client-on-phone.webp";
import caseScreen from "@/images/screen-case.webp";
import casesScreen from "@/images/screen-cases.webp";
import firmScreen from "@/images/screen-firm.webp";
import postScreen from "@/images/screen-post.webp";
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
const gap = "pt-20 sm:pt-28";
const FIRM = "ABC Chambers";
const after = (seconds: number) => ({ animationDelay: `${seconds}s` }) as CSSProperties;

export default function HomePage() {
  return (
    <SitePage>
      <main>
        <Hero />
        <Lines />
        <section className={gap}>
          <Big first="Watch" className="text-4xl leading-[1.08] sm:text-6xl">one update, start to finish</Big>
          <div className={`${tile} reveal mt-10`}>
            <DemoVideo label="A lawyer posts an update. The client gets a message, enters a code and sees the case. No sound." />
          </div>
        </section>
        <Steps />
        <Features />
        <Security />
        <Prices />
        <Questions />
        <section className={`${tile} dots reveal flex min-h-[34rem] flex-col justify-between gap-10 bg-sky p-6 py-10 sm:p-12 lg:min-h-[38rem]`}>
          <div>
            <Big first="Start" className="text-6xl leading-[1] sm:text-8xl">with<br />one case</Big>
            <p className="mt-6 max-w-sm text-lg leading-relaxed text-neutral-800">Add one client. Post one update. They see it on their phone, and nobody has to call.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/signup" className={`${darkPill} min-h-13 px-7 text-base`}>Sign up your firm <ArrowRight className="size-4" aria-hidden="true" /></Link>
            <Link href="/login" className={`${lightPill} min-h-13 border-white px-7 text-base`}>Log in</Link>
          </div>
        </section>
      </main>
    </SitePage>
  );
}

/** A real screen of the portal in a phone. It runs off the bottom of whatever holds it. */
function Phone({ screen, alt, sizes, preload, className = "" }: { screen: StaticImageData; alt: string; sizes: string; preload?: boolean; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-t-[2.25rem] border-x-[6px] border-t-[6px] border-neutral-900 bg-neutral-900 shadow-2xl ${className}`}>
      <Image src={screen} alt={alt} sizes={sizes} preload={preload} className="w-full rounded-t-[1.85rem]" />
    </div>
  );
}

/** The message a client gets, as it pops up on their phone. */
function Message({ courtDate = false, className = "", style }: { courtDate?: boolean; className?: string; style?: CSSProperties }) {
  return (
    <div style={style} className={`rounded-3xl bg-mint p-4 text-sm leading-snug text-ink shadow-2xl ${className}`}>
      <p className="font-medium">{messageText(FIRM, courtDate)}</p>
      <p className="mt-1.5 text-right text-xs text-neutral-700">Now</p>
    </div>
  );
}

function Hero() {
  return (
    <section className={`${tile} hero-wave grid text-white lg:h-[39rem] lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]`}>
      <div className="flex flex-col justify-center p-6 pt-10 sm:p-12 lg:pr-0">
        <Big as="h1" first="Fewer" className="text-[10.2vw] leading-[1.04] sm:text-[4.25rem] xl:text-[5.25rem]">calls.<br /><span className="whitespace-nowrap">Calmer clients.</span></Big>
        <p className="mt-6 max-w-md text-lg leading-relaxed text-neutral-300">{description}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/signup" className={`${lightPill} min-h-13 border-white px-7 text-base text-ink`}>
            Sign up your firm <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
      <div className="relative h-[25rem] sm:h-[32rem] lg:h-full">
        <div className="enter absolute top-12 right-5 bottom-0 left-[34%] overflow-hidden rounded-t-2xl bg-canvas sm:right-8 sm:left-[26%] lg:top-20 lg:left-[24%]" style={after(0.1)}>
          <Image src={casesScreen} alt="The lawyer's list of cases" sizes="(width >= 40rem) 56rem, 44rem" preload className="w-[44rem] max-w-none sm:w-[56rem]" />
        </div>
        <div className="enter absolute top-20 left-6 w-52 sm:left-12 sm:w-64 lg:top-36 lg:left-6 lg:w-72" style={after(0.3)}>
          <Phone screen={caseScreen} alt="What the client sees: the latest update, the next court date and the documents" sizes="18rem" preload />
        </div>
        <Message courtDate className="pop absolute top-4 left-10 w-56 sm:left-24 sm:w-72 lg:top-20 lg:left-16" style={after(1)} />
        <p className="pop absolute right-9 bottom-8 flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white shadow-2xl sm:right-12 lg:bottom-12" style={after(1.7)}>
          <Check className="size-4" aria-hidden="true" /> Delivered
        </p>
      </div>
    </section>
  );
}

/** The ready lines in big type, always moving, from one edge of the screen to the other. */
function Lines() {
  return (
    <section className="pt-16 sm:pt-20" aria-label="Ready lines">
      <p className="text-sm font-semibold text-muted">Tap a line and send. No typing.</p>
      <div className="relative left-1/2 mt-3 w-screen -translate-x-1/2 overflow-hidden">
        <div className="marquee flex w-max text-4xl font-semibold tracking-tight sm:text-6xl">
          {[false, true].map((copy) => (
            <ul key={String(copy)} aria-hidden={copy} className="flex shrink-0 items-baseline gap-x-10 pt-1 pr-10 pb-3">
              {[0, 1, 2, 4, 9, 12, 3, 5].map((i, n) => (
                <li key={i} className={`whitespace-nowrap ${n % 2 ? "font-serif text-[1.1em] leading-[1.1] font-normal italic" : ""}`}>{READY_LINES[i].label}</li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}

const chip = "rounded-full px-3 py-2 text-xs font-semibold whitespace-nowrap";
const STEPS: { title: string; text: string; tone: string; picture: ReactNode }[] = [
  { title: "Add your client", text: "Their name, phone number and case.", tone: "bg-lilac",
    picture: <><span className={`${chip} bg-white`}>Chinedu Okafor</span><span className={`${chip} bg-white`}>0800 000 0001</span></> },
  { title: "Post an update", text: "Tap a ready line, type or record your voice.", tone: "bg-butter",
    picture: <><span className={`${chip} bg-white`}>{READY_LINES[0].label}</span><span className={`${chip} bg-ink text-white`}>{READY_LINES[1].label}</span></> },
  { title: "They get a message", text: "It names your firm and gives no case details.", tone: "bg-mint",
    picture: <span className="rounded-2xl bg-white px-3 py-2 text-xs leading-snug font-semibold">{messageText(FIRM)}</span> },
  { title: "They see the case", text: "The latest update, next court date and files.", tone: "bg-sky",
    picture: <><span className={`${chip} bg-white`}>Court, 21 January</span><span className={`${chip} bg-white`}>Hearing notice.pdf</span></> },
];

function Steps() {
  return (
    <section id="how" className={`scroll-mt-6 grid gap-6 lg:grid-cols-[5fr_7fr] ${gap}`}>
      <div className={`${tile} reveal relative aspect-[3/4] max-lg:max-h-[38rem] max-lg:w-full lg:aspect-auto`}>
        <Image src={photo} alt="A client reading a message on a phone at home" fill sizes="(width >= 64rem) 32rem, 100vw" className="zoom object-cover object-top lg:object-[50%_70%]" />
        <Message className="reveal absolute top-5 left-5 w-60" />
      </div>
      <div className="flex flex-col gap-6 max-lg:pt-6">
        <Big first="How" className="text-4xl leading-[1.08] sm:text-6xl">it works</Big>
        <ol className="grid flex-1 gap-6 sm:grid-cols-2">
          {STEPS.map(({ title, text, tone, picture }, i) => (
            <li key={title} className={`${tile} reveal flex flex-col justify-between gap-6 bg-white p-3`}>
              <div aria-hidden="true" className={`flex min-h-28 flex-1 items-center gap-4 rounded-3xl p-4 ${tone}`}>
                <span className="w-9 shrink-0 text-center font-serif text-6xl italic">{i + 1}</span>
                <span className="flex min-w-0 flex-1 flex-col items-end gap-2">{picture}</span>
              </div>
              <div className="px-3 pb-3">
                <h3 className="text-xl font-semibold tracking-tight">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const Words = ({ title, children }: { title: string; children: ReactNode }) => (
  <div>
    <h3 className="text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">{title}</h3>
    <p className="mt-3 max-w-sm leading-relaxed text-neutral-700">{children}</p>
  </div>
);

const BARS = [30, 55, 80, 45, 95, 60, 35, 70, 100, 50, 75, 40, 65, 90, 45, 25, 60, 85, 50, 35, 70, 45, 30, 55];

function Features() {
  return (
    <section className={gap}>
      <Big first="Made" className="max-w-3xl text-4xl leading-[1.08] sm:text-6xl">for a busy lawyer on a phone</Big>
      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        <div className={`${tile} reveal grid bg-lilac sm:grid-cols-2 lg:col-span-2 lg:h-96`}>
          <div className="flex flex-col justify-between gap-8 p-6 pb-10 sm:p-8">
            <Words title="Your firm's name, not ours">Put a Client Login button on your own website. Clients see your logo and your colour.</Words>
            <div aria-hidden="true" className="rounded-3xl bg-white p-2">
              <p className="flex items-center gap-1.5 px-3 pt-2 pb-3 text-xs text-muted"><i className="size-2 rounded-full bg-tab" /><i className="size-2 rounded-full bg-tab" /><span className="ml-1.5">Your website</span></p>
              <p className="flex items-center justify-between gap-2 rounded-2xl bg-canvas py-3 pr-3 pl-4 text-sm font-semibold">{FIRM}<span className="reveal rounded-full bg-[#1a56db] px-4 py-2.5 text-xs whitespace-nowrap text-white">Client Login</span></p>
            </div>
          </div>
          <div className="h-80 px-10 sm:h-96 sm:px-6 sm:pt-8"><Phone screen={firmScreen} alt="A firm's own login page, in its own colour" sizes="18rem" className="mx-auto max-w-72" /></div>
        </div>
        <div className={`${tile} reveal flex flex-col bg-butter lg:row-span-2`}>
          <div className="p-6 pb-8 sm:p-8"><Words title="Post in under a minute">Pick the case. Tap a line. Send.</Words></div>
          <div className="relative h-96 px-8 lg:h-auto lg:flex-1"><Phone screen={postScreen} alt="The page where a lawyer posts an update" sizes="20rem" className="mx-auto max-w-80 lg:absolute lg:inset-x-8 lg:top-0" /></div>
        </div>
        <div className={`${tile} reveal flex flex-col justify-between gap-8 bg-rose p-6 sm:p-8`}>
          <Words title="Or just say it">A voice note of up to {product.voiceMinutes} minutes.</Words>
          <div aria-hidden="true" className="flex items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-full bg-ink text-white"><Play className="size-5" /></span>
            <span className="relative h-16 min-w-0 flex-1">
              {["opacity-20", "play"].map((look) => (
                <span key={look} className={`absolute inset-0 flex items-center justify-between ${look}`}>
                  {BARS.map((h, i) => <i key={i} className="w-1 rounded-full bg-ink" style={{ height: `${h}%` }} />)}
                </span>
              ))}
            </span>
          </div>
        </div>
        <div className={`${tile} reveal flex flex-col justify-between gap-8 bg-ink p-6 text-white sm:p-8`}>
          <div>
            <h3 className="text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">Nothing to install</h3>
            <p className="mt-3 leading-relaxed text-neutral-300">No app. No password. A code opens the case.</p>
          </div>
          <div aria-hidden="true" className="grid grid-cols-6 gap-1.5">
            {[4, 0, 7, 1, 9, 2].map((n, i) => <span key={i} className="reveal grid aspect-[3/4] max-h-16 w-full place-items-center rounded-xl bg-white/15 text-2xl font-semibold">{n}</span>)}
          </div>
        </div>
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
    <section id="security" className={`scroll-mt-6 ${gap}`}>
      <div className={`${tile} reveal bg-mint p-6 py-10 sm:p-12`}>
        <Big first="Private" className="text-5xl leading-[1.02] sm:text-7xl">by design</Big>
        <ul className="mt-12 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {SAFE.map(({ icon: Icon, title, text }) => (
            <li key={title} className="border-t border-ink/20 pt-5">
              <h3 className="flex items-center gap-2.5 font-semibold"><Icon className="size-5 shrink-0" aria-hidden="true" /> {title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-700">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Prices() {
  return (
    <section id="prices" className={`scroll-mt-6 ${gap}`}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <Big first="Only" className="text-5xl leading-[1.02] sm:text-7xl">{naira(UPDATE_CREDITS)} an update</Big>
        <p className="max-w-sm leading-relaxed text-muted">{naira(VOICE_UPDATE_CREDITS)} with a voice note. 1 credit is ₦1, and every plan has everything.</p>
      </div>
      <div className={`${tile} reveal mt-10 bg-white`}>
        <ul className="grid divide-y divide-line lg:grid-cols-3 lg:divide-x lg:divide-y-0">
          {PLANS.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-4 p-6 sm:p-8 lg:block">
              <div>
                <h3 className="font-semibold">{p.name}</h3>
                <p className="mt-1 text-sm text-muted">About {updatesIn(p.credits)} updates</p>
              </div>
              <p className="text-right text-3xl font-semibold tracking-tight sm:text-4xl lg:mt-8 lg:text-left lg:text-5xl">
                {naira(p.price)}<span className="block text-sm font-normal tracking-normal text-muted lg:mt-2">a month</span>
              </p>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-6 border-t border-line p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
          <p className="max-w-2xl text-sm leading-relaxed text-muted">
            Pay for a year and get {12 - YEAR_PRICE_MONTHS} months free. Credits you do not use expire when your plan ends. Renew within {LATE_DAYS} days and they roll over to the next month, once.
          </p>
          <Link href="/signup" className={`${darkPill} min-h-13 shrink-0 px-7 text-base`}>Sign up</Link>
        </div>
      </div>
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
    <section className={`grid gap-8 pb-20 sm:pb-28 lg:grid-cols-[1fr_2fr] ${gap}`}>
      <Big first="Good" className="text-4xl leading-[1.08] sm:text-6xl">questions</Big>
      <div className="divide-y divide-tab border-y border-tab">
        {QUESTIONS.map(([question, answer]) => (
          <details key={question} className="group">
            <summary className="flex min-h-16 list-none items-center justify-between gap-4 py-5 text-lg font-semibold [&::-webkit-details-marker]:hidden">
              {question} <ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <p className="max-w-xl pb-6 leading-relaxed text-muted">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

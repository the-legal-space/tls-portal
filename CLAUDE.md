@AGENTS.md

# Case Update: build notes

Read this before writing any code. Updated 31 December 2026.

Items marked (suggested) were proposed in planning and not confirmed by Oluwaseun. Follow them unless he says otherwise.

## 1. What we are building

A client portal that law firms rent monthly. A lawyer posts a case update. The client gets a WhatsApp message, taps the link and sees the case.

Goal: clients stop calling the firm to ask for updates.

It is not AI, not a website product and not a full office system. Do not add those features.

Product name: Case Update by The Legal Space (Oluwaseun, 1 January 2027, because it says what it does). It was TLS Portal before. Keep it in one config file, `src/config/product.ts`. The logo (`Logo`) is only the words: *Case* in the italic serif and Update in the normal font. No shield or other symbol (Oluwaseun, 1 January 2027). The folded menu shows *Case*. The browser tab icon is The Legal Space shield (`public/icon.svg`), for lawyers only. Lawyers see it on the site, login, sign up and the menu. Clients never do. "By The Legal Space" sits right under the logo in the site footer and opens the main website. No address there, because the main website has it.

### White label (Oluwaseun, 1 January 2027)

The portal plugs into any law firm's website. It is not a standalone product for clients. Most clients start on their own firm's website and never come to us, so:

* A client must feel they are still with their firm. Judge every client screen, link and message by that.
* Our name shows to clients once, in the footer: "Client Portal by The Legal Space" (`ClientFooter`). No logo of ours, and nothing in the browser tab.
* It must work with any website, whatever it was built with.
* Lawyers and TLS staff still log in to Case Update itself.

How it works: each firm has a `slug`, made from its name at sign up, and its own login page at `/f/abc-chambers`. Its button opens that page, and its cases are at `/f/abc-chambers/cases`. A client sees only that firm's cases there, and nothing may show that they are with another firm. Links to a case carry the firm (`clientCasePath()`), so the login page can show the firm without saying whether the link is real. Never look the firm up from the case on a page that opens without login. Use `firmTab()` for the tab title and icon of every client page.

The client phone number page has an "I am a lawyer" button to `/login`, and "I am a client" there goes back to the same firm.

One SMS name and one WhatsApp number serve all firms, so both need a neutral name.

### Microsite (Oluwaseun, 1 January 2027)

* `/` is the public page for law firms and `/terms` holds the Terms. Shared parts are in `src/components/site.tsx`. It sells to lawyers, so our logo shows here. Client pages never link to it.
* The look is his bento references: big rounded tiles in the portal's own colours. He hates empty space in cards and sections that repeat, so each section has its own layout. The top menu has How it works, Security, Prices and "I'm a client" (opens `/client`) as plain links in the centre, with Log in and Sign up at the far right. On phones the links sit on a second row.
* The hero shows only the dashboard, cut off by the right and bottom edges of the black card. No phone, message or tag on top of it (Oluwaseun, 1 January 2027).
* The screens are real screenshots of the portal with the made up cases, in `src/images`. Take them again when those pages change.
* The demo film is `public/demo-wide.mp4` for laptops and `demo-tall.mp4` for phones, made from real screens, with no sound. `DemoVideo` loads it only when it is on the screen. Make it again when the post page or the client's case page changes.
* Sharing a link shows `public/share.jpg` (1200 by 630), set by `shareCard()` on `/`, `/terms`, `/signup` and `/login` only. Never on a client page or in the layout. Make it again, with a new file name, when the dashboard changes, because apps keep the old picture.
* Motion is CSS in `globals.css`. `enter` plays when the page opens. `reveal` plays once when a part is well inside the screen, told by `ScrollMotion`, with `pop` for small things and `up` for phones. Scroll linked fades were too quiet for him, so do not go back to them (Oluwaseun, 1 January 2027). `lift` and the buttons answer a finger or mouse. People who turn motion off see everything still.
* Prices come from `plans.ts` and the message from `messageText()`, so they cannot go out of date.
* Search engines are kept out while `testPayments` is true.
* Sign up needs a tick for the Terms. We save when, and which Terms. Change `termsFrom` in `src/config/product.ts` when the Terms change. A lawyer must check the Terms before a real firm signs up.

## 2. Who does what

* Oluwaseun: design and the app, using Claude Code.
* The dev: WhatsApp, SMS, phone login, message record, Supabase and Vercel accounts.
* Until the dev's parts are ready, use a fake sender that writes messages to the database and sends nothing.

## 3. User journey

Keep it this short.

**Lawyer**
1. Add the client: name, phone number, case name. Tick that the client agreed to get messages by WhatsApp or SMS.
2. Post an update: pick the case, type one line or tap a ready one, add the next court date if there is one.
3. Tap Send.

Posting must take under a minute on a phone.

**Client**
1. Get the WhatsApp message: "You have a new case update from ABC Chambers. Tap to view."
2. Tap the link and enter the code sent to their phone.
3. See the case: latest update first, then next court date, then documents.

The phone stays signed in for 30 days. There is no sign up, password or app to install. A client with one case goes straight to it. A client with more than one picks from a list.

**Second way in:** a Client Login button on the firm's website. The client enters their phone number, then the code.

## 4. Version 1

Build:
* Client login by phone code
* Clients and cases
* Updates, with ready lines such as "Case adjourned"
* Next court date
* Documents: the lawyer uploads, the client views
* WhatsApp message on each update, with SMS if WhatsApp fails
* Reminder to the lawyer when a case has no update for 30 days
* Firm logo and colours
* Client Login button for the firm's website
* Count of updates sent per firm each month, needed for billing later

Do not build yet:
* WordPress plugin
* Client replies or chat
* Mobile app
* Court reminders or a calendar button

### Launch lean (Oluwaseun, 1 January 2027)

* No court reminders. They cost too much as we grow, and people stop reading messages when they get too many. The client gets one message for each update, and it says when there is a new court date.
* One WhatsApp number and one SMS name for every firm.
* After launch, if firms ask: auto renew (built, hidden by `autoRenew` in `src/config/product.ts`), a phone code when a lawyer logs in on a new device (first), and a firm's own SMS name, WhatsApp name or web address.

## 5. Screens

Design for phones first. Build these 4 first:
1. Lawyer: case list
2. Lawyer: post an update
3. Client: enter code
4. Client: case page

Then:
5. Lawyer: login
6. Lawyer: add client and case
7. Lawyer: one case, with past updates, documents and message status
8. Client: list of cases
9. Client: enter phone number
10. Firm settings: logo, colours, lawyers

Added by Oluwaseun on 31 December 2026: log out at the bottom of the side panel, files on an update, case status (ongoing, on hold, concluded), a full case view, and a privacy page that links to the main website.

Also added on 31 December 2026: team page, invite page, firm sign up, waiting page, and the approval page for TLS staff. Also a Credits page in the menu: what an update costs and when credits expire is under "Plans and payments". Voice notes: up to 5 minutes, recorded on the post page, always with a line of text, played only inside the portal and never sent on WhatsApp. The lawyer who posted it or an admin can delete it. A 5 minute note can reach 5 MB and Vercel stops anything over 4.5 MB, so when Supabase is connected the browser must upload straight to private storage.

Every screen needs a loading, empty and error state.

Also added on 31 December 2026: a notifications bell, a profile page and a firm settings page. Notifications are worked out from the cases (not delivered, no update for 30 days, court within 7 days) and, for admins, the team and low credits. Settings holds the logo and colour, for admins only. Nobody can change a firm's name in the app, because staff approved it. With Supabase, logos need their own public bucket, never the case documents bucket.

**Client login:** `/f/[firm]` takes the phone number, `/f/[firm]/code` the code, `/f/[firm]/cases` lists the cases. `/client` does the same with no firm, for someone who did not come from one. The link in a message still goes to its own code page. Both share one set of limits for each phone number: 5 wrong tries for a code, a minute between codes, 5 codes an hour (`src/lib/code-limits.ts`). A known and an unknown number must always get the same answer. At `/client`, a client of two firms picks a firm first.

**Passwords:** 5 wrong tries lock an email for 15 minutes, on every form that asks for a password. Always check one with `checkPassword()`. Forgot password (`/forgot`) sends a link that works once, for 1 hour, and logs that person out everywhere. TLS staff cannot use it. Until real emails are sent, the page shows the link for made up `.test` emails only: remove `testLink` in `src/lib/reset-actions.ts` when the dev connects email.

**Clients section** (31 December 2026): `/clients` in the menu for admins and lawyers. Search by name, phone number or case name, open a client, see all their cases. Not the same as `/client`, where clients log in. Nobody can delete a client. A number already saved in the firm cannot be added again, and the same name with a new number needs a tick. New case picks a saved client or adds a new one. A client's details are edited only on the client's page, because they change on every case they have.

**Fixing mistakes:** any lawyer in the firm can edit a case name or a client. A new phone number needs a tick, and the old number is shut out at once. Only the lawyer who posted an update, or an admin, can change its words. The client sees "Edited" with the date, gets no new message, and the old words are kept for the firm only.

**Plans and payments** (Oluwaseun, 1 January 2027: build it all now, connect Paystack or Bash after). Prices live only in `src/config/plans.ts`. **1 credit is 1 naira.** An update uses 70 credits, or 100 with a voice note. Never write what an update costs us, or our service charge, in this project: it is public on GitHub.

| Plan | Price and credits a month | Updates |
|---|---|---|
| Solo | 7,500 | about 107 |
| Firm | 15,000 | about 214 |
| Big firm | 35,000 | 500 |

* Credits expire like phone data. They end with the plan month. A firm that renews within 7 days keeps what is left for one more month. If it does not, they are gone and the money stays with us. Extra credits follow the same rule.
* Tell the admin before credits expire, and say the rule on the page where they pay.
* A year costs 10 months, and gives credits month by month. Its months roll over by themselves, because they are already paid.
* A firm pays before it posts. A plan month starts on the day it was paid, not the first of the month. A new plan follows the one before it, so a change of plan starts when the old one ends.
* When a plan ends, lawyers can post for 7 more days with the credits left. Then they cannot post. Clients always keep seeing their cases.
* With no credits left, posting stops until an admin buys more. Only admins see prices and payments. Clients never pay us.
* Credits are worked out from payments and updates in `src/lib/credits.ts`, never stored. Prices are always worked out on the server.
* Auto renew is built but hidden until after launch. Firms pay by hand. How it works: an admin ticks it when paying, never ticked for them. We charge the same card, at the price they agreed, on the day the plan ends. We tell them 3 days before. If the card fails we do not try again, and they have the 7 days to pay by hand. Any admin can turn it off, and it turns off if the admin whose card it is gets removed. Needs the dev: the saved card, and calling `/api/renew` once a day with `CRON_SECRET`. In test mode, "Test auto renew" on the Credits page stands in for that day.
* `src/lib/payments.ts` is the only file that knows who takes the money. `testPayments` in `src/config/product.ts` opens our own pay page, where no money moves. It must be false before a real firm uses the portal.
* To see a firm whose plan ended, log in as `tola@harbour.test`. `ife@delta.test` is in its 7 days.

**Post page** (1 January 2027): the case box is `CasePicker`. Type a case or client name, or tap the arrow for the full list. Only a case picked from the list can be sent. The ready lines live in `src/config/ready-lines.ts`: 6 show, the rest are under "More lines".

**Remove update:** for an update on the wrong case or with the wrong files. Only the lawyer who posted it, or an admin. The client loses the words, files and voice note at once, a waiting message is cancelled, and a court date it set goes back to the one before. The firm keeps all of it on the case page, marked Removed. The credits stay used and it cannot be undone. Any new client page must leave out updates with `removedAt`.

**Client Login button:** in Settings, for admins. One line of plain code with no script, opening the firm's own login page in a new tab. `address` in `src/config/product.ts` is caseupdate.thelegalspace.com.

**Nav:** follows Oluwaseun's Infinitekala reference: a black panel that touches the left, top and bottom edges with square corners (1 January 2027), grey items, the current page in light blue with a small mark at the edge. Laptops can fold it to icons, tablets always show icons, phones have a bottom bar and the full panel under Menu.

**Errors:** every form keeps what was typed and shows a message when the internet drops. Wrap new form actions in `safely()` from `src/lib/safely.ts`.

**Speed** (stress test, 31 December 2026): dates are formatted only in `src/lib/dates.ts`, where each formatter is made once. Making one on every call used 73% of the server's time. Passwords are checked with the async functions, so a rush of logins does not freeze other pages. Long lists show 30 at a time with `useShowMore`. A court date must exist and be within 5 years.

**Look:** Follow Oluwaseun's Zenvio design reference (chosen 31 December 2026, replaces DM Sans and the blue and white look). Manrope for text. Instrument Serif italic for the first word of a heading, as in "*Hello,* Adaeze Bello". Black, white and light grey, with pink, blue and lilac folder tabs. Colours live in `src/app/globals.css`. Spacing: 24px at the screen edge, inside cards and between cards. A status such as Admin, Paused or Needs update goes in the folder tab, not in a pill beside the text. Labels sit above their values. Client screens use the firm's logo and colour, with a small "Client Portal by The Legal Space" at the bottom.

**Login and sign up screens:** Oluwaseun's second reference (31 December 2026): a white card on a black dotted wave, with the form on the left and the wave panel on the right. On laptops the card fills the screen with 24px around it, and the page does not scroll. On phones the wave is a strip at the top. No underlined links and no test boxes here: the sample login shows as grey hints in the boxes. Notices are yellow, and green when something was saved. Use `EntryPage` for any page lawyers see before they are inside a firm, and `ClientEntry` for the client phone number and code pages, where the wave takes the firm's colour. The pictures are drawn by `scripts/draw-wave.mjs`. Sign up is 2 steps, and going back never loses what was typed. No Google or Facebook login: not asked for in these notes.

**Words:** simple English and short sentences. No dashes in text on the screen.

## 6. Tech (suggested)

* Next.js with TypeScript, hosted on Vercel
* Supabase for the database, login and private file storage
* WhatsApp Cloud API, connected directly to Meta
* Termii for SMS, sender name "CaseUpdate" (suggested, 11 letters at most). Ask the dev which name was sent for approval
* One system for all firms, with each firm's data kept separate

Check the current official docs for each service before writing code that uses it.

## 7. Data (suggested)

| Table | Holds |
|---|---|
| firms | name, logo, colour, web address name |
| firm_members | lawyer login, firm, role (admin or lawyer) |
| clients | firm, name, phone, date they agreed to messages |
| cases | firm, title, status, next court date |
| case_clients | links clients to cases |
| updates | case, text, who posted it, time |
| documents | case, file location, name, who uploaded it |
| payments | firm, plan or extra credits, amount, status, dates paid for |
| messages | client, type, channel, status, provider ID, error |
| activity_log | who viewed or changed what, and when |

* Every table with client data has a firm_id.
* Store phone numbers in one format: +234 followed by 10 digits.
* One phone number can be a client of two firms. Never mix the two firms' cases on one screen.
* Store times in UTC. Show them in Lagos time.

## 8. Security: must never be broken

Client case data is privileged, and the Nigeria Data Protection Act 2023 applies.

1. A firm can only see its own data. Enforce this in the database with row level security, not only in the app.
2. A client can only see cases linked to them.
3. WhatsApp and SMS messages never contain case details. Firm name only, and that there is a court date, never the date.
4. The link in a message does not open a case without login. Use a random ID in the link.
5. Login codes expire in 5 minutes. Limit wrong tries and how often a code can be requested.
6. The login page never reveals whether a phone number is registered.
7. Files stay in private storage and open through links that expire quickly.
8. Log every view of a case or document.
9. Keys stay in environment variables. Never put them in the code, GitHub or chat.
10. Use made up cases for testing. Never use SPA data or any real client data.

### Who gets in (agreed 31 December 2026)

* An email address never gives access. Only the firm's own list of lawyers does. There is no "join a firm" button.
* A firm's admin invites each lawyer. The invite works once, only for that email, for 3 days.
* The admin removes a lawyer and access ends at once on every device. Past updates stay with the firm.
* A lawyer who does not log in for 30 days is paused until an admin lets them back in. Admins are not paused.
* Once a month the admin is asked if everyone still works there.
* TLS staff approve every firm by hand: CAC number, Supreme Court enrolment number, and a call to a number staff found themselves. Staff never see clients or cases.
* A lawyer who works alone is a firm of one. If they join another firm, their own cases stay separate.
* Later, needs the dev: sending the invite email, and a phone code when a lawyer logs in on a new device.

## 9. Messages

One WhatsApp number serves all firms, so every message must name the firm.

| Template | Text |
|---|---|
| New update | You have a new case update from {firm}. Tap to view. |
| New update with a court date | You have a new case update and a court date from {firm}. Tap to view. |
| Login code | Use Meta's standard login code format |

* Login codes go by SMS first. WhatsApp is the backup (suggested).
* Posting an update must still work if the message fails. Show the lawyer "Not delivered" with a retry button.
* Never send the same message twice for one update.
* The words come from `messageText()` in `src/lib/message.ts`. It may say there is a court date, but never the date.
* New WhatsApp accounts start with a limit of 250 clients a day.

### SMS through Termii (built, off until the settings below exist)

* `src/lib/sms.ts` is the only file that talks to Termii. Update alerts and client login codes both use it, on the `dnd` route.
* Until WhatsApp is connected, each update goes by SMS. Then `deliverUpdate()` tries WhatsApp first and SMS if that fails.
* Settings are environment variables, never in the code: `TERMII_API_KEY`, `TERMII_BASE_URL`, `TERMII_SENDER_ID`, `TERMII_SECRET_KEY` and `PORTAL_ADDRESS`. If one of the first three or `PORTAL_ADDRESS` is missing or wrong, nothing is sent.
* `SMS_ONLY_TO` lists our own test phones, such as `+2348031234567`. Only `SMS_LIVE=yes` sends to everyone. Do not set it while the sample logins work.
* A phone that gets real messages needs the real code. The sample code works only for the others.
* Termii sends delivery reports to `/api/termii`, signed with `TERMII_SECRET_KEY`.
* With Supabase Auth, its Send SMS hook should call `sendLoginCode()`, and the code checks in `client-actions.ts` go away.

## 10. Button on the firm's website

The firm pastes one line of code. It adds a Client Login button.

The first idea was to open the portal in a pop up inside the firm's site. For version 1, open it in a new tab instead (suggested). Some browsers block login inside another website, Safari especially.

Firms with no website use a page such as firmname.ourdomain.com. The domain has not been bought.

## 11. Build order

Finish and test each step before starting the next.

1. Project setup, database tables and security rules. Test: firm A cannot read firm B's data.
2. The 4 main screens with made up cases.
3. Lawyer login, add client, add case.
4. Post an update, using the fake sender.
5. Client login and case page.
6. Documents.
7. Connect the dev's real WhatsApp and SMS.
8. Firm logo, colours and website button.
9. Full test on a cheap Android phone with slow internet, then one friendly firm.

Version 1 is done when a lawyer can post an update in under a minute, the client gets the WhatsApp message, and the client sees the right case and nothing else.

## 12. Still open

None of these stop steps 1 to 6.

* Who takes payments: Paystack or Bash.
* Final name. Search CAC and the trademark registry first. The portal lives at caseupdate.thelegalspace.com.
* First firm to test with.

## 13. How to work with Oluwaseun

* Keep replies short and in simple English.
* Say what you are about to build before you start a step.
* Ask before adding a paid service or a feature that is not in these notes.
* After each step, say what works, what does not and how to test it.

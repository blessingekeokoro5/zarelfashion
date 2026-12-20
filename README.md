# Zarell — luxury fashion storefront

A static, self-contained storefront (HTML/CSS/JS, no build step) — **completely separate from DecoMuse**.

## Pages
- `index.html` — home (hero, categories, New In, Shop the Look, Shop the Brand, On Sale, newsletter)
- `shop.html` — product grid with category / New In / Sale filters, sort, and `?brand=` view
- `product.html` — product detail (`?id=`) with colour/size, add to bag
- `look.html` — Shop the Look (list, or a single look via `?id=`)
- `cart.html` — bag (localStorage)
- `wishlist.html` — saved pieces (localStorage)
- `about.html`, `contact.html`

## Edit the brand & catalogue
Everything lives in **`js/data.js`**:
- `ZARELL` — name, tagline, email, socials, `formAccessKey`, free-ship threshold
- `CATEGORIES` — nav & filters (Women, Men, Dresses, Wedding, Bubu Gowns, Bags, Slides, Shoes, Hair & Wigs)
- `DRESS_OCCASIONS` / `DRESS_STYLES` / `DRESS_LENGTHS` — dress filters; give each dress `occasion: [...]`, `style`, `length`
- `SUBTYPES` — sub-categories for Wedding and Hair & Wigs (set each product's `type`)
- `PRODUCTS` — catalogue (`brand`, `price`, `was` = sale, `isNew`, `colours`, `sizes`, `ph` gradient)
- `BRANDS` — houses shown in "Shop the Brand"
- `LOOKS` — curated outfits for "Shop the Look"

Colours/fonts: **`css/styles.css`** `:root` variables (ivory / near-black / champagne-gold).
Real photos: drop images in `/assets` and swap the `.ph` gradient blocks for `<img>` tags.

## Product images
Products show drawn illustrations (in each product's colour) from `js/art.js` until you add photos.
To use a real photo, add `img: "assets/products/your-photo.jpg"` to that product in `js/data.js`.

## Live chat (built in)
- Shoppers tap **Live chat** in the chat window. If a team member is online they chat in real time; if not, they're offered a ticket.
- Team desk: **/care-desk.html** (not linked anywhere, hidden from search engines). While the site uses Netlify team login,
  it opens automatically for anyone signed in to your Netlify team. Once the site is public, set `AGENT_PASSWORD` and sign in with it.
  You show as *online* while the desk is open and set to **Available**; switch to **Away** or close it to go offline.
- Set it up: Netlify → Environment variables → add `AGENT_PASSWORD` (choose a strong password, scope: Functions) → redeploy.
- Server: `netlify/functions/live.mjs` (`/api/live`), chats stored in Netlify Blobs store `livechat`.

## Customer Care (AI chat, live chat, tickets)
- AI assistant (`netlify/functions/chat.mjs`, `/api/chat`) uses Claude Haiku through **Netlify AI Gateway**:
  no API key needed on a credit-based Netlify plan (Free / Personal / Pro). On an older plan, add your own
  `ANTHROPIC_API_KEY` env var instead. Usage costs Netlify credits; requests are rate-limited.
- For difficult questions (orders, refunds, complaints, custom requests) the AI hands off: **Live chat** connects to the team (Tidio, `ZARELL.liveChat.tidioKey`) during care hours;
  when no one is online it asks the shopper to raise a ticket instead, **Raise a ticket** sends a `care-ticket` Netlify Form with a ticket number (ZR-YYMMDD-####).
- Tickets: turn on Netlify → Forms → *Enable form detection*, redeploy, then add an email notification for the
  `care-ticket` form so each ticket lands in your inbox. Until then, tickets fall back to email.

## AI chat & WhatsApp (old notes)
- `js/chat.js` — chat bubble on every page + green WhatsApp button (number in `ZARELL.whatsapp`).
- `netlify/functions/chat.mjs` — serves `/api/chat` using Claude. Turn AI on by adding an
  `ANTHROPIC_API_KEY` environment variable in Netlify (scope: Functions), then redeploy.
  Without it, the chat answers from built-in replies and points shoppers to WhatsApp.

## Setup checklist (Netlify → zarellfashion → Site configuration → Environment variables, scope "Functions", then redeploy)
| Variable | What it switches on |
|---|---|
| `STRIPE_SECRET_KEY` | Checkout / payments (use `sk_test_…` first, then the live key) |
| `RESEND_API_KEY` | Emails: sign-in codes, order confirmations, tickets to the Customer Care inbox |
| `MAIL_FROM` | Sender, e.g. `Zarell <care@yourdomain.com>` (domain verified in Resend) |
| `CARE_EMAIL` | Optional: where tickets & new-order emails go (default zarellfashion@hotmail.com) |
| `AGENT_PASSWORD` | Password for the live chat desk (/care-desk.html) |
| `AUTH_SECRET` | Optional: signing secret for customer logins (auto-created if not set) |

## Checkout (Stripe)
- `checkout.html` → contact, Australian delivery address, express shipping ($12, free over $250) → Stripe's secure payment page.
- `netlify/functions/checkout.mjs` (`/api/checkout`) creates the Stripe Checkout Session with prices from `js/data.js`, saves the order,
  and on return (`order-success.html`) confirms payment with Stripe, marks it paid and emails the customer + Customer Care.

## Accounts (log in / sign up with an emailed code)
- Header person icon opens the Log in / Sign up panel; `account.html` has Account, My orders, Gift Cards, Store Credit,
  Notify Me List, Notifications, My Info, Addresses.
- `netlify/functions/auth.mjs` (`/api/auth`); accounts and orders are stored in Netlify Blobs store `accounts`.

## Order tracking
- Order numbers start with **ZFH-11020** (e.g. ZFH-110204821). Shoppers track at **/track.html** with order number + email.
- Update orders in the desk (**/care-desk.html → Orders**): set Being prepared / Shipped (with carrier + tracking number) / Delivered.
  Shipped and Delivered email the customer automatically.

## Tickets
- `netlify/functions/ticket.mjs` (`/api/ticket`) emails each ticket to the Customer Care inbox and confirms to the customer.

## Forms
Contact & newsletter deliver via **Web3Forms** if you set `ZARELL.formAccessKey` in `js/data.js` (free at web3forms.com). Otherwise they show a demo success message.

## Deploy to Netlify (and fix the duplicate issue)
This project needs its **own GitHub repo** and to be linked to the **`zarell` Netlify site** (not the decomuse repo).

```bash
cd "C:/Users/direc/Zarell"
git init
git add -A
git commit -m "Zarell luxury storefront"
# create a NEW empty repo on GitHub called e.g. "zarell", then:
git remote add origin https://github.com/<your-username>/zarell.git
git branch -M main
git push -u origin main
```

Then in **Netlify → the `zarell` site → Site configuration → Build & deploy → Continuous deployment**, click **Manage repository / Link to a different repository** and choose your new `zarell` repo (or delete the `zarell` site and **Add new project → Import from GitHub → zarell**).

Set the site's **own** environment variables (its own Web3Forms key, Stripe keys, etc.) — don't share DecoMuse's — and connect its **own domain**.

## Next steps (optional, portable from DecoMuse)
- Stripe checkout via a Netlify Function
- Wishlist, product reviews, size guide
- Real photography + editorial lookbook

### Live chat extras (desk)
- **Phone alerts:** open `/care-desk.html` on your phone and tap **Turn on alerts**. On iPhone, add it to the Home Screen first (Share → Add to Home Screen). Alerts come through while the desk is open. Each new chat also emails `CARE_EMAIL` (this needs `RESEND_API_KEY`).
- **Quick replies:** tap a saved reply to fill the box. Use **+ Save reply** / **Edit** to manage them.
- **Photos:** both the shopper and the team can send photos (up to 3.5 MB; they are shrunk automatically).
- **Typing indicators:** these show on both sides.
- **After a chat:** the shopper rates it (1–5 stars plus a comment, shown on the desk) and is emailed a transcript.

## Customer Care dashboard — /desk (care-desk.html)
Private team dashboard, not linked anywhere on the shop. Open **zarellfashion.netlify.app/desk**.
- **Sign in:** email `zarellfashion@hotmail.com` (change with `DESK_EMAIL`) + the `AGENT_PASSWORD` you set in Netlify. Turn on **two-step sign-in** from Menu → Security (Google/Microsoft Authenticator). Ten wrong attempts lock sign-in for 15 minutes. While Netlify team login is on, the desk opens without a password.
- **Today:** tickets waiting, unread chats, longest wait, orders to send, follow-ups due, sales this week, chat rating, plus a setup checklist.
- **Live chats:** waiting timers, AI "Suggest a reply", quick replies, photos, create ticket from chat, customer history, order lookup when a ZFH- number is mentioned, "also email this reply". Replies are emailed automatically when the shopper has left the chat, and shoppers see an "away" note when no one is available.
- **Tickets:** website tickets plus ones you create. Email replies, Send & close, mark replied/closed/reopen, follow-up dates, private notes, AI suggestions.
- **Orders:** to send / shipped / all, status and tracking updates (customer emailed on Shipped/Delivered), "Email customer an update" templates.
- **Customers:** one email address shows that customer's orders, spend, tickets and chats.
- **Quick replies:** shared across all your devices; also used as facts for AI suggestions.
- **Export:** Menu → Export records → CSV of tickets, orders, chats or customers.
- **7am digest:** emailed to CARE_EMAIL each morning (tickets waiting, anything over 12 hours, follow-ups due, orders to send, yesterday's chats); on Mondays it adds last week's summary. Skipped on days with nothing to report.
- Emails need `RESEND_API_KEY` (+ a verified domain and `MAIL_FROM`).

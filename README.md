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
- Team desk: **/care-desk.html** (not linked anywhere, hidden from search engines). Sign in with the desk password.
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

## Checkout (Stripe)
- `netlify/functions/checkout.mjs` serves `/api/checkout`: it builds a Stripe Checkout page from the bag,
  using prices from `js/data.js` on the server (shoppers can't change prices), AUD, free express shipping over $250 (else $12).
- Turn it on: add `STRIPE_SECRET_KEY` (Zarell's own Stripe account, scope: Functions) in Netlify → Environment variables, then redeploy.
  Use a `sk_test_…` key first to test with Stripe's test cards, then switch to the live key.
- Shipping countries: `SHIP_COUNTRIES` at the top of the function (currently Australia only).
- Until the key is set, the bag shows an "Order on WhatsApp" button with the order pre-filled.

## Customer accounts (Netlify Identity)
- `account.html` + `js/account.js` (uses `js/identity.bundle.js`, a browser build of `@netlify/identity`).
- Turn it on: Netlify → the zarellfashion project → Identity → Enable Identity. Optional: Google sign-in under External providers.
- Until Identity is enabled the page says "Accounts are opening soon".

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

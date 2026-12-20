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

## AI chat & WhatsApp
- `js/chat.js` — chat bubble on every page + green WhatsApp button (number in `ZARELL.whatsapp`).
- `netlify/functions/chat.mjs` — serves `/api/chat` using Claude. Turn AI on by adding an
  `ANTHROPIC_API_KEY` environment variable in Netlify (scope: Functions), then redeploy.
  Without it, the chat answers from built-in replies and points shoppers to WhatsApp.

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

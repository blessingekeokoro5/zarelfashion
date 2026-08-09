# Zarell — luxury fashion storefront

A static, self-contained storefront (HTML/CSS/JS, no build step) — **completely separate from DecoMuse**.

## Pages
- `index.html` — home (hero, categories, New In, Shop the Look, Shop the Brand, On Sale, newsletter)
- `shop.html` — product grid with category / New In / Sale filters, sort, and `?brand=` view
- `product.html` — product detail (`?id=`) with colour/size, add to bag
- `look.html` — Shop the Look (list, or a single look via `?id=`)
- `cart.html` — bag (localStorage)
- `about.html`, `contact.html`

## Edit the brand & catalogue
Everything lives in **`js/data.js`**:
- `ZARELL` — name, tagline, email, socials, `formAccessKey`, free-ship threshold
- `CATEGORIES` — nav & filters
- `PRODUCTS` — catalogue (`brand`, `price`, `was` = sale, `isNew`, `colours`, `sizes`, `ph` gradient)
- `BRANDS` — houses shown in "Shop the Brand"
- `LOOKS` — curated outfits for "Shop the Look"

Colours/fonts: **`css/styles.css`** `:root` variables (ivory / near-black / champagne-gold).
Real photos: drop images in `/assets` and swap the `.ph` gradient blocks for `<img>` tags.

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

/* ============================================================
   ZARELL — luxury fashion house · site data
   Edit this file to change branding, catalogue, brands & looks.
   ============================================================ */

const ZARELL = {
  name: "Zarell",
  tagline: "Luxury fashion, imported from the world's ateliers",
  blurb: "A curated house of imported luxury — tailoring, occasionwear, bags, shoes, slides and hair, sourced from designers overseas, made to be worn for years, not seasons.",
  email: "hello@zarell.com",
  // Live chat with the Customer Care team. Outside these hours, or until a live chat key is added,
  // shoppers are asked to raise a ticket instead. tidioKey = your Tidio public key (Tidio › Settings › Developer).
  liveChat: { tidioKey: "", days: [1, 2, 3, 4, 5], from: 9, to: 17, timeZone: "Australia/Adelaide" },
  location: "Australia",
  currency: "AUD",
  freeShipOver: 250,
  socials: { instagram: "#", tiktok: "#", facebook: "#" },  // ← paste your profile links here
  formAccessKey: ""  // ← add your Web3Forms access key for contact/newsletter delivery
};

/* Shopping categories (drive the nav & filters) */
const CATEGORIES = ["Women", "Men", "Dresses", "Wedding", "Bubu Gowns", "Bags", "Slides", "Shoes", "Sunglasses", "Jewellery", "Hair & Wigs"];

/* Sub-categories shown as filter chips (shop.html?cat=…&type=…) */
const SUBTYPES = {
  "Wedding": ["Wedding Dresses", "Asoebi Dresses", "Bridal Accessories"],
  "Bags": ["Small Bags", "Medium Bags", "Large Bags"],
  "Jewellery": ["Earrings", "Necklaces", "Bracelets", "Rings"],
  "Hair & Wigs": ["Braided Wigs", "Weavon Wigs", "Lace Wigs", "Closure Wigs", "Bundles"]
};

/* Dress filters (shop.html?cat=Dresses&occasion=…&style=…&length=…) */
const DRESS_OCCASIONS = ["Wedding Guest", "Cocktail", "Date Night", "Birthday", "Party & Holiday", "Office", "Evening & Gala", "Asoebi", "Bridal Shower", "Wedding"];
const DRESS_STYLES = ["Bodycon", "A-Line", "Mermaid", "High-Slit", "Flowy", "Shirt Dress", "Wrap", "Slip", "Straight"];
const DRESS_LENGTHS = ["Mini", "Midi", "Maxi", "Gown"];

/* Placeholder catalogue — swap for real products & photography.
   ph = gradient placeholder (p1–p8). isNew → "New In". was → "On Sale". */
const PRODUCTS = [

  /* --- Bags (real stock · Small $55 · Medium $60 · Large $75) --- */
  { id: "z110", name: "Whipstitch Top-Handle Satchel", cat: "Bags", type: "Small Bags", price: 55, isNew: true,
    colours: [{ name: "Tan", hex: "#a6602e", img: "assets/products/bags/satchel-whip-tan.jpg" }, { name: "Mocha", hex: "#7a5330", img: "assets/products/bags/satchel-whip-mocha.jpg" }, { name: "Scarlet", hex: "#d4262b", img: "assets/products/bags/satchel-whip-scarlet.jpg" }, { name: "Lilac", hex: "#c9b3e6", img: "assets/products/bags/satchel-whip-lilac.jpg" }], sizes: ["Small"],
    desc: "A structured top-handle satchel with contrast whipstitch edges and a fold-over flap detail. Comes with a detachable shoulder strap." },
  { id: "z111", name: "Mini Lock Top-Handle Bag", cat: "Bags", type: "Small Bags", price: 55, isNew: true,
    colours: [{ name: "Tan", hex: "#c98d5a", img: "assets/products/bags/mini-lock-tan.jpg" }], sizes: ["Small"],
    desc: "A neat top-handle bag with a rounded flap and polished turn-lock, sized for the essentials." },
  { id: "z112", name: "Scarf-Tie Satchel & Wallet Set", cat: "Bags", type: "Medium Bags", price: 60, isNew: true,
    colours: [{ name: "Cream", hex: "#ddd3c2", img: "assets/products/bags/scarf-set-cream.jpg" }, { name: "Burgundy", hex: "#6e2632", img: "assets/products/bags/scarf-set-burgundy.jpg" }, { name: "Navy", hex: "#2e3d63", img: "assets/products/bags/scarf-set-navy.jpg" }, { name: "Black", hex: "#1d1d1f", img: "assets/products/bags/scarf-set-black.jpg" }, { name: "Camel", hex: "#a07a45", img: "assets/products/bags/scarf-set-camel.jpg" }], sizes: ["Medium"],
    desc: "A polished satchel finished with a silk-look scarf, plus a matching zip wallet and detachable shoulder strap." },
  { id: "z113", name: "Bucket Bag with Pouch", cat: "Bags", type: "Medium Bags", price: 60, isNew: true,
    colours: [{ name: "Forest", hex: "#3c4a42", img: "assets/products/bags/bucket-forest.jpg" }, { name: "Chocolate", hex: "#5a4337", img: "assets/products/bags/bucket-chocolate.jpg" }], sizes: ["Medium"],
    desc: "A soft-structured bucket bag with a front buckle detail, matching pouch and detachable shoulder strap." },
  { id: "z114", name: "Two-Piece Frame Bag Set", cat: "Bags", type: "Medium Bags", price: 60, isNew: true,
    colours: [{ name: "Beige & Tan", hex: "#d8c3a0", img: "assets/products/bags/frame-set-beige.jpg" }], sizes: ["Medium"],
    desc: "A two-tone frame handbag paired with a matching flap shoulder bag, two looks in one set." },
  { id: "z115", name: "Colour-Block Satchel", cat: "Bags", type: "Medium Bags", price: 60, isNew: true,
    colours: [{ name: "Mint & Navy", hex: "#a9c6c2", img: "assets/products/bags/colourblock-mint.jpg" }], sizes: ["Medium"],
    desc: "A sculpted satchel in mint with navy colour-block panels, with a matching mini pouch and detachable strap." },
  { id: "z116", name: "Tote & Clutch Set with Scarf", cat: "Bags", type: "Large Bags", price: 75, isNew: true,
    colours: [{ name: "Slate", hex: "#5d6875", img: "assets/products/bags/tote-clutch-slate.jpg" }, { name: "Camel", hex: "#c49a6c", img: "assets/products/bags/tote-clutch-camel.jpg" }, { name: "Mocha", hex: "#7b5b49", img: "assets/products/bags/tote-clutch-mocha.jpg" }], sizes: ["Large"],
    desc: "A roomy structured tote with a printed scarf, matching slim clutch and detachable shoulder strap." },
  { id: "z117", name: "Tote & Pouch Set", cat: "Bags", type: "Large Bags", price: 75, isNew: true,
    colours: [{ name: "Tan", hex: "#c49460", img: "assets/products/bags/tote-pouch-tan.jpg" }, { name: "Mint & Navy", hex: "#9fbcbc", img: "assets/products/bags/tote-pouch-mint.jpg" }], sizes: ["Large"],
    desc: "A generous two-tone tote with a matching zip pouch and detachable shoulder strap, made for busy days." },
  { id: "z118", name: "Shopper Tote", cat: "Bags", type: "Large Bags", price: 75, isNew: true,
    colours: [{ name: "Cream", hex: "#ece2c4", img: "assets/products/bags/shopper-cream.jpg" }], sizes: ["Large"],
    desc: "A spacious textured tote with long shoulder handles, matching pouch and detachable strap." },
  { id: "z01", name: "Double-Breasted Wool Coat", cat: "Women", brand: "Aurélie", price: 1290, ph: "p1", isNew: true,
    colours: [{ name: "Camel", hex: "#b08968" }, { name: "Black", hex: "#17150f" }], sizes: ["6", "8", "10", "12", "14"],
    desc: "An impeccably tailored coat in Italian wool, the piece your wardrobe is built around." },
  { id: "z02", name: "Bias-Cut Silk Slip Dress", cat: "Dresses", style: "Slip", length: "Midi", occasion: ["Cocktail", "Date Night", "Evening & Gala"], brand: "Vesper", price: 520, ph: "p2", isNew: true,
    colours: [{ name: "Champagne", hex: "#e4d2ad" }, { name: "Ink", hex: "#17150f" }], sizes: ["6", "8", "10", "12"],
    desc: "Fluid silk-satin cut on the bias, understated evening at its finest." },
  { id: "z03", name: "Relaxed Silk Shirt", cat: "Men", type: "Shirts", brand: "Moreau", price: 340, ph: "p3", isNew: true,
    colours: [{ name: "Ivory", hex: "#f2ece0" }, { name: "Sand", hex: "#d9cbb3" }], sizes: ["S", "M", "L", "XL"],
    desc: "Sandwashed silk with an easy drape, elevated ease for day or evening." },
  { id: "z04", name: "Cashmere Crew Knit", cat: "Men", brand: "Halden", price: 290, was: 390, ph: "p4",
    colours: [{ name: "Charcoal", hex: "#2e2a24" }, { name: "Oat", hex: "#d9cbb3" }], sizes: ["S", "M", "L", "XL"],
    desc: "Grade-A Mongolian cashmere, featherweight warmth with a refined hand." },
  { id: "z05", name: "Pleated Wool Trousers", cat: "Women", brand: "Marlowe", price: 420, ph: "p5",
    colours: [{ name: "Ink", hex: "#17150f" }, { name: "Stone", hex: "#c9bfae" }], sizes: ["6", "8", "10", "12", "14"],
    desc: "A high-waisted, fluid trouser with a clean, confident line." },
  { id: "z07", name: "Wide-Leg Tailored Pant", cat: "Women", brand: "Vesper", price: 380, ph: "p7",
    colours: [{ name: "Charcoal", hex: "#2e2a24" }, { name: "Cream", hex: "#efe9df" }], sizes: ["6", "8", "10", "12", "14"],
    desc: "Impeccable drape with a striking wide leg, tailoring, reimagined." },
  { id: "z08", name: "Fine Merino Roll-Neck", cat: "Men", brand: "Halden", price: 260, was: 320, ph: "p8",
    colours: [{ name: "Camel", hex: "#b08968" }, { name: "Forest", hex: "#3a4a3a" }], sizes: ["S", "M", "L", "XL"],
    desc: "Extra-fine merino with a sleek roll-neck, refined sophistication." },
  { id: "z09", name: "Leather Penny Loafers", cat: "Shoes", brand: "Moreau", price: 590, ph: "p1", isNew: true,
    colours: [{ name: "Cognac", hex: "#7c4a24" }, { name: "Black", hex: "#17150f" }], sizes: ["37", "38", "39", "40", "41", "42", "43"],
    desc: "Hand-lasted in Italy, a timeless loafer with a polished finish." },
  { id: "z10", name: "Belted Trench Coat", cat: "Women", brand: "Aurélie", price: 890, ph: "p3", isNew: true,
    colours: [{ name: "Sand", hex: "#d9cbb3" }, { name: "Ink", hex: "#17150f" }], sizes: ["6", "8", "10", "12", "14"],
    desc: "The trench, elevated, in water-resistant cotton gabardine." },
  { id: "z14", name: "Heeled Leather Sandal", cat: "Shoes", brand: "Vesper", price: 490, ph: "p6",
    colours: [{ name: "Black", hex: "#17150f" }, { name: "Nude", hex: "#dcc4ad" }], sizes: ["37", "38", "39", "40", "41"],
    desc: "A sculptural block heel in nappa leather, all-evening comfort." },
  { id: "z16", name: "Minimalist Leather Sneaker", cat: "Shoes", brand: "Hudson & Co", price: 350, was: 450, ph: "p8",
    colours: [{ name: "White", hex: "#f2ece0" }, { name: "Stone", hex: "#c9bfae" }], sizes: ["37", "38", "39", "40", "41", "42", "43"],
    desc: "A clean Italian leather sneaker, luxury for everyday." },
  { id: "z22", name: "Tailored Jumpsuit", cat: "Women", type: "Jumpsuits", brand: "Aurélie", price: 420, ph: "p6", isNew: true,
    colours: [{ name: "Black", hex: "#17150f" }, { name: "Olive", hex: "#55603f" }], sizes: ["6", "8", "10", "12", "14"],
    desc: "A sharp, belted jumpsuit that does the work of a whole outfit." },
  { id: "z23", name: "Linen Two-Piece Set", cat: "Women", type: "Two-Piece", brand: "Vesper", price: 390, ph: "p2", isNew: true,
    colours: [{ name: "Ivory", hex: "#f2ece0" }, { name: "Sage", hex: "#9fc29a" }], sizes: ["6", "8", "10", "12"],
    desc: "A matching relaxed blazer & trouser in breathable linen." },
  { id: "z28", name: "Satin Two-Piece Set", cat: "Women", type: "Two-Piece", brand: "Vesper", price: 360, ph: "p5",
    colours: [{ name: "Terracotta", hex: "#c85b1c" }, { name: "Black", hex: "#17150f" }], sizes: ["6", "8", "10", "12"],
    desc: "Fluid satin cami & wide-leg trouser, effortless glamour." },
  { id: "z24", name: "Three-Piece Suit Set", cat: "Women", type: "Three-Piece", brand: "Aurélie", price: 690, ph: "p4",
    colours: [{ name: "Charcoal", hex: "#2e2a24" }, { name: "Camel", hex: "#b08968" }], sizes: ["6", "8", "10", "12", "14"],
    desc: "Blazer, waistcoat & trouser, power dressing, refined." },
  { id: "z25", name: "Asoebi Lace Gown", cat: "Wedding", type: "Asoebi Dresses", style: "Mermaid", length: "Gown", occasion: ["Asoebi", "Wedding Guest"], brand: "Lagos Atelier", price: 540, ph: "p8", isNew: true,
    colours: [{ name: "Gold", hex: "#c1a05a" }, { name: "Emerald", hex: "#2e5e46" }], sizes: ["6", "8", "10", "12", "14"],
    desc: "Statement lace with a tailored silhouette, made for the occasion." },
  { id: "z26", name: "Bridal Shower Mini Dress", cat: "Dresses", style: "A-Line", length: "Mini", occasion: ["Bridal Shower", "Birthday"], brand: "Vesper", price: 320, ph: "p7",
    colours: [{ name: "White", hex: "#f7f5f1" }, { name: "Blush", hex: "#e8c9c0" }], sizes: ["6", "8", "10", "12"],
    desc: "An elegant white mini for the bride-to-be's celebration." },
  { id: "z27", name: "Silk Wedding Gown", cat: "Wedding", type: "Wedding Dresses", style: "A-Line", length: "Gown", occasion: ["Wedding"], brand: "Aurélie", price: 1890, ph: "p2", isNew: true,
    colours: [{ name: "Ivory", hex: "#f2ece0" }], sizes: ["6", "8", "10", "12", "14"],
    desc: "A timeless silk gown with a sculpted bodice and flowing train." },
  { id: "z30", name: "Oxford Cotton Shirt", cat: "Men", type: "Shirts", brand: "Sahel", price: 180, ph: "p5", isNew: true,
    colours: [{ name: "White", hex: "#f2ece0" }, { name: "Sky", hex: "#bcd3d0" }], sizes: ["S", "M", "L", "XL"],
    desc: "A crisp cotton Oxford with a considered collar, day-to-desk essential." },
  { id: "z31", name: "Tailored Wool Blazer", cat: "Men", type: "Blazers", brand: "Aurélie", price: 620, ph: "p1", isNew: true,
    colours: [{ name: "Navy", hex: "#26314a" }, { name: "Charcoal", hex: "#2e2a24" }], sizes: ["S", "M", "L", "XL"],
    desc: "A half-canvassed wool blazer with a clean shoulder and easy structure." },
  { id: "z32", name: "Pleated Wool Trousers", cat: "Men", type: "Pants", brand: "Marlowe", price: 320, ph: "p7",
    colours: [{ name: "Stone", hex: "#c9bfae" }, { name: "Ink", hex: "#17150f" }], sizes: ["30", "32", "34", "36", "38"],
    desc: "A refined pleated trouser with a fluid, tapered line." },
  { id: "z33", name: "Linen Two-Piece Set", cat: "Men", type: "Two-Piece", brand: "Moreau", price: 420, ph: "p4",
    colours: [{ name: "Sand", hex: "#d9cbb3" }, { name: "Olive", hex: "#55603f" }], sizes: ["S", "M", "L", "XL"],
    desc: "A matching linen camp shirt & drawstring trouser, warm-weather ease." },
  { id: "z34", name: "Tailored Shorts", cat: "Men", type: "Shorts", brand: "Hudson & Co", price: 190, ph: "p8",
    colours: [{ name: "Stone", hex: "#c9bfae" }, { name: "Navy", hex: "#26314a" }], sizes: ["30", "32", "34", "36"],
    desc: "A clean above-knee short in cotton twill, sharp for the warmer months." },
  { id: "z35", name: "Two-Piece Suit", cat: "Men", type: "Suits", brand: "Vesper", price: 890, ph: "p3",
    colours: [{ name: "Charcoal", hex: "#2e2a24" }, { name: "Navy", hex: "#26314a" }], sizes: ["S", "M", "L", "XL"],
    desc: "A modern two-piece in Italian wool, the suit that does everything." },

  /* --- African edit --- */
  { id: "z39", name: "Ankara Print Tailored Set", cat: "Men", type: "Two-Piece", brand: "Sahel", price: 380, ph: "p2", isNew: true,
    colours: [{ name: "Indigo", hex: "#2c3e63" }, { name: "Terracotta", hex: "#c85b1c" }], sizes: ["S", "M", "L", "XL"],
    desc: "A hand-finished print two-piece — the African edit, tailored with care." },

  { id: "z43", name: "Raw Human Hair Bundle Deal", cat: "Hair & Wigs", type: "Bundles", brand: "Lagos Atelier", price: 320, ph: "p1", isNew: true,
    colours: [{ name: "Natural Black", hex: "#1c1712" }, { name: "Warm Brown", hex: "#5a3a22" }], sizes: ["3 × 18\"", "3 × 22\"", "3 × 26\""],
    desc: "Three bundles of ethically sourced raw human hair — full, soft and long-lasting." },
  { id: "z44", name: "HD Lace Front Wig", cat: "Hair & Wigs", type: "Lace Wigs", brand: "Lagos Atelier", price: 480, ph: "p2", isNew: true,
    colours: [{ name: "Natural Black", hex: "#1c1712" }, { name: "Honey Blonde", hex: "#b98a4b" }], sizes: ["16\"", "20\"", "24\""],
    desc: "A pre-plucked HD lace front in premium human hair, a flawless, natural hairline." },
  { id: "z45", name: "5×5 Closure Wig", cat: "Hair & Wigs", type: "Closure Wigs", brand: "Lagos Atelier", price: 390, ph: "p5",
    colours: [{ name: "Natural Black", hex: "#1c1712" }, { name: "Chestnut", hex: "#6a4326" }], sizes: ["16\"", "18\"", "22\""],
    desc: "A glueless closure wig in soft human hair — protective, comfortable and ready to wear." },

  /* --- Slides --- */
  { id: "z46", name: "Padded Leather Slides", cat: "Slides", brand: "Vesper", price: 260, ph: "p2", isNew: true,
    colours: [{ name: "Bone", hex: "#efe9df" }, { name: "Black", hex: "#17150f" }], sizes: ["36", "37", "38", "39", "40", "41"],
    desc: "A softly padded strap in buttery nappa leather, polished poolside or out to lunch." },
  { id: "z47", name: "Woven Leather Slides", cat: "Slides", brand: "Moreau", price: 290, ph: "p6",
    colours: [{ name: "Tan", hex: "#a9743f" }, { name: "Black", hex: "#17150f" }], sizes: ["36", "37", "38", "39", "40", "41", "42", "43"],
    desc: "Hand-woven leather straps on a cushioned footbed, effortless summer luxury." },
  { id: "z48", name: "Raffia Platform Slides", cat: "Slides", brand: "Marlowe", price: 230, was: 280, ph: "p7",
    colours: [{ name: "Natural", hex: "#d9c49a" }, { name: "Black", hex: "#17150f" }], sizes: ["36", "37", "38", "39", "40", "41"],
    desc: "Textured raffia on a light platform sole, made for long, warm days." },
  { id: "z49", name: "Men's Suede Slides", cat: "Slides", brand: "Halden", price: 240, ph: "p4", isNew: true,
    colours: [{ name: "Sand", hex: "#c9b08a" }, { name: "Navy", hex: "#26314a" }], sizes: ["40", "41", "42", "43", "44", "45"],
    desc: "A clean, wide suede strap on a contoured sole, weekend ease, elevated." },

  /* --- Dresses (placeholders — swap for your real pieces) --- */
  { id: "z50", name: "Sculpted Bodycon Midi", cat: "Dresses", style: "Bodycon", length: "Midi", occasion: ["Date Night", "Birthday", "Cocktail"], brand: "Vesper", price: 340, ph: "p4", isNew: true,
    colours: [{ name: "Black", hex: "#17150f" }, { name: "Scarlet", hex: "#b3242e" }], sizes: ["6", "8", "10", "12", "14", "16"],
    desc: "A second-skin knit that sculpts and smooths, with a clean square neckline." },
  { id: "z51", name: "Sequin Mini Dress", cat: "Dresses", style: "Straight", length: "Mini", occasion: ["Party & Holiday", "Birthday"], brand: "Vesper", price: 390, ph: "p6", isNew: true,
    colours: [{ name: "Gold", hex: "#c9a24e" }, { name: "Silver", hex: "#b9bcc0" }], sizes: ["6", "8", "10", "12", "14"],
    desc: "Hand-sewn sequins that catch every light, made for the celebration." },
  { id: "z52", name: "Satin Mermaid Gown", cat: "Dresses", style: "Mermaid", length: "Gown", occasion: ["Evening & Gala", "Wedding Guest"], brand: "Aurélie", price: 890, ph: "p4",
    colours: [{ name: "Emerald", hex: "#1f5c45" }, { name: "Wine", hex: "#6b1f2e" }], sizes: ["6", "8", "10", "12", "14", "16"],
    desc: "Liquid satin fitted through the hip and flaring to a sweeping hem." },
  { id: "z53", name: "High-Slit Crepe Gown", cat: "Dresses", style: "High-Slit", length: "Gown", occasion: ["Evening & Gala", "Cocktail"], brand: "Aurélie", price: 760, ph: "p1", isNew: true,
    colours: [{ name: "Black", hex: "#17150f" }, { name: "Royal Blue", hex: "#24459a" }], sizes: ["6", "8", "10", "12", "14"],
    desc: "Heavy crepe with a dramatic thigh-high slit, effortless red-carpet glamour." },
  { id: "z54", name: "Flowy Chiffon Maxi", cat: "Dresses", style: "Flowy", length: "Maxi", occasion: ["Wedding Guest", "Birthday"], brand: "Marlowe", price: 420, ph: "p7",
    colours: [{ name: "Blush", hex: "#e8c3bb" }, { name: "Sage", hex: "#9fb79a" }], sizes: ["6", "8", "10", "12", "14", "16"],
    desc: "Layers of airy chiffon that move beautifully, perfect for a garden wedding." },
  { id: "z55", name: "Belted Shirt Dress", cat: "Dresses", style: "Shirt Dress", length: "Midi", occasion: ["Office"], brand: "Marlowe", price: 360, ph: "p3",
    colours: [{ name: "Stone", hex: "#c9bfae" }, { name: "Navy", hex: "#26314a" }], sizes: ["6", "8", "10", "12", "14", "16"],
    desc: "A crisp cotton-poplin shirt dress with a tie belt, polished from desk to dinner." },
  { id: "z56", name: "Wrap Midi Dress", cat: "Dresses", style: "Wrap", length: "Midi", occasion: ["Office", "Date Night"], brand: "Marlowe", price: 380, was: 460, ph: "p5",
    colours: [{ name: "Terracotta", hex: "#c85b1c" }, { name: "Black", hex: "#17150f" }], sizes: ["6", "8", "10", "12", "14", "16"],
    desc: "A flattering true wrap in fluid jersey, the dress that works everywhere." },
  { id: "z57", name: "Corset Mini Dress", cat: "Dresses", style: "Bodycon", length: "Mini", occasion: ["Birthday", "Party & Holiday", "Bridal Shower"], brand: "Vesper", price: 330, ph: "p2",
    colours: [{ name: "Ivory", hex: "#f2ece0" }, { name: "Black", hex: "#17150f" }], sizes: ["6", "8", "10", "12", "14"],
    desc: "Boned corsetry and a sharp mini length, made to be the moment." },
  { id: "z58", name: "A-Line Tulle Midi", cat: "Dresses", style: "A-Line", length: "Midi", occasion: ["Cocktail", "Wedding Guest"], brand: "Aurélie", price: 520, ph: "p8",
    colours: [{ name: "Champagne", hex: "#e4d2ad" }, { name: "Black", hex: "#17150f" }], sizes: ["6", "8", "10", "12", "14"],
    desc: "Soft layered tulle on a fitted bodice, romantic and modern at once." },

  /* --- Bubu Gowns (placeholders) --- */
  { id: "z60", name: "Embellished Silk Bubu", cat: "Bubu Gowns", style: "Bubu", length: "Maxi", occasion: ["Asoebi", "Party & Holiday", "Wedding Guest"], brand: "Lagos Atelier", price: 460, ph: "p6", isNew: true,
    colours: [{ name: "Gold", hex: "#c9a24e" }, { name: "Emerald", hex: "#1f5c45" }], sizes: ["S–M", "L–XL", "2XL–3XL"],
    desc: "A flowing silk bubu with a hand-embellished neckline, regal and effortless." },
  { id: "z61", name: "Ankara Print Bubu", cat: "Bubu Gowns", style: "Bubu", length: "Maxi", occasion: ["Birthday", "Party & Holiday"], brand: "Sahel", price: 280, ph: "p5", isNew: true,
    colours: [{ name: "Indigo", hex: "#2c3e63" }, { name: "Terracotta", hex: "#c85b1c" }], sizes: ["S–M", "L–XL", "2XL–3XL"],
    desc: "Bold wax print in a generous, breezy cut, comfort with presence." },
  { id: "z62", name: "Chiffon Bubu Kaftan", cat: "Bubu Gowns", style: "Bubu", length: "Maxi", occasion: ["Wedding Guest", "Evening & Gala"], brand: "Lagos Atelier", price: 320, ph: "p7",
    colours: [{ name: "Blush", hex: "#e8c3bb" }, { name: "Black", hex: "#17150f" }], sizes: ["S–M", "L–XL", "2XL–3XL"],
    desc: "Sheer layered chiffon over a soft lining, floats as you move." },
  { id: "z63", name: "Adire Bubu Gown", cat: "Bubu Gowns", style: "Bubu", length: "Maxi", occasion: ["Birthday", "Office"], brand: "Sahel", price: 340, was: 400, ph: "p3",
    colours: [{ name: "Indigo", hex: "#22325a" }, { name: "Ochre", hex: "#c48a2c" }], sizes: ["S–M", "L–XL", "2XL–3XL"],
    desc: "Hand-dyed adire cotton, each piece one of a kind." },

  /* --- Wedding (placeholders) --- */
  { id: "z70", name: "Lace Mermaid Wedding Gown", cat: "Wedding", type: "Wedding Dresses", style: "Mermaid", length: "Gown", occasion: ["Wedding"], brand: "Aurélie", price: 2290, ph: "p2", isNew: true,
    colours: [{ name: "Ivory", hex: "#f2ece0" }, { name: "White", hex: "#f8f7f4" }], sizes: ["6", "8", "10", "12", "14", "16"],
    desc: "Delicate corded lace sculpted to the body, flaring into a soft chapel train." },
  { id: "z71", name: "Satin Ball Gown", cat: "Wedding", type: "Wedding Dresses", style: "A-Line", length: "Gown", occasion: ["Wedding"], brand: "Aurélie", price: 2490, ph: "p7",
    colours: [{ name: "Ivory", hex: "#f2ece0" }, { name: "Champagne", hex: "#e4d2ad" }], sizes: ["6", "8", "10", "12", "14", "16"],
    desc: "A structured bodice and full duchess-satin skirt, timeless and grand." },
  { id: "z72", name: "Beaded Reception Mini", cat: "Wedding", type: "Wedding Dresses", style: "Bodycon", length: "Mini", occasion: ["Wedding", "Bridal Shower"], brand: "Vesper", price: 690, ph: "p2",
    colours: [{ name: "White", hex: "#f8f7f4" }], sizes: ["6", "8", "10", "12", "14"],
    desc: "Hand-beaded and made to dance in, the perfect second look for the reception." },
  { id: "z73", name: "Sequin Lace Asoebi Gown", cat: "Wedding", type: "Asoebi Dresses", style: "Mermaid", length: "Gown", occasion: ["Asoebi", "Wedding Guest"], brand: "Lagos Atelier", price: 620, ph: "p6", isNew: true,
    colours: [{ name: "Wine", hex: "#6b1f2e" }, { name: "Gold", hex: "#c9a24e" }, { name: "Emerald", hex: "#1f5c45" }], sizes: ["6", "8", "10", "12", "14", "16", "18"],
    desc: "Sequinned lace on a fitted silhouette, made to stand out in the aso ebi line-up." },
  { id: "z74", name: "Off-Shoulder Asoebi Dress", cat: "Wedding", type: "Asoebi Dresses", style: "A-Line", length: "Midi", occasion: ["Asoebi", "Wedding Guest"], brand: "Lagos Atelier", price: 480, ph: "p8",
    colours: [{ name: "Royal Blue", hex: "#24459a" }, { name: "Coral", hex: "#e26d4f" }], sizes: ["6", "8", "10", "12", "14", "16", "18"],
    desc: "An off-shoulder lace midi with a full skirt, elegant for family and friends." },
  { id: "z75", name: "Cathedral Lace Veil", cat: "Wedding", type: "Bridal Accessories", brand: "Aurélie", price: 340, ph: "p2",
    colours: [{ name: "Ivory", hex: "#f2ece0" }, { name: "White", hex: "#f8f7f4" }],
    desc: "A sweeping cathedral-length veil edged in scalloped lace." },
  { id: "z76", name: "Crystal Bridal Tiara", cat: "Wedding", type: "Bridal Accessories", brand: "Vesper", price: 260, ph: "p7", isNew: true,
    colours: [{ name: "Silver", hex: "#c7cacf" }, { name: "Gold", hex: "#c9a24e" }],
    desc: "Hand-set crystals on a fine band, made to catch the light as you walk." },
  { id: "z77", name: "Pearl Drop Bridal Earrings", cat: "Wedding", type: "Bridal Accessories", brand: "Vesper", price: 160, ph: "p3",
    colours: [{ name: "Pearl", hex: "#efe9dc" }, { name: "Gold", hex: "#c9a24e" }],
    desc: "Lustrous pearl drops on a delicate hook, the finishing touch for the big day." },
  { id: "z78", name: "Pearl Bridal Clutch", cat: "Wedding", type: "Bridal Accessories", brand: "Moreau", price: 290, ph: "p2",
    colours: [{ name: "Ivory", hex: "#f2ece0" }],
    desc: "A structured clutch scattered with pearls, with a detachable chain." },
  { id: "z79", name: "Aso Oke Gele & Ipele Set", cat: "Wedding", type: "Bridal Accessories", brand: "Lagos Atelier", price: 220, ph: "p6",
    colours: [{ name: "Gold", hex: "#c9a24e" }, { name: "Wine", hex: "#6b1f2e" }],
    desc: "Hand-woven aso oke headwrap and shoulder sash, ready to tie for the traditional ceremony." },

  /* --- Braided & weavon wigs (placeholders) --- */
  { id: "z80", name: "Knotless Box Braid Wig", cat: "Hair & Wigs", type: "Braided Wigs", brand: "Lagos Atelier", price: 360, ph: "p4", isNew: true,
    colours: [{ name: "Natural Black", hex: "#1c1712" }, { name: "Burgundy", hex: "#5a1d26" }], sizes: ["26\"", "30\"", "36\""],
    desc: "Lightweight, full-lace knotless braids, protective style without the hours in the chair." },
  { id: "z81", name: "Cornrow Braided Wig", cat: "Hair & Wigs", type: "Braided Wigs", brand: "Lagos Atelier", price: 320, ph: "p1",
    colours: [{ name: "Natural Black", hex: "#1c1712" }, { name: "Honey Blonde", hex: "#b98a4b" }], sizes: ["22\"", "28\""],
    desc: "Neat hand-braided cornrows on a breathable lace cap, ready to wear." },
  { id: "z82", name: "Bone Straight Weavon Wig", cat: "Hair & Wigs", type: "Weavon Wigs", brand: "Lagos Atelier", price: 420, ph: "p5", isNew: true,
    colours: [{ name: "Natural Black", hex: "#1c1712" }, { name: "Dark Brown", hex: "#3b2417" }], sizes: ["18\"", "22\"", "26\""],
    desc: "Silky bone-straight human-hair weavon on a comfortable unit, sleek and swingy." },
  { id: "z83", name: "Body Wave Weavon Wig", cat: "Hair & Wigs", type: "Weavon Wigs", brand: "Lagos Atelier", price: 440, ph: "p3",
    colours: [{ name: "Natural Black", hex: "#1c1712" }, { name: "Chestnut", hex: "#6a4326" }], sizes: ["18\"", "22\"", "26\""],
    desc: "Soft, bouncy body-wave human hair with natural movement." },

  /* --- Sunglasses (placeholders) --- */
  { id: "z90", name: "Oversized Square Sunglasses", cat: "Sunglasses", brand: "Vesper", price: 280, ph: "p4", isNew: true,
    colours: [{ name: "Black", hex: "#17150f" }, { name: "Tortoise", hex: "#6b4a2a" }],
    desc: "Bold oversized acetate frames with UV400 lenses, instant glamour." },
  { id: "z91", name: "Cat-Eye Sunglasses", cat: "Sunglasses", brand: "Vesper", price: 260, ph: "p2", isNew: true,
    colours: [{ name: "Black", hex: "#17150f" }, { name: "Ivory", hex: "#efe7d8" }],
    desc: "A sharp, lifted cat-eye in polished acetate, retro with a modern edge." },
  { id: "z92", name: "Gold Aviator Sunglasses", cat: "Sunglasses", brand: "Hudson & Co", price: 240, ph: "p6",
    colours: [{ name: "Gold", hex: "#c9a24e" }, { name: "Silver", hex: "#b9bcc0" }],
    desc: "Fine metal aviators with gradient lenses, the forever classic." },
  { id: "z93", name: "Acetate Round Sunglasses", cat: "Sunglasses", brand: "Moreau", price: 240, was: 300, ph: "p3",
    colours: [{ name: "Tortoise", hex: "#6b4a2a" }, { name: "Black", hex: "#17150f" }],
    desc: "Hand-polished round frames with a timeless silhouette." },

  /* --- Jewellery (placeholders) --- */
  { id: "z95", name: "18k Gold Vermeil Hoops", cat: "Jewellery", type: "Earrings", brand: "Vesper", price: 180, ph: "p2", isNew: true,
    colours: [{ name: "Gold", hex: "#c9a24e" }, { name: "Silver", hex: "#b9bcc0" }],
    desc: "Hand-finished gold vermeil hoops, the everyday finishing touch." },
  { id: "z96", name: "Pearl Drop Earrings", cat: "Jewellery", type: "Earrings", brand: "Vesper", price: 140, ph: "p7",
    colours: [{ name: "Pearl", hex: "#efe9dc" }],
    desc: "Lustrous freshwater pearls on a fine gold hook." },
  { id: "z97", name: "Herringbone Chain Necklace", cat: "Jewellery", type: "Necklaces", brand: "Vesper", price: 220, ph: "p6", isNew: true,
    colours: [{ name: "Gold", hex: "#c9a24e" }],
    desc: "A liquid-smooth herringbone chain that sits beautifully at the collarbone." },
  { id: "z98", name: "Gemstone Pendant Necklace", cat: "Jewellery", type: "Necklaces", brand: "Lagos Atelier", price: 190, ph: "p2",
    colours: [{ name: "Emerald", hex: "#1f5c45" }, { name: "Ruby", hex: "#9b1d2e" }],
    desc: "A single faceted stone on a delicate chain, a quiet statement." },
  { id: "z99", name: "Chunky Gold Cuff Bracelet", cat: "Jewellery", type: "Bracelets", brand: "Sahel", price: 210, ph: "p3",
    colours: [{ name: "Gold", hex: "#c9a24e" }],
    desc: "A sculptural open cuff with a high-polish finish." },
  { id: "z100", name: "Crystal Tennis Bracelet", cat: "Jewellery", type: "Bracelets", brand: "Vesper", price: 260, was: 320, ph: "p7",
    colours: [{ name: "Silver", hex: "#c7cacf" }, { name: "Gold", hex: "#c9a24e" }],
    desc: "A continuous line of hand-set crystals, made to sparkle." },
  { id: "z101", name: "Gold Signet Ring", cat: "Jewellery", type: "Rings", brand: "Moreau", price: 150, ph: "p6",
    colours: [{ name: "Gold", hex: "#c9a24e" }], sizes: ["5", "6", "7", "8", "9"],
    desc: "A classic polished signet, ready to be stacked or worn alone." },
  { id: "z102", name: "Solitaire Cocktail Ring", cat: "Jewellery", type: "Rings", brand: "Vesper", price: 170, ph: "p2", isNew: true,
    colours: [{ name: "Silver", hex: "#c7cacf" }, { name: "Gold", hex: "#c9a24e" }], sizes: ["5", "6", "7", "8", "9"],
    desc: "A single sparkling stone on a fine band, made for celebrations." }
];

/* Designer houses stocked (for "Shop the Brand") */
const BRANDS = [
  { name: "Aurélie", tag: "Tailoring & outerwear", region: "Europe", ph: "cat-b" },
  { name: "Marlowe", tag: "Everyday luxe", region: "Europe", ph: "cat-c" },
  { name: "Vesper", tag: "Eveningwear & jewellery", region: "UK", ph: "cat-a" },
  { name: "Halden", tag: "Knitwear & essentials", region: "UK", ph: "cat-d" },
  { name: "Moreau", tag: "Leather goods & shoes", region: "USA", ph: "cat-b" },
  { name: "Hudson & Co", tag: "Denim & casual", region: "USA", ph: "cat-e" },
  { name: "Lagos Atelier", tag: "Asoebi & occasion", region: "Africa", ph: "cat-a" },
  { name: "Sahel", tag: "Prints & tailoring", region: "Africa", ph: "cat-c" }
];
const BRAND_REGIONS = ["Europe", "UK", "USA", "Africa"];

/* Curated outfits (for "Shop the Look") */
const LOOKS = [
  { id: "look1", title: "The Off-Duty Edit", ph: "p1", items: ["z01", "z07", "z116", "z09"] },
  { id: "look2", title: "Evening, Refined", ph: "p2", items: ["z02", "z110", "z14"] },
  { id: "look3", title: "Weekend Tailoring", ph: "p3", items: ["z03", "z08", "z117", "z49"] }
];

/* Rotating announcement bar */
const ANNOUNCEMENTS = [
  "Every piece imported from overseas ateliers",
  "Complimentary express shipping over $250",
  "New In has arrived — discover the latest",
  "30-day returns · signature gift packaging"
];

/* Customer reviews — add REAL reviews from Zarell orders only, e.g.
   { name: "Amara O.", loc: "Sydney, AU", stars: 5, item: "Asoebi Lace Gown", text: "…" },
   While this list is empty the site shows a "first reviews on their way" panel. */
const REVIEWS = [];

/* Lets the secure checkout function read the same catalogue and prices (ignored by browsers) */
if (typeof module !== "undefined" && module.exports) module.exports = { ZARELL, PRODUCTS };

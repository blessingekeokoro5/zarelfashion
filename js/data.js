/* ============================================================
   ZARELL — luxury fashion house · site data
   Edit this file to change branding, catalogue, brands & looks.
   ============================================================ */

const ZARELL = {
  name: "Zarell",
  tagline: "Luxury fashion, imported from the world's ateliers",
  blurb: "A curated house of imported luxury — tailoring, occasionwear, bags, shoes, slides and hair, sourced from designers overseas, made to be worn for years, not seasons.",
  email: "hello@zarell.com",
  phone: "+61 424 047 509",
  whatsapp: "61424047509",   // WhatsApp number (international format, digits only)
  location: "Australia",
  currency: "AUD",
  freeShipOver: 250,
  socials: { instagram: "#", facebook: "#", tiktok: "#", pinterest: "#" },
  formAccessKey: ""  // ← add your Web3Forms access key for contact/newsletter delivery
};

/* Shopping categories (drive the nav & filters) */
const CATEGORIES = ["Women", "Men", "Bags", "Slides", "Shoes", "Hair & Wigs"];

/* Placeholder catalogue — swap for real products & photography.
   ph = gradient placeholder (p1–p8). isNew → "New In". was → "On Sale". */
const PRODUCTS = [
  { id: "z01", name: "Double-Breasted Wool Coat", cat: "Women", brand: "Aurélie", price: 1290, ph: "p1", isNew: true,
    colours: [{ name: "Camel", hex: "#b08968" }, { name: "Black", hex: "#17150f" }], sizes: ["6", "8", "10", "12", "14"],
    desc: "An impeccably tailored coat in Italian wool, the piece your wardrobe is built around." },
  { id: "z02", name: "Bias-Cut Silk Slip Dress", cat: "Women", type: "Dresses", brand: "Vesper", price: 520, ph: "p2", isNew: true,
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
  { id: "z06", name: "Structured Leather Tote", cat: "Bags", brand: "Moreau", price: 1450, ph: "p6", isNew: true,
    colours: [{ name: "Tan", hex: "#a9743f" }, { name: "Black", hex: "#17150f" }],
    desc: "Full-grain calfskin, hand-finished. An heirloom carry that ages beautifully." },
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
  { id: "z12", name: "The Mini Top-Handle", cat: "Bags", brand: "Vesper", price: 980, ph: "p5",
    colours: [{ name: "Bone", hex: "#efe9df" }, { name: "Black", hex: "#17150f" }],
    desc: "A structured mini with a sculptural handle, day into night." },
  { id: "z14", name: "Heeled Leather Sandal", cat: "Shoes", brand: "Vesper", price: 490, ph: "p6",
    colours: [{ name: "Black", hex: "#17150f" }, { name: "Nude", hex: "#dcc4ad" }], sizes: ["37", "38", "39", "40", "41"],
    desc: "A sculptural block heel in nappa leather, all-evening comfort." },
  { id: "z15", name: "Waxed Canvas Weekender", cat: "Bags", brand: "Moreau", price: 720, ph: "p4",
    colours: [{ name: "Olive", hex: "#6b6b47" }, { name: "Tan", hex: "#a9743f" }],
    desc: "Waxed canvas with bridle-leather trims, made for the long weekend." },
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
  { id: "z25", name: "Asoebi Lace Gown", cat: "Women", type: "Asoebi", brand: "Lagos Atelier", price: 540, ph: "p8", isNew: true,
    colours: [{ name: "Gold", hex: "#c1a05a" }, { name: "Emerald", hex: "#2e5e46" }], sizes: ["6", "8", "10", "12", "14"],
    desc: "Statement lace with a tailored silhouette, made for the occasion." },
  { id: "z26", name: "Bridal Shower Mini Dress", cat: "Women", type: "Bridal Shower", brand: "Vesper", price: 320, ph: "p7",
    colours: [{ name: "White", hex: "#f7f5f1" }, { name: "Blush", hex: "#e8c9c0" }], sizes: ["6", "8", "10", "12"],
    desc: "An elegant white mini for the bride-to-be's celebration." },
  { id: "z27", name: "Silk Wedding Gown", cat: "Women", type: "Wedding Gowns", brand: "Aurélie", price: 1890, ph: "p2", isNew: true,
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
    desc: "A clean, wide suede strap on a contoured sole, weekend ease, elevated." }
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
  { id: "look1", title: "The Off-Duty Edit", ph: "p1", items: ["z01", "z07", "z06", "z09"] },
  { id: "look2", title: "Evening, Refined", ph: "p2", items: ["z02", "z12", "z14"] },
  { id: "look3", title: "Weekend Tailoring", ph: "p3", items: ["z03", "z08", "z15", "z49"] }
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

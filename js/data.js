/* ============================================================
   ZARELL — luxury fashion house · site data
   Edit this file to change branding, catalogue, brands & looks.
   ============================================================ */

const ZARELL = {
  name: "Zarell",
  tagline: "Refined luxury, considered design",
  blurb: "A curated house of elevated essentials, tailoring, leather goods and accessories, designed to be worn for years, not seasons.",
  email: "hello@zarell.com",
  phone: "",
  location: "Australia",
  currency: "AUD",
  freeShipOver: 250,
  socials: { instagram: "#", facebook: "#", tiktok: "#", pinterest: "#" },
  formAccessKey: ""  // ← add your Web3Forms access key for contact/newsletter delivery
};

/* Shopping categories (drive the nav & filters) */
const CATEGORIES = ["Women", "Men", "Bags", "Shoes", "Accessories"];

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
  { id: "z11", name: "18k Gold Vermeil Hoops", cat: "Accessories", brand: "Vesper", price: 180, ph: "p2",
    colours: [{ name: "Gold", hex: "#c1a05a" }],
    desc: "Hand-set gold vermeil hoops, the everyday finishing touch." },
  { id: "z12", name: "The Mini Top-Handle", cat: "Bags", brand: "Vesper", price: 980, ph: "p5",
    colours: [{ name: "Bone", hex: "#efe9df" }, { name: "Black", hex: "#17150f" }],
    desc: "A structured mini with a sculptural handle, day into night." },
  { id: "z13", name: "Pure Cashmere Scarf", cat: "Accessories", brand: "Halden", price: 220, was: 290, ph: "p7",
    colours: [{ name: "Camel", hex: "#b08968" }, { name: "Grey", hex: "#9a958c" }],
    desc: "Woven from the finest cashmere, weightless warmth." },
  { id: "z14", name: "Heeled Leather Sandal", cat: "Shoes", brand: "Vesper", price: 490, ph: "p6",
    colours: [{ name: "Black", hex: "#17150f" }, { name: "Nude", hex: "#dcc4ad" }], sizes: ["37", "38", "39", "40", "41"],
    desc: "A sculptural block heel in nappa leather, all-evening comfort." },
  { id: "z15", name: "Waxed Canvas Weekender", cat: "Bags", brand: "Moreau", price: 720, ph: "p4",
    colours: [{ name: "Olive", hex: "#6b6b47" }, { name: "Tan", hex: "#a9743f" }],
    desc: "Waxed canvas with bridle-leather trims, made for the long weekend." },
  { id: "z16", name: "Minimalist Leather Sneaker", cat: "Shoes", brand: "Hudson & Co", price: 350, was: 450, ph: "p8",
    colours: [{ name: "White", hex: "#f2ece0" }, { name: "Stone", hex: "#c9bfae" }], sizes: ["37", "38", "39", "40", "41", "42", "43"],
    desc: "A clean Italian leather sneaker, luxury for everyday." },
  { id: "z17", name: "Italian Leather Belt", cat: "Accessories", brand: "Moreau", price: 190, ph: "p1",
    colours: [{ name: "Cognac", hex: "#7c4a24" }, { name: "Black", hex: "#17150f" }], sizes: ["S", "M", "L"],
    desc: "Vegetable-tanned leather with a brushed-gold buckle." },
  { id: "z18", name: "Acetate Sunglasses", cat: "Accessories", brand: "Vesper", price: 240, isNew: true, ph: "p3",
    colours: [{ name: "Tortoise", hex: "#6b4a2a" }, { name: "Black", hex: "#17150f" }],
    desc: "Hand-polished acetate frames with a timeless silhouette." },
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
  { id: "z19", name: "Kids Knit Cardigan", cat: "Kids", type: "Outerwear", brand: "Halden", price: 90, ph: "p3", isNew: true,
    colours: [{ name: "Sage", hex: "#9fc29a" }, { name: "Cream", hex: "#efe9df" }], sizes: ["2", "4", "6", "8"],
    desc: "A soft cotton-blend knit, gentle enough for everyday play." },
  { id: "z20", name: "Kids Linen Shirt", cat: "Kids", type: "Tops", brand: "Moreau", price: 70, ph: "p2",
    colours: [{ name: "White", hex: "#f2ece0" }, { name: "Sky", hex: "#bcd3d0" }], sizes: ["2", "4", "6", "8"],
    desc: "Breathable linen, tailored small, made to move in." },
  { id: "z21", name: "Kids Leather Sneakers", cat: "Kids", type: "Shoes", brand: "Moreau", price: 110, ph: "p1", isNew: true,
    colours: [{ name: "White", hex: "#f2ece0" }], sizes: ["24", "26", "28", "30", "32"],
    desc: "Little leather sneakers with a soft, flexible sole." },

  /* --- Men's clothing edit --- */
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

  /* --- Kids clothing edit --- */
  { id: "z36", name: "Kids Pleated Skirt", cat: "Kids", type: "Bottoms", brand: "Halden", price: 60, ph: "p6",
    colours: [{ name: "Sage", hex: "#9fc29a" }, { name: "Cream", hex: "#efe9df" }], sizes: ["2", "4", "6", "8"],
    desc: "A twirl-ready pleated skirt in a soft, easy-care weave." },
  { id: "z37", name: "Kids Sundress", cat: "Kids", type: "Dresses", brand: "Marlowe", price: 80, ph: "p7", isNew: true,
    colours: [{ name: "Blush", hex: "#e8c9c0" }, { name: "White", hex: "#f2ece0" }], sizes: ["2", "4", "6", "8"],
    desc: "A breezy cotton sundress made for long, sunny afternoons." },
  { id: "z38", name: "Kids Two-Piece Set", cat: "Kids", type: "Sets", brand: "Sahel", price: 95, ph: "p4",
    colours: [{ name: "Olive", hex: "#55603f" }, { name: "Sand", hex: "#d9cbb3" }], sizes: ["2", "4", "6", "8"],
    desc: "A matching top & short set — easy dressing, all put-together." },

  /* --- Women · Wigs & Human Hair --- */
  { id: "z43", name: "Raw Human Hair Bundle Deal", cat: "Women", type: "Wigs & Hair", brand: "Lagos Atelier", price: 320, ph: "p1", isNew: true,
    colours: [{ name: "Natural Black", hex: "#1c1712" }, { name: "Warm Brown", hex: "#5a3a22" }], sizes: ["3 × 18\"", "3 × 22\"", "3 × 26\""],
    desc: "Three bundles of ethically sourced raw human hair — full, soft and long-lasting." },
  { id: "z44", name: "HD Lace Front Wig", cat: "Women", type: "Wigs & Hair", brand: "Lagos Atelier", price: 480, ph: "p2", isNew: true,
    colours: [{ name: "Natural Black", hex: "#1c1712" }, { name: "Honey Blonde", hex: "#b98a4b" }], sizes: ["16\"", "20\"", "24\""],
    desc: "A pre-plucked HD lace front in premium human hair, a flawless, natural hairline." },
  { id: "z45", name: "5×5 Closure Wig", cat: "Women", type: "Wigs & Hair", brand: "Lagos Atelier", price: 390, ph: "p5",
    colours: [{ name: "Natural Black", hex: "#1c1712" }, { name: "Chestnut", hex: "#6a4326" }], sizes: ["16\"", "18\"", "22\""],
    desc: "A glueless closure wig in soft human hair — protective, comfortable and ready to wear." }
];

/* Designer houses stocked (for "Shop the Brand") */
const BRANDS = [
  { name: "Aurélie", tag: "Tailoring & outerwear", region: "Australian", ph: "cat-b" },
  { name: "Marlowe", tag: "Everyday luxe", region: "Australian", ph: "cat-c" },
  { name: "Vesper", tag: "Eveningwear & jewellery", region: "UK", ph: "cat-a" },
  { name: "Halden", tag: "Knitwear & essentials", region: "UK", ph: "cat-d" },
  { name: "Moreau", tag: "Leather goods & shoes", region: "USA", ph: "cat-b" },
  { name: "Hudson & Co", tag: "Denim & casual", region: "USA", ph: "cat-e" },
  { name: "Lagos Atelier", tag: "Asoebi & occasion", region: "African", ph: "cat-a" },
  { name: "Sahel", tag: "Prints & tailoring", region: "African", ph: "cat-c" }
];
const BRAND_REGIONS = ["Australian", "UK", "USA", "African"];

/* Curated outfits (for "Shop the Look") */
const LOOKS = [
  { id: "look1", title: "The Off-Duty Edit", ph: "p1", items: ["z01", "z07", "z06", "z09"] },
  { id: "look2", title: "Evening, Refined", ph: "p2", items: ["z02", "z11", "z14"] },
  { id: "look3", title: "Weekend Tailoring", ph: "p3", items: ["z03", "z08", "z15", "z16"] }
];

/* Rotating announcement bar */
const ANNOUNCEMENTS = [
  "Complimentary express shipping over $250",
  "New In has arrived — discover the latest",
  "30-day returns · signature gift packaging"
];

/* Customer reviews (drive "What our clients say" & rating/trust) */
const REVIEWS = [
  { name: "Amara O.", loc: "Sydney, AU", stars: 5, item: "Asoebi Lace Gown",
    text: "The tailoring is exquisite — I felt so put together at the wedding. Fit was perfect straight out of the box." },
  { name: "James P.", loc: "London, UK", stars: 5, item: "Two-Piece Suit",
    text: "Beautiful cloth and a genuinely modern cut. Easily the best-value suit I own." },
  { name: "Chloe M.", loc: "Melbourne, AU", stars: 5, item: "Structured Leather Tote",
    text: "The leather is gorgeous and it's already ageing beautifully. Worth every dollar." },
  { name: "Ngozi A.", loc: "Perth, AU", stars: 5, item: "HD Lace Front Wig",
    text: "The hairline looks completely natural and the hair is so soft. I've had endless compliments." },
  { name: "Daniel K.", loc: "New York, USA", stars: 4, item: "Cashmere Crew Knit",
    text: "Featherweight and warm. Shipping was quick and the packaging felt premium." },
  { name: "Sofia R.", loc: "Brisbane, AU", stars: 5, item: "Zarell Capsule",
    text: "The stylist put together pieces I'd never have paired myself — I wore the whole look to a shower and loved it." }
];
const RATING = { score: 4.9, count: 480 };

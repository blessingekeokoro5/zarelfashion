/* ============================================================
   ZARELL — luxury fashion house · site data
   Edit this file to change branding, catalogue, brands & looks.
   ============================================================ */

const ZARELL = {
  name: "Zarell",
  tagline: "Quiet luxury, considered design",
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
  { id: "z03", name: "Relaxed Silk Shirt", cat: "Men", brand: "Moreau", price: 340, ph: "p3", isNew: true,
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
    desc: "Extra-fine merino with a sleek roll-neck, quiet sophistication." },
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
  { id: "z25", name: "Asoebi Lace Gown", cat: "Women", type: "Asoebi", brand: "Vesper", price: 540, ph: "p8", isNew: true,
    colours: [{ name: "Gold", hex: "#c1a05a" }, { name: "Emerald", hex: "#2e5e46" }], sizes: ["6", "8", "10", "12", "14"],
    desc: "Statement lace with a tailored silhouette, made for the occasion." },
  { id: "z26", name: "Bridal Shower Mini Dress", cat: "Women", type: "Bridal Shower", brand: "Vesper", price: 320, ph: "p7",
    colours: [{ name: "White", hex: "#f7f5f1" }, { name: "Blush", hex: "#e8c9c0" }], sizes: ["6", "8", "10", "12"],
    desc: "An elegant white mini for the bride-to-be's celebration." },
  { id: "z27", name: "Silk Wedding Gown", cat: "Women", type: "Wedding Gowns", brand: "Aurélie", price: 1890, ph: "p2", isNew: true,
    colours: [{ name: "Ivory", hex: "#f2ece0" }], sizes: ["6", "8", "10", "12", "14"],
    desc: "A timeless silk gown with a sculpted bodice and flowing train." },
  { id: "z19", name: "Kids Knit Cardigan", cat: "Kids", brand: "Halden", price: 90, ph: "p3", isNew: true,
    colours: [{ name: "Sage", hex: "#9fc29a" }, { name: "Cream", hex: "#efe9df" }], sizes: ["2", "4", "6", "8"],
    desc: "A soft cotton-blend knit, gentle enough for everyday play." },
  { id: "z20", name: "Kids Linen Shirt", cat: "Kids", brand: "Moreau", price: 70, ph: "p2",
    colours: [{ name: "White", hex: "#f2ece0" }, { name: "Sky", hex: "#bcd3d0" }], sizes: ["2", "4", "6", "8"],
    desc: "Breathable linen, tailored small, made to move in." },
  { id: "z21", name: "Kids Leather Sneakers", cat: "Kids", brand: "Moreau", price: 110, ph: "p1", isNew: true,
    colours: [{ name: "White", hex: "#f2ece0" }], sizes: ["24", "26", "28", "30", "32"],
    desc: "Little leather sneakers with a soft, flexible sole." }
];

/* Designer houses stocked (for "Shop the Brand") */
const BRANDS = [
  { name: "Aurélie", tag: "Tailoring & outerwear", region: "Australian", ph: "cat-b" },
  { name: "Marlowe", tag: "Everyday luxe", region: "Australian", ph: "cat-c" },
  { name: "Vesper", tag: "Eveningwear & jewellery", region: "UK", ph: "cat-a" },
  { name: "Halden", tag: "Knitwear & essentials", region: "UK", ph: "cat-d" },
  { name: "Moreau", tag: "Leather goods & shoes", region: "USA", ph: "cat-b" },
  { name: "Hudson & Co", tag: "Denim & casual", region: "USA", ph: "cat-e" }
];
const BRAND_REGIONS = ["Australian", "UK", "USA"];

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

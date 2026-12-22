/* ============================================================
   ZAREL — product illustrations
   Draws an elegant line-art garment in the product's first colour,
   used until real photography is added. To use a real photo for a
   product, add  img: "assets/products/your-photo.jpg"  to it in data.js.
   ============================================================ */

const ZART_BG = ["#f6f4f2", "#f1eeeb", "#f4f2f0", "#efece9", "#f7f5f3", "#f2efec"];

/* Garment shapes · viewBox 0 0 200 260. b = body (filled), d = detail lines, h = handles/straps (thick stroke) */
const ZART = {
  slip: { b: "M86 70 Q100 78 114 70 L118 110 Q122 160 146 228 Q100 240 54 228 Q78 160 82 110 Z", d: "M84 40 L86 70 M116 40 L114 70 M82 110 Q100 118 118 110" },
  gown: { b: "M84 58 Q100 68 116 58 L114 100 Q140 168 174 236 Q100 252 26 236 Q60 168 86 100 Z", d: "M86 32 L84 58 M114 32 L116 58 M86 100 Q100 108 114 100 M100 108 Q96 170 80 240 M100 108 Q106 170 124 242" },
  mini: { b: "M82 52 Q100 62 118 52 L120 100 Q128 140 144 186 Q100 196 56 186 Q72 140 80 100 Z", d: "M84 28 L82 52 M116 28 L118 52 M80 100 Q100 108 120 100" },
  coat: { b: "M70 46 L88 38 Q100 50 112 38 L130 46 L150 72 L158 156 L142 158 L136 104 L140 234 L60 234 L64 104 L58 158 L42 156 L50 72 Z", d: "M88 38 L100 96 L112 38 M100 96 L100 234 M92 122 h0.1 M108 122 h0.1 M92 152 h0.1 M108 152 h0.1 M74 176 L90 176 M110 176 L126 176" },
  trench: { b: "M70 46 L88 38 Q100 50 112 38 L130 46 L150 72 L158 156 L142 158 L136 104 L142 236 L58 236 L64 104 L58 158 L42 156 L50 72 Z", d: "M88 38 L100 96 L112 38 M100 96 L104 236 M63 132 L137 132 M96 128 h10 v8 h-10 Z M92 108 h0.1 M108 108 h0.1" },
  blazer: { b: "M70 46 L88 38 Q100 50 112 38 L130 46 L150 72 L156 160 L140 162 L134 104 L136 178 L64 178 L66 104 L60 162 L44 160 L50 72 Z", d: "M88 38 L100 104 L112 38 M100 104 L100 178 M96 124 h0.1 M96 146 h0.1 M74 150 L88 150" },
  shirt: { b: "M72 48 L90 40 Q100 48 110 40 L128 48 L156 86 L142 98 L130 82 L132 204 L68 204 L70 82 L58 98 L44 86 Z", d: "M90 40 L100 58 L110 40 M100 58 L100 204 M100 80 h0.1 M100 110 h0.1 M100 140 h0.1 M100 170 h0.1" },
  knit: { b: "M70 50 Q100 64 130 50 L156 70 L168 180 L150 182 L134 98 L136 200 L64 200 L66 98 L50 182 L32 180 L44 70 Z", d: "M74 52 Q100 72 126 52 M66 188 L134 188 M152 172 L168 172 M32 172 L48 172" },
  rollneck: { b: "M84 30 L116 30 L118 48 L130 50 L156 70 L168 180 L150 182 L134 98 L136 200 L64 200 L66 98 L50 182 L32 180 L44 70 L70 50 L82 48 Z", d: "M84 38 L116 38 M82 46 L118 46 M66 188 L134 188" },
  trousers: { b: "M66 34 L134 34 L140 232 L108 232 L100 92 L92 232 L60 232 Z", d: "M66 46 L134 46 M80 60 L82 228 M120 60 L118 228 M100 34 L100 70" },
  wide: { b: "M72 34 L128 34 L152 232 L104 232 L100 98 L96 232 L48 232 Z", d: "M72 46 L128 46 M100 34 L100 76 M84 60 L72 228 M116 60 L128 228" },
  shorts: { b: "M64 70 L136 70 L146 172 L106 176 L100 122 L94 176 L54 172 Z", d: "M64 82 L136 82 M100 70 L100 110 M58 160 L94 164 M106 164 L142 160" },
  skirt: { b: "M76 62 L124 62 L158 204 L42 204 Z", d: "M76 74 L124 74 M88 74 L74 204 M100 74 L100 204 M112 74 L126 204" },
  jumpsuit: { b: "M80 40 L94 40 Q100 52 106 40 L120 40 L126 112 L140 238 L104 238 L100 146 L96 238 L60 238 L74 112 Z", d: "M74 112 L126 112 M94 40 L100 112 L106 40 M100 146 L100 120" },
  set: { // blazer over trousers
    b: "M70 134 L130 134 L138 246 L106 246 L100 168 L94 246 L62 246 Z M72 30 L88 24 Q100 34 112 24 L128 30 L146 52 L152 122 L138 124 L132 80 L134 148 L66 148 L68 80 L62 124 L48 122 L54 52 Z",
    d: "M88 24 L100 74 L112 24 M100 74 L100 148 M96 94 h0.1 M96 114 h0.1 M80 160 L82 242 M120 160 L118 242" },
  setsoft: { // camisole / camp top over wide trousers
    b: "M70 132 L130 132 L150 246 L104 246 L100 168 L96 246 L50 246 Z M84 44 Q100 52 116 44 L122 120 Q100 128 78 120 Z",
    d: "M86 22 L84 44 M114 22 L116 44 M70 144 L130 144" },
  tote: { b: "M50 104 L150 104 L162 222 L38 222 Z", h: "M72 104 Q72 52 100 52 Q128 52 128 104", d: "M50 122 L150 122 M96 140 h8 v10 h-8 Z" },
  minibag: { b: "M60 132 Q60 112 80 112 L120 112 Q140 112 140 132 L146 204 L54 204 Z", h: "M80 112 Q100 66 120 112", d: "M60 140 Q100 168 140 140 M98 156 h4" },
  weekender: { b: "M28 122 Q28 102 50 102 L150 102 Q172 102 172 122 L174 204 L26 204 Z", h: "M70 102 Q70 64 100 64 Q130 64 130 102", d: "M36 118 L164 118 M48 102 L48 204 M152 102 L152 204" },
  loafer: { b: "M28 172 Q28 142 60 140 L102 138 Q132 120 162 150 Q180 160 178 184 L30 184 Z", d: "M26 188 L180 188 M74 150 L118 148 M86 150 Q96 160 106 149 M150 150 L150 184" },
  heel: { b: "M38 156 Q96 144 160 178 L166 188 L150 188 Q100 166 42 168 Z M140 182 L162 182 L156 232 L146 232 Z", d: "M60 150 Q70 120 88 150 M100 152 Q116 126 132 166" },
  bodycon: { b: "M84 40 Q100 50 116 40 L120 62 Q127 96 118 122 Q124 170 118 206 Q100 212 82 206 Q76 170 82 122 Q73 96 80 62 Z", d: "M86 40 L87 24 M114 40 L113 24 M82 122 Q100 128 118 122" },
  sequin: { b: "M80 40 Q100 52 120 40 L124 64 L128 172 Q100 178 72 172 L76 64 Z", d: "M84 40 L84 24 M116 40 L116 24 M92 84 h0.1 M110 96 h0.1 M96 120 h0.1 M116 140 h0.1 M86 150 h0.1 M104 70 h0.1 M100 158 h0.1 M84 112 h0.1 M114 120 h0.1" },
  mermaid: { b: "M86 40 Q100 50 114 40 L118 70 Q124 110 116 160 Q130 200 162 236 Q100 250 38 236 Q70 200 84 160 Q76 110 82 70 Z", d: "M86 40 L88 22 M114 40 L112 22 M84 160 Q100 166 116 160 M100 166 Q92 204 74 240 M100 166 Q110 204 128 242" },
  aline: { b: "M84 40 Q100 50 116 40 L118 96 L152 206 Q100 216 48 206 L82 96 Z", d: "M84 40 L84 22 M116 40 L116 22 M82 96 Q100 102 118 96 M100 102 L100 212 M90 100 L70 208 M110 100 L130 208" },
  shirtdress: { b: "M74 44 L90 36 Q100 44 110 36 L126 44 L150 80 L138 90 L128 76 L126 116 L142 216 L58 216 L74 116 L72 76 L62 90 L50 80 Z", d: "M90 36 L100 52 L110 36 M100 52 L100 216 M73 116 L127 116 M100 70 h0.1 M100 92 h0.1" },
  wrap: { b: "M80 42 Q100 72 120 42 L128 52 L146 92 L136 98 L124 78 L122 112 L146 208 Q100 216 54 208 L78 112 L76 78 L64 98 L54 92 L72 52 Z", d: "M80 42 L118 112 M78 112 L122 112 M118 112 L106 210 M122 112 L134 128" },
  flowy: { b: "M86 40 Q100 50 114 40 L116 84 Q150 160 162 236 Q100 248 38 236 Q50 160 84 84 Z", d: "M86 40 L86 22 M114 40 L114 22 M84 84 Q100 90 116 84 M100 90 Q92 160 76 238 M100 90 Q112 160 128 240 M44 210 Q100 222 156 210" },
  highslit: { b: "M86 40 Q100 50 114 40 L118 76 Q124 120 130 160 L152 236 L114 236 L109 168 L104 236 L48 236 Q66 160 76 120 Q80 96 82 76 Z", d: "M86 40 L88 22 M114 40 L112 22 M82 76 Q100 82 118 76" },
  bubu: { b: "M82 34 Q100 46 118 34 L182 64 L178 120 L144 106 L158 238 L42 238 L56 106 L22 120 L18 64 Z", d: "M82 34 Q100 62 118 34 M100 60 L100 98 M86 68 Q100 82 114 68 M46 222 L154 222 M28 74 L48 112 M172 74 L152 112 M60 50 L74 44 M140 50 L126 44" },
  braids: { b: "M100 26 Q154 26 160 94 Q166 168 150 238 L50 238 Q34 168 40 94 Q46 26 100 26 Z", face: "M100 58 m-28 0 a28 38 0 1 0 56 0 a28 38 0 1 0 -56 0", d: "M50 104 L48 232 M60 100 L58 236 M70 102 L70 236 M130 102 L130 236 M140 100 L142 236 M150 104 L152 232 M76 40 L76 54 M88 32 L88 46 M100 30 L100 44 M112 32 L112 46 M124 40 L124 54" },
  wave: { b: "M100 26 Q154 26 160 94 Q166 168 150 238 L50 238 Q34 168 40 94 Q46 26 100 26 Z", face: "M100 58 m-28 0 a28 38 0 1 0 56 0 a28 38 0 1 0 -56 0", d: "M62 110 Q54 130 62 150 Q70 170 62 190 Q54 210 62 232 M138 110 Q146 130 138 150 Q130 170 138 190 Q146 210 138 232 M50 120 Q44 150 52 180 Q58 206 52 232 M150 120 Q156 150 148 180 Q142 206 148 232" },
  veil: { b: "M90 30 L110 30 L156 238 Q100 250 44 238 Z", d: "M86 30 L114 30 M90 30 Q70 140 50 236 M110 30 Q130 140 150 236 M48 228 Q100 240 152 228" },
  tiara: { b: "M36 176 Q100 154 164 176 L164 188 Q100 168 36 188 Z M58 170 L68 130 L80 164 Z M88 162 L100 100 L112 162 Z M120 164 L132 130 L142 170 Z", d: "M100 130 h0.1 M68 150 h0.1 M132 150 h0.1 M52 178 h0.1 M76 172 h0.1 M124 172 h0.1 M148 178 h0.1" },
  drops: { b: "M66 146 Q48 176 66 194 Q84 176 66 146 Z M134 146 Q116 176 134 194 Q152 176 134 146 Z", d: "M66 104 L66 146 M134 104 L134 146 M60 104 Q66 96 72 104 M128 104 Q134 96 140 104" },
  gele: { b: "M36 158 Q50 70 100 58 Q150 70 164 158 Q100 176 36 158 Z", d: "M100 60 L100 168 M72 70 L60 160 M128 70 L140 160 M86 64 L80 166 M114 64 L120 166 M40 150 Q100 166 160 150" },
  cateye: { b: "M22 118 Q24 100 90 108 Q92 146 60 150 Q28 148 22 118 Z M178 118 Q176 100 110 108 Q108 146 140 150 Q172 148 178 118 Z", d: "M90 114 Q100 104 110 114 M22 112 L10 102 M178 112 L190 102" },
  aviator: { b: "M28 112 L90 112 Q94 160 62 166 Q30 162 28 112 Z M110 112 L172 112 Q170 162 138 166 Q106 160 110 112 Z", d: "M28 106 L172 106 M90 112 Q100 102 110 112 M28 106 L14 96 M172 106 L186 96" },
  round: { r: '<circle cx="62" cy="134" r="32"/><circle cx="138" cy="134" r="32"/>', d: "M94 130 Q100 120 106 130 M30 126 L14 114 M170 126 L186 114" },
  necklace: { h: "M44 50 Q100 210 156 50", b: "M100 158 Q84 182 100 202 Q116 182 100 158 Z", d: "M100 150 L100 158" },
  chain: { h: "M40 50 Q100 220 160 50", d: "M44 62 L48 64 M54 88 L58 90 M66 112 L70 114 M80 132 L84 133 M96 142 L104 142 M116 132 L120 133 M130 112 L134 114 M142 88 L146 90 M152 62 L156 64" },
  cuff: { r: '<path d="M44 150 A58 34 0 1 1 156 150"/>', d: "M60 124 Q100 106 140 124" },
  tennis: { r: '<ellipse cx="100" cy="142" rx="64" ry="30"/>', d: "M40 132 h0.1 M52 120 h0.1 M68 114 h0.1 M86 112 h0.1 M104 112 h0.1 M122 113 h0.1 M138 118 h0.1 M152 128 h0.1 M158 144 h0.1 M48 156 h0.1 M64 166 h0.1 M84 172 h0.1 M104 172 h0.1 M124 170 h0.1 M142 162 h0.1" },
  ring: { r: '<circle cx="100" cy="158" r="42"/>', b: "M84 100 L116 100 L124 110 L100 130 L76 110 Z", d: "M84 100 L92 110 L100 100 L108 110 L116 100 M76 110 L124 110" },
  signet: { r: '<circle cx="100" cy="158" r="42"/>', b: "M72 108 Q100 92 128 108 L124 126 Q100 134 76 126 Z", d: "M90 114 Q100 108 110 114" },
  slide: { b: "M92 184 Q96 128 136 124 Q170 126 178 184 Z", s: "M22 184 L176 184 Q188 184 188 194 Q188 204 176 204 L26 204 Q14 204 14 194 Q14 184 22 184 Z", d: "M104 162 Q138 146 172 162 M100 176 Q138 160 176 176 M22 184 Q60 178 96 182" },
  sneaker: { b: "M26 176 Q26 140 56 136 L96 134 Q122 110 152 140 Q178 150 178 176 Z", d: "M24 178 L180 178 L180 192 L24 192 Z M98 128 L124 150 M104 126 L130 146 M110 124 L136 142 M60 150 Q80 160 96 150" },
  hoops: { r: '<circle cx="68" cy="140" r="36"/><circle cx="132" cy="140" r="36"/>', d: "M68 98 L68 106 M132 98 L132 106" },
  sunglasses: { b: "M24 112 L88 112 Q90 150 58 154 Q26 152 24 112 Z M112 112 L176 112 Q174 152 142 154 Q110 150 112 112 Z", d: "M88 116 Q100 104 112 116 M24 112 L12 100 M176 112 L188 100" },
  belt: { b: "M14 118 L186 118 Q192 118 192 124 L192 140 Q192 146 186 146 L14 146 Z", d: "M58 112 h28 v40 h-28 Z M72 132 L98 132 M118 132 h0.1 M134 132 h0.1 M150 132 h0.1" },
  scarf: { b: "M62 34 L138 34 L130 140 L152 224 L120 230 L104 150 L92 230 L58 224 L76 140 Z", d: "M66 52 L134 52 M58 224 L56 240 M68 226 L67 242 M80 228 L80 244 M120 230 L121 246 M132 228 L134 244 M144 226 L148 242" },
  hair: { b: "M100 26 Q154 26 160 94 Q166 168 150 238 L50 238 Q34 168 40 94 Q46 26 100 26 Z", face: "M100 58 m-28 0 a28 38 0 1 0 56 0 a28 38 0 1 0 -56 0", d: "M66 100 Q58 170 66 232 M134 100 Q142 170 134 232 M100 30 Q78 44 74 72" },
  bundle: { b: "M70 40 Q60 100 78 150 Q92 200 76 236 L96 236 Q110 196 96 150 Q80 100 90 40 Z M100 40 Q92 100 108 150 Q120 200 104 236 L124 236 Q138 196 124 150 Q110 100 120 40 Z M130 40 Q122 100 138 150 Q150 200 134 236 L154 236 Q168 196 154 150 Q140 100 150 40 Z", d: "M64 36 L156 36" },
  kidtop: { b: "M78 80 L92 74 Q100 80 108 74 L122 80 L140 102 L130 110 L122 100 L124 176 L76 176 L78 100 L70 110 L60 102 Z", d: "M92 74 L100 86 L108 74 M100 86 L100 176" },
  kiddress: { b: "M86 78 Q100 86 114 78 L116 112 Q128 150 140 184 Q100 192 60 184 Q72 150 84 112 Z", d: "M86 60 L86 78 M114 60 L114 78 M84 112 Q100 118 116 112" },
  kidshoe: { b: "M50 176 Q50 152 72 150 L100 148 Q120 132 140 156 Q154 162 152 182 Z", d: "M48 184 L154 184 M96 144 L112 158 M104 142 L120 154" },
};

function zartKey(p) {
  const n = (p.name + " " + (p.type || "")).toLowerCase();
  const kid = p.cat === "Kids";
  const nm = p.name.toLowerCase();
  if (p.type === "Braided Wigs") return "braids";
  if (p.type === "Weavon Wigs") return /wave/.test(nm) ? "wave" : "hair";
  if (/cat-eye/.test(nm)) return "cateye";
  if (/aviator/.test(nm)) return "aviator";
  if (/round sunglasses/.test(nm)) return "round";
  if (/pendant/.test(nm)) return "necklace";
  if (/chain|necklace/.test(nm)) return "chain";
  if (/cuff/.test(nm)) return "cuff";
  if (/tennis/.test(nm)) return "tennis";
  if (/signet/.test(nm)) return "signet";
  if (/cocktail ring/.test(nm)) return "ring";
  if (/veil/.test(nm)) return "veil";
  if (/tiara/.test(nm)) return "tiara";
  if (/earring/.test(nm)) return "drops";
  if (/gele/.test(nm)) return "gele";
  if (/clutch/.test(nm)) return "minibag";
  if (/wig/.test(nm)) return "hair";
  if (/bundle|hair/.test(nm)) return "bundle";
  if (kid) {
    if (/shoe|sneaker/.test(n)) return "kidshoe";
    if (/dress|skirt/.test(n)) return "kiddress";
    return "kidtop";
  }
  if (p.style === "Bubu" || /bubu/.test(n)) return "bubu";
  if (p.cat === "Dresses" || p.cat === "Wedding") {
    const st = { "Bodycon": "bodycon", "Straight": "sequin", "Mermaid": "mermaid", "Shirt Dress": "shirtdress", "Wrap": "wrap", "Flowy": "flowy", "High-Slit": "highslit", "Slip": "slip" }[p.style];
    if (st) return st;
    if (p.style === "A-Line") return p.length === "Gown" ? "gown" : p.length === "Mini" ? "mini" : "aline";
  }
  if (/slide/.test(n)) return "slide";
  if (/loafer/.test(n)) return "loafer";
  if (/sandal|heel/.test(n)) return "heel";
  if (/sneaker/.test(n)) return "sneaker";
  if (/trench/.test(n)) return "trench";
  if (/coat/.test(n)) return "coat";
  if (/gown/.test(n)) return "gown";
  if (/mini dress|bridal shower/.test(n)) return "mini";
  if (/slip|dress/.test(n)) return "slip";
  if (/jumpsuit/.test(n)) return "jumpsuit";
  if (/satin two|linen two-piece set/.test(n) && p.cat === "Women") return "setsoft";
  if (/suit|two-piece|three-piece|set/.test(n)) return "set";
  if (/blazer/.test(n)) return "blazer";
  if (/roll-neck/.test(n)) return "rollneck";
  if (/knit|cashmere crew|cardigan|jumper/.test(n)) return "knit";
  if (/shirt/.test(n)) return "shirt";
  if (/wide-leg/.test(n)) return "wide";
  if (/shorts/.test(n)) return "shorts";
  if (/skirt/.test(n)) return "skirt";
  if (/trouser|pant/.test(n)) return "trousers";
  if (/tote/.test(n)) return "tote";
  if (/weekender/.test(n)) return "weekender";
  if (/top-handle|mini|clutch|bag/.test(n)) return "minibag";
  if (/loafer/.test(n)) return "loafer";
  if (/sandal|heel/.test(n)) return "heel";
  if (/sneaker/.test(n)) return "sneaker";
  if (/hoop|earring/.test(n)) return "hoops";
  if (/sunglass/.test(n)) return "sunglasses";
  if (/belt/.test(n)) return "belt";
  if (/scarf/.test(n)) return "scarf";
  return "shirt";
}

function zLum(hex) {
  const h = (hex || "#888").replace("#", "");
  const r = parseInt(h.substr(0, 2), 16), g = parseInt(h.substr(2, 2), 16), b = parseInt(h.substr(4, 2), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}
function zHash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }

/* Returns the SVG markup for a product (optionally a specific colour hex) */
function productArt(p, hex) {
  const key = zartKey(p);
  const a = ZART[key];
  const fill = hex || (p.colours && p.colours[0] && p.colours[0].hex) || "#c9bfae";
  const bg = ZART_BG[zHash(p.id) % ZART_BG.length];
  const dark = zLum(fill) < 0.42;
  const edge = dark ? "rgba(0,0,0,.35)" : "rgba(33,29,26,.42)";
  const det = dark ? "rgba(255,255,255,.38)" : "rgba(33,29,26,.38)";
  const hoopish = key === "hoops";
  let shapes = "";
  if (a.h) shapes += `<path d="${a.h}" fill="none" stroke="${fill}" stroke-width="7" stroke-linecap="round"/><path d="${a.h}" fill="none" stroke="${edge}" stroke-width="1" />`;
  if (a.b) shapes += `<path d="${a.b}" fill="${fill}" stroke="${edge}" stroke-width="1.4" stroke-linejoin="round"/>`;
  if (a.s) shapes += `<path d="${a.s}" fill="${fill}" stroke="${edge}" stroke-width="1.4"/><path d="${a.s}" fill="rgba(0,0,0,.14)"/>`;
  if (a.r) shapes += `<g fill="none" stroke="${fill}" stroke-width="9">${a.r}</g><g fill="none" stroke="${edge}" stroke-width=".8">${a.r}</g>`;
  if (a.face) shapes += `<path d="${a.face}" fill="${bg}" stroke="${edge}" stroke-width="1"/>`;
  if (a.d) shapes += `<path d="${a.d}" fill="none" stroke="${hoopish ? "rgba(33,29,26,.5)" : det}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<svg class="zart" viewBox="0 0 200 260" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${p.name}" style="background:${bg}">
    <ellipse cx="100" cy="246" rx="70" ry="6" fill="rgba(33,29,26,.07)"/>
    <g transform="translate(20 18) scale(.8)">${shapes}</g>
  </svg>`;
}

/* Media block used everywhere a product image appears */
/* Short product video (a colour's `video`), shown on cards and the product page */
function bagVideo(src, poster, label) {
  return `<video class="pimg" src="${src}" poster="${poster}" aria-label="${label}" autoplay muted loop playsinline preload="metadata"></video>`;
}
function productMedia(p, hex, vid) {
  const withImg = (p.colours || []).filter((c) => c.img);
  if (withImg.length) {
    const c = withImg.find((x) => x.hex === hex) || withImg[0];
    if (vid && c.video) return bagVideo(c.video, c.img, p.name + (c.name ? " in " + c.name : ""));
    return `<img class="pimg" src="${c.img}" alt="${p.name}${c.name ? " in " + c.name : ""}" loading="lazy">`;
  }
  if (p.img) return `<img class="pimg" src="${p.img}" alt="${p.name}" loading="lazy">`;
  return productArt(p, hex);
}

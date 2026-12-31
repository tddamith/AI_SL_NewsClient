// node scripts/make-sample-images.mjs : draws the placeholder pictures for the sample stories (public/img/sample).
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const line = 'fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"';
/** Each drawing sits in a 400×400 box in the middle of the picture. */
const art = {
  battery: ["#0b5d5a", `<rect x="60" y="120" width="250" height="160" rx="18" ${line}/><path d="M340 170v60" ${line}/><path d="M95 155h70v90H95z M185 155h40v90h-40z" fill="#ffe306"/>`],
  bulb: ["#7a4a00", `<path d="M200 50a105 105 0 0 0-60 191c14 12 20 24 20 44h80c0-20 6-32 20-44A105 105 0 0 0 200 50z" fill="#ffe306"/><path d="M165 320h70M178 355h44" ${line}/>`],
  cricket: ["#14663a", `<path d="M130 90v240M200 90v240M270 90v240M115 80h170" ${line}/><circle cx="330" cy="290" r="38" fill="#ff5a66"/>`],
  film: ["#3b1d5e", `<rect x="50" y="150" width="300" height="190" rx="12" ${line}/><path d="M50 150l290-70M110 135l40-45M200 113l40-45" ${line}/><path d="M170 205l80 42-80 42z" fill="#ffe306"/>`],
  football: ["#14663a", `<circle cx="200" cy="200" r="130" ${line}/><path d="M200 135l62 45-24 73h-76l-24-73z" fill="#fff"/><path d="M200 135V75M262 180l60-20M238 253l38 50M162 253l-38 50M138 180l-60-20" ${line}/>`],
  gift: ["#8a0f2c", `<path d="M70 160h260v50H70zM95 210h210v130H95zM200 160v180" ${line}/><path d="M200 155c-70 0-90-80-40-80 30 0 40 50 40 80 0-30 10-80 40-80 50 0 30 80-40 80z" ${line} stroke="#ffe306"/>`],
  gold: ["#5b3a00", `<path d="M130 200h140l30 80H100z" fill="#ffd23f"/><path d="M50 290h140l25 70H20zM215 290h140l30 70H190z" fill="#ffe27a"/><path d="M200 60v60M110 90l30 45M290 90l-30 45" ${line}/>`],
  health: ["#0d5c74", `<path d="M200 330C60 240 60 110 145 100c30-3 48 20 55 40 7-20 25-43 55-40 85 10 85 140-55 230z" ${line}/><path d="M90 215h65l22-45 35 85 22-40h70" ${line} stroke="#ffe306"/>`],
  heat: ["#a63a00", `<circle cx="150" cy="150" r="62" fill="#ffe306"/><path d="M150 35v25M150 240v25M35 150h25M69 69l18 18M231 69l-18 18" ${line}/><path d="M290 110v150a45 45 0 1 0 50 0V110a25 25 0 0 0-50 0z" ${line}/>`],
  lock: ["#1b2f63", `<rect x="90" y="180" width="220" height="160" rx="18" ${line}/><path d="M130 180v-45a70 70 0 0 1 140 0v45" ${line}/><circle cx="200" cy="250" r="22" fill="#ffe306"/><path d="M200 260v35" ${line} stroke="#ffe306"/>`],
  meteor: ["#141a45", `<circle cx="140" cy="265" r="45" fill="#ffe306"/><path d="M175 230L330 75M165 205l95-95M200 255l95-95" ${line}/><circle cx="80" cy="90" r="8" fill="#fff"/><circle cx="330" cy="290" r="8" fill="#fff"/><circle cx="180" cy="60" r="6" fill="#fff"/>`],
  moon: ["#1d1b4f", `<path d="M260 310A140 140 0 1 1 210 65a110 110 0 0 0 50 245z" fill="#fff2b0"/><path d="M290 110l12 28 30 4-22 20 6 30-26-15-26 15 6-30-22-20 30-4z" fill="#ffe306"/>`],
  music: ["#6a1246", `<path d="M150 290V95l170-35v195" ${line}/><ellipse cx="115" cy="292" rx="42" ry="32" fill="#ffe306"/><ellipse cx="285" cy="257" rx="42" ry="32" fill="#ffe306"/>`],
  passport: ["#123c69", `<rect x="95" y="50" width="210" height="300" rx="16" ${line}/><circle cx="200" cy="165" r="55" ${line}/><path d="M145 165h110M200 110c-35 35-35 75 0 110 35-35 35-75 0-110" ${line} stroke-width="9"/><path d="M150 285h100" ${line} stroke="#ffe306"/>`],
  phone: ["#22305c", `<rect x="120" y="45" width="160" height="310" rx="24" ${line}/><path d="M150 230l45-55 30 35 25-25" ${line} stroke="#ffe306"/><circle cx="235" cy="125" r="16" fill="#ffe306"/><path d="M180 318h40" ${line}/>`],
  plane: ["#2c5a78", `<path d="M200 40c18 0 24 30 24 60v50l126 80v35l-126-40v70l38 30v25l-62-17-62 17v-25l38-30v-70L50 265v-35l126-80v-50c0-30 6-60 24-60z" fill="#fff"/><path d="M30 350h110M260 350h110" ${line} stroke="#ffe306"/>`],
  rain: ["#1f4b6e", `<path d="M120 215a65 65 0 1 1 15-128 90 90 0 0 1 172 22 55 55 0 0 1-12 106z" fill="#fff"/><path d="M130 260l-20 60M200 260l-20 60M270 260l-20 60" ${line} stroke="#ffe306"/>`],
  stadium: ["#0f5a4c", `<ellipse cx="200" cy="215" rx="160" ry="90" ${line}/><ellipse cx="200" cy="215" rx="85" ry="42" fill="#ffe306"/><path d="M60 170V80M340 170V80M35 80h50M315 80h50" ${line}/>`],
  sun: ["#b34a00", `<path d="M95 260a105 105 0 0 1 210 0z" fill="#ffe306"/><path d="M40 260h320M90 315h220M200 60v45M85 110l30 32M315 110l-30 32" ${line}/>`],
  train: ["#1c4f8f", `<rect x="105" y="50" width="190" height="230" rx="34" ${line}/><path d="M105 180h190M200 50v130" ${line}/><circle cx="150" cy="230" r="14" fill="#ffe306"/><circle cx="250" cy="230" r="14" fill="#ffe306"/><path d="M140 290l-45 65M260 290l45 65M115 330h170" ${line}/>`],
};

mkdirSync("public/img/sample", { recursive: true });
for (const [name, [colour, drawing]] of Object.entries(art)) {
  // a drawing may give its own stroke colour after the default one: keep only the last (XML allows one)
  const clean = drawing.replace(/ stroke="#fff"([^>]*? stroke=")/g, "$1").replace(/(stroke-width="16")([^>]*? stroke-width=")/g, "$2");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${colour}"/><stop offset="1" stop-color="#16080e"/></linearGradient></defs><rect width="1200" height="800" fill="url(#g)"/><circle cx="600" cy="400" r="330" fill="#fff" opacity=".05"/><circle cx="600" cy="400" r="250" fill="#fff" opacity=".05"/><g transform="translate(400 200)">${clean}</g></svg>`;
  await sharp(Buffer.from(svg)).jpeg({ quality: 84 }).toFile(`public/img/sample/${name}.jpg`);
}
console.log(`${Object.keys(art).length} pictures`);

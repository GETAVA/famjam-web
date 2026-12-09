// Generates the app icons in public/icons from the FamJam jar mark.
// Run with: node scripts/make-icons.mjs
import sharp from "sharp";

const tile = (size, pad) => {
  const inner = Math.round(size * (1 - pad * 2));
  const off = Math.round(size * pad);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" fill="#F2640F"/>
  <svg x="${off}" y="${off}" width="${inner}" height="${inner}" viewBox="0 0 64 64">
    <rect x="15" y="5" width="34" height="11" rx="4" fill="#431407"/>
    <rect x="19" y="15" width="26" height="5" fill="#431407"/>
    <rect x="9" y="18" width="46" height="42" rx="15" fill="#FFFFFF"/>
    <path d="M32 50 C22 43 17.5 37.5 21.5 32 C24.5 28 29.5 28.5 32 32.5 C34.5 28.5 39.5 28 42.5 32 C46.5 37.5 42 43 32 50 Z" fill="#F2640F"/>
  </svg>
</svg>`;
};

const out = [
  ["public/icons/icon-192.png", 192, 0.14],
  ["public/icons/icon-512.png", 512, 0.14],
  ["public/icons/maskable-512.png", 512, 0.22],
  ["src/app/apple-icon.png", 180, 0.14],
];
for (const [file, size, pad] of out) {
  await sharp(Buffer.from(tile(size, pad))).png().toFile(file);
  console.log("wrote", file);
}

// One-off: converts legacy Rails images and brand PNGs to WebP (<= 800 px wide, quality 75).
// Usage: node scripts/convert-images.mjs
import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const legacy = join(root, "../shiba-delivery-api/public/images");
const legacyBrand = join(root, "assets-legacy");
const out = join(root, "apps/web/public/images");

const jobs = [
  // categories
  ["categories/mexican.jpg", "categories/mexicana"],
  ["categories/italian.jpeg", "categories/italiana"],
  ["categories/japonese.jpeg", "categories/japonesa"],
  ["categories/vegan.jpeg", "categories/vegana"],
  ["categories/peruvian.jpg", "categories/peruana"],
  // restaurants
  ["restaurants/1.jpeg", "restaurants/los-sombreros"],
  ["restaurants/2.jpeg", "restaurants/ola-que-tal"],
  ["restaurants/3.jpeg", "restaurants/bravo"],
  ["restaurants/4.jpeg", "restaurants/la-pergoletti"],
  ["restaurants/5.jpeg", "restaurants/sushi-eterno"],
  ["restaurants/6.jpeg", "restaurants/okuyamah"],
  ["restaurants/7.jpeg", "restaurants/club-life"],
  ["restaurants/8.jpeg", "restaurants/casa-natural"],
  ["restaurants/9.jpeg", "restaurants/inti-peruano"],
  // products
  ...[
    "nachosg.jpg",
    "nachosg2.jpeg",
    "bt.jpg",
    "quesa.jpeg",
    "berinjela.jpg",
    "fritas.jpg",
    "fogazza.jpg",
    "temaki.jpeg",
    "sashimi.jpg",
    "hosomaki.jpg",
    "hot-holl.jpg",
    "coleslaw.jpg",
    "coleslaw2.jpeg",
    "side-salad.jpeg",
    "salada-de-quinoa.jpg",
  ].map((f) => [`products/${f}`, `products/${f.replace(/\.\w+$/, "")}`]),
  // brand
  ["ASSETS/logo.png", "brand/logo"],
  ["ASSETS/logo2.png", "brand/logo-mark"],
  ["ASSETS/endOrder.png", "brand/order-done"],
];

for (const [src, dest] of jobs) {
  const target = join(out, `${dest}.webp`);
  await mkdir(dirname(target), { recursive: true });
  const input = src.startsWith("ASSETS/")
    ? join(legacyBrand, src.slice(7))
    : join(legacy, src);
  await sharp(input)
    .resize({ width: 800, withoutEnlargement: true })
    .webp({ quality: 75 })
    .toFile(target);
  console.log(`${src} -> ${dest}.webp`);
}

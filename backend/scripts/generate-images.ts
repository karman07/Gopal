/**
 * Generates brand imagery with Gemini and saves it to frontend/public/generated/.
 *
 * Guard rails (per project spec):
 *  - key is read ONLY from backend/.env (GEMINI_API_KEY) and never logged
 *  - model comes from GEMINI_IMAGE_MODEL; we never guess a model name
 *  - MAX_IMAGES cap, MAX_RETRIES=1, ONE test image first, stop if model/key rejected
 *  - existing files are skipped
 *
 * Run: pnpm --filter backend exec tsx scripts/generate-images.ts
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

try {
  process.loadEnvFile(path.join(import.meta.dirname, '..', '.env'));
} catch {
  /* no .env */
}

const MAX_IMAGES = 25;
const MAX_RETRIES = 1;
const OUT_DIR = path.join(import.meta.dirname, '..', '..', 'frontend', 'public', 'generated');

const key = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_IMAGE_MODEL;

if (!key) {
  console.error('GEMINI_API_KEY is not set in backend/.env. Nothing generated.');
  process.exit(1);
}
if (!model) {
  console.error('GEMINI_IMAGE_MODEL is not set in backend/.env. Set it explicitly; model names are not guessed.');
  process.exit(1);
}

const STYLE =
  'Premium Ayurveda brand photography, soft natural light, cream, deep green and gold palette, calm editorial mood, no text, no logos, no people, no medical claims.';

const JOBS: { file: string; prompt: string }[] = [
  { file: 'hero-1.webp', prompt: 'Misty green herb field at sunrise' },
  { file: 'hero-2.webp', prompt: 'Still life of fresh ashwagandha roots on linen' },
  { file: 'hero-3.webp', prompt: 'Glass amber bottle of herbal oil on cream stone with soft gold light' },
  { file: 'journey-1.webp', prompt: 'Fresh medicinal herbs growing in soil, macro' },
  { file: 'journey-2.webp', prompt: 'Herbs drying in the sun on woven trays' },
  { file: 'journey-3.webp', prompt: 'Traditional stone grinding of herbs into powder' },
  { file: 'journey-4.webp', prompt: 'Finished amber glass bottles lined up, studio light' },
  { file: 'concern-digestion.webp', prompt: 'Ginger, cumin and fennel on a green ceramic plate' },
  { file: 'concern-immunity.webp', prompt: 'Turmeric root and tulsi leaves on warm sand-coloured cloth' },
  { file: 'concern-sleep.webp', prompt: 'Dark green evening scene with chamomile and a small clay lamp' },
  { file: 'concern-skin-hair.webp', prompt: 'Neem leaves and a small bowl of herbal oil' },
  { file: 'concern-joints.webp', prompt: 'Warm sesame oil in a brass bowl with dried herbs and a folded cotton cloth' },
  { file: 'concern-womens.webp', prompt: 'Soft shatavari roots and rose petals on a pale linen cloth' },
  { file: 'story-1.webp', prompt: 'Portrait-format, an Ayurvedic workshop table with mortar and pestle, jars of powders and fresh herbs, warm window light' },
  { file: 'cat-churna.webp', prompt: 'Square close-up of a heap of fine golden herbal powder (churna) in a small brass bowl, cream background' },
  { file: 'cat-oils.webp', prompt: 'Square close-up of a golden herbal oil being poured into a small amber glass bottle, soft light' },
  { file: 'cat-tablets.webp', prompt: 'Square close-up of round brown herbal tablets in a wooden scoop with green leaves' },
  { file: 'cat-syrups.webp', prompt: 'Square close-up of a dark amber herbal syrup in a glass bottle with a wooden spoon and honey drip' },
  { file: 'cat-herbs.webp', prompt: 'Square close-up of assorted dried raw Ayurvedic herbs and roots on linen' },
  { file: 'cat-care.webp', prompt: 'Square close-up of a handmade herbal soap bar and a small jar of balm with neem leaves' },
  { file: 'dosha-vata.webp', prompt: 'Wide landscape-format serene scene of air and space: pale misty sky, dry grasses and a single feather, soft grey-green tones' },
  { file: 'dosha-pitta.webp', prompt: 'Wide landscape-format warm scene of fire and water: golden sunset light on a calm pond with red hibiscus and a small clay lamp' },
  { file: 'dosha-kapha.webp', prompt: 'Wide landscape-format earthy scene: lush deep green leaves, moss, stones and morning dew' },
  { file: 'avatar-1.webp', prompt: 'Square flat-illustration profile avatar of a friendly Indian woman in her 30s with long dark hair, warm smile, soft green background, head and shoulders, no text' },
  { file: 'avatar-2.webp', prompt: 'Square flat-illustration profile avatar of a friendly Indian man in his 30s with short hair and a trimmed beard, soft beige background, head and shoulders, no text' },
  { file: 'avatar-3.webp', prompt: 'Square flat-illustration profile avatar of a smiling Indian woman in her 50s with grey-streaked hair in a bun, soft gold background, head and shoulders, no text' },
  { file: 'avatar-4.webp', prompt: 'Square flat-illustration profile avatar of a young Indian man in his 20s with glasses, soft sage background, head and shoulders, no text' },
  { file: 'avatar-5.webp', prompt: 'Square flat-illustration profile avatar of a cheerful Indian woman in her 20s with a short bob haircut, soft peach background, head and shoulders, no text' },
  { file: 'avatar-6.webp', prompt: 'Square flat-illustration profile avatar of a kind elderly Indian man with white hair and moustache, soft cream background, head and shoulders, no text' },
  { file: 'about-hero.webp', prompt: 'Wide cinematic landscape photo: misty sunrise over an Indian herb farm with rows of tulsi and ashwagandha, warm golden light, no people, no text' },
  { file: 'about-1.webp', prompt: 'Landscape editorial photo: hands of a farmer harvesting fresh green herbs in a field at dawn, shallow depth of field, no face, no text' },
  { file: 'about-2.webp', prompt: 'Landscape editorial photo: traditional Ayurvedic workshop with copper vessels, stone grinding mill and jars of herbal powders, warm light, no text' },
  { file: 'about-3.webp', prompt: 'Landscape editorial photo: hands carefully packing amber glass bottles of herbal oil and kraft boxes with green ribbon on a wooden table, no text' },
  { file: 'about-4.webp', prompt: 'Landscape editorial photo: small quality-testing corner with glass beakers, dried herb samples and a notebook, bright natural light, no text' },
  { file: 'team-1.webp', prompt: 'Portrait-format photo of a dignified Indian Ayurvedic physician (Vaidya) in his 50s with grey beard wearing a cream kurta, soft green background, warm natural light, no text' },
  { file: 'team-2.webp', prompt: 'Portrait-format photo of a confident Indian woman in her 40s in a green kurta holding a small bunch of herbs, soft beige background, natural light, no text' },
  { file: 'team-3.webp', prompt: 'Portrait-format photo of a friendly young Indian man in his 30s in a cream shirt in a bright workshop, soft natural light, no text' },
  { file: 'blog-1.webp', prompt: 'Wide landscape editorial photo: a warm cup of herbal tea with tulsi leaves and a small brass spoon on a wooden table, soft morning light' },
  { file: 'blog-2.webp', prompt: 'Wide landscape editorial photo: a person doing a gentle oil massage routine, only hands and a bowl of warm sesame oil visible, calm spa mood' },
  { file: 'blog-3.webp', prompt: 'Wide landscape editorial photo: a seasonal Ayurvedic kitchen scene with turmeric, ginger, cumin and fresh herbs on a stone counter' },
  { file: 'blog-4.webp', prompt: 'Wide landscape editorial photo: a quiet evening wind-down scene with a clay lamp, a book and chamomile tea, soft golden light' },
  { file: 'product-tulsi-herb.webp', prompt: 'Product photo: a kraft pouch and a small bowl of dried tulsi leaves on a cream surface, unbranded' },
  { file: 'product-shatavari-churna.webp', prompt: 'Product photo: a glass jar of pale shatavari powder with a wooden spoon on a cream surface, unbranded' },
  { file: 'product-giloy-tablets.webp', prompt: 'Product photo: an amber glass bottle with a few brown herbal tablets spilled beside it, giloy stem pieces, cream surface, unbranded' },
  { file: 'product-dashmool-oil.webp', prompt: 'Product photo: a dark amber glass dropper bottle of herbal oil with roots beside it, cream surface, unbranded' },
  { file: 'product-bhringraj-hair-oil.webp', prompt: 'Product photo: a green-tinted glass bottle of bhringraj hair oil with fresh bhringraj leaves, cream surface, unbranded' },
  { file: 'product-brahmi-oil.webp', prompt: 'Product photo: a glass bottle of golden brahmi oil with brahmi leaves, cream surface, unbranded' },
  { file: 'product-ashwagandha-churna.webp', prompt: 'Product photo: a glass jar of ashwagandha powder with ashwagandha roots beside it, cream surface, unbranded' },
  { file: 'product-triphala-churna.webp', prompt: 'Product photo: a glass jar of brown triphala powder with dried amla, haritaki and bibhitaki fruits, cream surface, unbranded' },
];

async function generate(prompt: string): Promise<Buffer> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model!)}:generateContent`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key! },
    body: JSON.stringify({ contents: [{ parts: [{ text: `${prompt}. ${STYLE}` }] }] }),
  });
  if (res.status === 400 || res.status === 401 || res.status === 403 || res.status === 404) {
    throw Object.assign(new Error(`Rejected by API (HTTP ${res.status}). Check key and model.`), { fatal: true });
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json: any = await res.json();
  const part = json?.candidates?.[0]?.content?.parts?.find((p: any) => p.inlineData?.data);
  if (!part) throw new Error('No image in response');
  return Buffer.from(part.inlineData.data, 'base64');
}

async function withRetry(prompt: string) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await generate(prompt);
    } catch (e: any) {
      if (e.fatal || attempt >= MAX_RETRIES) throw e;
    }
  }
}

mkdirSync(OUT_DIR, { recursive: true });
let made = 0;
let first = true;
for (const job of JOBS) {
  if (made >= MAX_IMAGES) {
    console.log(`Reached MAX_IMAGES=${MAX_IMAGES}; stopping.`);
    break;
  }
  const out = path.join(OUT_DIR, job.file);
  if (existsSync(out)) {
    console.log(`skip ${job.file}`);
    continue;
  }
  try {
    writeFileSync(out, await sharp(await withRetry(job.prompt)).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer());
    made++;
    console.log(`ok   ${job.file}`);
    if (first) {
      first = false;
      console.log('Test image succeeded; continuing with the rest.');
    }
  } catch (e: any) {
    console.error(`FAIL ${job.file}: ${e.message}`);
    if (first || e.fatal) {
      console.error('Stopping: first image or model/key was rejected.');
      process.exit(1);
    }
  }
}
console.log(`Done. ${made} new image(s).`);

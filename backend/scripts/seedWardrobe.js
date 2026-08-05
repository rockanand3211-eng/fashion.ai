import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  WardrobeItemSchema,
  MockUserProfileSchema,
  WARDROBE_CATEGORIES,
  SILHOUETTES,
  BODY_SILHOUETTES,
  SKIN_UNDERTONES,
} from '../schemas/seedDataSchemas.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = path.join(__dirname, 'seed-data');

const SUBCATEGORIES_BY_CATEGORY = {
  Top: ['T-Shirt', 'Shirt', 'Blouse', 'Sweater', 'Tank Top', 'Polo', 'Hoodie'],
  Bottom: ['Jeans', 'Chinos', 'Shorts', 'Skirt', 'Trousers', 'Joggers'],
  Outerwear: ['Jacket', 'Coat', 'Blazer', 'Cardigan', 'Parka', 'Trench Coat'],
  Footwear: ['Sneakers', 'Boots', 'Loafers', 'Sandals', 'Heels', 'Oxfords'],
};

const COLOR_PALETTE = [
  'Black',
  'White',
  'Navy',
  'Beige',
  'Olive',
  'Charcoal',
  'Cream',
  'Burgundy',
  'Camel',
  'Grey',
  'Denim Blue',
  'Rust',
  'Sage',
  'Ivory',
  'Tan',
];

const TEXTURES = [
  'Cotton',
  'Denim',
  'Wool',
  'Silk',
  'Leather',
  'Linen',
  'Knit',
  'Corduroy',
  'Satin',
  'Fleece',
  'Suede',
  'Cashmere',
];

const CLIMATE_LOCATIONS = [
  { city: 'Mumbai', country: 'India', avgTempC: 30 },
  { city: 'Delhi', country: 'India', avgTempC: 26 },
  { city: 'Bengaluru', country: 'India', avgTempC: 24 },
  { city: 'London', country: 'United Kingdom', avgTempC: 12 },
  { city: 'New York', country: 'USA', avgTempC: 14 },
  { city: 'Toronto', country: 'Canada', avgTempC: 9 },
  { city: 'Dubai', country: 'UAE', avgTempC: 32 },
  { city: 'Sydney', country: 'Australia', avgTempC: 18 },
];

const STYLE_PREFERENCES = [
  'minimalist',
  'streetwear',
  'old-money',
  'athleisure',
  'bohemian',
  'formal-classic',
  'quiet-luxury',
  'techwear',
  'preppy',
  'grunge',
];

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickMany(arr, count) {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomUsageHistory() {
  const count = randomInt(0, 15);
  const now = Date.now();
  const timestamps = Array.from({ length: count }, () => {
    const daysAgo = randomInt(1, 180);
    return new Date(now - daysAgo * 24 * 60 * 60 * 1000).toISOString();
  });
  return timestamps.sort();
}

function generateWardrobeItem(category) {
  const subCategory = pick(SUBCATEGORIES_BY_CATEGORY[category]);
  const dominantColors = pickMany(COLOR_PALETTE, randomInt(1, 2));
  const silhouette = pick(SILHOUETTES);

  return WardrobeItemSchema.parse({
    id: randomUUID(),
    name: `${silhouette} ${dominantColors[0]} ${subCategory}`,
    category,
    subCategory,
    dominantColors,
    formalityScore: randomInt(1, 10),
    warmthRating: randomInt(1, 10),
    silhouette,
    texture: pick(TEXTURES),
    usageHistory: randomUsageHistory(),
  });
}

/** @returns {import('../schemas/seedDataSchemas.js').WardrobeItemSchema[]} */
export function generateWardrobe(itemsPerCategory = 30) {
  const items = [];
  for (const category of WARDROBE_CATEGORIES) {
    for (let i = 0; i < itemsPerCategory; i++) {
      items.push(generateWardrobeItem(category));
    }
  }
  return items;
}

function generateUserProfile() {
  return MockUserProfileSchema.parse({
    id: randomUUID(),
    bodySilhouette: pick(BODY_SILHOUETTES),
    skinUndertone: pick(SKIN_UNDERTONES),
    climateLocation: pick(CLIMATE_LOCATIONS),
    stylePreferences: pickMany(STYLE_PREFERENCES, randomInt(1, 3)),
  });
}

export function generateUserProfiles(count = 20) {
  return Array.from({ length: count }, generateUserProfile);
}

function writeJson(filename, data) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const filePath = path.join(OUTPUT_DIR, filename);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  return filePath;
}

/**
 * Generates and writes both seed datasets to backend/scripts/seed-data/.
 * Every generated record is Zod-validated (via generateWardrobe /
 * generateUserProfiles) before being written, so a malformed record fails
 * loudly at generation time rather than silently corrupting the fixture.
 */
export function runSeed({ itemsPerCategory = 30, userProfileCount = 20 } = {}) {
  const wardrobe = generateWardrobe(itemsPerCategory);
  const userProfiles = generateUserProfiles(userProfileCount);

  const wardrobePath = writeJson('wardrobe.json', wardrobe);
  const userProfilesPath = writeJson('userProfiles.json', userProfiles);

  return { wardrobe, userProfiles, wardrobePath, userProfilesPath };
}

const isMain = import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const { wardrobe, userProfiles, wardrobePath, userProfilesPath } = runSeed();

  const byCategory = WARDROBE_CATEGORIES.reduce((acc, category) => {
    acc[category] = wardrobe.filter((item) => item.category === category).length;
    return acc;
  }, {});

  console.log(`Generated ${wardrobe.length} wardrobe items -> ${wardrobePath}`);
  console.log('Category breakdown:', byCategory);
  console.log(`Generated ${userProfiles.length} mock user profiles -> ${userProfilesPath}`);
}

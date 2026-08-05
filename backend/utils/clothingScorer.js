// Rule-based fallback for attributes we used to ask the AI vision model to
// guess (silhouette, formality, warmth). Keyed off subCategory keywords so
// the categorization prompt/schema can stay limited to what vision actually
// needs to see in the photo (category, subCategory, colors).
//
// formalityScore stays on the same 1-10 scale as everywhere else in the
// codebase (retrievalService's FORMALITY_TOLERANCE matching, the manual
// create schema, seed data) — not the 1-5 scale warmthRating uses.
const RULES = [
  { keywords: ['t-shirt', 'tshirt', 'tee', 'tank top', 'tank'], silhouette: 'Slim', formalityScore: 1, warmthRating: 1 },
  { keywords: ['polo'], silhouette: 'Slim', formalityScore: 4, warmthRating: 2 },
  { keywords: ['shirt', 'blouse'], silhouette: 'Tailored', formalityScore: 6, warmthRating: 2 },
  { keywords: ['sweater', 'jumper', 'pullover'], silhouette: 'Oversized', formalityScore: 3, warmthRating: 4 },
  { keywords: ['hoodie'], silhouette: 'Boxy', formalityScore: 1, warmthRating: 4 },
  { keywords: ['blazer'], silhouette: 'Tailored', formalityScore: 8, warmthRating: 3 },
  { keywords: ['coat', 'parka', 'trench', 'puffer'], silhouette: 'Oversized', formalityScore: 5, warmthRating: 5 },
  { keywords: ['jacket'], silhouette: 'Boxy', formalityScore: 4, warmthRating: 3 },
  { keywords: ['cardigan'], silhouette: 'Slim', formalityScore: 4, warmthRating: 3 },
  { keywords: ['jeans', 'denim'], silhouette: 'Slim', formalityScore: 3, warmthRating: 2 },
  { keywords: ['chinos'], silhouette: 'Tailored', formalityScore: 5, warmthRating: 2 },
  { keywords: ['trousers', 'slacks', 'dress pants'], silhouette: 'Tailored', formalityScore: 7, warmthRating: 2 },
  { keywords: ['joggers', 'sweatpants'], silhouette: 'Oversized', formalityScore: 1, warmthRating: 3 },
  { keywords: ['shorts'], silhouette: 'Slim', formalityScore: 2, warmthRating: 1 },
  { keywords: ['skirt'], silhouette: 'A-Line', formalityScore: 5, warmthRating: 2 },
  { keywords: ['sneakers', 'trainers'], silhouette: 'Boxy', formalityScore: 2, warmthRating: 2 },
  { keywords: ['boots'], silhouette: 'Boxy', formalityScore: 4, warmthRating: 4 },
  { keywords: ['loafers', 'oxfords', 'brogues', 'derby'], silhouette: 'Tailored', formalityScore: 7, warmthRating: 2 },
  { keywords: ['heels', 'pumps', 'stiletto'], silhouette: 'Slim', formalityScore: 8, warmthRating: 1 },
  { keywords: ['sandals', 'flip flop', 'slides'], silhouette: 'Slim', formalityScore: 1, warmthRating: 1 },
  { keywords: ['scarf', 'gloves', 'beanie'], silhouette: 'Boxy', formalityScore: 3, warmthRating: 4 },
  { keywords: ['belt'], silhouette: 'Slim', formalityScore: 5, warmthRating: 1 },
  { keywords: ['hat', 'cap'], silhouette: 'Boxy', formalityScore: 2, warmthRating: 2 },
  { keywords: ['bag', 'purse', 'tote'], silhouette: 'Boxy', formalityScore: 4, warmthRating: 1 },
  { keywords: ['tie', 'bow tie', 'bowtie'], silhouette: 'Slim', formalityScore: 8, warmthRating: 1 },
  { keywords: ['pin', 'brooch', 'jewelry', 'necklace', 'earring'], silhouette: 'Slim', formalityScore: 5, warmthRating: 1 },
];

const DEFAULT_ATTRIBUTES = { silhouette: 'Tailored', formalityScore: 5, warmthRating: 2 };

/**
 * Deterministically derives {silhouette, formalityScore, warmthRating} from
 * a garment's subCategory via keyword matching, replacing what used to be
 * AI-guessed fields. Falls back to DEFAULT_ATTRIBUTES for an unrecognized
 * subCategory rather than throwing, since the caller still has a valid
 * category/subCategory/colors to persist either way.
 *
 * @param {string} subCategory - e.g. "T-Shirt", "Jeans", "Sneakers"
 * @returns {{silhouette: string, formalityScore: number, warmthRating: number}}
 */
export function calculateDerivedAttributes(subCategory) {
  const normalized = (subCategory || '').toLowerCase();
  const rule = RULES.find(({ keywords }) => keywords.some((keyword) => normalized.includes(keyword)));
  const { silhouette, formalityScore, warmthRating } = rule ?? DEFAULT_ATTRIBUTES;
  return { silhouette, formalityScore, warmthRating };
}

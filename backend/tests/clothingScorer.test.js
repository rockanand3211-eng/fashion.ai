import { describe, it, expect } from 'vitest';
import { calculateDerivedAttributes } from '../utils/clothingScorer.js';

describe('calculateDerivedAttributes', () => {
  it('matches a known subCategory keyword (case-insensitive)', () => {
    expect(calculateDerivedAttributes('T-Shirt')).toEqual({
      silhouette: 'Slim',
      formalityScore: 1,
      warmthRating: 1,
    });
    expect(calculateDerivedAttributes('blazer')).toEqual({
      silhouette: 'Tailored',
      formalityScore: 8,
      warmthRating: 3,
    });
  });

  it('matches via substring, e.g. a compound subCategory containing a known keyword', () => {
    expect(calculateDerivedAttributes('Leather Boots')).toEqual({
      silhouette: 'Boxy',
      formalityScore: 4,
      warmthRating: 4,
    });
  });

  it('falls back to default attributes for an unrecognized subCategory', () => {
    expect(calculateDerivedAttributes('Kimono')).toEqual({
      silhouette: 'Tailored',
      formalityScore: 5,
      warmthRating: 2,
    });
  });

  it('falls back to default attributes for an empty/missing subCategory', () => {
    expect(calculateDerivedAttributes('')).toEqual({
      silhouette: 'Tailored',
      formalityScore: 5,
      warmthRating: 2,
    });
    expect(calculateDerivedAttributes(undefined)).toEqual({
      silhouette: 'Tailored',
      formalityScore: 5,
      warmthRating: 2,
    });
  });
});

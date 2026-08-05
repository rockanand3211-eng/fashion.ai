import { describe, it, expect } from 'vitest';
import { generateWardrobe, generateUserProfiles } from '../scripts/seedWardrobe.js';
import { WardrobeItemSchema, MockUserProfileSchema, WARDROBE_CATEGORIES } from '../schemas/seedDataSchemas.js';

describe('generateWardrobe', () => {
  it('generates at least 100 items, every one schema-valid', () => {
    const wardrobe = generateWardrobe();

    expect(wardrobe.length).toBeGreaterThanOrEqual(100);
    for (const item of wardrobe) {
      expect(() => WardrobeItemSchema.parse(item)).not.toThrow();
    }
  });

  it('produces an even spread across every required category', () => {
    const wardrobe = generateWardrobe(10);

    for (const category of WARDROBE_CATEGORIES) {
      expect(wardrobe.filter((item) => item.category === category)).toHaveLength(10);
    }
  });

  it('assigns every item a unique id', () => {
    const wardrobe = generateWardrobe(10);
    const ids = new Set(wardrobe.map((item) => item.id));

    expect(ids.size).toBe(wardrobe.length);
  });
});

describe('generateUserProfiles', () => {
  it('generates the requested number of schema-valid profiles', () => {
    const profiles = generateUserProfiles(15);

    expect(profiles).toHaveLength(15);
    for (const profile of profiles) {
      expect(() => MockUserProfileSchema.parse(profile)).not.toThrow();
    }
  });
});

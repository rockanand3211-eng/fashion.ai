-- Part B: index optimization for the outfit-generation read path, which
-- filters candidate ClothingItem rows by warmthRating.

-- CreateIndex
CREATE INDEX "clothing_items_warmth_rating_idx" ON "clothing_items"("warmth_rating");

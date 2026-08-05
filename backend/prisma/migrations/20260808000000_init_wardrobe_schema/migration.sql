-- CreateEnum
CREATE TYPE "ClothingCategory" AS ENUM ('Top', 'Bottom', 'Footwear', 'Outerwear', 'Accessory');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "display_name" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_profiles" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "body_silhouette" TEXT NOT NULL,
    "skin_undertone" TEXT NOT NULL,
    "location" TEXT,
    "color_palette" TEXT[],
    "raw_vision_data" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clothing_items" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "ClothingCategory" NOT NULL,
    "sub_category" TEXT NOT NULL,
    "silhouette" TEXT NOT NULL,
    "dominant_colors" TEXT[],
    "formality_score" INTEGER NOT NULL,
    "warmth_rating" INTEGER NOT NULL,
    "usage_count" INTEGER NOT NULL DEFAULT 0,
    "last_worn_at" TIMESTAMP(3),
    "is_laundry" BOOLEAN NOT NULL DEFAULT false,
    "image_url" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clothing_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "partner_products" (
    "id" TEXT NOT NULL,
    "partner_name" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "ClothingCategory" NOT NULL,
    "sub_category" TEXT NOT NULL,
    "color" TEXT[],
    "formality_score" INTEGER NOT NULL,
    "warmth_rating" INTEGER NOT NULL,
    "image_url" TEXT NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "partner_products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "outfit_history" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "top_id" TEXT NOT NULL,
    "bottom_id" TEXT NOT NULL,
    "outerwear_id" TEXT,
    "footwear_id" TEXT NOT NULL,
    "rating" INTEGER,
    "worn_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "weather_condition" TEXT NOT NULL,
    "styling_rationale" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "outfit_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "user_profiles_user_id_key" ON "user_profiles"("user_id");

-- CreateIndex
CREATE INDEX "clothing_items_user_id_category_idx" ON "clothing_items"("user_id", "category");

-- CreateIndex
CREATE INDEX "clothing_items_user_id_is_laundry_idx" ON "clothing_items"("user_id", "is_laundry");

-- CreateIndex
CREATE INDEX "partner_products_category_idx" ON "partner_products"("category");

-- CreateIndex
CREATE INDEX "outfit_history_user_id_idx" ON "outfit_history"("user_id");

-- AddForeignKey
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clothing_items" ADD CONSTRAINT "clothing_items_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outfit_history" ADD CONSTRAINT "outfit_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outfit_history" ADD CONSTRAINT "outfit_history_top_id_fkey" FOREIGN KEY ("top_id") REFERENCES "clothing_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outfit_history" ADD CONSTRAINT "outfit_history_bottom_id_fkey" FOREIGN KEY ("bottom_id") REFERENCES "clothing_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outfit_history" ADD CONSTRAINT "outfit_history_outerwear_id_fkey" FOREIGN KEY ("outerwear_id") REFERENCES "clothing_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outfit_history" ADD CONSTRAINT "outfit_history_footwear_id_fkey" FOREIGN KEY ("footwear_id") REFERENCES "clothing_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

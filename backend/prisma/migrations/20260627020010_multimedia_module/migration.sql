-- CreateTable
CREATE TABLE `media_contents` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `category_id` INTEGER UNSIGNED NULL,
    `title` VARCHAR(255) NOT NULL,
    `text_es` TEXT NULL,
    `text_emb` TEXT NULL,
    `image_asset_id` INTEGER UNSIGNED NULL,
    `audio_es_asset_id` INTEGER UNSIGNED NULL,
    `audio_emb_asset_id` INTEGER UNSIGNED NULL,
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    INDEX `media_contents_category_id_is_active_sort_order_idx`(`category_id`, `is_active`, `sort_order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `media_contents` ADD CONSTRAINT `media_contents_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `media_contents` ADD CONSTRAINT `media_contents_image_asset_id_fkey` FOREIGN KEY (`image_asset_id`) REFERENCES `media_assets`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `media_contents` ADD CONSTRAINT `media_contents_audio_es_asset_id_fkey` FOREIGN KEY (`audio_es_asset_id`) REFERENCES `media_assets`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `media_contents` ADD CONSTRAINT `media_contents_audio_emb_asset_id_fkey` FOREIGN KEY (`audio_emb_asset_id`) REFERENCES `media_assets`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

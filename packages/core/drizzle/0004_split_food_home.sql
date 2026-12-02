-- Food/Home becomes two groups: Food (keeps the id, colour and every existing expense) and a new blue
-- Home right after it. A fresh install has no categories yet (the seed adds both), and an install
-- where the user already has a Food or Home group is left alone.
UPDATE `categories` SET `sort_order` = `sort_order` + 1
WHERE `parent_id` IS NULL
  AND `sort_order` > (SELECT `sort_order` FROM `categories` WHERE `parent_id` IS NULL AND `name` = 'Food/Home')
  AND NOT EXISTS (SELECT 1 FROM `categories` WHERE `parent_id` IS NULL AND `name` IN ('Food', 'Home'));
--> statement-breakpoint
INSERT INTO `categories` (`id`, `name`, `parent_id`, `color`, `icon`, `sort_order`, `archived`)
SELECT
  lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-'
    || substr('89ab', 1 + (abs(random()) % 4), 1) || substr(hex(randomblob(2)), 2) || '-'
    || hex(randomblob(6))),
  'Home', NULL, '#3E7BD9', 'house', `sort_order` + 1, 0
FROM `categories`
WHERE `parent_id` IS NULL AND `name` = 'Food/Home'
  AND NOT EXISTS (SELECT 1 FROM `categories` WHERE `parent_id` IS NULL AND `name` IN ('Food', 'Home'));
--> statement-breakpoint
UPDATE `categories` SET `name` = 'Food'
WHERE `parent_id` IS NULL AND `name` = 'Food/Home'
  AND NOT EXISTS (SELECT 1 FROM `categories` WHERE `parent_id` IS NULL AND `name` = 'Food');

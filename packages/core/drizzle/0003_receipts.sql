CREATE TABLE `receipt_shops` (
	`shop_id` text PRIMARY KEY NOT NULL,
	`category_id` text,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
ALTER TABLE `expenses` ADD `receipt_ref` text;--> statement-breakpoint
CREATE INDEX `ix_expenses_receipt` ON `expenses` (`receipt_ref`);
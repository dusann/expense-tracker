CREATE TABLE `categories` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`parent_id` text,
	`color` text,
	`icon` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`archived` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`parent_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `expenses` (
	`id` text PRIMARY KEY NOT NULL,
	`amount_minor` integer NOT NULL,
	`currency` text DEFAULT 'RSD' NOT NULL,
	`category_id` text,
	`note` text,
	`spent_at` text NOT NULL,
	`recurring_id` text,
	`recurring_month` text,
	`status` text DEFAULT 'confirmed' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`recurring_id`) REFERENCES `recurring_expenses`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "ck_expenses_amount" CHECK("expenses"."amount_minor" >= 0),
	CONSTRAINT "ck_expenses_status" CHECK("expenses"."status" IN ('confirmed', 'needs_amount'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ux_expenses_recurring` ON `expenses` (`recurring_id`,`recurring_month`) WHERE "expenses"."recurring_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX `ix_expenses_spent_at` ON `expenses` (`spent_at`);--> statement-breakpoint
CREATE INDEX `ix_expenses_category` ON `expenses` (`category_id`,`spent_at`);--> statement-breakpoint
CREATE TABLE `recurring_expenses` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`default_amount_minor` integer,
	`category_id` text NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);

CREATE TABLE `budgets` (
	`month` text PRIMARY KEY NOT NULL,
	`amount_minor` integer,
	`updated_at` text NOT NULL,
	CONSTRAINT "ck_budgets_amount" CHECK("budgets"."amount_minor" IS NULL OR "budgets"."amount_minor" > 0)
);

CREATE TABLE `trips` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`started_at` text NOT NULL,
	`ended_at` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `expenses` ADD `trip_id` text REFERENCES trips(id);--> statement-breakpoint
CREATE INDEX `ix_expenses_trip` ON `expenses` (`trip_id`);
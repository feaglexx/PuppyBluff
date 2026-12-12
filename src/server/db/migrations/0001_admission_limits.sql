CREATE TABLE `puppy_admission` (
	`bucket` text PRIMARY KEY NOT NULL,
	`used` integer NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `puppy_admission_expiry` ON `puppy_admission` (`expires`);